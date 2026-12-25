use std::cmp::Ordering;

use crate::constants::PROTOCOL_VERSION;

pub fn version_mismatch(joining: u8) -> Option<&'static str> {
    match joining.cmp(&PROTOCOL_VERSION) {
        Ordering::Less => {
            Some("this match runs a newer version, so reload the page or update the app")
        }
        Ordering::Equal => None,
        Ordering::Greater => {
            Some("this match runs an older version, so its host has to update first")
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_older_side_is_told_to_update() {
        assert_eq!(version_mismatch(PROTOCOL_VERSION), None);
        assert!(version_mismatch(PROTOCOL_VERSION - 1).is_some_and(|text| text.contains("newer")));
        assert!(version_mismatch(PROTOCOL_VERSION + 1).is_some_and(|text| text.contains("older")));
    }
}
