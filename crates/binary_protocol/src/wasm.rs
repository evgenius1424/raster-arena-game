#![cfg(feature = "wasm")]

use js_sys::{Object, Reflect};
use wasm_bindgen::prelude::*;

use crate::constants::{
    MSG_JOIN_REJECTED, MSG_PONG, MSG_ROOM_STATE, MSG_WELCOME, PROTOCOL_VERSION,
};
use crate::encode::{encode_hello, encode_join_room, encode_match_cmd, encode_ping};

#[wasm_bindgen]
pub fn wasm_encode_hello(username: &str, look: Option<u8>, color: Option<u8>) -> Vec<u8> {
    encode_hello(username, look, color)
}

#[wasm_bindgen]
pub fn wasm_encode_join_room(room_id: &str, map: &str) -> Vec<u8> {
    encode_join_room(room_id, map)
}

#[wasm_bindgen]
pub fn wasm_protocol_version() -> u8 {
    PROTOCOL_VERSION
}

#[wasm_bindgen]
pub fn wasm_encode_ping(client_time_ms: u64) -> Vec<u8> {
    encode_ping(client_time_ms)
}

#[wasm_bindgen]
pub fn wasm_encode_ready(ready: bool) -> Vec<u8> {
    encode_match_cmd(&crate::MatchCmd::Ready(ready))
}

#[wasm_bindgen]
pub fn wasm_encode_recipe(mode: &str, time_limit_s: u32, frag_limit: u32) -> Vec<u8> {
    encode_match_cmd(&crate::MatchCmd::Recipe {
        mode: mode.to_owned(),
        time_limit_s,
        frag_limit,
    })
}

#[wasm_bindgen]
pub fn wasm_is_sim_message(kind: u8) -> bool {
    matches!(kind, crate::MSG_KEYFRAME | crate::MSG_TURNS)
}

#[wasm_bindgen]
pub fn wasm_decode_server_message(bytes: &[u8]) -> JsValue {
    decode(bytes).map_or(JsValue::NULL, JsValue::from)
}

fn decode(bytes: &[u8]) -> Option<Object> {
    let (kind, body) = bytes.split_first()?;
    let message = Object::new();
    match *kind {
        MSG_WELCOME => {
            set(&message, "type", "welcome");
            set(&message, "player_id", read_u64(body)? as f64);
        }
        MSG_PONG => {
            set(&message, "type", "pong");
            set(&message, "client_time_ms", read_u64(body)? as f64);
        }
        MSG_ROOM_STATE => {
            let (tick_rate, rest) = body.split_first_chunk()?;
            let (map_hash, map) = rest.split_first_chunk()?;
            set(&message, "type", "room_state");
            set(&message, "tick_rate", u16::from_le_bytes(*tick_rate));
            set(&message, "map_hash", u32::from_le_bytes(*map_hash));
            set(&message, "map", String::from_utf8_lossy(map).as_ref());
        }
        MSG_JOIN_REJECTED => {
            let reason = body.get(1..)?;
            set(&message, "type", "join_rejected");
            set(&message, "reason", String::from_utf8_lossy(reason).as_ref());
        }
        _ => return None,
    }
    Some(message)
}

fn set(object: &Object, key: &str, value: impl Into<JsValue>) {
    let _ = Reflect::set(object, &JsValue::from_str(key), &value.into());
}

fn read_u64(bytes: &[u8]) -> Option<u64> {
    bytes.first_chunk().map(|raw| u64::from_le_bytes(*raw))
}
