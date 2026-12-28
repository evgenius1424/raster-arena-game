use std::fs;
use std::path::{Path, PathBuf};

use crate::game::WeaponId;
use physics_core::constants::{BFG_INITIAL_DELAY, PLAYER_HALF_H, TILE_H, TILE_W, WEAPON_RESPAWN};
use physics_core::tilemap::{FlatTileMap, Tile, TileMap};
use rand::{Rng, RngExt};
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum ItemKind {
    Health5,
    Health25,
    Health50,
    Health100,
    Armor50,
    Armor100,
    Boost,
    WeaponMachine,
    WeaponShotgun,
    WeaponGrenade,
    WeaponRocket,
    WeaponRail,
    WeaponPlasma,
    WeaponShaft,
    WeaponBfg,
}

#[derive(Clone, Copy, Serialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum ItemEffect {
    Health {
        amount: i32,
        max: i32,
    },
    Armor {
        amount: i32,
        max: i32,
    },
    Boost,
    Weapon {
        #[serde(rename = "weaponId")]
        weapon_id: u8,
    },
}

impl ItemKind {
    pub fn from_char(ch: char) -> Option<Self> {
        match ch {
            'H' => Some(Self::Health100),
            'h' => Some(Self::Health25),
            '5' => Some(Self::Health5),
            '6' => Some(Self::Health50),
            'A' => Some(Self::Armor100),
            'a' => Some(Self::Armor50),
            'Q' => Some(Self::Boost),
            'M' => Some(Self::WeaponMachine),
            'T' => Some(Self::WeaponShotgun),
            '3' => Some(Self::WeaponGrenade),
            '4' => Some(Self::WeaponRocket),
            'L' => Some(Self::WeaponRail),
            'P' => Some(Self::WeaponPlasma),
            'S' => Some(Self::WeaponShaft),
            'B' => Some(Self::WeaponBfg),
            _ => None,
        }
    }

    pub fn weapon_id(self) -> Option<WeaponId> {
        Some(match self {
            Self::WeaponMachine => WeaponId::Machine,
            Self::WeaponShotgun => WeaponId::Shotgun,
            Self::WeaponGrenade => WeaponId::Grenade,
            Self::WeaponRocket => WeaponId::Rocket,
            Self::WeaponRail => WeaponId::Rail,
            Self::WeaponPlasma => WeaponId::Plasma,
            Self::WeaponShaft => WeaponId::Shaft,
            Self::WeaponBfg => WeaponId::Bfg,
            _ => return None,
        })
    }

    pub fn effect(self) -> ItemEffect {
        use physics_core::constants::{MAX_ARMOR, MAX_HEALTH, MEGA_HEALTH};
        match self {
            Self::Health5 => ItemEffect::Health {
                amount: 5,
                max: MAX_HEALTH,
            },
            Self::Health25 => ItemEffect::Health {
                amount: 25,
                max: MAX_HEALTH,
            },
            Self::Health50 => ItemEffect::Health {
                amount: 50,
                max: MAX_HEALTH,
            },
            Self::Health100 => ItemEffect::Health {
                amount: 100,
                max: MEGA_HEALTH,
            },
            Self::Armor50 => ItemEffect::Armor {
                amount: 50,
                max: MAX_ARMOR,
            },
            Self::Armor100 => ItemEffect::Armor {
                amount: 100,
                max: MAX_ARMOR,
            },
            Self::Boost => ItemEffect::Boost,
            kind => ItemEffect::Weapon {
                weapon_id: kind.weapon_id().expect("weapon item") as u8,
            },
        }
    }

    pub fn respawn_time(self) -> i32 {
        match self {
            Self::Health5 | Self::Health25 => 300,
            Self::Health50 | Self::Armor50 => 600,
            Self::Health100 | Self::Armor100 => 900,
            Self::Boost => 1200,
            kind => WEAPON_RESPAWN[kind.weapon_id().expect("weapon item") as usize],
        }
    }
}

#[derive(Clone)]
pub struct GameMap {
    pub rows: i32,
    pub cols: i32,
    tiles: FlatTileMap,
    pub spawns: Vec<(i32, i32)>,
    pub items: Vec<MapItem>,
    pub name: String,
    pub fingerprint: u32,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct MapItem {
    pub kind: ItemKind,
    pub row: i32,
    pub col: i32,
    pub active: bool,
    pub respawn_timer: i32,
}

impl MapItem {
    pub fn reset(&mut self) {
        self.respawn_timer = if self.kind == ItemKind::WeaponBfg {
            BFG_INITIAL_DELAY
        } else {
            0
        };
        self.active = self.respawn_timer == 0;
    }
}

impl GameMap {
    pub fn load(map_dir: &Path, map_name: &str) -> std::io::Result<Self> {
        let mut path = PathBuf::from(map_dir);
        path.push(format!("{map_name}.txt"));
        let content = fs::read_to_string(&path)?;
        Ok(parse_map(&content, map_name))
    }

    pub fn parse(map_text: &str, map_name: &str) -> Self {
        parse_map(map_text, map_name)
    }

    pub fn pick_spawn<R: Rng + ?Sized>(
        &self,
        others: &[(f32, f32)],
        rng: &mut R,
    ) -> Option<(f32, f32)> {
        let mut ranked: Vec<(f32, (f32, f32))> = self
            .spawns
            .iter()
            .map(|&(row, col)| {
                let x = col as f32 * TILE_W + TILE_W / 2.0;
                let y = (row + 1) as f32 * TILE_H - PLAYER_HALF_H;
                let nearest = others
                    .iter()
                    .map(|(ox, oy)| physics_core::trig::hypot(ox - x, oy - y))
                    .fold(f32::MAX, f32::min);
                (nearest, (x, y))
            })
            .collect();
        ranked.sort_by(|a, b| b.0.total_cmp(&a.0));
        let choices = if others.is_empty() {
            ranked.len()
        } else {
            ranked.len().div_ceil(2)
        };
        (choices > 0).then(|| ranked[pick_below(choices as u32, rng) as usize].1)
    }

    pub fn take_items(&mut self) -> Vec<MapItem> {
        std::mem::take(&mut self.items)
    }
}

impl TileMap for GameMap {
    fn rows(&self) -> i32 {
        self.rows
    }

    fn cols(&self) -> i32 {
        self.cols
    }

    fn tile_in_bounds(&self, col: i32, row: i32) -> Tile {
        self.tiles.tile_in_bounds(col, row)
    }
}

fn parse_map(map_text: &str, map_name: &str) -> GameMap {
    let rows_vec: Vec<&str> = map_text.trim_end_matches(['\r', '\n']).lines().collect();
    let tiles = FlatTileMap::from_text(map_text);
    let mut spawns = Vec::new();
    let mut items = Vec::new();

    for (row_idx, line) in rows_vec.iter().enumerate() {
        let row = row_idx as i32;
        for (col_idx, ch) in line.chars().enumerate() {
            let col = col_idx as i32;
            if ch == 'R' {
                spawns.push((row, col));
            }

            if let Some(kind) = ItemKind::from_char(ch) {
                let mut item = MapItem {
                    kind,
                    row,
                    col,
                    active: true,
                    respawn_timer: 0,
                };
                item.reset();
                items.push(item);
            }
        }
    }

    GameMap {
        rows: tiles.rows(),
        cols: tiles.cols(),
        tiles,
        spawns,
        items,
        name: map_name.to_string(),
        fingerprint: map_fingerprint(map_text),
    }
}

/// The exact map revision, independent of platform line endings and a final newline.
pub fn map_fingerprint(text: &str) -> u32 {
    text.trim_end_matches(['\r', '\n'])
        .lines()
        .flat_map(|line| line.bytes().chain([b'\n']))
        .fold(0x811c_9dc5, |hash, byte| {
            (hash ^ u32::from(byte)).wrapping_mul(0x0100_0193)
        })
}

// Own code, because a new `rand` may pick other spawns from the same seed. That would break
// shared frag links and matches between two versions of the game.
fn pick_below<R: Rng + ?Sized>(count: u32, rng: &mut R) -> u32 {
    let limit = (count << count.leading_zeros()) - 1;
    loop {
        let wide = rng.random::<u32>() as u64 * count as u64;
        if wide as u32 <= limit {
            return (wide >> 32) as u32;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{parse_map, pick_below};
    use physics_core::tilemap::TileMap;
    use rand::SeedableRng;
    use rand_chacha::ChaCha8Rng;

    const STOCK_MAPS: [&str; 6] = [
        include_str!("../../../apps/client/public/maps/crucible.txt"),
        include_str!("../../../apps/client/public/maps/spire.txt"),
        include_str!("../../../apps/client/public/maps/bornagain.txt"),
        include_str!("../../../apps/client/public/maps/facecontrol.txt"),
        include_str!("../../../apps/client/public/maps/overlook.txt"),
        include_str!("../../../apps/client/public/maps/caldera.txt"),
    ];

    #[test]
    fn a_seed_always_picks_the_same_spawn() {
        let picks = (0..12).map(|seed| pick_below(12, &mut ChaCha8Rng::seed_from_u64(seed)));
        assert!(picks.eq([8, 6, 2, 1, 8, 2, 3, 1, 3, 6, 4, 4]));
    }

    #[test]
    fn stock_map_spawns_stand_on_solid_ground_with_headroom() {
        for text in STOCK_MAPS {
            let map = parse_map(text, "test");
            assert!(map.spawns.len() >= 8);
            for &(row, col) in &map.spawns {
                assert!(map.is_solid(col, row + 1), "no floor under {row},{col}");
                for above in 0..3 {
                    assert!(!map.is_solid(col, row - above), "no room at {row},{col}");
                }
            }
        }
    }

    #[test]
    fn stock_maps_have_each_pickup_and_delayed_power_weapon() {
        for text in STOCK_MAPS {
            let map = parse_map(text, "test");
            for weapon in 1..9 {
                let matching: Vec<_> = map
                    .items
                    .iter()
                    .filter(|item| item.kind.weapon_id().map(|w| w as usize) == Some(weapon))
                    .collect();
                assert_eq!(matching.len(), 1);
                assert_eq!(matching[0].active, weapon != 8);
            }
        }
    }

    #[test]
    fn stock_map_items_float_at_chest_height() {
        for text in STOCK_MAPS {
            let map = parse_map(text, "test");
            for item in &map.items {
                let (row, col) = (item.row, item.col);
                assert!(!map.is_solid(col, row + 1), "out of reach at {row},{col}");
            }
        }
    }

    #[test]
    fn letters_outside_ascii_fill_one_open_tile_each() {
        let map = parse_map("0000\n0語R0\n0000\n", "test");
        assert_eq!((map.rows, map.cols), (3, 4));
        assert_eq!(map.spawns, vec![(1, 2)]);
        assert!(!map.is_solid(1, 1) && map.is_solid(3, 2));
    }

    #[test]
    fn parse_map_ignores_trailing_newline() {
        let map = parse_map("R0\n00\n", "test");
        assert_eq!(map.rows, 2);
        assert_eq!(map.cols, 2);
        assert!(map.is_solid(1, 0));
        assert!(map.is_solid(0, 1));
        assert_eq!(map.spawns, vec![(0, 0)]);
    }
}
