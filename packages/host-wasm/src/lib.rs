use game_sim::sim::{PlayerId, SimConfig};
use game_sim::{GameMap, Host};
use wasm_bindgen::prelude::*;

const FRAME_HEADER_LEN: usize = 9;

#[wasm_bindgen]
pub struct WasmHost {
    host: Host,
}

#[wasm_bindgen]
impl WasmHost {
    #[wasm_bindgen(constructor)]
    pub fn new(map_text: &str, map_name: &str, room_id: &str, max_players: u32) -> WasmHost {
        let host = Host::new(
            GameMap::parse(map_text, map_name),
            SimConfig {
                room_id: room_id.to_string(),
                max_players: max_players.max(1) as usize,
                tick_rate: physics_core::constants::TICK_RATE_HZ,
            },
        );
        WasmHost { host }
    }

    pub fn set_recipe(&mut self, mode: &str, time_limit_s: u32, frag_limit: u32) {
        self.host
            .set_recipe(match_rules::Recipe::parse(mode, time_limit_s, frag_limit));
    }

    pub fn connect(&mut self, peer: u32) {
        self.host.connect(PlayerId(peer as u64));
    }

    pub fn disconnect(&mut self, peer: u32) {
        self.host.disconnect(PlayerId(peer as u64));
    }

    pub fn receive(&mut self, peer: u32, bytes: &[u8], now_ms: f64) {
        self.host
            .receive(PlayerId(peer as u64), bytes, now_ms as u64);
    }

    pub fn step(&mut self, now_ms: f64) {
        self.host.step(now_ms as u64);
    }

    pub fn tick(&self) -> f64 {
        self.host.sim().current_tick() as f64
    }

    pub fn player_count(&self) -> u32 {
        self.host.sim().player_count() as u32
    }

    pub fn drain(&mut self) -> Vec<u8> {
        let mut frames = Vec::new();
        for out in self.host.drain() {
            frames.reserve(FRAME_HEADER_LEN + out.bytes.len());
            frames.push(out.reliable as u8);
            frames.extend_from_slice(&(out.peer.0 as u32).to_le_bytes());
            frames.extend_from_slice(&(out.bytes.len() as u32).to_le_bytes());
            frames.extend_from_slice(&out.bytes);
        }
        frames
    }
}

#[wasm_bindgen]
pub fn host_tick_millis() -> u32 {
    physics_core::constants::TICK_MILLIS as u32
}
