use wasm_bindgen::prelude::*;

use physics_core::constants;
use physics_core::explosion::{apply_knockback, apply_knockback_with_scale};
use physics_core::projectile::{calculate_bounds, step_projectile, Projectile, ProjectileKind};
use physics_core::step::step_player;
use physics_core::tilemap::FlatTileMap;
use physics_core::types::{PlayerInput, PlayerState};
use physics_core::weapon;

pub use binary_protocol::wasm::{
    wasm_decode_server_message, wasm_encode_hello, wasm_encode_input, wasm_encode_join_room,
    wasm_encode_ping,
};

const HOST_EXPORT_LEN: usize = 12;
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
    pub fn new(rows: i32, cols: i32) -> Self {
        let len = (rows.max(0) as usize) * (cols.max(0) as usize);
        Self {
            inner: FlatTileMap::new(rows, cols, vec![0_u8; len]),
        }
    }

    pub fn upload_bricks(&mut self, bricks: &[u8]) {
        if bricks.len() == self.inner.bricks().len() {
            self.inner.bricks_mut().copy_from_slice(bricks);
        }
    }
}

#[wasm_bindgen]
pub struct WasmPlayerState {
    inner: PlayerState,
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
        let moved =
            (self.inner.x - x).abs() > f32::EPSILON || (self.inner.y - y).abs() > f32::EPSILON;
        self.inner.x = x;
        self.inner.y = y;
        self.inner.prev_x = prev_x;
        self.inner.prev_y = prev_y;
        self.inner.velocity_x = velocity_x;
        self.inner.velocity_y = velocity_y;
        self.inner.crouch = crouch;
        self.inner.doublejump_countdown = doublejump_countdown;
        self.inner.speed_jump = speed_jump;
        self.inner.dead = dead;
        if moved {
            self.inner.recompute_caches(&map.inner);
        }
    }

    pub fn copy_from(&mut self, other: &WasmPlayerState) {
        self.inner = other.inner.clone();
    }

    pub fn last_was_jump(&self) -> bool {
        self.inner.last_was_jump
    }

    pub fn last_key_up(&self) -> bool {
        self.inner.last_key_up
    }

    pub fn speed_jump_dir(&self) -> i32 {
        self.inner.speed_jump_dir
    }

    pub fn export_to_host(&self, out: &mut [f32]) {
        if out.len() < HOST_EXPORT_LEN {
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
        out[9] = if self.inner.cache_on_ground { 1.0 } else { 0.0 };
        out[10] = if self.inner.cache_brick_on_head {
            1.0
        } else {
            0.0
        };
        out[11] = if self.inner.cache_brick_crouch_on_head {
            1.0
        } else {
            0.0
        };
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
    has_spawn: bool,
    spawn_kind: u8,
    spawn_x: f32,
    spawn_y: f32,
    spawn_velocity_x: f32,
    spawn_velocity_y: f32,
}

#[wasm_bindgen]
impl WasmWeaponKernel {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            origin_x: 0.0,
            origin_y: 0.0,
            has_spawn: false,
            spawn_kind: 0,
            spawn_x: 0.0,
            spawn_y: 0.0,
            spawn_velocity_x: 0.0,
            spawn_velocity_y: 0.0,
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

    pub fn compute_projectile_spawn(
        &mut self,
        weapon_id: i32,
        origin_x: f32,
        origin_y: f32,
        aim_angle: f32,
    ) -> bool {
        if let Some(spawn) =
            weapon::compute_projectile_spawn(weapon_id, origin_x, origin_y, aim_angle)
        {
            self.has_spawn = true;
            self.spawn_kind = spawn.kind.as_u8();
            self.spawn_x = spawn.x;
            self.spawn_y = spawn.y;
            self.spawn_velocity_x = spawn.velocity_x;
            self.spawn_velocity_y = spawn.velocity_y;
            return true;
        }
        self.has_spawn = false;
        false
    }

    pub fn hitscan_range(&self, weapon_id: i32) -> f32 {
        weapon::hitscan_range(weapon_id).unwrap_or(-1.0)
    }

    pub fn spawn_kind(&self) -> u8 {
        self.spawn_kind
    }

    pub fn spawn_x(&self) -> f32 {
        self.spawn_x
    }

    pub fn spawn_y(&self) -> f32 {
        self.spawn_y
    }

    pub fn spawn_velocity_x(&self) -> f32 {
        self.spawn_velocity_x
    }

    pub fn spawn_velocity_y(&self) -> f32 {
        self.spawn_velocity_y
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

    /// Step the projectile forward one tick.
    /// Returns true if the projectile exploded this tick.
    pub fn step(&mut self, map: &WasmMap, cols: i32, rows: i32) -> bool {
        // Reset explosion state each tick - did_explode() only returns true for ONE tick
        self.exploded = false;

        let bounds = calculate_bounds(cols, rows);
        if let Some(explosion) = step_projectile(&mut self.inner, &map.inner, bounds) {
            self.exploded = true;
            self.explosion_x = explosion.x;
            self.explosion_y = explosion.y;
            true
        } else {
            false
        }
    }

    /// Import state from host (for sync with server).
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
        // Reset explosion state on server sync
        self.exploded = false;
    }

    /// Export state to host array for bulk reads (render data only).
    /// Format: [kind, x, y, prev_x, prev_y, vx, vy, age, active, exploded, exp_x, exp_y]
    ///
    /// IDs are NOT included - use get_id() and get_owner_id() for correct u64/BigInt values.
    /// This avoids f32 precision loss for IDs > 2^24.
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

    pub fn did_explode(&self) -> bool {
        self.exploded
    }

    pub fn get_x(&self) -> f32 {
        self.inner.x
    }

    pub fn get_y(&self) -> f32 {
        self.inner.y
    }

    pub fn get_prev_x(&self) -> f32 {
        self.inner.prev_x
    }

    pub fn get_prev_y(&self) -> f32 {
        self.inner.prev_y
    }

    pub fn get_velocity_x(&self) -> f32 {
        self.inner.velocity_x
    }

    pub fn get_velocity_y(&self) -> f32 {
        self.inner.velocity_y
    }

    pub fn get_explosion_x(&self) -> f32 {
        self.explosion_x
    }

    pub fn get_explosion_y(&self) -> f32 {
        self.explosion_y
    }

    pub fn get_id(&self) -> u64 {
        self.inner.id
    }

    pub fn get_kind(&self) -> u8 {
        self.inner.kind.as_u8()
    }

    pub fn get_owner_id(&self) -> u64 {
        self.inner.owner_id
    }

    pub fn get_age(&self) -> i32 {
        self.inner.age
    }
}

/// Apply explosion knockback to a player state.
/// Returns the damage falloff (0.0-1.0) if player was in radius, -1.0 otherwise.
#[wasm_bindgen]
pub fn wasm_apply_knockback(
    player: &mut WasmPlayerState,
    explosion_x: f32,
    explosion_y: f32,
    explosion_kind: u8,
    owner_id: u64,
) -> f32 {
    let kind = ProjectileKind::from_u8(explosion_kind).unwrap_or(ProjectileKind::Rocket);
    let explosion = physics_core::projectile::Explosion {
        x: explosion_x,
        y: explosion_y,
        kind,
        owner_id,
    };
    apply_knockback(&mut player.inner, &explosion).unwrap_or(-1.0)
}

#[wasm_bindgen]
pub fn wasm_apply_knockback_scaled(
    player: &mut WasmPlayerState,
    explosion_x: f32,
    explosion_y: f32,
    explosion_kind: u8,
    owner_id: u64,
    push_scale: f32,
) -> f32 {
    let kind = ProjectileKind::from_u8(explosion_kind).unwrap_or(ProjectileKind::Rocket);
    let explosion = physics_core::projectile::Explosion {
        x: explosion_x,
        y: explosion_y,
        kind,
        owner_id,
    };
    apply_knockback_with_scale(&mut player.inner, &explosion, push_scale).unwrap_or(-1.0)
}

#[wasm_bindgen]
pub fn get_explosion_base_damage(explosion_kind: u8) -> f32 {
    let kind = ProjectileKind::from_u8(explosion_kind).unwrap_or(ProjectileKind::Rocket);
    physics_core::explosion::base_damage(kind)
}

// Constants getters for JS
#[wasm_bindgen]
pub fn get_tick_millis() -> u32 {
    constants::TICK_MILLIS as u32
}

#[wasm_bindgen]
pub fn get_grenade_fuse() -> i32 {
    constants::GRENADE_FUSE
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
pub fn get_bounds_margin() -> f32 {
    constants::BOUNDS_MARGIN
}

#[wasm_bindgen]
pub fn get_self_hit_grace() -> i32 {
    constants::SELF_HIT_GRACE
}

#[wasm_bindgen]
pub fn get_grenade_hit_grace() -> i32 {
    constants::GRENADE_HIT_GRACE
}

#[wasm_bindgen]
pub fn get_explosion_radius() -> f32 {
    constants::EXPLOSION_RADIUS
}

#[wasm_bindgen]
pub fn get_plasma_splash_damage() -> f32 {
    constants::PLASMA_SPLASH_DMG
}

#[wasm_bindgen]
#[inline(never)]
pub fn get_plasma_splash_radius() -> f32 {
    constants::PLASMA_SPLASH_RADIUS
}

#[wasm_bindgen]
pub fn get_plasma_splash_push() -> f32 {
    constants::PLASMA_SPLASH_PUSH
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
pub fn get_shotgun_spread() -> f32 {
    constants::SHOTGUN_SPREAD
}

#[wasm_bindgen]
pub fn get_shotgun_range() -> f32 {
    constants::SHOTGUN_RANGE
}

#[wasm_bindgen]
pub fn get_shotgun_bonus_base() -> f32 {
    constants::SHOTGUN_BONUS_BASE
}

#[wasm_bindgen]
pub fn get_shotgun_bonus_max() -> f32 {
    constants::SHOTGUN_BONUS_MAX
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
pub fn get_machine_range() -> f32 {
    constants::MACHINE_RANGE
}

#[wasm_bindgen]
pub fn get_rail_range() -> f32 {
    constants::RAIL_RANGE
}

#[wasm_bindgen]
#[inline(never)]
pub fn get_hit_radius_rocket() -> f32 {
    constants::HIT_RADIUS_ROCKET
}

#[wasm_bindgen]
pub fn get_hit_radius_bfg() -> f32 {
    constants::HIT_RADIUS_BFG
}

#[wasm_bindgen]
pub fn get_hit_radius_grenade() -> f32 {
    constants::HIT_RADIUS_GRENADE
}

#[wasm_bindgen]
pub fn get_hit_radius_plasma() -> f32 {
    constants::HIT_RADIUS_PLASMA
}

#[wasm_bindgen]
pub fn get_projectile_aabb_radius_scale() -> f32 {
    constants::PROJECTILE_AABB_RADIUS_SCALE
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
pub fn get_full_ammo(weapon_id: u8) -> i32 {
    constants::FULL_AMMO
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(0)
}

#[wasm_bindgen]
pub fn get_max_ammo(weapon_id: u8) -> i32 {
    constants::MAX_AMMO
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(0)
}

#[wasm_bindgen]
pub fn get_weapon_respawn(weapon_id: u8) -> i32 {
    constants::WEAPON_RESPAWN
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(0)
}

#[wasm_bindgen]
pub fn get_bfg_initial_delay() -> i32 {
    constants::BFG_INITIAL_DELAY
}

#[wasm_bindgen]
pub fn get_pickup_ammo(weapon_id: u8) -> i32 {
    constants::PICKUP_AMMO
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(0)
}

#[wasm_bindgen]
pub fn get_weapon_push(weapon_id: u8) -> f32 {
    constants::WEAPON_PUSH
        .get(weapon_id as usize)
        .copied()
        .unwrap_or(0.0)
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

// Tile size constants - JS should assert these match BRICK_WIDTH/BRICK_HEIGHT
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
pub fn get_spawn_offset_x() -> f32 {
    constants::SPAWN_OFFSET_X
}

#[wasm_bindgen]
pub fn get_player_half_h() -> f32 {
    constants::PLAYER_HALF_H
}

#[wasm_bindgen]
pub fn get_player_hitbox_half_w() -> f32 {
    constants::PLAYER_HITBOX_HALF_W
}

#[wasm_bindgen]
pub fn get_player_hitbox_top_stand() -> f32 {
    constants::PLAYER_HITBOX_TOP_STAND
}

#[wasm_bindgen]
pub fn get_player_hitbox_top_crouch() -> f32 {
    constants::PLAYER_HITBOX_TOP_CROUCH
}

#[wasm_bindgen]
pub fn get_player_hitbox_bottom() -> f32 {
    constants::PLAYER_HITBOX_BOTTOM
}

#[wasm_bindgen]
pub fn get_hitscan_aabb_padding() -> f32 {
    constants::HITSCAN_AABB_PADDING
}

#[wasm_bindgen]
pub fn get_hitscan_player_radius() -> f32 {
    constants::HITSCAN_PLAYER_RADIUS
}

#[wasm_bindgen]
pub fn get_gauntlet_player_radius() -> f32 {
    constants::GAUNTLET_PLAYER_RADIUS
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
pub fn get_armor_absorption() -> f32 {
    constants::ARMOR_ABSORPTION
}

#[wasm_bindgen]
#[inline(never)]
pub fn get_self_damage_reduction() -> f32 {
    constants::SELF_DAMAGE_REDUCTION
}

#[wasm_bindgen]
pub fn get_quad_multiplier() -> f32 {
    constants::QUAD_MULTIPLIER
}

#[wasm_bindgen]
pub fn get_quad_duration() -> i32 {
    constants::QUAD_DURATION
}

#[wasm_bindgen]
pub fn get_respawn_time() -> i32 {
    constants::RESPAWN_TIME
}

#[wasm_bindgen]
pub fn get_spawn_protection() -> i32 {
    constants::SPAWN_PROTECTION
}

/// Returns [min_x, max_x, min_y, max_y] of the player hitbox with optional padding.
#[wasm_bindgen]
pub fn wasm_player_hitbox(x: f32, y: f32, crouch: bool, padding: f32, out: &mut [f32]) {
    let aabb = physics_core::player_hitbox(x, y, crouch, padding);
    if out.len() >= 4 {
        out[0] = aabb.min_x;
        out[1] = aabb.max_x;
        out[2] = aabb.min_y;
        out[3] = aabb.max_y;
    }
}

/// Segment vs AABB intersection. Returns t in [0,1] or -1.0 if no hit.
#[wasm_bindgen]
pub fn wasm_segment_aabb_t(
    x0: f32,
    y0: f32,
    x1: f32,
    y1: f32,
    min_x: f32,
    max_x: f32,
    min_y: f32,
    max_y: f32,
) -> f32 {
    let aabb = physics_core::types::Aabb {
        min_x,
        max_x,
        min_y,
        max_y,
    };
    physics_core::segment_aabb_t(x0, y0, x1, y1, aabb).unwrap_or(-1.0)
}

fn rollout_flags(p: &PlayerState) -> f32 {
    let mut flags = 0_u32;
    if p.cache_on_ground {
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

#[wasm_bindgen]
pub struct WasmMatch {
    inner: match_rules::Match,
}

#[wasm_bindgen]
impl WasmMatch {
    #[wasm_bindgen(constructor)]
    pub fn new(mode: &str, time_limit_s: u32, frag_limit: u32, now_ms: f64) -> Self {
        let recipe = match_rules::Recipe::parse(mode, time_limit_s, frag_limit);
        Self {
            inner: match_rules::Match::new(recipe, now_ms as u64),
        }
    }

    pub fn set_recipe(&mut self, mode: &str, time_limit_s: u32, frag_limit: u32, now_ms: f64) {
        let recipe = match_rules::Recipe::parse(mode, time_limit_s, frag_limit);
        self.inner.set_recipe(recipe, now_ms as u64);
    }

    pub fn restart(&mut self, now_ms: f64) {
        self.inner.restart(now_ms as u64);
    }

    pub fn add_player(&mut self, id: f64, name: &str) {
        self.inner.add_player(id as u64, name);
    }

    pub fn remove_player(&mut self, id: f64) {
        self.inner.remove_player(id as u64);
    }

    pub fn set_ready(&mut self, id: f64, ready: bool) {
        self.inner.set_ready(id as u64, ready);
    }

    pub fn record_shot(&mut self, id: f64) {
        self.inner.record_shot(id as u64);
    }

    pub fn record_hit(&mut self, id: f64) {
        self.inner.record_hit(id as u64);
    }

    pub fn record_kill(&mut self, victim: f64, attacker: f64) -> bool {
        let attacker = (attacker >= 0.0).then_some(attacker as u64);
        self.inner.record_kill(victim as u64, attacker)
    }

    pub fn step(&mut self, now_ms: f64) {
        self.inner.step(now_ms as u64);
    }

    pub fn frozen(&self) -> bool {
        self.inner.frozen()
    }

    pub fn take_reset(&mut self) -> bool {
        self.inner.take_reset()
    }

    pub fn version(&self) -> f64 {
        self.inner.version() as f64
    }

    pub fn state_json(&self) -> String {
        self.inner.to_json()
    }
}
