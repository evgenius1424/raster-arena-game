use game_sim::{GameMap, PlayerId, PlayerInput, Sim, SimConfig, WeaponId};
use match_rules::Recipe;

pub struct Drive {
    pub input: PlayerInput,
    pub x: f32,
    pub y: f32,
}

pub struct Recording {
    pub name: String,
    pub ids: Vec<PlayerId>,
    pub ticks: Vec<Vec<Drive>>,
    map_text: String,
}

impl Recording {
    pub fn load(path: &str) -> Self {
        let name = path
            .rsplit('/')
            .next()
            .unwrap()
            .trim_end_matches(".bin")
            .to_string();
        let map = name.split('-').next().unwrap();
        let map_text =
            std::fs::read_to_string(format!("apps/client/public/maps/{map}.txt")).unwrap();
        let bytes = std::fs::read(path).unwrap();
        let word = |at: usize| u32::from_le_bytes(bytes[at..at + 4].try_into().unwrap());
        let float = |at: usize| f32::from_bits(word(at));
        let count = word(0) as usize;
        let ids = (0..count)
            .map(|i| PlayerId(word(8 + i * 4) as u64))
            .collect();
        let start = 8 + count * 4;
        let ticks = bytes[start..]
            .chunks_exact(count * 15)
            .enumerate()
            .map(|(tick, _)| {
                (0..count)
                    .map(|i| {
                        let at = start + (tick * count + i) * 15;
                        let flags = bytes[at];
                        Drive {
                            input: PlayerInput {
                                key_up: flags & 1 != 0,
                                key_down: flags & 2 != 0,
                                key_left: flags & 4 != 0,
                                key_right: flags & 8 != 0,
                                mouse_down: flags & 16 != 0,
                                facing_left: flags & 32 != 0,
                                aim_angle: float(at + 1),
                                weapon_switch: WeaponId::try_from(bytes[at + 5] as i8 as i32).ok(),
                                weapon_scroll: bytes[at + 6] as i8,
                            },
                            x: float(at + 7),
                            y: float(at + 11),
                        }
                    })
                    .collect()
            })
            .collect();
        Self {
            name,
            ids,
            ticks,
            map_text,
        }
    }

    pub fn sim(&self) -> Sim {
        let config = SimConfig {
            room_id: "1".to_string(),
            max_players: 16,
            tick_rate: 50,
        };
        let mut sim = Sim::new(GameMap::parse(&self.map_text, "local"), config);
        sim.set_recipe(Recipe::parse("practice", 0, 0));
        for (i, id) in self.ids.iter().enumerate() {
            let _ = sim.join(*id, format!("bot{}", i + 1));
        }
        sim
    }

    pub fn map(&self) -> GameMap {
        GameMap::parse(&self.map_text, "local")
    }

    pub fn drive(&self, sim: &mut Sim, tick: usize) {
        for (id, drive) in self.ids.iter().zip(&self.ticks[tick]) {
            sim.drive(*id, drive.input);
        }
    }

    pub fn first_divergence(&self, sim: &Sim, tick: usize) -> bool {
        self.ids.iter().zip(&self.ticks[tick]).any(|(id, drive)| {
            let state = sim.player_state(*id).unwrap();
            state.x.to_bits() != drive.x.to_bits() || state.y.to_bits() != drive.y.to_bits()
        })
    }
}
