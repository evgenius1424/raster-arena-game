use crate::constants::WEAPON_COUNT;

const STRENGTH: [u8; WEAPON_COUNT] = [0, 1, 3, 2, 6, 7, 4, 5, 8];

// A controller policy, not an automatic mutation of the player's inventory.
pub fn auto_switch(
    previous: Option<u16>,
    usable: u16,
    current: usize,
    fire: bool,
    mode: &str,
) -> Option<usize> {
    if current >= WEAPON_COUNT {
        return None;
    }
    let has_current = usable & (1 << current) != 0;
    if let Some(previous) = previous {
        if let Some(picked) = strongest(usable & !previous) {
            if picked != current
                && (mode == "always"
                    || (mode == "better" && (!has_current || STRENGTH[picked] > STRENGTH[current])))
            {
                return Some(picked);
            }
        }
        if previous & (1 << current) != 0 && !has_current {
            return strongest(usable);
        }
    }
    if fire && !has_current {
        return strongest(usable);
    }
    None
}

fn strongest(mask: u16) -> Option<usize> {
    (0..WEAPON_COUNT)
        .filter(|id| mask & (1 << id) != 0)
        .max_by_key(|&id| STRENGTH[id])
}
