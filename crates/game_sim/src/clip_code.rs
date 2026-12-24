use binary_protocol::{aim_from_steps, aim_to_steps, PlayerInput};
use match_rules::Match;
use physics_core::constants::SPEED_JUMP_Y;
use physics_core::projectile::Projectile;
use physics_core::tilemap::TileMap;
use physics_core::types::PlayerState;

use crate::clip::{Clip, Feat};
use crate::constants::{TILE_H, TILE_W, WEAPON_COUNT};
use crate::map::{GameMap, MapItem};
use crate::packer::{Odds, Packer, Reader, Sizes, Writer};
use crate::sim::SimState;

pub const CODE_VERSION: u8 = 1;

const MAX_BYTES: u64 = 4096;
const MAX_TICKS: u64 = 400;
const MAX_PLAYERS: u64 = 16;
const MAX_NAME: usize = 64;
const MAX_CLOCK: u64 = 1 << 40;
const MAX_COUNT: i32 = 1 << 20;
const MAX_SPEED: f32 = 200.0;
const FLAGS: usize = 6;
const PACES: usize = 8;

type Head = (u64, u64, u64, Vec<Projectile>, Match);

pub fn write(clip: &Clip) -> Vec<u8> {
    let mut out = Writer::default();
    code(&mut out, clip, &clip.start.items);
    let mut bytes = vec![CODE_VERSION];
    bytes.extend(out.finish());
    bytes
}

pub fn read(bytes: &[u8], map: &GameMap, items: &[MapItem]) -> Option<Clip> {
    let (&CODE_VERSION, code_bytes) = bytes.split_first()? else {
        return None;
    };
    let blank = Clip::blank();
    let clip = code(&mut Reader::new(code_bytes), &blank, items)?;
    is_sound(&clip, map).then_some(clip)
}

fn code(p: &mut dyn Packer, clip: &Clip, items: &[MapItem]) -> Option<Clip> {
    let sizes = &mut Sizes::default();
    let start = &clip.start;
    let players = p.number(sizes, start.players.len() as u64);
    let ticks = p.number(sizes, clip.ticks() as u64);
    let kill = p.number(sizes, clip.kill as u64);
    let attacker = p.number(sizes, clip.attacker);
    let victim = p.number(sizes, clip.victim);
    let weapon = p.number(sizes, clip.weapon as u64);
    let feat = p.number(sizes, clip.feat as u64);
    if !(1..=MAX_PLAYERS).contains(&players) || !(1..=MAX_TICKS).contains(&ticks) || kill >= ticks {
        return None;
    }
    let start = code_state(p, start, players as usize, items)?;
    let inputs = code_inputs(p, &clip.inputs, &start.players, ticks as usize);
    Some(Clip {
        start,
        inputs,
        kill: kill as usize,
        attacker,
        victim,
        weapon: u8::try_from(weapon).ok()?,
        feat: Feat::from_u8(feat as u8),
    })
}

fn code_state(
    p: &mut dyn Packer,
    state: &SimState,
    count: usize,
    items: &[MapItem],
) -> Option<SimState> {
    let odds = &mut [[Odds::EVEN; 256]; 2];
    let same = &mut [Odds::EVEN; 2];
    let timers = &mut Sizes::default();
    let head: Head = (
        state.seed,
        state.tick,
        state.resets,
        state.projectiles.clone(),
        state.game.clone(),
    );
    let head = code_bytes(p, odds, same, &[], &postcard::to_allocvec(&head).ok()?)?;
    let (seed, tick, resets, projectiles, game): Head = postcard::from_bytes(&head).ok()?;

    let items = items
        .iter()
        .enumerate()
        .map(|(idx, item)| {
            let wait = match state.items.get(idx) {
                Some(item) if !item.active => item.respawn_timer as u64 + 1,
                _ => 0,
            };
            let wait = p.number(timers, wait);
            MapItem {
                active: wait == 0,
                respawn_timer: wait.saturating_sub(1) as i32,
                ..item.clone()
            }
        })
        .collect();

    let mut last = postcard::to_allocvec(&PlayerState::new(0)).ok()?;
    let mut players = Vec::with_capacity(count);
    for idx in 0..count {
        let bytes = match state.players.get(idx) {
            Some(player) => postcard::to_allocvec(&resting(player.clone())).ok()?,
            None => Vec::new(),
        };
        last = code_bytes(p, odds, same, &last, &bytes)?;
        players.push(resting(postcard::from_bytes(&last).ok()?));
    }
    Some(SimState {
        seed,
        tick,
        resets,
        items,
        projectiles,
        inputs: vec![PlayerInput::default(); count],
        players,
        game,
    })
}

fn code_bytes(
    p: &mut dyn Packer,
    odds: &mut [[Odds; 256]; 2],
    same: &mut [Odds; 2],
    like: &[u8],
    bytes: &[u8],
) -> Option<Vec<u8>> {
    let length = p.number(&mut Sizes::default(), bytes.len() as u64);
    if length > MAX_BYTES {
        return None;
    }
    let mut out = Vec::with_capacity(length as usize);
    let mut matched = true;
    for at in 0..length as usize {
        let byte = bytes.get(at).copied().unwrap_or(0);
        if let Some(&expected) = like.get(at) {
            matched = p.bit(&mut same[matched as usize], byte == expected);
            if matched {
                out.push(expected);
                continue;
            }
        }
        let after_zero = out.last() == Some(&0);
        out.push(p.byte(&mut odds[after_zero as usize], byte));
    }
    Some(out)
}

fn code_inputs(
    p: &mut dyn Packer,
    inputs: &[PlayerInput],
    players: &[PlayerState],
    ticks: usize,
) -> Vec<PlayerInput> {
    let count = players.len();
    let mut out = vec![PlayerInput::default(); count * ticks];
    let mut changes = [Odds::EVEN; 2];
    let mut flips = [Odds::EVEN; FLAGS];
    let mut steady = [[Odds::EVEN; 2]; PACES];
    let mut turns: [Sizes; PACES] = Default::default();
    let mut signs = [Odds::EVEN; 2];
    let mut choices = [Odds::EVEN; 1];
    let mut weapons = Sizes::default();
    for (idx, player) in players.iter().enumerate() {
        let mut flags = 0;
        let mut aim = aim_to_steps(player.aim_angle);
        let mut turn = 0_i16;
        let mut changed = false;
        let mut held = false;
        for tick in 0..ticks {
            let at = tick * count + idx;
            let input = inputs.get(at).copied().unwrap_or_default();
            let next = flags_of(&input);
            changed = p.bit(&mut changes[changed as usize], next != flags);
            if changed {
                for (place, odds) in flips.iter_mut().enumerate() {
                    let flip = p.bit(odds, (next ^ flags) >> place & 1 == 1);
                    flags ^= (flip as u8) << place;
                }
            }

            let wanted = aim_to_steps(input.aim_angle).wrapping_sub(aim) as i16;
            let pace = (16 - turn.unsigned_abs().leading_zeros() as usize).min(PACES - 1);
            held = p.bit(&mut steady[pace][held as usize], wanted == turn);
            if !held {
                let size = p.number(&mut turns[pace], wanted.unsigned_abs() as u64) as i16;
                let left = size != 0 && p.bit(&mut signs[(turn < 0) as usize], wanted < 0);
                turn = if left { size.wrapping_neg() } else { size };
            }
            aim = aim.wrapping_add(turn as u16);

            let mut input = PlayerInput {
                aim_angle: aim_from_steps(aim),
                ..from_flags(flags)
            };
            let given = inputs.get(at).copied().unwrap_or_default();
            if p.bit(&mut choices[0], given.chooses()) {
                let choice = match given.weapon_switch {
                    Some(weapon) => weapon as u64 + 3,
                    None => (given.weapon_scroll + 1) as u64,
                };
                let choice = p.number(&mut weapons, choice);
                input.weapon_switch = choice.checked_sub(3).map(|weapon| weapon as u8);
                if choice < 3 {
                    input.weapon_scroll = choice as i8 - 1;
                }
            }
            out[at] = input;
        }
    }
    out
}

fn resting(player: PlayerState) -> PlayerState {
    PlayerState {
        prev_x: player.x,
        prev_y: player.y,
        ..player
    }
}

fn flags_of(input: &PlayerInput) -> u8 {
    [
        input.key_up,
        input.key_down,
        input.key_left,
        input.key_right,
        input.mouse_down,
        input.facing_left,
    ]
    .iter()
    .enumerate()
    .fold(0, |flags, (place, &on)| flags | (on as u8) << place)
}

fn from_flags(flags: u8) -> PlayerInput {
    let on = |place: u8| flags >> place & 1 == 1;
    PlayerInput {
        key_up: on(0),
        key_down: on(1),
        key_left: on(2),
        key_right: on(3),
        mouse_down: on(4),
        facing_left: on(5),
        ..Default::default()
    }
}

fn is_sound(clip: &Clip, map: &GameMap) -> bool {
    let state = &clip.start;
    let entries = state.game.entries();
    let ids: Vec<u64> = state.players.iter().map(|player| player.id).collect();
    let known = |id: u64| ids.contains(&id);
    state.tick < MAX_CLOCK
        && state.resets < MAX_CLOCK
        && state.projectiles.len() <= MAX_PLAYERS as usize * 8
        && state.projectiles.iter().all(|shot| {
            is_inside(shot.x, shot.y, map)
                && is_inside(shot.prev_x, shot.prev_y, map)
                && is_slow(shot.velocity_x, shot.velocity_y)
                && is_count(shot.age)
        })
        && state
            .players
            .iter()
            .all(|player| is_sound_player(player, map))
        && state.items.iter().all(|item| is_count(item.respawn_timer))
        && ids
            .iter()
            .enumerate()
            .all(|(idx, id)| !ids[..idx].contains(id))
        && entries.len() == ids.len()
        && entries
            .iter()
            .all(|entry| known(entry.id) && entry.name.len() <= MAX_NAME && entry.team <= 2)
        && state.game.is_sound()
        && known(clip.attacker)
        && known(clip.victim)
        && clip.attacker != clip.victim
        && (clip.weapon as usize) < WEAPON_COUNT
}

fn is_sound_player(player: &PlayerState, map: &GameMap) -> bool {
    is_inside(player.x, player.y, map)
        && is_slow(player.velocity_x, player.velocity_y)
        && player.aim_angle.is_finite()
        && (0..WEAPON_COUNT as i32).contains(&player.current_weapon)
        && (0..SPEED_JUMP_Y.len() as i32).contains(&player.speed_jump)
        && player.team <= 2
        && player.id <= u32::MAX as u64
        && player.ammo.iter().all(|&ammo| ammo == -1 || is_count(ammo))
        && [
            player.doublejump_countdown,
            player.armor,
            player.respawn_timer,
            player.spawn_protection,
            player.fire_cooldown,
            player.boost_timer,
            player.speed_jump_dir,
            player.health,
        ]
        .iter()
        .all(|value| value.checked_abs().is_some_and(is_count))
}

fn is_inside(x: f32, y: f32, map: &GameMap) -> bool {
    let margin = 40.0 * TILE_W;
    let inside = |at: f32, end: f32| at > -margin && at < end + margin;
    inside(x, map.cols() as f32 * TILE_W) && inside(y, map.rows() as f32 * TILE_H)
}

fn is_slow(x: f32, y: f32) -> bool {
    x.abs() < MAX_SPEED && y.abs() < MAX_SPEED
}

fn is_count(value: i32) -> bool {
    (0..MAX_COUNT).contains(&value)
}
