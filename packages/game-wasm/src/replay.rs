use game_sim::constants::TICK_RATE_HZ;
use game_sim::{Clip, GameMap, Playback, PlayerId, Sim, SimConfig};
use physics_core::tilemap::{Physics, TileMap};
use wasm_bindgen::prelude::*;

use crate::mirror::Mirror;
use crate::WasmPlayerState;

#[wasm_bindgen]
pub struct WasmReplay {
    playback: Playback,
    mirror: Mirror,
}

#[wasm_bindgen]
impl WasmReplay {
    pub fn open(map_text: &str, code: &[u8]) -> Option<WasmReplay> {
        let config = SimConfig {
            room_id: String::new(),
            max_players: usize::MAX,
            tick_rate: TICK_RATE_HZ,
        };
        let sim = Sim::new(GameMap::parse(map_text, "replay"), config);
        Some(Self::new(Clip::read(code, &sim)?, &sim))
    }

    pub fn code(&self, max_bytes: usize) -> Option<Vec<u8>> {
        if self.playback.sim().map().physics() != Physics::default() {
            return None;
        }
        self.playback
            .clip()
            .write_within(self.playback.sim(), max_bytes)
    }

    pub fn rewind(&mut self) {
        self.playback.rewind();
    }

    pub fn step(&mut self) -> bool {
        self.playback.step()
    }

    pub fn tick(&self) -> usize {
        self.playback.tick()
    }

    pub fn ticks(&self) -> usize {
        self.playback.clip().ticks()
    }

    pub fn kill_tick(&self) -> usize {
        self.playback.clip().kill
    }

    pub fn attacker(&self) -> u32 {
        self.playback.clip().attacker as u32
    }

    pub fn victim(&self) -> u32 {
        self.playback.clip().victim as u32
    }

    pub fn weapon(&self) -> u8 {
        self.playback.clip().weapon
    }

    pub fn feat(&self) -> u8 {
        self.playback.clip().feat as u8
    }

    pub fn match_json(&self) -> String {
        self.playback.sim().game().to_json()
    }

    pub fn player_ids(&self) -> Vec<u32> {
        self.playback
            .sim()
            .player_ids()
            .map(|id| id.0 as u32)
            .collect()
    }

    pub fn read_player(&self, id: u32, out: &mut WasmPlayerState) -> bool {
        let Some(state) = self.playback.sim().player_state(PlayerId(id as u64)) else {
            return false;
        };
        out.inner = state.clone();
        true
    }

    pub fn write_events(&mut self) -> usize {
        self.mirror.write_events(self.playback.take_events())
    }

    pub fn events_ptr(&self) -> *const f64 {
        self.mirror.events.as_ptr()
    }

    pub fn write_projectiles(&mut self) -> usize {
        self.mirror
            .write_projectiles(self.playback.sim().projectiles())
    }

    pub fn projectiles_ptr(&self) -> *const f64 {
        self.mirror.projectiles.as_ptr()
    }

    pub fn write_items(&mut self) -> usize {
        self.mirror.write_items(self.playback.sim().items())
    }

    pub fn items_ptr(&self) -> *const f64 {
        self.mirror.items.as_ptr()
    }
}

impl WasmReplay {
    pub fn new(clip: Clip, sim: &Sim) -> Self {
        Self {
            playback: Playback::new(clip, sim),
            mirror: Mirror::default(),
        }
    }
}
