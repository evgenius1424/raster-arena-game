use crate::constants::*;
use crate::types::MatchCmd;

pub fn encode_hello(username: &str, look: Option<u8>, color: Option<u8>) -> Vec<u8> {
    let username = clip(username, MAX_USERNAME_LEN);
    let mut out = Vec::with_capacity(4 + username.len());
    out.push(MSG_HELLO);
    out.push(username.len() as u8);
    out.extend_from_slice(username.as_bytes());
    out.push(look.unwrap_or(OUTFIT_AUTO));
    out.push(color.unwrap_or(OUTFIT_AUTO));
    out
}

pub fn encode_join_room(room_id: &str, map: &str) -> Vec<u8> {
    let room_bytes = room_id.as_bytes();
    let map_bytes = map.as_bytes();
    let room_len = room_bytes.len().min(255);
    let map_len = map_bytes.len().min(255);
    let mut out = Vec::with_capacity(4 + room_len + map_len);
    out.push(MSG_JOIN_ROOM);
    out.push(room_len as u8);
    out.push(map_len as u8);
    out.extend_from_slice(&room_bytes[..room_len]);
    out.extend_from_slice(&map_bytes[..map_len]);
    out.push(PROTOCOL_VERSION);
    out
}

pub fn encode_ping(client_time_ms: u64) -> Vec<u8> {
    let mut out = Vec::with_capacity(9);
    out.push(MSG_PING);
    out.extend_from_slice(&client_time_ms.to_le_bytes());
    out
}

pub fn encode_match_cmd(cmd: &MatchCmd) -> Vec<u8> {
    let mut out = vec![MSG_MATCH_CMD];
    match cmd {
        MatchCmd::Ready(ready) => {
            out.push(MATCH_CMD_READY);
            out.push(*ready as u8);
        }
        MatchCmd::Recipe {
            mode,
            time_limit_s,
            frag_limit,
        } => {
            let mode = clip(mode, MAX_MODE_LEN).as_bytes();
            out.push(MATCH_CMD_RECIPE);
            out.push(mode.len() as u8);
            out.extend_from_slice(mode);
            out.extend_from_slice(&time_limit_s.to_le_bytes());
            out.extend_from_slice(&frag_limit.to_le_bytes());
        }
    }
    out
}

pub fn encode_welcome(player_id: u64) -> Vec<u8> {
    let mut out = Vec::with_capacity(9);
    out.push(MSG_WELCOME);
    out.extend_from_slice(&player_id.to_le_bytes());
    out
}

pub fn encode_pong(client_time_ms: u64) -> Vec<u8> {
    let mut out = Vec::with_capacity(9);
    out.push(MSG_PONG);
    out.extend_from_slice(&client_time_ms.to_le_bytes());
    out
}

pub fn encode_join_rejected(reason: &str) -> Vec<u8> {
    let reason = clip(reason, 255);
    let mut out = Vec::with_capacity(2 + reason.len());
    out.push(MSG_JOIN_REJECTED);
    out.push(reason.len() as u8);
    out.extend_from_slice(reason.as_bytes());
    out
}

pub fn encode_room_state(map_name: &str, tick_rate: u16, map_hash: u32) -> Vec<u8> {
    let mut out = Vec::with_capacity(7 + map_name.len());
    out.push(MSG_ROOM_STATE);
    out.extend_from_slice(&tick_rate.to_le_bytes());
    out.extend_from_slice(&map_hash.to_le_bytes());
    out.extend_from_slice(map_name.as_bytes());
    out
}

pub fn encode_keyframe(state: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(1 + state.len());
    out.push(MSG_KEYFRAME);
    out.extend_from_slice(state);
    out
}

fn clip(text: &str, max_bytes: usize) -> &str {
    let mut len = text.len().min(max_bytes);
    while !text.is_char_boundary(len) {
        len -= 1;
    }
    &text[..len]
}
