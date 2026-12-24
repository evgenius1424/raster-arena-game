pub const PROTOCOL_VERSION: u8 = 4;

pub const MSG_HELLO: u8 = 0x01;
pub const MSG_JOIN_ROOM: u8 = 0x02;
pub const MSG_PING: u8 = 0x04;
pub const MSG_MATCH_CMD: u8 = 0x05;
pub const MSG_INPUTS: u8 = 0x06;
pub const MATCH_CMD_READY: u8 = 0x01;
pub const MATCH_CMD_RECIPE: u8 = 0x02;
pub const MSG_WELCOME: u8 = 0x81;
pub const MSG_JOIN_REJECTED: u8 = 0x87;
pub const MSG_PONG: u8 = 0x88;
pub const MSG_ROOM_STATE: u8 = 0x89;
pub const MSG_KEYFRAME: u8 = 0x8b;
pub const MSG_TURNS: u8 = 0x8c;

pub const MAX_MODE_LEN: usize = 16;
pub const MAX_USERNAME_LEN: usize = 96;
pub const OUTFIT_AUTO: u8 = 0xff;
