use std::collections::HashMap;
use std::fmt;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;

use tokio::sync::{Mutex, RwLock};
use uuid::Uuid;

use crate::room::{Links, PlayerCard, PlayerId, RoomConfig, RoomHandle, RoomId};
use game_sim::{GameMap, JoinError};

pub const ROOM_MAX_PLAYERS_HARD_CAP: usize = 8;

#[derive(Default)]
pub struct RoomMetrics {
    pub rooms_created_total: AtomicU64,
    pub players_joined_total: AtomicU64,
    pub players_left_total: AtomicU64,
}

pub struct RoomManager {
    rooms: RwLock<HashMap<RoomId, Arc<RoomHandle>>>,
    names: RwLock<HashMap<String, RoomId>>,
    player_rooms: Mutex<HashMap<PlayerId, RoomId>>,
    pub metrics: RoomMetrics,
    max_rooms: usize,
    pub max_players_per_room: usize,
}

#[derive(Debug, Clone, Eq, PartialEq)]
pub enum RoomCreateError {
    InvalidMaxPlayers(String),
    Other(String),
}

impl fmt::Display for RoomCreateError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidMaxPlayers(msg) => write!(f, "{msg}"),
            Self::Other(msg) => write!(f, "{msg}"),
        }
    }
}

impl RoomManager {
    pub fn new(max_rooms: usize, max_players_per_room: usize) -> Self {
        let effective_max_players = max_players_per_room.min(ROOM_MAX_PLAYERS_HARD_CAP);
        Self {
            rooms: RwLock::new(HashMap::new()),
            names: RwLock::new(HashMap::new()),
            player_rooms: Mutex::new(HashMap::new()),
            metrics: RoomMetrics::default(),
            max_rooms,
            max_players_per_room: effective_max_players,
        }
    }

    pub async fn get_or_create_room(
        &self,
        config: RoomConfig,
        map: GameMap,
    ) -> Result<Arc<RoomHandle>, RoomCreateError> {
        if config.max_players == 0 || config.max_players > self.max_players_per_room {
            return Err(RoomCreateError::InvalidMaxPlayers(format!(
                "maxPlayers must be 1..={}",
                self.max_players_per_room
            )));
        }

        let mut rooms = self.rooms.write().await;
        let mut names = self.names.write().await;
        rooms.retain(|_, room| !room.is_closed());
        names.retain(|_, room_id| rooms.contains_key(room_id));

        if let Some(room_id) = names.get(&config.name) {
            if let Some(room) = rooms.get(room_id) {
                return Ok(Arc::clone(room));
            }
            names.remove(&config.name);
        }

        if rooms.len() >= self.max_rooms {
            return Err(RoomCreateError::Other(
                "server room limit reached".to_string(),
            ));
        }

        let room_id = RoomId::from(Uuid::new_v4().simple().to_string());
        let room = RoomHandle::new(room_id.clone(), map, config.clone());
        rooms.insert(room_id.clone(), Arc::clone(&room));
        names.insert(config.name, room_id);
        self.metrics
            .rooms_created_total
            .fetch_add(1, Ordering::Relaxed);
        Ok(room)
    }

    pub async fn enter(
        &self,
        player_id: PlayerId,
        card: &PlayerCard,
        config: &RoomConfig,
        map: &GameMap,
        links: &Links,
    ) -> Result<Arc<RoomHandle>, String> {
        loop {
            let room = self
                .get_or_create_room(config.clone(), map.clone())
                .await
                .map_err(|err| err.to_string())?;
            match self
                .join_room(player_id, card.clone(), &room, links.clone())
                .await
            {
                Ok(()) => return Ok(room),
                Err(JoinError::RoomClosing) => tokio::task::yield_now().await,
                Err(err) => return Err(err.reason().to_string()),
            }
        }
    }

    pub async fn join_room(
        &self,
        player_id: PlayerId,
        card: PlayerCard,
        target_room: &Arc<RoomHandle>,
        links: Links,
    ) -> Result<(), JoinError> {
        target_room.join(player_id, card, links).await?;
        let previous = self
            .player_rooms
            .lock()
            .await
            .insert(player_id, target_room.id().clone());
        if previous.as_ref() != Some(target_room.id()) {
            if let Some(room_id) = previous {
                self.leave_room(player_id, &room_id).await;
            }
            self.metrics
                .players_joined_total
                .fetch_add(1, Ordering::Relaxed);
        }
        Ok(())
    }

    pub async fn leave_player(&self, player_id: PlayerId) {
        let room_id = self.player_rooms.lock().await.remove(&player_id);
        if let Some(room_id) = room_id {
            self.leave_room(player_id, &room_id).await;
        }
    }

    pub async fn current_players(&self) -> usize {
        self.player_rooms.lock().await.len()
    }

    async fn leave_room(&self, player_id: PlayerId, room_id: &RoomId) {
        let room = self.rooms.read().await.get(room_id).cloned();
        if let Some(room) = room {
            room.leave(player_id).await;
            self.metrics
                .players_left_total
                .fetch_add(1, Ordering::Relaxed);
        }
    }
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use bytes::Bytes;
    use tokio::sync::mpsc;

    use std::sync::atomic::Ordering;

    use super::RoomManager;
    use crate::room::{Links, PlayerCard, PlayerId, RoomConfig, RoomHandle};
    use game_sim::GameMap;

    fn map() -> GameMap {
        GameMap::parse("R", "crucible")
    }

    fn config(name: &str, max: usize) -> RoomConfig {
        RoomConfig {
            name: name.to_string(),
            max_players: max,
            tick_rate: crate::constants::TICK_RATE_HZ,
        }
    }

    fn card(username: &str) -> PlayerCard {
        PlayerCard {
            username: username.to_string(),
            look: None,
            color: None,
        }
    }

    fn links() -> (Links, [mpsc::Receiver<Bytes>; 2]) {
        let (control, control_rx) = mpsc::channel(64);
        let (game, game_rx) = mpsc::channel(64);
        (Links { control, game }, [control_rx, game_rx])
    }

    #[tokio::test]
    async fn join_until_full() {
        let manager = RoomManager::new(50, 8);
        let room = manager
            .get_or_create_room(config("beta", 1), map())
            .await
            .expect("room create");
        let (tx1, _rx1) = links();
        let (tx2, _rx2) = links();

        let first = manager.join_room(PlayerId(1), card("p1"), &room, tx1).await;
        assert!(first.is_ok());
        let second = manager.join_room(PlayerId(2), card("p2"), &room, tx2).await;
        assert!(second.is_err());
    }

    #[tokio::test]
    async fn concurrent_join_respects_capacity() {
        let manager = Arc::new(RoomManager::new(50, 8));
        let room = manager
            .get_or_create_room(config("gamma", 2), map())
            .await
            .expect("room create");

        let mut tasks = Vec::new();
        for player in 0..6_u64 {
            let manager = Arc::clone(&manager);
            let room = Arc::clone(&room);
            tasks.push(tokio::spawn(async move {
                let (tx, _rx) = links();
                manager
                    .join_room(PlayerId(player), card(&format!("p{player}")), &room, tx)
                    .await
                    .is_ok()
            }));
        }

        let mut joined = 0;
        for task in tasks {
            if task.await.unwrap_or(false) {
                joined += 1;
            }
        }
        assert_eq!(joined, 2);
    }

    #[tokio::test]
    async fn disconnect_cleanup_reuses_leave_path() {
        let manager = RoomManager::new(50, 8);
        let room = manager
            .get_or_create_room(config("epsilon", 2), map())
            .await
            .expect("room create");
        let (tx, _rx) = links();
        let joined = manager.join_room(PlayerId(9), card("p9"), &room, tx).await;
        assert!(joined.is_ok());

        manager.leave_player(PlayerId(9)).await;
        assert_eq!(manager.current_players().await, 0);
    }

    #[tokio::test]
    async fn empty_room_is_replaced_after_it_closes() {
        let manager = RoomManager::new(50, 8);
        let room = manager
            .get_or_create_room(config("zeta", 8), map())
            .await
            .expect("room create");
        let (tx, _rx) = links();
        assert!(manager
            .join_room(PlayerId(5), card("p5"), &room, tx)
            .await
            .is_ok());
        manager.leave_player(PlayerId(5)).await;
        for _ in 0..100 {
            if room.is_closed() {
                break;
            }
            tokio::time::sleep(std::time::Duration::from_millis(10)).await;
        }
        assert!(room.is_closed());

        let again = manager
            .get_or_create_room(config("zeta", 8), map())
            .await
            .expect("room recreate");
        assert_ne!(again.id(), room.id());
        let (tx, _rx) = links();
        assert!(manager
            .join_room(PlayerId(6), card("p6"), &again, tx)
            .await
            .is_ok());
        assert_eq!(manager.current_players().await, 1);
    }

    #[tokio::test]
    async fn a_join_that_meets_a_closing_room_lands_in_a_new_one() {
        let manager = RoomManager::new(50, 8);
        let closing = RoomHandle::closing_on_first_command();
        manager
            .names
            .write()
            .await
            .insert("eta".to_string(), closing.id().clone());
        manager
            .rooms
            .write()
            .await
            .insert(closing.id().clone(), Arc::clone(&closing));
        let (tx, _rx) = links();
        let room = manager
            .enter(PlayerId(1), &card("p1"), &config("eta", 8), &map(), &tx)
            .await
            .expect("a new room");
        assert_ne!(room.id(), closing.id());
        assert!(room.contains_player(PlayerId(1)).await);
    }

    #[tokio::test]
    async fn moving_between_rooms_clears_old_membership() {
        let manager = RoomManager::new(50, 8);
        let room_a = manager
            .get_or_create_room(config("a", 8), map())
            .await
            .expect("room a");
        let room_b = manager
            .get_or_create_room(config("b", 8), map())
            .await
            .expect("room b");

        let (tx, _rx) = links();

        let joined_a = manager
            .join_room(PlayerId(77), card("p77"), &room_a, tx.clone())
            .await;
        assert!(joined_a.is_ok());
        assert!(room_a.contains_player(PlayerId(77)).await);

        let joined_b = manager
            .join_room(PlayerId(77), card("p77"), &room_b, tx)
            .await;
        assert!(joined_b.is_ok());

        tokio::task::yield_now().await;
        assert!(!room_a.contains_player(PlayerId(77)).await);
        assert!(room_b.contains_player(PlayerId(77)).await);
    }

    #[tokio::test]
    async fn repeated_join_to_the_same_room_keeps_the_player_in_place() {
        let manager = RoomManager::new(50, 8);
        let room = manager
            .get_or_create_room(config("eta", 8), map())
            .await
            .expect("room create");
        let (tx, _rx) = links();
        for _ in 0..2 {
            assert!(manager
                .join_room(PlayerId(3), card("p3"), &room, tx.clone())
                .await
                .is_ok());
        }
        assert_eq!(
            manager.metrics.players_left_total.load(Ordering::Relaxed),
            0
        );
        assert_eq!(
            manager.metrics.players_joined_total.load(Ordering::Relaxed),
            1
        );
        assert!(room.contains_player(PlayerId(3)).await);
    }

    #[tokio::test]
    async fn rejected_move_keeps_the_current_room() {
        let manager = RoomManager::new(50, 8);
        let room_a = manager
            .get_or_create_room(config("theta", 8), map())
            .await
            .expect("room a");
        let room_b = manager
            .get_or_create_room(config("iota", 1), map())
            .await
            .expect("room b");
        let (tx, _rx) = links();
        let (other_tx, _other_rx) = links();
        assert!(manager
            .join_room(PlayerId(1), card("p1"), &room_a, tx.clone())
            .await
            .is_ok());
        assert!(manager
            .join_room(PlayerId(2), card("p2"), &room_b, other_tx)
            .await
            .is_ok());
        assert!(manager
            .join_room(PlayerId(1), card("p1"), &room_b, tx)
            .await
            .is_err());
        tokio::task::yield_now().await;
        assert!(room_a.contains_player(PlayerId(1)).await);
        assert_eq!(manager.current_players().await, 2);
    }
}
