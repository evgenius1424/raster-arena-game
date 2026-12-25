use std::f32::consts::FRAC_PI_2;

use crate::constants::{
    DOUBLE_JUMP_SPEED, JUMP_DELAY, JUMP_SPEED, PLAYER_MAX_VELOCITY_X, PLAYER_VELOCITY_CLAMP,
    SPEED_JUMP_X, SPEED_JUMP_Y, WEAPON_COUNT,
};
use crate::movement::{
    begin_step, bounce, crouch, fall, run, slow_down, teleport, travel, CROUCH_TOP_SPEED,
};
use crate::projectile::{Projectile, ProjectileKind};
use crate::tilemap::{Tile, TileMap};
use crate::types::{PlayerInput, PlayerState};

pub const PROJECTILE_SPEED: [f32; WEAPON_COUNT] = [0.0, 0.0, 0.0, 3.0, 6.0, 0.0, 7.0, 0.0, 7.0];
pub const HIT_KNOCKBACK: [f32; WEAPON_COUNT] =
    [60.0, 15.0, 7.0, 100.0, 100.0, 75.0, 28.0, 22.0, 100.0];
pub const BLAST_RADIUS: f32 = 60.0;
pub const GRENADE_FUSE: i32 = 100;

const KNOCKBACK_X: f32 = 1.0 / 50.0;
const KNOCKBACK_Y: f32 = 1.0 / 60.0;
const BOOST_KNOCKBACK: f32 = 2.0;
const PLASMA_BLAST_KNOCKBACK: f32 = 14.0;

const DOUBLE_JUMP_FROM: i32 = 5;
const LANDING_GRACE: i32 = 5;
const SLOWING_FROM: i32 = 6;
const RESTED: i32 = 150;
const JUMPED: i32 = 255;

const PITCH_STEPS: f32 = 64.0;
const PITCH_LIMIT: f32 = 100.0;
const GRENADE_GRAVITY: f32 = 0.05;
const GRENADE_RISE_DRAG: f32 = 1.025;
const GRENADE_AIR_DRAG: f32 = 1.003;
const GRENADE_BOUNCE_DRAG: f32 = 1.07;
const GRENADE_RADIUS: f32 = 4.0;
const GRENADE_REST_SPEED: f32 = 0.3;
const GRENADE_MAX_X: f32 = 7.0;
const GRENADE_MAX_Y: f32 = 5.0;

pub fn step_player<M: TileMap + ?Sized>(player: &mut PlayerState, input: PlayerInput, map: &M) {
    if !begin_step(player, input) {
        return;
    }
    crouch(player);
    fall(player);
    slow_down(player);
    travel(player, 0.0, map);
    teleport(player, map);
    player.doublejump_countdown = (player.doublejump_countdown - 1).max(0);
    if player.is_on_ground() {
        player.velocity_y = 0.0;
        player.ground_ticks = (player.ground_ticks + 1).min(JUMPED);
    } else {
        player.ground_ticks = 0;
    }

    jump(player);
    bounce(player, map);
    lose_speed(player);
    run(player, top_speed(player));
}

pub fn blast_knockback(kind: ProjectileKind) -> f32 {
    match kind {
        ProjectileKind::Plasma => PLASMA_BLAST_KNOCKBACK,
        _ => HIT_KNOCKBACK[4],
    }
}

pub fn knock_back(player: &mut PlayerState, from_x: f32, from_y: f32, force: f32, boosted: bool) {
    let force = if boosted {
        force * BOOST_KNOCKBACK
    } else {
        force
    };
    let away = |delta: f32| if delta == 0.0 { 0.0 } else { delta.signum() };
    let velocity_x = player.velocity_x + away(player.x - from_x) * force * KNOCKBACK_X;
    let velocity_y = player.velocity_y + away(player.y - from_y) * force * KNOCKBACK_Y;
    player.velocity_x = velocity_x.clamp(-PLAYER_VELOCITY_CLAMP, PLAYER_VELOCITY_CLAMP);
    player.velocity_y = velocity_y.clamp(-PLAYER_VELOCITY_CLAMP, PLAYER_VELOCITY_CLAMP);
}

pub fn throw_grenade(aim_angle: f32) -> (f32, f32) {
    let (sin, cos) = (crate::trig::sin(aim_angle), crate::trig::cos(aim_angle));
    let angle = crate::trig::atan2(sin, cos.abs()).clamp(-FRAC_PI_2, FRAC_PI_2);
    let pitch = (angle * PITCH_STEPS).clamp(-PITCH_LIMIT, PITCH_LIMIT);
    let forward = ((PITCH_LIMIT - pitch.abs()) / 50.0 * 2.7).min(3.0);
    (
        if cos < 0.0 { -forward } else { forward },
        (pitch / 17.0).clamp(-4.0, 4.0),
    )
}

pub fn step_grenade(grenade: &mut Projectile, map: &impl TileMap) {
    let solid = |x: f32, y: f32| map.tile_at(x, y) == Tile::Solid;
    let resting = grenade.velocity_x.abs() < GRENADE_REST_SPEED
        && grenade.velocity_y.abs() < GRENADE_REST_SPEED
        && solid(grenade.x, grenade.y + GRENADE_RADIUS);
    if resting {
        grenade.velocity_x = 0.0;
        return;
    }

    grenade.velocity_y += GRENADE_GRAVITY;
    if grenade.velocity_y < 0.0 {
        grenade.velocity_y /= GRENADE_RISE_DRAG;
    }
    grenade.velocity_x /= GRENADE_AIR_DRAG;
    grenade.x += grenade.velocity_x;
    grenade.y += grenade.velocity_y;

    if solid(grenade.x, grenade.y) {
        grenade.velocity_y = -grenade.velocity_y;
        grenade.x = grenade.prev_x;
        grenade.y = grenade.prev_y;
    }
    let speed_x = grenade.velocity_x.abs();
    if solid(grenade.x - GRENADE_RADIUS, grenade.y) {
        grenade.velocity_x = speed_x / GRENADE_BOUNCE_DRAG;
    } else if solid(grenade.x + GRENADE_RADIUS, grenade.y) {
        grenade.velocity_x = -speed_x / GRENADE_BOUNCE_DRAG;
    }
    let speed_y = grenade.velocity_y.abs();
    if solid(grenade.x, grenade.y - GRENADE_RADIUS) {
        grenade.velocity_y = speed_y;
        grenade.velocity_x /= GRENADE_BOUNCE_DRAG;
    } else if solid(grenade.x, grenade.y + GRENADE_RADIUS) {
        grenade.velocity_y = -speed_y;
        grenade.velocity_x /= GRENADE_BOUNCE_DRAG;
    }
    grenade.velocity_x = grenade.velocity_x.clamp(-GRENADE_MAX_X, GRENADE_MAX_X);
    grenade.velocity_y = grenade.velocity_y.clamp(-GRENADE_MAX_Y, GRENADE_MAX_Y);
}

fn jump(player: &mut PlayerState) {
    if !player.key_up || player.contacts.ceiling || !player.is_on_ground() {
        return;
    }
    if player.ground_ticks < LANDING_GRACE {
        player.speed_jump = (player.speed_jump + 1).min(SPEED_JUMP_Y.len() as i32 - 1);
    }
    player.ground_ticks = JUMPED;

    let speed = if player.doublejump_countdown >= DOUBLE_JUMP_FROM {
        player.doublejump_countdown = JUMP_DELAY;
        player.crouch = false;
        DOUBLE_JUMP_SPEED
    } else {
        if player.doublejump_countdown == 0 {
            player.doublejump_countdown = JUMP_DELAY;
        }
        JUMP_SPEED
    };
    player.velocity_y = SPEED_JUMP_Y[player.speed_jump as usize] - speed;
}

fn lose_speed(player: &mut PlayerState) {
    let too_slow = player.velocity_x.abs() < PLAYER_MAX_VELOCITY_X;
    if too_slow || (SLOWING_FROM..RESTED).contains(&player.ground_ticks) {
        player.speed_jump = (player.speed_jump - 1).max(0);
    }
}

fn top_speed(player: &PlayerState) -> f32 {
    if player.crouch {
        CROUCH_TOP_SPEED
    } else {
        PLAYER_MAX_VELOCITY_X + SPEED_JUMP_X[player.speed_jump as usize]
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::constants::{PLAYER_HALF_H, TILE_H, TILE_W};
    use crate::tilemap::{FlatTileMap, Physics};

    const FLOOR_ROW: usize = 20;

    fn hall(wall: impl Fn(usize, usize) -> bool) -> FlatTileMap {
        let row = |row: usize| -> String {
            (0..200)
                .map(|col| {
                    let edge = row == 0 || row >= FLOOR_ROW || col == 0 || col == 199;
                    if edge || wall(col, row) {
                        '0'
                    } else {
                        ' '
                    }
                })
                .collect()
        };
        let text: Vec<String> = (0..=FLOOR_ROW).map(row).collect();
        FlatTileMap::from_text(&text.join("\n")).with_physics(Physics::Nfk)
    }

    fn standing_at(x: f32, map: &FlatTileMap) -> PlayerState {
        let mut player = PlayerState::new(1);
        player.move_to(x, FLOOR_ROW as f32 * TILE_H - PLAYER_HALF_H, map);
        player.ground_ticks = JUMPED;
        player
    }

    fn keys(key_up: bool, key_right: bool) -> PlayerInput {
        PlayerInput {
            key_up,
            key_right,
            ..PlayerInput::default()
        }
    }

    #[test]
    fn running_jumps_build_speed_and_standing_loses_it() {
        let map = hall(|_, _| false);
        let mut player = standing_at(64.0, &map);
        for _ in 0..20 {
            crate::step_player(&mut player, keys(false, true), &map);
        }
        assert_eq!(player.velocity_x, PLAYER_MAX_VELOCITY_X);
        crate::step_player(&mut player, keys(true, true), &map);
        assert_eq!(player.speed_jump, 0);
        for _ in 0..500 {
            crate::step_player(&mut player, keys(true, true), &map);
        }
        assert_eq!(player.speed_jump, 6);
        assert!(player.velocity_x >= PLAYER_VELOCITY_CLAMP);
        for _ in 0..100 {
            crate::step_player(&mut player, keys(false, true), &map);
        }
        assert_eq!(player.speed_jump, 0);
        assert_eq!(player.velocity_x, PLAYER_MAX_VELOCITY_X);
    }

    #[test]
    fn a_jump_soon_after_landing_keeps_the_speed() {
        let map = hall(|_, _| false);
        let level_after = |wait: i32| {
            let mut player = standing_at(64.0, &map);
            player.velocity_x = 4.1;
            player.speed_jump = 3;
            player.ground_ticks = 1;
            for _ in 1..wait {
                crate::step_player(&mut player, keys(false, true), &map);
            }
            crate::step_player(&mut player, keys(true, true), &map);
            player.speed_jump
        };
        assert_eq!(level_after(1), 4);
        assert_eq!(level_after(3), 4);
        assert!(level_after(8) < 3);
    }

    #[test]
    fn a_blast_above_throws_the_player_down() {
        let mut player = PlayerState::new(1);
        knock_back(&mut player, 10.0, -10.0, 100.0, false);
        assert_eq!(player.velocity_x, -2.0);
        assert!((player.velocity_y - 5.0 / 3.0).abs() < 1e-4);
    }

    #[test]
    fn grenades_keep_bouncing_and_stay_out_of_walls() {
        let map = hall(|_, _| false);
        let (velocity_x, velocity_y) = throw_grenade(0.0);
        assert_eq!((velocity_x, velocity_y), (3.0, 0.0));
        let mut grenade = Projectile::new(
            1,
            ProjectileKind::Grenade,
            100.0,
            240.0,
            velocity_x,
            velocity_y,
            1,
        );
        let mut bounces = 0;
        let mut falling = false;
        let mut exploded_at = 0;
        for tick in 1..=GRENADE_FUSE + 1 {
            if crate::step_projectile(&mut grenade, &map, (9000.0, 9000.0)).is_some() {
                exploded_at = tick;
            }
            assert!(!map.is_solid((grenade.x / TILE_W) as i32, (grenade.y / TILE_H) as i32));
            bounces += i32::from(falling && grenade.velocity_y < 0.0);
            falling = grenade.velocity_y > 0.0;
        }
        assert!(bounces >= 1);
        assert_eq!(exploded_at, GRENADE_FUSE + 1);
    }
}
