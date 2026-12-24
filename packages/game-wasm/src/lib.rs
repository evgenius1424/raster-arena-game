mod host;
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
    wasm_decode_server_message, wasm_encode_hello, wasm_encode_input, wasm_encode_join_room,
    wasm_encode_ping,
};

const PLAYER_EXPORT_LEN: usize = 10;
const STATUS_EXPORT_LEN: usize = 8 + 2 * constants::WEAPON_COUNT;
const ROLLOUT_STRIDE: usize = 5;
const KEY_UP: u8 = 1;
const KEY_DOWN: u8 = 2;
const KEY_LEFT: u8 = 4;
const KEY_RIGHT: u8 = 8;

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
}

#[wasm_bindgen]
impl WasmPlayerState {
    #[wasm_bindgen(constructor)]
    pub fn new(id: u64) -> Self {
        Self {
            inner: PlayerState::new(id),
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

    pub fn copy_from(&mut self, other: &WasmPlayerState) {
        self.inner = other.inner.clone();
    }

    pub fn export_to_host(&self, out: &mut [f32]) {
        if out.len() < PLAYER_EXPORT_LEN {
            return;
        }
        out[0] = self.inner.x;
        out[1] = self.inner.y;
        out[2] = self.inner.prev_x;
        out[3] = self.inner.prev_y;
        out[4] = self.inner.velocity_x;
        out[5] = self.inner.velocity_y;
        out[6] = if self.inner.crouch { 1.0 } else { 0.0 };
        out[7] = self.inner.doublejump_countdown as f32;
        out[8] = self.inner.speed_jump as f32;
        out[9] = if self.inner.is_on_ground() { 1.0 } else { 0.0 };
    }

    pub fn export_status(&self, out: &mut [i32]) {
        if out.len() < STATUS_EXPORT_LEN {
            return;
        }
        let p = &self.inner;
        out[0] = p.health;
        out[1] = p.armor;
        out[2] = p.respawn_timer;
        out[3] = p.spawn_protection;
        out[4] = p.current_weapon;
        out[5] = p.fire_cooldown;
        out[6] = if p.boosted { p.boost_timer } else { 0 };
        out[7] = p.dead as i32;
        for weapon in 0..constants::WEAPON_COUNT {
            out[8 + weapon] = p.ammo[weapon];
            out[8 + constants::WEAPON_COUNT + weapon] = p.weapons[weapon] as i32;
        }
    }
}

#[wasm_bindgen]
#[derive(Default)]
pub struct WasmPlayerInput {
    inner: PlayerInput,
}

#[wasm_bindgen]
impl WasmPlayerInput {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self::default()
    }

    pub fn set(&mut self, key_up: bool, key_down: bool, key_left: bool, key_right: bool) {
        self.inner.key_up = key_up;
        self.inner.key_down = key_down;
        self.inner.key_left = key_left;
        self.inner.key_right = key_right;
    }
}

#[wasm_bindgen]
pub struct WasmPhysicsKernel;

#[wasm_bindgen]
impl WasmPhysicsKernel {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self
    }

    pub fn step_player(&self, state: &mut WasmPlayerState, input: &WasmPlayerInput, map: &WasmMap) {
        step_player(&mut state.inner, input.inner, &map.inner);
    }

    pub fn rollout(
        &self,
        state: &mut WasmPlayerState,
        keys: &[u8],
        map: &WasmMap,
        out: &mut [f32],
    ) -> usize {
        let ticks = keys.len().min(out.len() / ROLLOUT_STRIDE);
        for (tick, &mask) in keys.iter().take(ticks).enumerate() {
            let input = PlayerInput {
                key_up: mask & KEY_UP != 0,
                key_down: mask & KEY_DOWN != 0,
                key_left: mask & KEY_LEFT != 0,
                key_right: mask & KEY_RIGHT != 0,
            };
            step_player(&mut state.inner, input, &map.inner);
            let p = &state.inner;
            let base = tick * ROLLOUT_STRIDE;
            out[base] = p.x;
            out[base + 1] = p.y;
            out[base + 2] = p.velocity_x;
            out[base + 3] = p.velocity_y;
            out[base + 4] = rollout_flags(p);
        }
        ticks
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
pub struct WasmProjectile {
    inner: Projectile,
    exploded: bool,
    explosion_x: f32,
    explosion_y: f32,
}

#[wasm_bindgen]
impl WasmProjectile {
    #[wasm_bindgen(constructor)]
    pub fn new(
        id: u64,
        kind: u8,
        x: f32,
        y: f32,
        velocity_x: f32,
        velocity_y: f32,
        owner_id: u64,
    ) -> Self {
        let proj_kind = ProjectileKind::from_u8(kind).unwrap_or(ProjectileKind::Rocket);
        Self {
            inner: Projectile::new(id, proj_kind, x, y, velocity_x, velocity_y, owner_id),
            exploded: false,
            explosion_x: 0.0,
            explosion_y: 0.0,
        }
    }
    pub fn step(&mut self, map: &WasmMap) -> bool {
        self.exploded = false;

        let bounds = calculate_bounds(map.inner.cols(), map.inner.rows());
        if let Some(explosion) = step_projectile(&mut self.inner, &map.inner, bounds) {
            self.exploded = true;
            self.explosion_x = explosion.x;
            self.explosion_y = explosion.y;
            true
        } else {
            false
        }
    }
    pub fn import_host_state(
        &mut self,
        x: f32,
        y: f32,
        velocity_x: f32,
        velocity_y: f32,
        age: i32,
        active: bool,
    ) {
        self.inner.prev_x = self.inner.x;
        self.inner.prev_y = self.inner.y;
        self.inner.x = x;
        self.inner.y = y;
        self.inner.velocity_x = velocity_x;
        self.inner.velocity_y = velocity_y;
        self.inner.age = age;
        self.inner.active = active;
        self.exploded = false;
    }
    pub fn export_to_host(&self, out: &mut [f32]) {
        if out.len() < 12 {
            return;
        }
        out[0] = self.inner.kind.as_u8() as f32;
        out[1] = self.inner.x;
        out[2] = self.inner.y;
        out[3] = self.inner.prev_x;
        out[4] = self.inner.prev_y;
        out[5] = self.inner.velocity_x;
        out[6] = self.inner.velocity_y;
        out[7] = self.inner.age as f32;
        out[8] = if self.inner.active { 1.0 } else { 0.0 };
        out[9] = if self.exploded { 1.0 } else { 0.0 };
        out[10] = self.explosion_x;
        out[11] = self.explosion_y;
    }

    pub fn is_active(&self) -> bool {
        self.inner.active
    }

    pub fn get_x(&self) -> f32 {
        self.inner.x
    }

    pub fn get_y(&self) -> f32 {
        self.inner.y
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
pub fn get_shotgun_pellets() -> u32 {
    constants::SHOTGUN_PELLETS as u32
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
