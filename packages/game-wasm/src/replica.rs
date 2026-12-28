use game_sim::{GameMap, PlayerId, Replica};
use wasm_bindgen::prelude::*;

use crate::mirror::Mirror;
use crate::replay::WasmReplay;
use crate::sim::player_input;
use crate::WasmPlayerState;

#[wasm_bindgen]
pub struct WasmReplica {
    replica: Replica,
    mirror: Mirror,
    player_ids: Vec<u32>,
    corrections: Vec<f64>,
    packet: Vec<u8>,
}

#[wasm_bindgen]
impl WasmReplica {
    #[wasm_bindgen(constructor)]
    pub fn new(map_text: &str, map_name: &str, tick_rate: u32, player_id: u32) -> Self {
        let mut replica = Replica::new(
            GameMap::parse(map_text, map_name),
            tick_rate.max(1) as u64,
            PlayerId(player_id as u64),
        );
        replica.keep_highlights();
        Self {
            replica,
            mirror: Mirror::default(),
            player_ids: Vec::new(),
            corrections: Vec::new(),
            packet: Vec::new(),
        }
    }

    pub fn receive(&mut self, bytes: &[u8]) {
        self.replica.receive(bytes);
    }

    pub fn prepare(&mut self) -> bool {
        self.replica.prepare()
    }

    pub fn step(
        &mut self,
        keys: u8,
        fire: bool,
        aim_angle: f32,
        facing_left: bool,
        weapon_switch: i32,
        weapon_scroll: i8,
    ) -> bool {
        self.replica.step(player_input(
            keys,
            fire,
            aim_angle,
            facing_left,
            weapon_switch,
            weapon_scroll,
        ))
    }

    pub fn highlight_count(&self) -> usize {
        self.replica.highlights().map_or(0, |found| found.len())
    }

    pub fn highlight(&self, index: usize) -> Option<WasmReplay> {
        let clip = self.replica.highlights()?.clip(index)?;
        Some(WasmReplay::new(clip.clone(), self.replica.confirmed()))
    }

    pub fn write_packet(&mut self) -> usize {
        self.packet = self.replica.packet();
        self.packet.len()
    }

    pub fn packet_ptr(&self) -> *const u8 {
        self.packet.as_ptr()
    }

    pub fn read_player(&self, id: u32, out: &mut WasmPlayerState) -> bool {
        let Some(state) = self.replica.player(PlayerId(id as u64)) else {
            return false;
        };
        out.inner = state;
        true
    }

    pub fn write_player_ids(&mut self) -> usize {
        self.player_ids.clear();
        self.player_ids
            .extend(self.replica.player_ids().map(|id| id.0 as u32));
        self.player_ids.len()
    }

    pub fn player_ids_ptr(&self) -> *const u32 {
        self.player_ids.as_ptr()
    }

    pub fn write_events(&mut self) -> usize {
        self.mirror.write_events(self.replica.take_events())
    }

    pub fn events_ptr(&self) -> *const f64 {
        self.mirror.events.as_ptr()
    }

    pub fn write_corrections(&mut self) -> usize {
        self.corrections.clear();
        for c in self.replica.take_corrections() {
            self.corrections
                .extend_from_slice(&[c.player_id as f64, c.x as f64, c.y as f64]);
        }
        self.corrections.len() / 3
    }

    pub fn corrections_ptr(&self) -> *const f64 {
        self.corrections.as_ptr()
    }

    pub fn write_projectiles(&mut self) -> usize {
        self.mirror.write_projectiles(self.replica.projectiles())
    }

    pub fn projectiles_ptr(&self) -> *const f64 {
        self.mirror.projectiles.as_ptr()
    }

    pub fn write_items(&mut self) -> usize {
        self.mirror.write_items(self.replica.items())
    }

    pub fn items_ptr(&self) -> *const f64 {
        self.mirror.items.as_ptr()
    }

    pub fn tick(&self) -> f64 {
        self.replica.confirmed().current_tick() as f64
    }

    pub fn ticks_ahead(&self) -> u32 {
        self.replica.ticks_ahead() as u32
    }

    pub fn recoveries(&self) -> u32 {
        self.replica.recoveries()
    }

    pub fn resets(&self) -> f64 {
        self.replica.confirmed().resets() as f64
    }

    pub fn match_version(&self) -> f64 {
        self.replica.confirmed().game().version() as f64
    }

    pub fn match_json(&self) -> String {
        self.replica.confirmed().game().to_json()
    }
}
