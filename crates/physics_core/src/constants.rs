use std::ops::RangeInclusive;

pub const TICK_MILLIS: u64 = 20;
pub const TICK_RATE_HZ: u64 = 1000 / TICK_MILLIS;
pub const WEAPON_COUNT: usize = 9;

pub const TILE_W: f32 = 32.0;
pub const TILE_H: f32 = 16.0;

pub const PLAYER_HALF_H: f32 = 24.0;
pub const PLAYER_HITBOX_HALF_W: f32 = 12.0;
pub const PLAYER_HITBOX_TOP_STAND: f32 = 24.0;
pub const PLAYER_HITBOX_TOP_CROUCH: f32 = 8.0;
pub const PLAYER_HITBOX_BOTTOM: f32 = 22.0;
pub const HITSCAN_AABB_PADDING: f32 = 2.0;

pub const PLAYER_MAX_VELOCITY_X: f32 = 3.0;
pub const PLAYER_VELOCITY_CLAMP: f32 = 5.0;

pub const BODY_HALF_W: f32 = 9.0;
pub const CROUCH_BODY_HALF_W: f32 = 8.0;
pub const WALL_REACH: f32 = 11.0;
pub const WALL_REST_LEFT: f32 = 9.0;
pub const WALL_REST_RIGHT: f32 = 22.0;

pub const GRAVITY: f32 = 0.056;
pub const RISE_DRAG: f32 = 1.11;
pub const FALL_GAIN: f32 = 1.1;
pub const GROUND_DRAG: f32 = 1.14;
pub const AIR_DRAG: f32 = 1.025;
pub const STOP_SPEED: f32 = 0.2;
pub const RUN_ACCELERATION: f32 = 0.35;
pub const TURN_ACCELERATION: f32 = 0.8;
pub const CROUCH_SPEED_PENALTY: f32 = 1.0;

pub const JUMP_SPEED: f32 = 2.9;
pub const DOUBLE_JUMP_SPEED: f32 = 3.0;
pub const JUMP_DELAY: i32 = 14;
pub const HEAD_BUMP_DELAY: i32 = 3;
pub const DOUBLE_JUMP_WINDOW: RangeInclusive<i32> = 5..=10;
pub const JUMP_PAD_SPEED: f32 = 5.0;
pub const FEET_REACH: f32 = 23.0;
pub const SPEED_JUMP_Y: [f32; 7] = [0.0, 0.0, 0.4, 0.8, 1.0, 1.2, 1.4];
pub const SPEED_JUMP_X: [f32; 7] = [0.0, 0.33, 0.8, 1.1, 1.4, 1.8, 2.2];

pub const DEFAULT_AMMO: [i32; WEAPON_COUNT] = [-1, 100, 0, 3, 5, 0, 0, 0, 0];
pub const FULL_AMMO: [i32; WEAPON_COUNT] = [-1, 100, 10, 5, 20, 10, 30, 50, 2];
pub const PICKUP_AMMO: [i32; WEAPON_COUNT] = [-1, 50, 10, 5, 5, 5, 30, 50, 2];
pub const MAX_AMMO: [i32; WEAPON_COUNT] = [-1, 150, 20, 10, 20, 10, 60, 100, 2];
pub const WEAPON_RESPAWN: [i32; WEAPON_COUNT] = [400, 400, 400, 400, 400, 400, 400, 400, 1500];
pub const BFG_INITIAL_DELAY: i32 = 750;

pub const MAX_HEALTH: i32 = 100;
pub const MAX_ARMOR: i32 = 200;
pub const MEGA_HEALTH: i32 = 200;
pub const ARMOR_ABSORPTION: f32 = 0.67;
pub const SELF_DAMAGE_REDUCTION: f32 = 0.5;
pub const BOOST_MULTIPLIER: f32 = 3.0;
pub const BOOST_DURATION: i32 = 900;
pub const LAVA_DAMAGE: i32 = 10;
pub const LAVA_DAMAGE_TICKS: u64 = 10;
pub const RESPAWN_TIME: i32 = 100;
pub const TEAM_RESPAWN_TIME: i32 = 150;
pub const SPAWN_PROTECTION: i32 = 120;

// Weapon pivot (shoulder grip) relative to the body centre, facing right
pub const WEAPON_PIVOT_STAND: (f32, f32) = (1.0, -3.0);
pub const WEAPON_PIVOT_CROUCH: (f32, f32) = (7.5, 6.5);
pub const MUZZLE_WALL_GAP: f32 = 1.0;

// Barrel length from pivot to muzzle (Gauntlet, Machine, Shotgun, Grenade, Rocket, Rail, Plasma, Shaft, Bfg)
pub const BARREL_LENGTH: [f32; WEAPON_COUNT] =
    [11.0, 20.0, 21.0, 19.0, 24.0, 28.0, 21.0, 21.0, 25.0];

// Projectile physics
pub const GRENADE_FUSE: i32 = 110;
pub const ROCKET_LIFETIME_TICKS: i32 = 750;
pub const BFG_LIFETIME_TICKS: i32 = 750;
pub const BOUNDS_MARGIN: f32 = 100.0;
pub const SELF_HIT_GRACE: i32 = 8;
pub const GRENADE_HIT_GRACE: i32 = 12;

pub const GRENADE_GRAVITY: f32 = 0.12;
pub const GRENADE_LOFT: f32 = 1.5;
pub const GRENADE_AIR_DRAG: f32 = 0.997;
pub const GRENADE_WALL_RESTITUTION: f32 = 0.55;
pub const GRENADE_FLOOR_RESTITUTION: f32 = 0.45;
pub const GRENADE_GROUND_FRICTION: f32 = 0.88;
pub const GRENADE_REST_SPEED: f32 = 0.6;
pub const GRENADE_MAX_FALL_SPEED: f32 = 7.0;

pub const PLASMA_SPLASH_DMG: f32 = 10.0;
pub const PLASMA_SPLASH_RADIUS: f32 = 10.0;
pub const PLASMA_SPLASH_KNOCKBACK: f32 = 1.5;

// Weapon constants
pub const SHOTGUN_PELLETS: usize = 11;
pub const SHOTGUN_SPREAD: f32 = 0.22;
pub const SHOTGUN_RANGE: f32 = 320.0;
pub const SHOTGUN_BONUS_BASE: f32 = 180.0;
pub const SHOTGUN_BONUS_MAX: f32 = 3.0;
pub const GAUNTLET_RANGE: f32 = 3.0;
pub const SHAFT_RANGE: f32 = TILE_W * 2.5;
pub const MACHINE_RANGE: f32 = 1000.0;
pub const RAIL_RANGE: f32 = 2000.0;
pub const GAUNTLET_PLAYER_RADIUS: f32 = 10.0;
pub const PICKUP_RADIUS: f32 = 16.0;

// Hit radii for projectiles
pub const HIT_RADIUS_ROCKET: f32 = 28.0;
pub const HIT_RADIUS_BFG: f32 = 28.0;
pub const HIT_RADIUS_GRENADE: f32 = 16.0;
pub const HIT_RADIUS_PLASMA: f32 = 20.0;
// Scale circle hit radii when expanding AABB for point-vs-expanded-box checks.
pub const PROJECTILE_AABB_RADIUS_SCALE: f32 = 0.70710677;

// Weapon damage values (Gauntlet, Machine, Shotgun, Grenade, Rocket, Rail, Plasma, Shaft, Bfg)
pub const DAMAGE: [f32; WEAPON_COUNT] = [50.0, 7.0, 7.0, 100.0, 100.0, 90.0, 20.0, 8.0, 110.0];

// Splash radius per weapon (Gauntlet, Machine, Shotgun, Grenade, Rocket, Rail, Plasma, Shaft, Bfg)
pub const SPLASH_RADIUS: [f32; WEAPON_COUNT] = [0.0, 0.0, 0.0, 60.0, 60.0, 0.0, 0.0, 0.0, 65.0];

// Per-weapon knockback (Gauntlet, Machine, Shotgun, Grenade, Rocket, Rail, Plasma, Shaft, Bfg)
pub const WEAPON_KNOCKBACK: [f32; WEAPON_COUNT] = [0.0, 0.3, 0.05, 3.0, 3.0, 1.04, 0.45, 0.54, 3.0];

// Projectile speeds (only for projectile weapons, others are 0)
pub const PROJECTILE_SPEED: [f32; WEAPON_COUNT] = [0.0, 0.0, 0.0, 5.5, 7.0, 0.0, 8.0, 0.0, 8.0];

// Fire rate in ticks
pub const FIRE_RATE: [i32; WEAPON_COUNT] = [20, 5, 50, 40, 40, 75, 5, 3, 45];
