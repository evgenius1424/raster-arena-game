use game_sim::{GameMap, PlayerId, Replica};
use js_sys::Array;
use wasm_bindgen::prelude::*;

use crate::events::events_to_js;
use crate::sim::{item_timers, player_input};
use crate::WasmPlayerState;

#[wasm_bindgen]
pub struct WasmReplica {
    replica: Replica,
}

#[wasm_bindgen]
impl WasmReplica {
    #[wasm_bindgen(constructor)]
    pub fn new(map_text: &str, map_name: &str, tick_rate: u32, player_id: u32) -> Self {
        Self {
            replica: Replica::new(
                GameMap::parse(map_text, map_name),
                tick_rate.max(1) as u64,
                PlayerId(player_id as u64),
            ),
        }
    }

    pub fn receive(&mut self, bytes: &[u8]) {
        self.replica.receive(bytes);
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

    pub fn packet(&self) -> Vec<u8> {
        self.replica.packet()
    }

    pub fn read_player(&self, id: u32, out: &mut WasmPlayerState) -> bool {
        let Some(state) = self.replica.player(PlayerId(id as u64)) else {
            return false;
        };
        out.inner = state;
        true
    }

    pub fn player_ids(&self) -> Vec<u32> {
        self.replica.player_ids().map(|id| id.0 as u32).collect()
    }

    pub fn take_events(&mut self) -> Array {
        events_to_js(&self.replica.take_events())
    }

    pub fn take_corrections(&mut self) -> Vec<f64> {
        self.replica
            .take_corrections()
            .iter()
            .flat_map(|c| [c.player_id as f64, c.x as f64, c.y as f64])
            .collect()
    }

    pub fn projectiles(&self) -> Vec<f64> {
        self.replica
            .projectiles()
            .iter()
            .flat_map(|p| {
                [
                    p.id as f64,
                    p.kind.as_u8() as f64,
                    p.x as f64,
                    p.y as f64,
                    p.prev_x as f64,
                    p.prev_y as f64,
                    p.velocity_x as f64,
                    p.velocity_y as f64,
                    p.owner_id as f64,
                    p.age as f64,
                ]
            })
            .collect()
    }

    pub fn item_timers(&self) -> Vec<i32> {
        item_timers(self.replica.items())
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
