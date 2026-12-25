#![forbid(unsafe_code)]
#![deny(rust_2018_idioms)]

pub mod constants;
pub mod decode;
pub mod encode;
pub mod turns;
pub mod types;
pub mod version;

#[cfg(feature = "wasm")]
pub mod wasm;

pub use constants::*;
pub use decode::decode_client_message;
pub use encode::{
    encode_hello, encode_join_rejected, encode_join_room, encode_keyframe, encode_match_cmd,
    encode_ping, encode_pong, encode_room_state, encode_welcome,
};
pub use turns::{decode_inputs, decode_turns, encode_inputs, encode_turns};
pub use types::{
    aim_from_steps, aim_to_steps, ClientMsg, Command, DecodeError, InputPacket, MatchCmd,
    PlayerInput, Turn, TurnPacket,
};
pub use version::version_mismatch;
