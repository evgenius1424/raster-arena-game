use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, Instant};

use binary_protocol::MatchCmd;
use bytes::Bytes;
use game_sim::sim::{JoinError, Outfit, Sim, SimConfig};
use smallvec::SmallVec;
use tokio::sync::{mpsc, oneshot};
use tokio::time::interval;
use tracing::{debug, info};

use crate::constants::ROOM_COMMAND_CAPACITY;
use game_sim::GameMap;

pub use game_sim::sim::{PlayerId, PlayerInput};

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

pub struct RoomHandle {
    id: RoomId,
    tx: mpsc::Sender<RoomCmd>,
}

impl RoomHandle {
    pub fn new(
        id: RoomId,
        map: GameMap,
        config: RoomConfig,
        server_started_at: Instant,
    ) -> Arc<Self> {
        let (tx, rx) = mpsc::channel(ROOM_COMMAND_CAPACITY);
        let handle = Arc::new(Self { id, tx });

        let room_id = handle.id.clone();
        tokio::spawn(async move {
            RoomTask::new(room_id, map, config, rx, server_started_at)
                .run()
                .await;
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
        username: String,
        tx: mpsc::Sender<Bytes>,
    ) -> Result<Bytes, JoinError> {
        let (response_tx, response_rx) = oneshot::channel();
        let cmd = RoomCmd::Join {
            player_id,
            username,
            tx,
            response: response_tx,
        };
        if self.tx.send(cmd).await.is_err() {
            return Err(JoinError::RoomClosing);
        }
        response_rx.await.unwrap_or(Err(JoinError::RoomClosing))
    }

    pub async fn rename(&self, player_id: PlayerId, username: String) {
        let _ = self
            .tx
            .send(RoomCmd::Rename {
                player_id,
                username,
            })
            .await;
    }

    pub async fn set_outfit(&self, player_id: PlayerId, outfit: Outfit) {
        let _ = self.tx.send(RoomCmd::Outfit { player_id, outfit }).await;
    }

    pub fn leave(&self, player_id: PlayerId) {
        let _ = self.tx.try_send(RoomCmd::Leave { player_id });
    }

    pub fn set_input(&self, player_id: PlayerId, seq: u64, input: PlayerInput) {
        let _ = self.tx.try_send(RoomCmd::Input {
            player_id,
            seq,
            input,
        });
    }

    pub fn match_command(&self, player_id: PlayerId, cmd: MatchCmd) {
        let _ = self.tx.try_send(RoomCmd::Match { player_id, cmd });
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
        username: String,
        tx: mpsc::Sender<Bytes>,
        response: oneshot::Sender<Result<Bytes, JoinError>>,
    },
    Rename {
        player_id: PlayerId,
        username: String,
    },
    Outfit {
        player_id: PlayerId,
        outfit: Outfit,
    },
    Leave {
        player_id: PlayerId,
    },
    Input {
        player_id: PlayerId,
        seq: u64,
        input: PlayerInput,
    },
    Match {
        player_id: PlayerId,
        cmd: MatchCmd,
    },
    #[cfg(test)]
    ContainsPlayer {
        player_id: PlayerId,
        response: oneshot::Sender<bool>,
    },
}

struct RoomTask {
    room_id: RoomId,
    sim: Sim,
    closing: bool,
    server_started_at: Instant,
    rx: mpsc::Receiver<RoomCmd>,
    outbound: HashMap<PlayerId, mpsc::Sender<Bytes>>,
    scratch_disconnected: SmallVec<[PlayerId; 4]>,
}

impl RoomTask {
    fn new(
        room_id: RoomId,
        map: GameMap,
        config: RoomConfig,
        rx: mpsc::Receiver<RoomCmd>,
        server_started_at: Instant,
    ) -> Self {
        let sim = Sim::new(
            map,
            SimConfig {
                room_id: room_id.as_str().to_string(),
                max_players: config.max_players,
                tick_rate: config.tick_rate,
            },
        );

        Self {
            room_id,
            sim,
            closing: false,
            server_started_at,
            rx,
            outbound: HashMap::new(),
            scratch_disconnected: SmallVec::new(),
        }
    }

    async fn run(&mut self) {
        let tick_hz = self.sim.tick_rate().max(1);
        let tick_period = Duration::from_secs_f64(1.0 / tick_hz as f64);
        let mut tick_interval = interval(tick_period);
        loop {
            tokio::select! {
                maybe_cmd = self.rx.recv() => {
                    let Some(cmd) = maybe_cmd else {
                        break;
                    };
                    self.handle_cmd(cmd);
                    self.drain_commands();
                }
                _ = tick_interval.tick() => {
                    self.drain_commands();
                    self.simulate_tick();
                    if self.closing {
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
    }

    fn handle_cmd(&mut self, cmd: RoomCmd) {
        match cmd {
            RoomCmd::Join {
                player_id,
                username,
                tx,
                response,
            } => {
                self.closing = false;
                match self.sim.join(player_id, username) {
                    Ok(outcome) => {
                        self.outbound.insert(player_id, tx);
                        let _ = response.send(Ok(outcome.room_state));
                        if let Some(joined) = outcome.joined_broadcast {
                            self.broadcast_except(joined, player_id);
                        }
                    }
                    Err(err) => {
                        let _ = response.send(Err(err));
                    }
                }
            }
            RoomCmd::Rename {
                player_id,
                username,
            } => self.sim.rename(player_id, username),
            RoomCmd::Outfit { player_id, outfit } => self.sim.set_outfit(player_id, outfit),
            RoomCmd::Leave { player_id } => {
                self.outbound.remove(&player_id);
                if let Some(left) = self.sim.leave(player_id) {
                    self.broadcast_and_prune(left);
                    self.close_if_empty();
                }
            }
            RoomCmd::Input {
                player_id,
                seq,
                input,
            } => self.sim.set_input(player_id, seq, input),
            RoomCmd::Match { player_id, cmd } => self.sim.match_command(player_id, cmd),
            #[cfg(test)]
            RoomCmd::ContainsPlayer {
                player_id,
                response,
            } => {
                let _ = response.send(self.sim.contains(player_id));
            }
        }
    }

    fn close_if_empty(&mut self) {
        if self.sim.is_empty() {
            self.closing = true;
        }
    }

    fn simulate_tick(&mut self) {
        let server_time_ms = self.server_started_at.elapsed().as_millis() as u64;
        if let Some(snapshot) = self.sim.step(server_time_ms) {
            self.broadcast_and_prune(snapshot);
            self.close_if_empty();
        }
        if let Some(update) = self.sim.take_match_update() {
            self.broadcast_all(update);
        }
    }

    fn broadcast_and_prune(&mut self, payload: Bytes) {
        self.scratch_disconnected.clear();
        for player_id in self.sim.player_ids() {
            let Some(tx) = self.outbound.get(&player_id) else {
                continue;
            };
            match tx.try_send(payload.clone()) {
                Ok(()) => {}
                Err(mpsc::error::TrySendError::Full(_)) => {
                    debug!(
                        player_id = player_id.0,
                        room_id = self.room_id.as_str(),
                        "skipping packet for slow client: outbound channel full"
                    );
                }
                Err(mpsc::error::TrySendError::Closed(_)) => {
                    debug!(
                        player_id = player_id.0,
                        room_id = self.room_id.as_str(),
                        "removing disconnected client: outbound channel closed"
                    );
                    self.scratch_disconnected.push(player_id);
                }
            }
        }

        while let Some(player_id) = self.scratch_disconnected.pop() {
            self.outbound.remove(&player_id);
            if let Some(left) = self.sim.leave(player_id) {
                self.broadcast_all(left);
            }
        }
    }

    fn broadcast_all(&self, payload: Bytes) {
        for player_id in self.sim.player_ids() {
            if let Some(tx) = self.outbound.get(&player_id) {
                let _ = tx.try_send(payload.clone());
            }
        }
    }

    fn broadcast_except(&self, payload: Bytes, skip_player_id: PlayerId) {
        for player_id in self.sim.player_ids() {
            if player_id == skip_player_id {
                continue;
            }
            if let Some(tx) = self.outbound.get(&player_id) {
                let _ = tx.try_send(payload.clone());
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use std::time::Instant;

    use bytes::Bytes;
    use tokio::sync::mpsc;

    use super::{PlayerId, RoomConfig, RoomHandle, RoomId};
    use game_sim::GameMap;

    fn simple_map() -> GameMap {
        GameMap {
            rows: 1,
            cols: 1,
            tiles: vec![0],
            spawns: vec![(0, 0)],
            items: Vec::new(),
            name: "test".to_string(),
        }
    }

    fn cfg(name: &str, max_players: usize) -> RoomConfig {
        RoomConfig {
            name: name.to_string(),
            max_players,
            tick_rate: crate::constants::TICK_RATE_HZ,
        }
    }

    #[tokio::test]
    async fn join_is_idempotent_and_leave_removes_player() {
        let room = RoomHandle::new(
            RoomId::from("room-test"),
            simple_map(),
            cfg("room-test", 8),
            Instant::now(),
        );
        let (tx, _rx) = mpsc::channel::<Bytes>(4);

        let first = room
            .join(PlayerId(10), "alice".to_string(), tx.clone())
            .await;
        assert!(first.is_ok());
        assert!(room.contains_player(PlayerId(10)).await);

        let second = room.join(PlayerId(10), "alice".to_string(), tx).await;
        assert!(second.is_ok());
        assert!(room.contains_player(PlayerId(10)).await);

        room.leave(PlayerId(10));
        tokio::task::yield_now().await;
        assert!(!room.contains_player(PlayerId(10)).await);
    }

    #[tokio::test]
    async fn rename_reaches_the_other_players() {
        let room = RoomHandle::new(
            RoomId::from("rename"),
            simple_map(),
            cfg("rename", 8),
            Instant::now(),
        );
        let (tx, _rx) = mpsc::channel::<Bytes>(64);
        let (other_tx, mut other_rx) = mpsc::channel::<Bytes>(64);
        assert!(room.join(PlayerId(1), "old".to_string(), tx).await.is_ok());
        assert!(room
            .join(PlayerId(2), "other".to_string(), other_tx)
            .await
            .is_ok());
        room.rename(PlayerId(1), "Evgenii".to_string()).await;
        let seen = tokio::time::timeout(std::time::Duration::from_secs(2), async {
            while let Some(payload) = other_rx.recv().await {
                if String::from_utf8_lossy(&payload).contains("\"name\":\"Evgenii\"") {
                    return true;
                }
            }
            false
        });
        assert_eq!(seen.await, Ok(true));
    }

    #[tokio::test]
    async fn slow_client_stays_in_the_room_when_its_queue_is_full() {
        let room = RoomHandle::new(
            RoomId::from("slow"),
            simple_map(),
            cfg("slow", 8),
            Instant::now(),
        );
        let (tx, _rx) = mpsc::channel::<Bytes>(1);
        assert!(room.join(PlayerId(1), "slow".to_string(), tx).await.is_ok());
        tokio::time::sleep(std::time::Duration::from_millis(150)).await;
        assert!(room.contains_player(PlayerId(1)).await);
    }
}
