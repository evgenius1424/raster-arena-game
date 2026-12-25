use binary_protocol::MatchCmd;
use game_sim::{GameMap, Highlights, PlayerId, PlayerInput, Sim, SimConfig, WeaponId};
use physics_core::tilemap::{Physics, TileMap};
use wasm_bindgen::prelude::*;

use crate::mirror::Mirror;
use crate::replay::WasmReplay;
use crate::{WasmPlayerState, KEY_DOWN, KEY_LEFT, KEY_RIGHT, KEY_UP};

const MAX_PLAYERS: usize = 16;

#[wasm_bindgen]
pub struct WasmSim {
    sim: Sim,
    mirror: Mirror,
    highlights: Highlights,
}

#[wasm_bindgen]
impl WasmSim {
    #[wasm_bindgen(constructor)]
    pub fn new(map_text: &str, map_name: &str, seed: &str, tick_rate: u32, physics: &str) -> Self {
        let config = SimConfig {
            room_id: seed.to_string(),
            max_players: MAX_PLAYERS,
            tick_rate: tick_rate.max(1) as u64,
        };
        Self {
            sim: Sim::new(
                GameMap::parse(map_text, map_name).with_physics(Physics::parse(physics)),
                config,
            ),
            mirror: Mirror::default(),
            highlights: Highlights::default(),
        }
    }

    pub fn load_map(&mut self, map_text: &str, map_name: &str) {
        let physics = self.sim.map().physics();
        self.sim
            .load_map(GameMap::parse(map_text, map_name).with_physics(physics));
    }

    pub fn rename(&mut self, id: u32, name: &str) {
        self.sim.rename(player_id(id), name);
    }

    pub fn set_outfit(&mut self, id: u32, look: Option<u8>, color: Option<u8>) {
        self.sim
            .set_outfit(player_id(id), match_rules::Outfit::new(look, color));
    }

    pub fn join(&mut self, id: u32, name: &str) -> bool {
        self.sim.join(player_id(id), name).is_ok()
    }

    pub fn leave(&mut self, id: u32) {
        self.sim.leave(player_id(id));
    }

    pub fn drive(
        &mut self,
        id: u32,
        keys: u8,
        fire: bool,
        aim_angle: f32,
        facing_left: bool,
        weapon_switch: i32,
        weapon_scroll: i8,
    ) {
        let input = player_input(
            keys,
            fire,
            aim_angle,
            facing_left,
            weapon_switch,
            weapon_scroll,
        );
        self.sim.drive(player_id(id), input.as_sent());
    }

    pub fn step(&mut self) {
        self.highlights.before(&self.sim);
        self.sim.advance();
        self.highlights.after(&self.sim);
    }

    pub fn favour(&mut self, id: u32) {
        self.highlights.favour(Some(id as u64));
    }

    pub fn highlight_count(&self) -> usize {
        self.highlights.len()
    }

    pub fn highlight(&self, index: usize) -> Option<WasmReplay> {
        let clip = self.highlights.clip(index)?;
        Some(WasmReplay::new(clip.clone(), &self.sim))
    }

    pub fn write_events(&mut self) -> usize {
        self.mirror.write_events(self.sim.take_events())
    }

    pub fn events_ptr(&self) -> *const f64 {
        self.mirror.events.as_ptr()
    }

    pub fn write_projectiles(&mut self) -> usize {
        self.mirror.write_projectiles(self.sim.projectiles())
    }

    pub fn projectiles_ptr(&self) -> *const f64 {
        self.mirror.projectiles.as_ptr()
    }

    pub fn write_items(&mut self) -> usize {
        self.mirror.write_items(self.sim.items())
    }

    pub fn items_ptr(&self) -> *const f64 {
        self.mirror.items.as_ptr()
    }

    pub fn read_player(&self, id: u32, out: &mut WasmPlayerState) -> bool {
        let Some(state) = self.sim.player_state(player_id(id)) else {
            return false;
        };
        out.inner = state.clone();
        true
    }

    pub fn place(&mut self, id: u32, x: f32, y: f32) {
        self.sim.place(player_id(id), x, y);
    }

    pub fn equip(&mut self, id: u32, weapon: i32) {
        if let Ok(weapon) = WeaponId::try_from(weapon) {
            self.sim.equip(player_id(id), weapon);
        }
    }

    pub fn set_recipe(&mut self, mode: &str, time_limit_s: u32, frag_limit: u32) {
        self.sim
            .set_recipe(match_rules::Recipe::parse(mode, time_limit_s, frag_limit));
    }

    pub fn restart(&mut self) {
        self.sim.restart();
    }

    pub fn set_ready(&mut self, id: u32, ready: bool) {
        self.sim
            .match_command(player_id(id), &MatchCmd::Ready(ready));
    }

    pub fn resets(&self) -> u32 {
        self.sim.resets() as u32
    }

    pub fn match_version(&self) -> f64 {
        self.sim.game().version() as f64
    }

    pub fn match_json(&self) -> String {
        self.sim.game().to_json()
    }
}

pub(crate) fn player_input(
    keys: u8,
    fire: bool,
    aim_angle: f32,
    facing_left: bool,
    weapon_switch: i32,
    weapon_scroll: i8,
) -> PlayerInput {
    PlayerInput {
        key_up: keys & KEY_UP != 0,
        key_down: keys & KEY_DOWN != 0,
        key_left: keys & KEY_LEFT != 0,
        key_right: keys & KEY_RIGHT != 0,
        mouse_down: fire,
        weapon_switch: WeaponId::try_from(weapon_switch)
            .ok()
            .map(|weapon| weapon as u8),
        weapon_scroll,
        aim_angle,
        facing_left,
    }
}

fn player_id(id: u32) -> PlayerId {
    PlayerId(id as u64)
}
