use crate::constants::*;
use crate::types::{ClientMsg, DecodeError, MatchCmd};

pub fn decode_client_message(bytes: &[u8]) -> Result<ClientMsg, DecodeError> {
    let first = *bytes.first().ok_or(DecodeError::Empty)?;
    match first {
        MSG_HELLO => decode_hello(bytes),
        MSG_JOIN_ROOM => decode_join_room(bytes),
        MSG_INPUT => decode_input(bytes),
        MSG_PING => decode_ping(bytes),
        MSG_MATCH_CMD => decode_match_cmd(bytes),
        _ => Err(DecodeError::UnknownType(first)),
    }
}

fn decode_match_cmd(bytes: &[u8]) -> Result<ClientMsg, DecodeError> {
    let action = *bytes.get(1).ok_or(DecodeError::OutOfBounds)?;
    let cmd = match action {
        MATCH_CMD_READY => MatchCmd::Ready(*bytes.get(2).ok_or(DecodeError::OutOfBounds)? != 0),
        MATCH_CMD_RECIPE => {
            let mode_len = *bytes.get(2).ok_or(DecodeError::OutOfBounds)? as usize;
            if mode_len > MAX_MODE_LEN || bytes.len() < 3 + mode_len + 8 {
                return Err(DecodeError::OutOfBounds);
            }
            let mode = read_string(bytes, 3, mode_len)?;
            let offset = 3 + mode_len;
            MatchCmd::Recipe {
                mode,
                time_limit_s: read_u32(bytes, offset)?,
                frag_limit: read_u32(bytes, offset + 4)?,
            }
        }
        _ => return Err(DecodeError::UnknownType(action)),
    };
    Ok(ClientMsg::MatchCmd(cmd))
}

fn decode_hello(bytes: &[u8]) -> Result<ClientMsg, DecodeError> {
    if bytes.len() < 2 {
        return Err(DecodeError::OutOfBounds);
    }
    let name_len = bytes[1] as usize;
    if name_len > MAX_USERNAME_LEN || bytes.len() < 2 + name_len {
        return Err(DecodeError::OutOfBounds);
    }
    let username = read_string(bytes, 2, name_len)?;
    let choice = |offset: usize| bytes.get(offset).copied().filter(|v| *v != OUTFIT_AUTO);
    Ok(ClientMsg::Hello {
        username,
        look: choice(2 + name_len),
        color: choice(3 + name_len),
    })
}

fn decode_join_room(bytes: &[u8]) -> Result<ClientMsg, DecodeError> {
    if bytes.len() < 3 {
        return Err(DecodeError::OutOfBounds);
    }
    let room_len = bytes[1] as usize;
    let map_len = bytes[2] as usize;
    let mut offset = 3;
    if bytes.len() < offset + room_len + map_len {
        return Err(DecodeError::OutOfBounds);
    }
    let room_id = if room_len > 0 {
        let room = read_string(bytes, offset, room_len)?;
        offset += room_len;
        Some(room)
    } else {
        None
    };
    let map = if map_len > 0 {
        Some(read_string(bytes, offset, map_len)?)
    } else {
        None
    };
    Ok(ClientMsg::JoinRoom { room_id, map })
}

fn decode_input(bytes: &[u8]) -> Result<ClientMsg, DecodeError> {
    if bytes.len() < 16 {
        return Err(DecodeError::OutOfBounds);
    }
    let seq = read_u64(bytes, 1)?;
    let aim_angle = read_f32(bytes, 9)?;
    let flags = bytes[13];
    let weapon_switch = bytes[14] as i8 as i32;
    let weapon_scroll = bytes[15] as i8 as i32;
    Ok(ClientMsg::Input {
        seq,
        key_up: flags & 0x01 != 0,
        key_down: flags & 0x02 != 0,
        key_left: flags & 0x04 != 0,
        key_right: flags & 0x08 != 0,
        mouse_down: flags & 0x10 != 0,
        weapon_switch,
        weapon_scroll,
        aim_angle,
        facing_left: flags & 0x20 != 0,
    })
}

fn decode_ping(bytes: &[u8]) -> Result<ClientMsg, DecodeError> {
    if bytes.len() < 9 {
        return Err(DecodeError::OutOfBounds);
    }
    Ok(ClientMsg::Ping {
        client_time_ms: read_u64(bytes, 1)?,
    })
}

fn read_u32(bytes: &[u8], offset: usize) -> Result<u32, DecodeError> {
    let slice = bytes
        .get(offset..offset + 4)
        .ok_or(DecodeError::OutOfBounds)?;
    Ok(u32::from_le_bytes([slice[0], slice[1], slice[2], slice[3]]))
}

fn read_u64(bytes: &[u8], offset: usize) -> Result<u64, DecodeError> {
    if bytes.len() < offset + 8 {
        return Err(DecodeError::OutOfBounds);
    }
    let mut raw = [0_u8; 8];
    raw.copy_from_slice(&bytes[offset..offset + 8]);
    Ok(u64::from_le_bytes(raw))
}

fn read_f32(bytes: &[u8], offset: usize) -> Result<f32, DecodeError> {
    if bytes.len() < offset + 4 {
        return Err(DecodeError::OutOfBounds);
    }
    let mut raw = [0_u8; 4];
    raw.copy_from_slice(&bytes[offset..offset + 4]);
    Ok(f32::from_le_bytes(raw))
}

fn read_string(bytes: &[u8], offset: usize, len: usize) -> Result<String, DecodeError> {
    if bytes.len() < offset + len {
        return Err(DecodeError::OutOfBounds);
    }
    String::from_utf8(bytes[offset..offset + len].to_vec()).map_err(|_| DecodeError::InvalidUtf8)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::encode::{encode_hello, encode_input, encode_join_room};

    #[test]
    fn hello_roundtrip() {
        let outfits = [
            (None, None),
            (Some(3), None),
            (None, Some(0)),
            (Some(7), Some(5)),
        ];
        for sent in outfits {
            let encoded = encode_hello("TestUser", sent.0, sent.1);
            match decode_client_message(&encoded).unwrap() {
                ClientMsg::Hello {
                    username,
                    look,
                    color,
                } => {
                    assert_eq!(username, "TestUser");
                    assert_eq!((look, color), sent);
                }
                _ => panic!("expected Hello"),
            }
        }
    }

    #[test]
    fn hello_from_an_older_client_leaves_the_outfit_automatic() {
        let mut encoded = encode_hello("TestUser", Some(1), Some(2));
        encoded.truncate(encoded.len() - 2);
        assert!(matches!(
            decode_client_message(&encoded),
            Ok(ClientMsg::Hello {
                look: None,
                color: None,
                ..
            })
        ));
    }

    #[test]
    fn hello_cuts_long_names_between_characters() {
        let fits = "Евгений Константинопольс";
        let long = format!("a{}", "語".repeat(40));
        let cut = format!("a{}", "語".repeat(31));
        for (sent, expected) in [(fits, fits), (&long, &cut)] {
            match decode_client_message(&encode_hello(sent, None, None)).unwrap() {
                ClientMsg::Hello { username, .. } => assert_eq!(username, expected),
                _ => panic!("expected Hello"),
            }
        }
    }

    #[test]
    fn join_room_roundtrip() {
        let encoded = encode_join_room("room-1", "crucible");
        let decoded = decode_client_message(&encoded).unwrap();
        match decoded {
            ClientMsg::JoinRoom { room_id, map } => {
                assert_eq!(room_id, Some("room-1".to_string()));
                assert_eq!(map, Some("crucible".to_string()));
            }
            _ => panic!("expected JoinRoom"),
        }
    }

    #[test]
    fn input_roundtrip() {
        let encoded = encode_input(42, 1.25, true, false, true, false, true, true, 3, -1);
        let decoded = decode_client_message(&encoded).unwrap();
        match decoded {
            ClientMsg::Input {
                seq,
                key_up,
                key_down,
                key_left,
                key_right,
                mouse_down,
                weapon_switch,
                weapon_scroll,
                aim_angle,
                facing_left,
            } => {
                assert_eq!(seq, 42);
                assert!(key_up);
                assert!(!key_down);
                assert!(key_left);
                assert!(!key_right);
                assert!(mouse_down);
                assert_eq!(weapon_switch, 3);
                assert_eq!(weapon_scroll, -1);
                assert!((aim_angle - 1.25).abs() < f32::EPSILON);
                assert!(facing_left);
            }
            _ => panic!("expected Input"),
        }
    }
}
