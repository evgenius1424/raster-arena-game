pub use game_sim::constants::TICK_RATE_HZ;

pub const DEFAULT_PORT: &str = "3001";
pub const DEFAULT_ROOM_ID: &str = "room-1";
pub const DEFAULT_MAP_NAME: &str = "crucible";
pub const DEFAULT_MAP_DIR: &str = "apps/client/public/maps";

pub const CONTROL_QUEUE_PACKETS: usize = 64;
pub const GAME_QUEUE_PACKETS: usize = 8;
pub const MAX_UNSENT_BYTES: usize = 4096;
pub const MAX_MESSAGE_BYTES: usize = 1024;
pub const MAX_MESSAGES_PER_SECOND: u32 = 200;
pub const MAX_OFFER_BYTES: usize = 16 * 1024;
pub const MAX_OFFER_CANDIDATES: usize = 50;
pub const ROOM_COMMAND_CAPACITY: usize = 1024;
