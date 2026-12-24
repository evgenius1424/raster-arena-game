use crate::constants::*;
use crate::turns::decode_inputs;
use crate::types::{ClientMsg, DecodeError, MatchCmd};

pub fn decode_client_message(bytes: &[u8]) -> Result<ClientMsg, DecodeError> {
    let first = *bytes.first().ok_or(DecodeError::Empty)?;
    match first {
        MSG_HELLO => decode_hello(bytes),
        MSG_JOIN_ROOM => decode_join_room(bytes),
        MSG_INPUTS => decode_inputs(bytes).map(ClientMsg::Inputs),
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
        let map = read_string(bytes, offset, map_len)?;
        offset += map_len;
        Some(map)
    } else {
        None
    };
    Ok(ClientMsg::JoinRoom {
        room_id,
        map,
        version: bytes.get(offset).copied().unwrap_or(0),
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

fn read_string(bytes: &[u8], offset: usize, len: usize) -> Result<String, DecodeError> {
    if bytes.len() < offset + len {
        return Err(DecodeError::OutOfBounds);
    }
    String::from_utf8(bytes[offset..offset + len].to_vec()).map_err(|_| DecodeError::InvalidUtf8)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::encode::{encode_hello, encode_join_room};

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
            ClientMsg::JoinRoom {
                room_id,
                map,
                version,
            } => {
                assert_eq!(version, PROTOCOL_VERSION);
                assert_eq!(room_id, Some("room-1".to_string()));
                assert_eq!(map, Some("crucible".to_string()));
            }
            _ => panic!("expected JoinRoom"),
        }
    }
}
