use std::collections::HashMap;
use std::sync::Arc;
use std::time::Duration;

use binary_protocol::ClientMsg;
use bytes::Bytes;
use game_sim::sim::{JoinError, SimConfig};
use game_sim::{GameMap, Host};
use tokio::sync::{mpsc, oneshot};
use tokio::time::interval;
use tracing::{debug, info};

use crate::constants::ROOM_COMMAND_CAPACITY;

pub use game_sim::sim::PlayerId;

#[derive(Clone, Debug, Eq, PartialEq, Hash)]
pub struct RoomId(pub Arc<str>);

impl RoomId {
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl From<String> for RoomId {
    fn from(value: String) -> Self {
        Self(Arc::from(value))
    }
}

impl From<&str> for RoomId {
    fn from(value: &str) -> Self {
        Self(Arc::from(value))
    }
}

#[derive(Clone, Debug)]
pub struct RoomConfig {
    pub name: String,
    pub max_players: usize,
    pub tick_rate: u64,
}

#[derive(Clone, Debug)]
pub struct PlayerCard {
    pub username: String,
    pub look: Option<u8>,
    pub color: Option<u8>,
}

#[derive(Clone)]
pub struct Links {
    pub control: mpsc::Sender<Bytes>,
    pub game: mpsc::Sender<Bytes>,
}

pub struct RoomHandle {
    id: RoomId,
    tx: mpsc::Sender<RoomCmd>,
}

impl RoomHandle {
    pub fn new(id: RoomId, map: GameMap, config: RoomConfig) -> Arc<Self> {
        let (tx, rx) = mpsc::channel(ROOM_COMMAND_CAPACITY);
        let handle = Arc::new(Self { id, tx });

        let room_id = handle.id.clone();
        tokio::spawn(async move {
            RoomTask::new(room_id, map, config, rx).run().await;
        });

        handle
    }

    pub fn id(&self) -> &RoomId {
        &self.id
    }

    pub fn is_closed(&self) -> bool {
        self.tx.is_closed()
    }

    pub async fn join(
        &self,
        player_id: PlayerId,
        card: PlayerCard,
        links: Links,
    ) -> Result<(), JoinError> {
        let (response_tx, response_rx) = oneshot::channel();
        let cmd = RoomCmd::Join {
            player_id,
            card,
            links,
            response: response_tx,
        };
        if self.tx.send(cmd).await.is_err() {
            return Err(JoinError::RoomClosing);
        }
        response_rx.await.unwrap_or(Err(JoinError::RoomClosing))
    }

    pub async fn deliver(&self, player_id: PlayerId, msg: ClientMsg) {
        let _ = self.tx.send(RoomCmd::Message { player_id, msg }).await;
    }

    pub fn deliver_or_drop(&self, player_id: PlayerId, msg: ClientMsg) {
        let _ = self.tx.try_send(RoomCmd::Message { player_id, msg });
    }

    pub async fn leave(&self, player_id: PlayerId) {
        let _ = self.tx.send(RoomCmd::Leave { player_id }).await;
    }

    #[cfg(test)]
    pub fn closing_on_first_command() -> Arc<Self> {
        let (tx, mut rx) = mpsc::channel(1);
        tokio::spawn(async move { rx.recv().await.is_some() });
        Arc::new(Self {
            id: RoomId::from("closing"),
            tx,
        })
    }

    #[cfg(test)]
    pub async fn contains_player(&self, player_id: PlayerId) -> bool {
        let (response_tx, response_rx) = oneshot::channel();
        if self
            .tx
            .send(RoomCmd::ContainsPlayer {
                player_id,
                response: response_tx,
            })
            .await
            .is_err()
        {
            return false;
        }
        response_rx.await.unwrap_or(false)
    }
}

enum RoomCmd {
    Join {
        player_id: PlayerId,
        card: PlayerCard,
        links: Links,
        response: oneshot::Sender<Result<(), JoinError>>,
    },
    Message {
        player_id: PlayerId,
        msg: ClientMsg,
    },
    Leave {
        player_id: PlayerId,
    },
    #[cfg(test)]
    ContainsPlayer {
        player_id: PlayerId,
        response: oneshot::Sender<bool>,
    },
}

struct RoomTask {
    room_id: RoomId,
    host: Host,
    was_used: bool,
    rx: mpsc::Receiver<RoomCmd>,
    links: HashMap<PlayerId, Links>,
}

impl RoomTask {
    fn new(room_id: RoomId, map: GameMap, config: RoomConfig, rx: mpsc::Receiver<RoomCmd>) -> Self {
        let host = Host::new(
            map,
            SimConfig {
                room_id: room_id.as_str().to_string(),
                max_players: config.max_players,
                tick_rate: config.tick_rate,
            },
        );

        Self {
            room_id,
            host,
            was_used: false,
            rx,
            links: HashMap::new(),
        }
    }

    async fn run(&mut self) {
        let tick_hz = self.host.sim().tick_rate().max(1);
        let mut ticks = interval(Duration::from_secs_f64(1.0 / tick_hz as f64));
        loop {
            tokio::select! {
                maybe_cmd = self.rx.recv() => {
                    let Some(cmd) = maybe_cmd else {
                        break;
                    };
                    self.handle_cmd(cmd);
                    self.drain_commands();
                }
                _ = ticks.tick() => {
                    self.drain_commands();
                    self.host.step();
                    self.send_outbox();
                    if self.was_used && self.host.is_empty() {
                        break;
                    }
                }
            }
        }
        info!(room_id = self.room_id.as_str(), "room closed");
    }

    fn drain_commands(&mut self) {
        while let Ok(cmd) = self.rx.try_recv() {
            self.handle_cmd(cmd);
        }
        self.send_outbox();
    }

    fn handle_cmd(&mut self, cmd: RoomCmd) {
        match cmd {
            RoomCmd::Join {
                player_id,
                card,
                links,
                response,
            } => {
                self.links.insert(player_id, links);
                let joined = self
                    .host
                    .admit(player_id, card.username, card.look, card.color);
                if joined.is_err() {
                    self.links.remove(&player_id);
                }
                self.was_used |= joined.is_ok();
                let _ = response.send(joined);
            }
            RoomCmd::Message { player_id, msg } => self.host.handle(player_id, msg),
            RoomCmd::Leave { player_id } => self.remove(player_id),
            #[cfg(test)]
            RoomCmd::ContainsPlayer {
                player_id,
                response,
            } => {
                let _ = response.send(self.links.contains_key(&player_id));
            }
        }
    }

    fn send_outbox(&mut self) {
        let mut gone = Vec::new();
        for out in self.host.drain() {
            let Some(links) = self.links.get(&out.peer) else {
                continue;
            };
            let link = if out.reliable {
                &links.control
            } else {
                &links.game
            };
            match link.try_send(out.bytes) {
                Err(mpsc::error::TrySendError::Closed(_)) => gone.push(out.peer),
                Err(mpsc::error::TrySendError::Full(_)) => debug!(
                    player_id = out.peer.0,
                    room_id = self.room_id.as_str(),
                    "skipping packet for slow client"
                ),
                Ok(()) => {}
            }
        }
        for player_id in gone {
            self.remove(player_id);
        }
    }

    fn remove(&mut self, player_id: PlayerId) {
        self.links.remove(&player_id);
        self.host.disconnect(player_id);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn room(name: &str) -> Arc<RoomHandle> {
        RoomHandle::new(
            RoomId::from(name),
            GameMap::parse("R", "test"),
            RoomConfig {
                name: name.to_string(),
                max_players: 8,
                tick_rate: crate::constants::TICK_RATE_HZ,
            },
        )
    }

    fn card() -> PlayerCard {
        PlayerCard {
            username: "alice".to_string(),
            look: None,
            color: None,
        }
    }

    fn links(capacity: usize) -> (Links, mpsc::Receiver<Bytes>, mpsc::Receiver<Bytes>) {
        let (control, control_rx) = mpsc::channel(capacity);
        let (game, game_rx) = mpsc::channel(capacity);
        (Links { control, game }, control_rx, game_rx)
    }

    #[tokio::test]
    async fn join_is_idempotent_and_leave_removes_player() {
        let room = room("room-test");
        let (links, _control, _game) = links(64);
        for _ in 0..2 {
            assert!(room.join(PlayerId(10), card(), links.clone()).await.is_ok());
            assert!(room.contains_player(PlayerId(10)).await);
        }
        room.leave(PlayerId(10)).await;
        assert!(!room.contains_player(PlayerId(10)).await);
    }

    #[tokio::test]
    async fn the_room_and_its_keyframe_travel_on_the_control_link() {
        let room = room("control");
        let (links, mut control, mut game) = links(64);
        assert!(room.join(PlayerId(1), card(), links).await.is_ok());
        let kinds = [
            control.recv().await.map(|bytes| bytes[0]),
            control.recv().await.map(|bytes| bytes[0]),
            game.recv().await.map(|bytes| bytes[0]),
        ];
        assert_eq!(
            kinds,
            [
                Some(binary_protocol::MSG_ROOM_STATE),
                Some(binary_protocol::MSG_KEYFRAME),
                Some(binary_protocol::MSG_TURNS)
            ]
        );
    }

    #[tokio::test]
    async fn slow_client_stays_in_the_room_when_its_queue_is_full() {
        let room = room("slow");
        let (links, _control, _game) = links(1);
        assert!(room.join(PlayerId(1), card(), links).await.is_ok());
        tokio::time::sleep(std::time::Duration::from_millis(150)).await;
        assert!(room.contains_player(PlayerId(1)).await);
    }
}
