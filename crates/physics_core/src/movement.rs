use crate::constants::{
    AIR_DRAG, BODY_HALF_W, CROUCH_BODY_HALF_W, CROUCH_SPEED_PENALTY, DOUBLE_JUMP_SPEED,
    DOUBLE_JUMP_WINDOW, FALL_GAIN, FEET_REACH, GRAVITY, GROUND_DRAG, HEAD_BUMP_DELAY, JUMP_DELAY,
    JUMP_PAD_SPEED, JUMP_SPEED, LANDING_GRACE, PLAYER_HALF_H, PLAYER_MAX_VELOCITY_X,
    PLAYER_VELOCITY_CLAMP, RISE_DRAG, RUN_ACCELERATION, SPEED_JUMP_X, SPEED_JUMP_Y, STOP_SPEED,
    TILE_H, TILE_W, TURN_ACCELERATION, WALL_REACH, WALL_REST_LEFT, WALL_REST_RIGHT,
};
use crate::tilemap::{Tile, TileMap};
use crate::types::{trunc_i32, PlayerInput, PlayerState};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct Contacts {
    pub floor: bool,
    pub ceiling: bool,
    pub low_ceiling: bool,
}

impl Contacts {
    pub fn at<M: TileMap + ?Sized>(map: &M, x: f32, y: f32) -> Self {
        let row = |offset: f32| trunc_i32((y + offset) / TILE_H);
        let touches = |half_w: f32, row: i32| {
            [x - half_w, x + half_w].map(|side| map.is_solid(trunc_i32(side / TILE_W), row))
        };
        let surface = |half_w: f32, outside: f32, inside: f32| {
            let [left, right] = touches(half_w, row(outside));
            let [left_buried, right_buried] = touches(half_w, row(inside));
            (left && !left_buried) || (right && !right_buried)
        };
        let blocked = |offset: f32| touches(CROUCH_BODY_HALF_W, row(offset)).contains(&true);

        Self {
            floor: row(25.0) >= map.rows()
                || surface(BODY_HALF_W, 25.0, 23.0)
                || surface(BODY_HALF_W, 24.0, 8.0),
            ceiling: row(-25.0) < 0
                || surface(BODY_HALF_W, -25.0, -23.0)
                || surface(BODY_HALF_W, -24.0, -8.0),
            low_ceiling: surface(CROUCH_BODY_HALF_W, -9.0, -7.0)
                || blocked(-16.0)
                || blocked(-23.0),
        }
    }
}

pub fn step_player<M: TileMap + ?Sized>(player: &mut PlayerState, input: PlayerInput, map: &M) {
    player.key_up = input.key_up;
    player.key_down = input.key_down;
    player.key_left = input.key_left;
    player.key_right = input.key_right;
    player.prev_x = player.x;
    player.prev_y = player.y;

    player.tick_timers();
    if player.dead {
        return;
    }

    fall(player);
    slow_down(player);
    travel(player, map);
    teleport(player, map);
    player.doublejump_countdown = (player.doublejump_countdown - 1).max(0);
    if player.is_on_ground() {
        player.velocity_y = 0.0;
    }

    jump(player);
    bounce(player, map);
    crouch(player);
    run(player);
}

pub fn stands_in<M: TileMap + ?Sized>(player: &PlayerState, tile: Tile, map: &M) -> bool {
    map.tile_at(player.x, player.y + FEET_REACH) == tile
}

fn fall(player: &mut PlayerState) {
    player.velocity_y += GRAVITY;
    if player.velocity_y > -1.0 && player.velocity_y < 0.0 {
        player.velocity_y /= RISE_DRAG;
    } else if player.velocity_y > 0.0 && player.velocity_y < PLAYER_VELOCITY_CLAMP {
        player.velocity_y *= FALL_GAIN;
    }
}

fn slow_down(player: &mut PlayerState) {
    if player.velocity_x.abs() <= STOP_SPEED {
        player.velocity_x = 0.0;
    } else if run_direction(player).is_none() {
        player.velocity_x /= if player.is_on_ground() {
            GROUND_DRAG
        } else {
            AIR_DRAG
        };
    }
}

fn travel<M: TileMap + ?Sized>(player: &mut PlayerState, map: &M) {
    let (from_x, from_y) = (player.x, player.y);
    let bonus = speed_jump_bonus(player).copysign(player.velocity_x);
    let x = player.x + player.velocity_x + bonus;
    let y = player.y + player.velocity_y;
    shift(player, x, y, map);

    if player.crouch && rest_against(player, player.contacts.low_ceiling) {
        shift(player, player.x, row_middle(player.y), map);
    }

    let body_y = if player.crouch { player.y } else { from_y };
    if player.velocity_x != 0.0 && hits_wall(player, from_x, body_y, map) {
        let rest = if player.velocity_x < 0.0 {
            WALL_REST_LEFT
        } else {
            WALL_REST_RIGHT
        };
        shift(
            player,
            trunc_i32(from_x / TILE_W) as f32 * TILE_W + rest,
            player.y,
            map,
        );
        player.velocity_x = 0.0;
        player.speed_jump = 0;
    }

    let on_ground = player.is_on_ground();
    if rest_against(player, player.contacts.ceiling) && on_ground {
        shift(player, player.x, row_middle(player.y), map);
    }

    player.velocity_x = clamp_speed(player.velocity_x);
    player.velocity_y = clamp_speed(player.velocity_y);
}

fn shift<M: TileMap + ?Sized>(player: &mut PlayerState, x: f32, y: f32, map: &M) {
    let same_pixel = trunc_i32(x) == trunc_i32(player.x) && trunc_i32(y) == trunc_i32(player.y);
    if same_pixel {
        player.x = x;
        player.y = y;
    } else {
        player.move_to(x, y, map);
    }
}

fn rest_against(player: &mut PlayerState, overhead: bool) -> bool {
    let lands = player.is_on_ground() && (overhead || player.velocity_y > 0.0);
    let bumps = !lands && overhead && player.velocity_y < 0.0;
    if bumps {
        player.doublejump_countdown = HEAD_BUMP_DELAY;
    }
    if lands || bumps {
        player.velocity_y = 0.0;
    }
    lands || bumps
}

fn hits_wall<M: TileMap + ?Sized>(player: &PlayerState, from_x: f32, body_y: f32, map: &M) -> bool {
    let ahead = from_x + WALL_REACH.copysign(player.velocity_x);
    let col = trunc_i32(ahead.round() / TILE_W);
    let head = if player.crouch { TILE_H / 2.0 } else { TILE_H };
    [-head, 0.0, TILE_H]
        .into_iter()
        .any(|offset| map.is_solid(col, trunc_i32((body_y + offset).round() / TILE_H)))
}

fn jump(player: &mut PlayerState) {
    let turned = (player.key_left && player.speed_jump_dir != -1)
        || (player.key_right && player.speed_jump_dir != 1);
    if turned {
        player.speed_jump = 0;
    }
    player.ground_ticks = if player.is_on_ground() {
        (player.ground_ticks + 1).min(LANDING_GRACE + 1)
    } else {
        0
    };

    let can_jump = player.is_on_ground() && !player.contacts.ceiling && !player.last_was_jump;
    player.last_was_jump = player.key_up && can_jump;
    if !player.last_was_jump {
        if player.ground_ticks > LANDING_GRACE && !player.key_down {
            player.speed_jump = 0;
        }
    } else if DOUBLE_JUMP_WINDOW.contains(&player.doublejump_countdown) {
        double_jump(player);
    } else {
        single_jump(player);
    }
}

fn teleport<M: TileMap + ?Sized>(player: &mut PlayerState, map: &M) {
    let entered = map.tile_at(player.x, player.y);
    let Some((col, row)) = entered.exit().and_then(|exit| map.find(exit)) else {
        return;
    };
    let x = col as f32 * TILE_W + TILE_W / 2.0;
    let y = (row + 1) as f32 * TILE_H - PLAYER_HALF_H;
    player.move_to(x, y, map);
    player.prev_x = x;
    player.prev_y = y;
}

fn bounce<M: TileMap + ?Sized>(player: &mut PlayerState, map: &M) {
    if player.is_on_ground() && stands_in(player, Tile::JumpPad, map) {
        player.velocity_y = -JUMP_PAD_SPEED;
        player.speed_jump = 0;
    }
}

fn single_jump(player: &mut PlayerState) {
    if player.doublejump_countdown == 0 {
        player.doublejump_countdown = JUMP_DELAY;
    }
    player.velocity_y = SPEED_JUMP_Y[player.speed_jump as usize] - JUMP_SPEED;
    if let Some(direction) = run_direction(player) {
        player.speed_jump_dir = direction;
        player.speed_jump = (player.speed_jump + 1).min(SPEED_JUMP_Y.len() as i32 - 1);
    }
}

fn double_jump(player: &mut PlayerState) {
    let run_speed = player.velocity_x.abs() + speed_jump_bonus(player);
    player.doublejump_countdown = JUMP_DELAY;
    player.velocity_y = -DOUBLE_JUMP_SPEED - (run_speed - PLAYER_MAX_VELOCITY_X).max(0.0);
    player.crouch = false;
}

fn crouch(player: &mut PlayerState) {
    let Contacts {
        floor, low_ceiling, ..
    } = player.contacts;
    let wants_down = player.key_down && !player.key_up;
    player.crouch = (floor && low_ceiling) || (wants_down && (floor || low_ceiling));
}

fn run(player: &mut PlayerState) {
    let Some(direction) = run_direction(player) else {
        return;
    };
    let direction = direction as f32;
    let top_speed = if player.crouch {
        PLAYER_MAX_VELOCITY_X - CROUCH_SPEED_PENALTY
    } else {
        PLAYER_MAX_VELOCITY_X
    };

    if player.velocity_x * direction < 0.0 {
        player.velocity_x += direction * TURN_ACCELERATION;
    }
    let speed = player.velocity_x.abs();
    if speed < top_speed {
        player.velocity_x += direction * RUN_ACCELERATION;
    } else if speed > top_speed {
        player.velocity_x = direction * top_speed;
    }
}

fn run_direction(player: &PlayerState) -> Option<i32> {
    match (player.key_left, player.key_right) {
        (true, false) => Some(-1),
        (false, true) => Some(1),
        _ => None,
    }
}

fn speed_jump_bonus(player: &PlayerState) -> f32 {
    if player.velocity_x == 0.0 {
        return 0.0;
    }
    SPEED_JUMP_X[player.speed_jump as usize]
}

fn row_middle(y: f32) -> f32 {
    trunc_i32(y.round() / TILE_H) as f32 * TILE_H + TILE_H / 2.0
}

fn clamp_speed(speed: f32) -> f32 {
    speed.clamp(-PLAYER_VELOCITY_CLAMP, PLAYER_VELOCITY_CLAMP)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::tilemap::FlatTileMap;

    const MAP: &str = include_str!("../../../apps/client/public/maps/crucible.txt");

    fn crucible() -> FlatTileMap {
        FlatTileMap::from_text(MAP)
    }

    #[test]
    fn contacts_see_the_floor_and_the_ceiling() {
        let room = FlatTileMap::from_text("000\n0 0\n0 0\n0 0\n0 0\n000");
        let standing = Contacts::at(&room, 48.0, 56.0);
        assert!(standing.floor && !standing.ceiling);
        let against_ceiling = Contacts::at(&room, 48.0, 40.0);
        assert!(!against_ceiling.floor && against_ceiling.ceiling);
    }

    #[test]
    fn a_jump_pad_throws_higher_than_any_jump() {
        let shaft = format!("000\n{}0^0\n000", "0 0\n".repeat(20));
        let map = FlatTileMap::from_text(&shaft);
        let mut player = PlayerState::new(1);
        let floor = 22.0 * TILE_H - PLAYER_HALF_H;
        player.move_to(48.0, floor, &map);
        let mut top = floor;
        for _ in 0..200 {
            step_player(&mut player, PlayerInput::default(), &map);
            top = top.min(player.y);
        }
        assert!((190.0..240.0).contains(&(floor - top)), "{}", floor - top);
    }

    #[test]
    fn a_teleporter_keeps_speed_and_leaves_no_trail() {
        let map = FlatTileMap::from_text("0000000\n0  0  0\n0 u0  0\n0  0U 0\n0000000");
        let mut player = PlayerState::new(1);
        player.move_to(48.0, 40.0, &map);
        let input = PlayerInput {
            key_right: true,
            ..PlayerInput::default()
        };
        while player.x < 100.0 {
            step_player(&mut player, input, &map);
        }
        assert_eq!((player.x, player.y), (144.0, 40.0));
        assert_eq!((player.prev_x, player.prev_y), (player.x, player.y));
        assert!(player.velocity_x > 0.0);
    }

    #[test]
    fn a_jump_soon_after_landing_keeps_the_speed() {
        let hall = format!(
            "{}\n{}{}",
            "0".repeat(200),
            format!("0{}0\n", " ".repeat(198)).repeat(18),
            "0".repeat(200)
        );
        let map = FlatTileMap::from_text(&hall);
        let top_level = |ticks_late: i32| {
            let mut player = PlayerState::new(1);
            player.move_to(64.0, 19.0 * TILE_H - PLAYER_HALF_H, &map);
            let mut landed = 0;
            let mut best = 0;
            for _ in 0..500 {
                landed = if player.is_on_ground() { landed + 1 } else { 0 };
                let input = PlayerInput {
                    key_up: landed > ticks_late,
                    key_right: true,
                    ..PlayerInput::default()
                };
                step_player(&mut player, input, &map);
                best = best.max(player.speed_jump);
            }
            best
        };
        assert_eq!(top_level(0), 6);
        assert_eq!(top_level(LANDING_GRACE - 1), 6);
        assert_eq!(top_level(LANDING_GRACE), 1);
    }

    #[test]
    fn movement_matches_the_paths_baked_into_the_nav_graphs() {
        let map = crucible();
        let mut player = PlayerState::new(1);
        player.move_to(80.0, 424.0, &map);
        let mut random = 1_u32;
        let mut digest = 0_u64;
        for tick in 0..20_000 {
            if tick % 9 == 0 {
                random = random.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            }
            let key = |bit: u32| random >> (24 + bit) & 1 == 1;
            let input = PlayerInput {
                key_up: key(0),
                key_down: key(1) && key(4),
                key_left: key(2),
                key_right: key(3),
            };
            step_player(&mut player, input, &map);
            for value in [player.x, player.y, player.velocity_x, player.velocity_y] {
                digest = digest.rotate_left(5) ^ u64::from(value.to_bits());
                digest = digest.wrapping_mul(0x517c_c1b7_2722_0a95);
            }
        }
        assert_eq!(
            digest, 9_217_633_264_544_700_288,
            "rebake with npm run bots:bake if this is intended"
        );
    }
}
