mod host;
mod mirror;
mod replay;
mod replica;
mod sim;

use wasm_bindgen::prelude::*;

use physics_core::constants;
use physics_core::movement::step_player;
use physics_core::projectile::{calculate_bounds, step_projectile, Projectile, ProjectileKind};
use physics_core::tilemap::{FlatTileMap, TileMap};
use physics_core::types::{PlayerInput, PlayerState};
use physics_core::weapon;
use physics_core::{player_hitbox, segment_aabb_t};

pub use binary_protocol::wasm::{
    wasm_decode_server_message, wasm_encode_hello, wasm_encode_join_room, wasm_encode_ping,
    wasm_encode_ready, wasm_encode_recipe, wasm_is_sim_message, wasm_protocol_version,
};

const PLAYER_ROW_LEN: usize = 21 + 2 * constants::WEAPON_COUNT;
const FORECAST_STRIDE: usize = 5;
const ROLLOUT_STRIDE: usize = 5;
const KEY_UP: u8 = 1;
const KEY_DOWN: u8 = 2;
const KEY_LEFT: u8 = 4;
const KEY_RIGHT: u8 = 8;

#[wasm_bindgen]
pub fn resolve_facing(
    left: bool,
    right: bool,
    wanted_left: bool,
    was_running: bool,
    facing_left: bool,
    velocity_x: f32,
) -> bool {
    game_sim::sim::resolve_facing(
        left,
        right,
        wanted_left,
        was_running,
        facing_left,
        velocity_x,
    )
}

#[wasm_bindgen]
pub fn aim_pitch(angle: f64, facing_left: bool) -> f64 {
    game_sim::sim::aim_pitch(angle, facing_left)
}

#[wasm_bindgen]
pub fn steer_aim(angle: f64, facing_left: bool, next_left: bool, delta: f64) -> f64 {
    game_sim::sim::steer_aim(angle, facing_left, next_left, delta)
}

#[wasm_bindgen]
pub fn auto_switch(
    previous: Option<u16>,
    usable: u16,
    current: usize,
    fire: bool,
    mode: &str,
) -> i32 {
    game_sim::weapon_choice::auto_switch(previous, usable, current, fire, mode)
        .map_or(-1, |id| id as i32)
}

#[wasm_bindgen]
pub fn map_fingerprint(text: &str) -> u32 {
    game_sim::map::map_fingerprint(text)
}

#[wasm_bindgen]
pub fn map_view(text: &str) -> String {
    use game_sim::GameMap;
    let map = GameMap::parse(text, "");
    let tiles: Vec<u8> = (0..map.rows)
        .flat_map(|row| (0..map.cols).map(move |col| (col, row)))
        .map(|(col, row)| map.tile_in_bounds(col, row) as u8)
        .collect();
    let items: Vec<_> = map
        .items
        .iter()
        .map(|item| {
            serde_json::json!({
                "kind": item.kind, "row": item.row, "col": item.col, "active": item.active,
                "respawn_timer": item.respawn_timer, "effect": item.kind.effect()
            })
        })
        .collect();
    serde_json::json!({"rows": map.rows, "cols": map.cols, "tiles": tiles, "items": items})
        .to_string()
}

#[wasm_bindgen]
pub struct WasmMap {
    inner: FlatTileMap,
}

#[wasm_bindgen]
impl WasmMap {
    #[wasm_bindgen(constructor)]
    pub fn new(text: &str) -> Self {
        Self {
            inner: FlatTileMap::from_text(text),
        }
    }
}

#[wasm_bindgen]
pub struct WasmPlayerState {
    pub(crate) inner: PlayerState,
    row: [f64; PLAYER_ROW_LEN],
}

#[wasm_bindgen]
impl WasmPlayerState {
    #[wasm_bindgen(constructor)]
    pub fn new(id: u32) -> Self {
        Self {
            inner: PlayerState::new(id as u64),
            row: [0.0; PLAYER_ROW_LEN],
        }
    }

    pub fn import_host_state(
        &mut self,
        x: f32,
        y: f32,
        prev_x: f32,
        prev_y: f32,
        velocity_x: f32,
        velocity_y: f32,
        crouch: bool,
        doublejump_countdown: i32,
        speed_jump: i32,
        dead: bool,
        map: &WasmMap,
    ) {
        self.inner.move_to(x, y, &map.inner);
        self.inner.prev_x = prev_x;
        self.inner.prev_y = prev_y;
        self.inner.velocity_x = velocity_x;
        self.inner.velocity_y = velocity_y;
        self.inner.crouch = crouch;
        self.inner.doublejump_countdown = doublejump_countdown;
        self.inner.speed_jump = speed_jump;
        self.inner.dead = dead;
    }

    pub fn write_row(&mut self) -> *const f64 {
        let p = &self.inner;
        let motion = [p.x, p.y, p.prev_x, p.prev_y, p.velocity_x, p.velocity_y];
        let status = [
            p.crouch as i32,
            p.doublejump_countdown,
            p.speed_jump,
            p.is_on_ground() as i32,
            p.health,
            p.armor,
            p.respawn_timer,
            p.spawn_protection,
            p.current_weapon,
            p.fire_cooldown,
            if p.boosted { p.boost_timer } else { 0 },
            p.dead as i32,
        ];
        let values = (motion.iter().map(|v| *v as f64))
            .chain(status.iter().map(|v| *v as f64))
            .chain([
                p.aim_angle as f64,
                p.facing_left as u8 as f64,
                key_mask(p) as f64,
            ])
            .chain(p.ammo.iter().map(|v| *v as f64))
            .chain(p.weapons.iter().map(|v| *v as u8 as f64));
        for (slot, value) in self.row.iter_mut().zip(values) {
            *slot = value;
        }
        self.row.as_ptr()
    }
}

#[wasm_bindgen]
pub struct WasmRollout {
    state: PlayerState,
    keys: Vec<u8>,
    out: Vec<f32>,
}

#[wasm_bindgen]
impl WasmRollout {
    #[wasm_bindgen(constructor)]
    pub fn new(max_ticks: usize) -> Self {
        Self {
            state: PlayerState::new(0),
            keys: vec![0; max_ticks],
            out: vec![0.0; max_ticks * ROLLOUT_STRIDE],
        }
    }

    pub fn keys_ptr(&self) -> *const u8 {
        self.keys.as_ptr()
    }

    pub fn out_ptr(&self) -> *const f32 {
        self.out.as_ptr()
    }

    pub fn run(&mut self, start: &WasmPlayerState, ticks: usize, map: &WasmMap) {
        self.state.clone_from(&start.inner);
        let steps = self
            .keys
            .iter()
            .zip(self.out.chunks_exact_mut(ROLLOUT_STRIDE));
        for (&mask, out) in steps.take(ticks) {
            let input = PlayerInput {
                key_up: mask & KEY_UP != 0,
                key_down: mask & KEY_DOWN != 0,
                key_left: mask & KEY_LEFT != 0,
                key_right: mask & KEY_RIGHT != 0,
            };
            step_player(&mut self.state, input, &map.inner);
            let p = &self.state;
            out.copy_from_slice(&[p.x, p.y, p.velocity_x, p.velocity_y, rollout_flags(p)]);
        }
    }
}

#[wasm_bindgen]
pub struct WasmRayTracer {
    hit_wall: bool,
    x: f32,
    y: f32,
    distance: f32,
}

#[wasm_bindgen]
impl WasmRayTracer {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            hit_wall: false,
            x: 0.0,
            y: 0.0,
            distance: 0.0,
        }
    }

    pub fn trace(
        &mut self,
        map: &WasmMap,
        start_x: f32,
        start_y: f32,
        angle: f32,
        max_distance: f32,
    ) {
        let hit = weapon::ray_trace(&map.inner, start_x, start_y, angle, max_distance);
        self.hit_wall = hit.hit_wall;
        self.x = hit.x;
        self.y = hit.y;
        self.distance = hit.distance;
    }

    pub fn hit_wall(&self) -> bool {
        self.hit_wall
    }

    pub fn x(&self) -> f32 {
        self.x
    }

    pub fn y(&self) -> f32 {
        self.y
    }

    pub fn distance(&self) -> f32 {
        self.distance
    }
}

#[wasm_bindgen]
pub struct WasmWeaponKernel {
    origin_x: f32,
    origin_y: f32,
}

#[wasm_bindgen]
impl WasmWeaponKernel {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            origin_x: 0.0,
            origin_y: 0.0,
        }
    }

    pub fn fire_origin(
        &mut self,
        map: &WasmMap,
        x: f32,
        y: f32,
        crouch: bool,
        aim_angle: f32,
        weapon_id: i32,
    ) {
        let (ox, oy) = weapon::fire_origin(&map.inner, x, y, crouch, aim_angle, weapon_id);
        self.origin_x = ox;
        self.origin_y = oy;
    }

    pub fn origin_x(&self) -> f32 {
        self.origin_x
    }

    pub fn origin_y(&self) -> f32 {
        self.origin_y
    }
}

#[wasm_bindgen]
pub struct WasmForecast {
    rows: Vec<f32>,
}

#[wasm_bindgen]
impl WasmForecast {
    #[wasm_bindgen(constructor)]
    pub fn new(max_ticks: usize) -> Self {
        Self {
            rows: vec![0.0; max_ticks * FORECAST_STRIDE],
        }
    }

    pub fn ptr(&self) -> *const f32 {
        self.rows.as_ptr()
    }

    pub fn run(
        &mut self,
        kind: u8,
        x: f32,
        y: f32,
        velocity_x: f32,
        velocity_y: f32,
        age: i32,
        ticks: usize,
        map: &WasmMap,
    ) -> usize {
        let kind = ProjectileKind::from_u8(kind).unwrap_or(ProjectileKind::Rocket);
        let mut shot = Projectile::new(0, kind, x, y, velocity_x, velocity_y, 0);
        shot.age = age;
        let bounds = calculate_bounds(map.inner.cols(), map.inner.rows());
        let rows = self.rows.chunks_exact_mut(FORECAST_STRIDE).take(ticks);
        let mut count = 0;
        for row in rows {
            step_projectile(&mut shot, &map.inner, bounds);
            row.copy_from_slice(&[
                shot.x,
                shot.y,
                !shot.active as u8 as f32,
                shot.velocity_x,
                shot.velocity_y,
            ]);
            count += 1;
            if !shot.active {
                break;
            }
        }
        count
    }
}

#[wasm_bindgen]
pub fn wall_distance(map: &WasmMap, x: f32, y: f32, angle: f32, max_distance: f32) -> f32 {
    let hit = weapon::ray_trace(&map.inner, x, y, angle, max_distance);
    if hit.hit_wall {
        hit.distance
    } else {
        f32::INFINITY
    }
}

#[wasm_bindgen]
pub fn hitscan_reach(
    start_x: f32,
    start_y: f32,
    end_x: f32,
    end_y: f32,
    player_x: f32,
    player_y: f32,
    crouch: bool,
) -> f32 {
    let hitbox = player_hitbox(player_x, player_y, crouch, constants::HITSCAN_AABB_PADDING);
    segment_aabb_t(start_x, start_y, end_x, end_y, hitbox).unwrap_or(1.0)
}

#[wasm_bindgen]
pub fn get_tick_millis() -> u32 {
    constants::TICK_MILLIS as u32
}

#[wasm_bindgen]
pub fn get_weapon_pivot_x(crouch: bool) -> f32 {
    if crouch {
        constants::WEAPON_PIVOT_CROUCH.0
    } else {
        constants::WEAPON_PIVOT_STAND.0
    }
}

#[wasm_bindgen]
pub fn get_weapon_pivot_y(crouch: bool) -> f32 {
    if crouch {
        constants::WEAPON_PIVOT_CROUCH.1
    } else {
        constants::WEAPON_PIVOT_STAND.1
    }
}

#[wasm_bindgen]
pub fn get_barrel_length(weapon_id: u8) -> f32 {
    constants::BARREL_LENGTH
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(0.0)
}

#[wasm_bindgen]
pub fn get_grenade_gravity() -> f32 {
    constants::GRENADE_GRAVITY
}

#[wasm_bindgen]
pub fn get_grenade_max_fall_speed() -> f32 {
    constants::GRENADE_MAX_FALL_SPEED
}

#[wasm_bindgen]
#[inline(never)]
pub fn get_plasma_splash_radius() -> f32 {
    constants::PLASMA_SPLASH_RADIUS
}

#[wasm_bindgen]
pub fn get_grenade_loft() -> f32 {
    constants::GRENADE_LOFT
}

#[wasm_bindgen]
pub fn get_gauntlet_range() -> f32 {
    constants::GAUNTLET_RANGE
}

#[wasm_bindgen]
pub fn get_shaft_range() -> f32 {
    constants::SHAFT_RANGE
}

#[wasm_bindgen]
pub fn get_damage(weapon_id: u8) -> f32 {
    constants::DAMAGE
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(0.0)
}

#[wasm_bindgen]
pub fn get_default_ammo(weapon_id: u8) -> i32 {
    constants::DEFAULT_AMMO
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(0)
}

#[wasm_bindgen]
pub fn get_splash_radius(weapon_id: u8) -> f32 {
    constants::SPLASH_RADIUS
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(0.0)
}

#[wasm_bindgen]
pub fn get_projectile_speed(weapon_id: u8) -> f32 {
    constants::PROJECTILE_SPEED
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(0.0)
}

#[wasm_bindgen]
pub fn get_fire_rate(weapon_id: u8) -> i32 {
    constants::FIRE_RATE
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(50)
}

#[wasm_bindgen]
pub fn get_weapon_count() -> u32 {
    constants::WEAPON_COUNT as u32
}
#[wasm_bindgen]
pub fn get_tile_w() -> f32 {
    constants::TILE_W
}

#[wasm_bindgen]
#[inline(never)]
pub fn get_tile_h() -> f32 {
    constants::TILE_H
}

#[wasm_bindgen]
pub fn get_player_half_h() -> f32 {
    constants::PLAYER_HALF_H
}

#[wasm_bindgen]
pub fn get_pickup_radius() -> f32 {
    constants::PICKUP_RADIUS
}

#[wasm_bindgen]
#[inline(never)]
pub fn get_max_health() -> i32 {
    constants::MAX_HEALTH
}

#[wasm_bindgen]
pub fn get_max_armor() -> i32 {
    constants::MAX_ARMOR
}

#[wasm_bindgen]
#[inline(never)]
pub fn get_mega_health() -> i32 {
    constants::MEGA_HEALTH
}

#[wasm_bindgen]
pub fn get_boost_duration() -> i32 {
    constants::BOOST_DURATION
}

fn key_mask(p: &PlayerState) -> u8 {
    (p.key_up as u8 * KEY_UP)
        | (p.key_down as u8 * KEY_DOWN)
        | (p.key_left as u8 * KEY_LEFT)
        | (p.key_right as u8 * KEY_RIGHT)
}

fn rollout_flags(p: &PlayerState) -> f32 {
    let mut flags = 0_u32;
    if p.is_on_ground() {
        flags |= 1;
    }
    if p.crouch {
        flags |= 2;
    }
    if p.last_was_jump {
        flags |= 4;
    }
    flags |= (p.speed_jump.clamp(0, 7) as u32) << 3;
    flags as f32
}
