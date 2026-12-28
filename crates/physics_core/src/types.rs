use serde::{Deserialize, Serialize};

use crate::constants::{DEFAULT_AMMO, RESPAWN_TIME, SPEED_JUMP_X, TEAM_RESPAWN_TIME, WEAPON_COUNT};
use crate::movement::Contacts;
use crate::tilemap::TileMap;

#[derive(Clone, Copy, Default)]
pub struct PlayerInput {
    pub key_up: bool,
    pub key_down: bool,
    pub key_left: bool,
    pub key_right: bool,
}

#[derive(Clone, Copy, Debug, Default)]
pub struct Aabb {
    pub min_x: f32,
    pub max_x: f32,
    pub min_y: f32,
    pub max_y: f32,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct PlayerState {
    pub id: u64,
    pub x: f32,
    pub y: f32,
    pub prev_x: f32,
    pub prev_y: f32,
    pub velocity_x: f32,
    pub velocity_y: f32,
    pub key_up: bool,
    pub key_down: bool,
    pub key_left: bool,
    pub key_right: bool,
    pub crouch: bool,
    pub doublejump_countdown: i32,
    pub speed_jump: i32,
    pub contacts: Contacts,
    pub health: i32,
    pub armor: i32,
    pub dead: bool,
    pub respawn_timer: i32,
    pub spawn_protection: i32,
    pub aim_angle: f32,
    pub facing_left: bool,
    pub current_weapon: i32,
    pub fire_cooldown: i32,
    pub weapons: [bool; WEAPON_COUNT],
    pub ammo: [i32; WEAPON_COUNT],
    pub boosted: bool,
    pub boost_timer: i32,
    pub last_key_up: bool,
    pub last_was_jump: bool,
    pub speed_jump_dir: i32,
    pub team: u8,
    pub one_shot: bool,
}

impl PlayerState {
    pub fn new(id: u64) -> Self {
        Self {
            id,
            x: 0.0,
            y: 0.0,
            prev_x: 0.0,
            prev_y: 0.0,
            velocity_x: 0.0,
            velocity_y: 0.0,
            key_up: false,
            key_down: false,
            key_left: false,
            key_right: false,
            crouch: false,
            doublejump_countdown: 0,
            speed_jump: 0,
            contacts: Contacts::default(),
            health: 100,
            armor: 0,
            dead: false,
            respawn_timer: 0,
            spawn_protection: 0,
            aim_angle: 0.0,
            facing_left: false,
            current_weapon: 1,
            fire_cooldown: 0,
            weapons: DEFAULT_AMMO.map(|ammo| ammo != 0),
            ammo: DEFAULT_AMMO,
            boosted: false,
            boost_timer: 0,
            last_key_up: false,
            last_was_jump: false,
            speed_jump_dir: 0,
            team: 0,
            one_shot: false,
        }
    }

    pub fn is_sound(&self) -> bool {
        (0..SPEED_JUMP_X.len() as i32).contains(&self.speed_jump)
    }

    pub fn move_to<M: TileMap + ?Sized>(&mut self, x: f32, y: f32, map: &M) {
        self.x = x;
        self.y = y;
        self.contacts = Contacts::at(map, x, y);
    }

    pub fn is_on_ground(&self) -> bool {
        self.contacts.floor
    }

    pub fn die(&mut self) {
        self.dead = true;
        self.respawn_timer = if self.team == 0 {
            RESPAWN_TIME
        } else {
            TEAM_RESPAWN_TIME
        };
    }

    pub fn tick_timers(&mut self) {
        if self.fire_cooldown > 0 {
            self.fire_cooldown -= 1;
        }
        if self.spawn_protection > 0 {
            self.spawn_protection -= 1;
        }
        if self.dead && self.respawn_timer > 0 {
            self.respawn_timer -= 1;
        }
        if self.boosted {
            self.boost_timer -= 1;
            if self.boost_timer <= 0 {
                self.boosted = false;
            }
        }
    }
}

#[inline]
pub fn trunc_i32(value: f32) -> i32 {
    value.trunc() as i32
}

pub fn player_hitbox(x: f32, y: f32, crouch: bool, padding: f32) -> Aabb {
    use crate::constants::{
        PLAYER_HITBOX_BOTTOM, PLAYER_HITBOX_HALF_W, PLAYER_HITBOX_TOP_CROUCH,
        PLAYER_HITBOX_TOP_STAND,
    };
    let half_w = PLAYER_HITBOX_HALF_W + padding;
    let top = if crouch {
        PLAYER_HITBOX_TOP_CROUCH
    } else {
        PLAYER_HITBOX_TOP_STAND
    } + padding;
    let bottom = PLAYER_HITBOX_BOTTOM + padding;
    Aabb {
        min_x: x - half_w,
        max_x: x + half_w,
        min_y: y - top,
        max_y: y + bottom,
    }
}

fn clip_axis(
    origin: f32,
    delta: f32,
    min: f32,
    max: f32,
    t_min: &mut f32,
    t_max: &mut f32,
) -> bool {
    if delta.abs() < f32::EPSILON {
        return origin >= min && origin <= max;
    }
    let inv = 1.0 / delta;
    let mut t1 = (min - origin) * inv;
    let mut t2 = (max - origin) * inv;
    if t1 > t2 {
        std::mem::swap(&mut t1, &mut t2);
    }
    *t_min = (*t_min).max(t1);
    *t_max = (*t_max).min(t2);
    *t_min <= *t_max
}

pub fn segment_aabb_t(x0: f32, y0: f32, x1: f32, y1: f32, aabb: Aabb) -> Option<f32> {
    let dx = x1 - x0;
    let dy = y1 - y0;
    let mut t_min = 0.0_f32;
    let mut t_max = 1.0_f32;
    if !clip_axis(x0, dx, aabb.min_x, aabb.max_x, &mut t_min, &mut t_max) {
        return None;
    }
    if !clip_axis(y0, dy, aabb.min_y, aabb.max_y, &mut t_min, &mut t_max) {
        return None;
    }
    Some(t_min.clamp(0.0, 1.0))
}
