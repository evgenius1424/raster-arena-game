use std::collections::{BTreeMap, HashMap};

use binary_protocol::MatchCmd;
use bytes::Bytes;
pub use match_rules::Outfit;
use match_rules::{Loadout, Match, Mode, Recipe, DRAIN_HP_PER_S};
use physics_core::tilemap::Tile;
use rand::{Rng, SeedableRng};
use rand_chacha::ChaCha8Rng;
use smallvec::SmallVec;

use crate::constants::{
    LAVA_DAMAGE, LAVA_DAMAGE_TICKS, MAX_AMMO, MEGA_HEALTH, RESPAWN_TIME, SNAPSHOT_INTERVAL_TICKS,
    SPAWN_PROTECTION,
};
use crate::game::{
    apply_explosions, apply_hit_actions, apply_projectile_hits, process_item_pickups, try_fire,
    update_projectiles, EventVec, Explosion, HitAction, IdGen, Projectile, WeaponId,
};
use crate::map::{GameMap, MapItem};
use crate::physics::{stands_in, step_player, PlayerState};
use crate::snapshot::{
    encode_match_state, encode_player_joined, encode_player_left, encode_room_state,
    player_snapshot_from_state, EffectEvent, ItemSnapshot, PlayerSnapshot, SnapshotEncoder,
};

#[derive(Clone, Copy, Debug, Eq, PartialEq, Hash)]
pub struct PlayerId(pub u64);

#[derive(Clone, Debug)]
pub struct SimConfig {
    pub room_id: String,
    pub max_players: usize,
    pub tick_rate: u64,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum JoinError {
    RoomFull,
    RoomClosing,
}

impl JoinError {
    pub fn reason(self) -> &'static str {
        match self {
            Self::RoomFull => "room_full",
            Self::RoomClosing => "room_closing",
        }
    }
}

#[derive(Clone, Copy, Default)]
pub struct PlayerInput {
    pub key_up: bool,
    pub key_down: bool,
    pub key_left: bool,
    pub key_right: bool,
    pub mouse_down: bool,
    pub weapon_switch: Option<WeaponId>,
    pub weapon_scroll: i8,
    pub aim_angle: f32,
    pub facing_left: bool,
}

pub struct JoinOutcome {
    pub room_state: Bytes,
    pub joined_broadcast: Option<Bytes>,
}

pub struct Sim {
    config: SimConfig,
    map: GameMap,
    tick: u64,
    running: bool,
    items: Vec<MapItem>,
    projectiles: Vec<Projectile>,
    next_projectile_id: IdGen,
    players: PlayerStore,
    snapshot_encoder: SnapshotEncoder,
    rng: ChaCha8Rng,
    scratch_player_snapshots: Vec<PlayerSnapshot>,
    scratch_item_snapshots: Vec<ItemSnapshot>,
    scratch_events: EventVec,
    pending_snapshot_events: EventVec,
    scratch_hit_actions: Vec<HitAction>,
    scratch_explosions: Vec<Explosion>,
    scratch_pending_hits: Vec<(u64, u64, f32)>,
    game: Match,
    match_sent_version: u64,
    match_sent_tick: u64,
    resets: u64,
}

impl Sim {
    pub fn new(mut map: GameMap, config: SimConfig) -> Self {
        let seed = config.room_id.bytes().fold(0_u64, |acc, byte| {
            acc.wrapping_mul(31).wrapping_add(byte as u64)
        });

        let mut game = Match::new(Recipe::preset(Mode::Ffa), 0);
        game.take_reset();

        Self {
            items: map.take_items(),
            map,
            config,
            tick: 0,
            running: false,
            projectiles: Vec::new(),
            next_projectile_id: IdGen::default(),
            players: PlayerStore::new(),
            snapshot_encoder: SnapshotEncoder::new(),
            rng: ChaCha8Rng::seed_from_u64(seed),
            scratch_player_snapshots: Vec::new(),
            scratch_item_snapshots: Vec::new(),
            scratch_events: EventVec::new(),
            pending_snapshot_events: EventVec::new(),
            scratch_hit_actions: Vec::new(),
            scratch_explosions: Vec::new(),
            scratch_pending_hits: Vec::new(),
            game,
            match_sent_version: 0,
            match_sent_tick: 0,
            resets: 0,
        }
    }

    pub fn game(&self) -> &Match {
        &self.game
    }

    pub fn set_recipe(&mut self, recipe: Recipe) {
        let now = self.clock_ms();
        self.game.set_recipe(recipe, now);
        self.apply_match_reset();
    }

    pub fn restart(&mut self) {
        let now = self.clock_ms();
        self.game.restart(now);
        self.apply_match_reset();
    }

    pub fn load_map(&mut self, mut map: GameMap) {
        self.items = map.take_items();
        self.map = map;
        self.restart();
    }

    pub fn resets(&self) -> u64 {
        self.resets
    }

    pub fn items(&self) -> &[MapItem] {
        &self.items
    }

    pub fn player_state(&self, player_id: PlayerId) -> Option<&PlayerState> {
        let idx = self.players.index_of(player_id)?;
        Some(&self.players.states[idx])
    }

    pub fn owner(&self) -> Option<PlayerId> {
        self.game.entries().first().map(|entry| PlayerId(entry.id))
    }

    pub fn match_command(&mut self, player_id: PlayerId, cmd: MatchCmd) {
        if !self.players.contains(player_id) {
            return;
        }
        match cmd {
            MatchCmd::Ready(ready) => self.game.set_ready(player_id.0, ready),
            MatchCmd::Recipe {
                mode,
                time_limit_s,
                frag_limit,
            } => {
                if self.owner() == Some(player_id) {
                    self.set_recipe(Recipe::parse(&mode, time_limit_s, frag_limit));
                }
            }
        }
    }

    pub fn take_match_update(&mut self) -> Option<Bytes> {
        let changed = self.game.version() != self.match_sent_version;
        let stale = self.tick.wrapping_sub(self.match_sent_tick) >= self.config.tick_rate;
        if self.players.is_empty() || !(changed || stale) {
            return None;
        }
        self.match_sent_version = self.game.version();
        self.match_sent_tick = self.tick;
        Some(Bytes::from(encode_match_state(&self.game.to_json())))
    }

    pub fn tick_rate(&self) -> u64 {
        self.config.tick_rate
    }

    pub fn current_tick(&self) -> u64 {
        self.tick
    }

    pub fn player_count(&self) -> usize {
        self.players.len()
    }

    pub fn is_empty(&self) -> bool {
        self.players.is_empty()
    }

    pub fn contains(&self, player_id: PlayerId) -> bool {
        self.players.contains(player_id)
    }

    pub fn player_ids(&self) -> impl Iterator<Item = PlayerId> + '_ {
        self.players.slots.iter().map(|slot| slot.id)
    }

    pub fn join(
        &mut self,
        player_id: PlayerId,
        username: String,
    ) -> Result<JoinOutcome, JoinError> {
        if self.players.len() >= self.config.max_players && !self.players.contains(player_id) {
            return Err(JoinError::RoomFull);
        }

        let joined_broadcast = if self.players.contains(player_id) {
            self.rename(player_id, username);
            None
        } else {
            let others = living_positions(&self.players.states);
            let mut state = self.spawn_state(player_id, &others);
            let broadcast = Bytes::from(encode_player_joined(player_id.0, &username));
            self.game.add_player(player_id.0, &username);
            if !self.game.can_respawn(player_id.0) {
                state.dead = true;
                state.health = 0;
            }
            self.players.insert(
                PlayerSlot {
                    id: player_id,
                    username,
                    input: PlayerInput::default(),
                    last_input_seq: 0,
                    stream: InputStream::default(),
                },
                state,
            );
            Some(broadcast)
        };

        self.running = true;

        let room_state = Bytes::from(encode_room_state(
            &self.config.room_id,
            &self.map.name,
            self.config.tick_rate,
            &self.players.slots,
            &self.players.states,
        ));

        Ok(JoinOutcome {
            room_state,
            joined_broadcast,
        })
    }

    pub fn rename(&mut self, player_id: PlayerId, username: String) {
        let Some(slot) = self.players.slot_mut(player_id) else {
            return;
        };
        self.game.rename_player(player_id.0, &username);
        slot.username = username;
    }

    pub fn set_outfit(&mut self, player_id: PlayerId, outfit: Outfit) {
        self.game.set_outfit(player_id.0, outfit);
    }

    pub fn leave(&mut self, player_id: PlayerId) -> Option<Bytes> {
        if !self.players.remove(player_id) {
            return None;
        }
        self.game.remove_player(player_id.0);
        if self.players.is_empty() {
            self.running = false;
        }
        Some(Bytes::from(encode_player_left(player_id.0)))
    }

    pub fn set_input(&mut self, player_id: PlayerId, seq: u64, input: PlayerInput) {
        if let Some(slot) = self.players.slot_mut(player_id) {
            if seq > slot.last_input_seq {
                let pending = &mut slot.stream.pending;
                pending.entry(seq).or_insert(input);
                if pending.len() > MAX_LEAD as usize {
                    pending.pop_first();
                }
            }
        }
    }

    pub fn drive(&mut self, player_id: PlayerId, input: PlayerInput) {
        if let Some(slot) = self.players.slot_mut(player_id) {
            slot.input = input;
        }
    }

    pub fn place(&mut self, player_id: PlayerId, x: f32, y: f32) {
        if let Some(idx) = self.players.index_of(player_id) {
            let state = &mut self.players.states[idx];
            place_at(state, x, y, &self.map);
            state.spawn_protection = 0;
        }
    }

    pub fn equip(&mut self, player_id: PlayerId, weapon: WeaponId) {
        if let Some(idx) = self.players.index_of(player_id) {
            let state = &mut self.players.states[idx];
            state.weapons[weapon as usize] = true;
            state.ammo[weapon as usize] = MAX_AMMO[weapon as usize];
            state.current_weapon = weapon as i32;
            state.health = MEGA_HEALTH;
        }
    }

    pub fn advance(&mut self) -> bool {
        if self.players.is_empty() || !self.running {
            return false;
        }
        self.tick = self.tick.wrapping_add(1);
        self.simulate();
        let now = self.clock_ms();
        self.game.step(now);
        self.apply_match_reset();
        true
    }

    pub fn take_events(&mut self) -> EventVec {
        std::mem::take(&mut self.pending_snapshot_events)
    }

    pub fn step(&mut self, server_time_ms: u64) -> Option<Bytes> {
        if !self.advance() || self.tick % SNAPSHOT_INTERVAL_TICKS != 0 {
            return None;
        }

        self.build_snapshot_buffers();
        let payload = self.snapshot_encoder.encode_snapshot(
            self.tick,
            server_time_ms,
            &self.scratch_player_snapshots,
            &self.scratch_item_snapshots,
            &[],
            &self.pending_snapshot_events,
        );
        self.pending_snapshot_events.clear();
        Some(payload)
    }

    fn spawn_state(&mut self, player_id: PlayerId, others: &[(f32, f32)]) -> PlayerState {
        let mut state = PlayerState::new(player_id.0);
        spawn(
            &mut state,
            &self.map,
            others,
            self.game.rules().loadout,
            &mut self.rng,
        );
        state
    }

    fn clock_ms(&self) -> u64 {
        self.tick * 1000 / self.config.tick_rate.max(1)
    }

    fn apply_match_reset(&mut self) {
        if !self.game.take_reset() {
            return;
        }
        self.projectiles.clear();
        for item in &mut self.items {
            item.reset();
        }
        let ids: Vec<PlayerId> = self.players.slots.iter().map(|slot| slot.id).collect();
        let mut placed: Positions = SmallVec::new();
        for (idx, id) in ids.into_iter().enumerate() {
            self.players.states[idx] = self.spawn_state(id, &placed);
            placed.push(position(&self.players.states[idx]));
        }
        self.resets += 1;
    }

    fn record_kills(&mut self) {
        let mut hitters: SmallVec<[u64; 8]> = SmallVec::new();
        for event in &self.scratch_events {
            match *event {
                EffectEvent::WeaponFired { player_id, .. } => self.game.record_shot(player_id),
                EffectEvent::Damage {
                    attacker_id,
                    target_id,
                    killed,
                    ..
                } => {
                    if attacker_id != target_id && !hitters.contains(&attacker_id) {
                        hitters.push(attacker_id);
                        self.game.record_hit(attacker_id);
                    }
                    if killed {
                        self.game.record_kill(target_id, Some(attacker_id));
                    }
                }
                _ => {}
            }
        }
    }

    fn simulate(&mut self) {
        let frozen = self.game.frozen();
        let rules = self.game.rules();
        let game = &self.game;
        let map = &self.map;
        self.scratch_events.clear();
        self.scratch_hit_actions.clear();
        self.scratch_explosions.clear();
        let mut living = living_positions(&self.players.states);

        for (slot, state) in self
            .players
            .slots
            .iter_mut()
            .zip(self.players.states.iter_mut())
        {
            slot.consume_tick();
            let input = if frozen {
                PlayerInput {
                    aim_angle: slot.input.aim_angle,
                    facing_left: slot.input.facing_left,
                    ..PlayerInput::default()
                }
            } else {
                slot.input
            };
            apply_input_to_state(&input, state);
            slot.input.weapon_switch = None;
            slot.input.weapon_scroll = 0;

            if !state.dead && input.mouse_down {
                try_fire(
                    state,
                    &mut self.projectiles,
                    map,
                    &mut self.next_projectile_id,
                    &mut self.scratch_hit_actions,
                    &mut self.scratch_events,
                    &mut self.rng,
                );
            }

            step_player(state, map);
            state.team = game.team_of(slot.id.0);
            state.one_shot = rules.instakill;
            if state.dead && state.respawn_timer <= 0 && game.can_respawn(slot.id.0) {
                spawn(state, map, &living, rules.loadout, &mut self.rng);
                living.push(position(state));
            }
        }

        let states = &mut self.players.states;
        apply_hit_actions(&self.scratch_hit_actions, states, &mut self.scratch_events);
        update_projectiles(
            map,
            &mut self.projectiles,
            &mut self.scratch_events,
            &mut self.scratch_explosions,
        );
        apply_projectile_hits(
            &mut self.projectiles,
            states,
            &mut self.scratch_events,
            &mut self.scratch_explosions,
        );
        apply_explosions(
            &self.scratch_explosions,
            states,
            &mut self.scratch_events,
            &mut self.scratch_pending_hits,
        );

        for explosion in &self.scratch_explosions {
            self.scratch_events.push(EffectEvent::Explosion {
                x: explosion.x,
                y: explosion.y,
                kind: explosion.kind.as_u8(),
            });
        }

        if rules.pickups {
            process_item_pickups(states, &mut self.items);
        } else {
            for item in &mut self.items {
                item.active = false;
                item.respawn_timer = item.respawn_timer.max(1);
            }
        }
        if self.game.draining() && self.tick % self.config.tick_rate == 0 {
            drain_players(&mut self.players.states, &mut self.scratch_events);
        }
        if self.tick % LAVA_DAMAGE_TICKS == 0 {
            burn_players(&mut self.players.states, map, &mut self.scratch_events);
        }
        self.record_kills();

        self.pending_snapshot_events
            .extend(self.scratch_events.drain(..));
    }

    fn build_snapshot_buffers(&mut self) {
        self.scratch_player_snapshots.clear();
        self.scratch_item_snapshots.clear();

        self.scratch_player_snapshots.extend(
            self.players
                .slots
                .iter()
                .zip(&self.players.states)
                .map(|(slot, state)| player_snapshot_from_state(slot.last_input_seq, state)),
        );

        self.scratch_item_snapshots
            .extend(self.items.iter().map(|item| ItemSnapshot {
                active: item.active,
                respawn_timer: item.respawn_timer as i16,
            }));
    }
}

pub struct PlayerSlot {
    pub id: PlayerId,
    pub username: String,
    pub input: PlayerInput,
    pub last_input_seq: u64,
    stream: InputStream,
}

const MAX_LEAD: u64 = 8;
const MAX_MISSES: u8 = 8;

#[derive(Default)]
struct InputStream {
    pending: BTreeMap<u64, PlayerInput>,
    primed: bool,
    missed: u8,
}

impl PlayerSlot {
    fn consume_tick(&mut self) {
        let stream = &mut self.stream;
        if !stream.primed {
            let Some(&first) = stream.pending.keys().next() else {
                return;
            };
            stream.primed = true;
            self.last_input_seq = first - 1;
            return;
        }
        if let Some(&latest) = stream.pending.keys().next_back() {
            if latest > self.last_input_seq + MAX_LEAD {
                self.last_input_seq = latest - 1;
                stream.pending.retain(|&seq, _| seq >= latest);
            }
        }
        self.last_input_seq += 1;
        if let Some(input) = stream.pending.remove(&self.last_input_seq) {
            self.input = input;
            stream.missed = 0;
            return;
        }
        stream.missed += 1;
        if stream.missed >= MAX_MISSES {
            self.input = PlayerInput {
                aim_angle: self.input.aim_angle,
                facing_left: self.input.facing_left,
                ..PlayerInput::default()
            };
            stream.primed = false;
            stream.missed = 0;
        }
    }
}

struct PlayerStore {
    slots: Vec<PlayerSlot>,
    states: Vec<PlayerState>,
    index: HashMap<PlayerId, usize>,
}

impl PlayerStore {
    fn new() -> Self {
        Self {
            slots: Vec::new(),
            states: Vec::new(),
            index: HashMap::new(),
        }
    }

    fn len(&self) -> usize {
        self.slots.len()
    }

    fn is_empty(&self) -> bool {
        self.slots.is_empty()
    }

    fn contains(&self, player_id: PlayerId) -> bool {
        self.index.contains_key(&player_id)
    }

    fn index_of(&self, player_id: PlayerId) -> Option<usize> {
        self.index.get(&player_id).copied()
    }

    fn slot_mut(&mut self, player_id: PlayerId) -> Option<&mut PlayerSlot> {
        let idx = self.index_of(player_id)?;
        Some(&mut self.slots[idx])
    }

    fn insert(&mut self, slot: PlayerSlot, state: PlayerState) {
        self.index.insert(slot.id, self.slots.len());
        self.slots.push(slot);
        self.states.push(state);
    }

    fn remove(&mut self, player_id: PlayerId) -> bool {
        let Some(idx) = self.index.remove(&player_id) else {
            return false;
        };

        self.slots.swap_remove(idx);
        self.states.swap_remove(idx);
        if let Some(moved) = self.slots.get(idx) {
            self.index.insert(moved.id, idx);
        }
        true
    }
}

type Positions = SmallVec<[(f32, f32); 8]>;

fn position(state: &PlayerState) -> (f32, f32) {
    (state.x, state.y)
}

fn living_positions(states: &[PlayerState]) -> Positions {
    states.iter().filter(|s| !s.dead).map(position).collect()
}

fn place_at(state: &mut PlayerState, x: f32, y: f32, map: &GameMap) {
    state.move_to(x, y, map);
    state.prev_x = x;
    state.prev_y = y;
    state.velocity_x = 0.0;
    state.velocity_y = 0.0;
}

fn spawn(
    state: &mut PlayerState,
    map: &GameMap,
    others: &[(f32, f32)],
    loadout: Loadout,
    rng: &mut impl Rng,
) {
    let mut fresh = PlayerState::new(state.id);
    fresh.aim_angle = state.aim_angle;
    fresh.facing_left = state.facing_left;
    fresh.team = state.team;
    fresh.one_shot = state.one_shot;
    fresh.spawn_protection = SPAWN_PROTECTION;
    if let Some((x, y)) = map.pick_spawn(others, rng) {
        place_at(&mut fresh, x, y, map);
    }
    apply_loadout(&mut fresh, loadout);
    *state = fresh;
}

fn apply_loadout(state: &mut PlayerState, loadout: Loadout) {
    match loadout {
        Loadout::Default => {
            state.ammo = physics_core::constants::DEFAULT_AMMO;
            state.weapons = state.ammo.map(|ammo| ammo != 0);
            state.current_weapon = WeaponId::Machine as i32;
        }
        Loadout::Rail => {
            let rail = WeaponId::Rail as usize;
            state.weapons = [false; crate::constants::WEAPON_COUNT];
            state.weapons[rail] = true;
            state.ammo = [0; crate::constants::WEAPON_COUNT];
            state.ammo[rail] = -1;
            state.current_weapon = rail as i32;
            state.armor = 0;
        }
        Loadout::Full => {
            state.weapons = [true; crate::constants::WEAPON_COUNT];
            state.ammo = physics_core::constants::FULL_AMMO;
            state.current_weapon = WeaponId::Rocket as i32;
            state.armor = 100;
        }
    }
}

fn apply_input_to_state(input: &PlayerInput, state: &mut PlayerState) {
    state.facing_left = next_facing(input, state);
    state.key_up = input.key_up;
    state.key_down = input.key_down;
    state.key_left = input.key_left;
    state.key_right = input.key_right;
    state.aim_angle = aim_within_facing(input.aim_angle, state.facing_left);

    if let Some(weapon) = input.weapon_switch {
        let idx = weapon as usize;
        if state.weapons[idx] {
            state.current_weapon = weapon as i32;
        }
    } else if input.weapon_scroll != 0 {
        let dir = if input.weapon_scroll < 0 { -1 } else { 1 };
        let total = crate::constants::WEAPON_COUNT as i32;

        for step in 1..=total {
            let next = (state.current_weapon + dir * step).rem_euclid(total);
            if state.weapons[next as usize] && state.ammo[next as usize] != 0 {
                state.current_weapon = next;
                break;
            }
        }
    }
}

fn next_facing(input: &PlayerInput, state: &PlayerState) -> bool {
    if input.key_left != input.key_right {
        return input.key_left;
    }
    let was_running = state.key_left != state.key_right;
    let turns = input.facing_left != state.facing_left;
    if state.velocity_x != 0.0 && (was_running || turns) {
        state.velocity_x < 0.0
    } else {
        input.facing_left
    }
}

fn aim_within_facing(aim: f32, facing_left: bool) -> f32 {
    if !aim.is_finite() {
        return if facing_left {
            std::f32::consts::PI
        } else {
            0.0
        };
    }
    let looks_left = physics_core::trig::cos(aim) < 0.0;
    if looks_left == facing_left {
        aim
    } else {
        std::f32::consts::PI - aim
    }
}

fn drain_players(states: &mut [PlayerState], events: &mut EventVec) {
    for state in states.iter_mut().filter(|state| !state.dead) {
        wear_down(state, DRAIN_HP_PER_S, events);
    }
}

fn burn_players(states: &mut [PlayerState], map: &GameMap, events: &mut EventVec) {
    for state in states.iter_mut() {
        if !state.dead && state.spawn_protection == 0 && stands_in(state, Tile::Lava, map) {
            wear_down(state, LAVA_DAMAGE, events);
        }
    }
}

fn wear_down(state: &mut PlayerState, damage: i32, events: &mut EventVec) {
    let from_armor = state.armor.min(damage);
    state.armor -= from_armor;
    let amount = damage - from_armor;
    if amount == 0 {
        return;
    }
    state.health -= amount;
    let killed = state.health <= 0;
    if killed {
        state.dead = true;
        state.respawn_timer = RESPAWN_TIME;
    }
    events.push(EffectEvent::Damage {
        attacker_id: state.id,
        target_id: state.id,
        amount,
        killed,
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lava_burns_through_armor_and_counts_as_a_suicide() {
        let map = GameMap::parse("00000000\n0  R  R0\n0~~~~~~0\n00000000\n", "test");
        let mut sim = Sim::new(
            map,
            SimConfig {
                room_id: "lava".to_string(),
                max_players: 2,
                tick_rate: 50,
            },
        );
        sim.join(PlayerId(1), "A".to_string()).unwrap();
        sim.players.states[0].armor = 20;
        sim.players.states[0].spawn_protection = 0;
        for _ in 0..20 {
            sim.advance();
        }
        assert_eq!(sim.players.states[0].armor, 0);
        assert_eq!(sim.players.states[0].health, 100);
        for _ in 0..100 {
            sim.advance();
        }
        assert!(sim.players.states[0].dead);
        assert!(sim.take_events().iter().any(|event| matches!(
            event,
            EffectEvent::Damage {
                attacker_id: 1,
                target_id: 1,
                killed: true,
                ..
            }
        )));
    }

    fn open_map() -> GameMap {
        GameMap::parse("00000000\n0  R  R0\n0      0\n00000000\n", "test")
    }

    fn sim(max_players: usize) -> Sim {
        Sim::new(
            open_map(),
            SimConfig {
                room_id: "room-test".to_string(),
                max_players,
                tick_rate: crate::constants::TICK_RATE_HZ,
            },
        )
    }

    #[test]
    fn default_loadout_is_restored_on_join_death_and_mode_change() {
        let mut sim = sim(4);
        sim.join(PlayerId(1), "a".to_string()).ok().unwrap();
        let state = &mut sim.players.states[0];
        assert_eq!(state.current_weapon, WeaponId::Machine as i32);
        assert_eq!(state.ammo, physics_core::constants::DEFAULT_AMMO);
        assert_eq!(state.weapons.iter().filter(|&&owned| owned).count(), 4);
        apply_input_to_state(
            &PlayerInput {
                weapon_switch: Some(WeaponId::Bfg),
                ..Default::default()
            },
            state,
        );
        assert_eq!(state.current_weapon, WeaponId::Machine as i32);
        apply_loadout(state, Loadout::Full);
        assert!(state.weapons.iter().all(|&owned| owned));
        assert_eq!(state.ammo[8], 2);
        assert_eq!(state.armor, 100);
        apply_loadout(state, Loadout::Rail);
        assert_eq!(state.current_weapon, WeaponId::Rail as i32);
        assert_eq!(state.ammo[5], -1);
        assert_eq!(state.weapons.iter().filter(|&&owned| owned).count(), 1);
        state.dead = true;
        state.fire_cooldown = 25;
        spawn(state, &sim.map, &[], Loadout::Default, &mut sim.rng);
        assert!(!state.dead);
        assert_eq!(state.fire_cooldown, 0);
        assert_eq!(state.ammo, physics_core::constants::DEFAULT_AMMO);
        assert_eq!(state.current_weapon, WeaponId::Machine as i32);
    }

    #[test]
    fn players_spawn_protected_and_away_from_each_other() {
        let mut sim = sim(2);
        sim.join(PlayerId(1), "a".to_string()).ok().unwrap();
        sim.join(PlayerId(2), "b".to_string()).ok().unwrap();
        for _ in 0..20 {
            sim.restart();
            let states = &sim.players.states;
            assert!((states[0].x - states[1].x).abs() > 32.0);
            assert!(states
                .iter()
                .all(|s| s.spawn_protection == SPAWN_PROTECTION));
        }
        assert_eq!(sim.resets(), 20);
    }

    #[test]
    fn driven_input_applies_on_the_next_tick() {
        let mut sim = sim(1);
        let id = PlayerId(1);
        sim.join(id, "a".to_string()).ok().unwrap();
        let input = PlayerInput {
            mouse_down: true,
            weapon_switch: Some(WeaponId::Rocket),
            ..Default::default()
        };
        sim.drive(id, input);
        assert!(sim.advance());
        assert!(matches!(
            sim.take_events()[..],
            [
                EffectEvent::WeaponFired { weapon_id: 4, .. },
                EffectEvent::ProjectileSpawn { .. },
                ..
            ]
        ));
        assert_eq!(sim.player_state(id).unwrap().ammo[4], 4);
    }

    #[test]
    fn join_is_idempotent_and_leave_removes_player() {
        let mut sim = sim(8);
        let first = sim.join(PlayerId(10), "alice".to_string()).ok().unwrap();
        assert!(first.joined_broadcast.is_some());
        let second = sim.join(PlayerId(10), "alice".to_string()).ok().unwrap();
        assert!(second.joined_broadcast.is_none());
        assert_eq!(sim.player_count(), 1);
        assert!(sim.leave(PlayerId(10)).is_some());
        assert!(sim.leave(PlayerId(10)).is_none());
        assert!(sim.is_empty());
    }

    #[test]
    fn full_room_rejects_new_player() {
        let mut sim = sim(1);
        assert!(sim.join(PlayerId(1), "a".to_string()).is_ok());
        assert_eq!(
            sim.join(PlayerId(2), "b".to_string()).err(),
            Some(JoinError::RoomFull)
        );
    }

    #[test]
    fn snapshot_every_second_tick_only_while_occupied() {
        let mut sim = sim(4);
        assert!(sim.step(0).is_none());
        assert!(sim.join(PlayerId(1), "a".to_string()).is_ok());
        let produced: Vec<bool> = (0..4).map(|t| sim.step(t).is_some()).collect();
        assert_eq!(produced, vec![false, true, false, true]);
        assert_eq!(sim.current_tick(), 4);
    }

    #[test]
    fn same_inputs_give_identical_snapshots() {
        let run = || {
            let mut sim = sim(4);
            sim.join(PlayerId(1), "a".to_string()).ok().unwrap();
            sim.join(PlayerId(2), "b".to_string()).ok().unwrap();
            let mut out = Vec::new();
            for tick in 0..200u64 {
                let input = PlayerInput {
                    key_right: tick % 40 < 20,
                    key_left: tick % 40 >= 20,
                    key_up: tick % 30 == 0,
                    mouse_down: tick % 7 == 0,
                    aim_angle: 0.3,
                    ..Default::default()
                };
                sim.set_input(PlayerId(1), tick, input);
                sim.set_input(
                    PlayerId(2),
                    tick,
                    PlayerInput {
                        mouse_down: true,
                        ..input
                    },
                );
                if let Some(bytes) = sim.step(tick * 20) {
                    out.extend_from_slice(&bytes);
                }
            }
            out
        };
        assert_eq!(run(), run());
    }

    #[test]
    fn tick_stream_orders_duplicates_and_retires_lost_ticks() {
        let mut sim = sim(4);
        let id = PlayerId(1);
        sim.join(id, "a".to_string()).ok().unwrap();
        let right = PlayerInput {
            key_right: true,
            weapon_scroll: 1,
            ..Default::default()
        };
        let slot = |sim: &Sim| {
            (
                sim.players.slots[0].last_input_seq,
                sim.players.slots[0].input,
            )
        };
        sim.set_input(id, 2, right);
        sim.set_input(id, 1, PlayerInput::default());
        sim.set_input(id, 2, PlayerInput::default());
        sim.step(0);
        assert_eq!(slot(&sim).0, 0);
        sim.step(20);
        assert_eq!(slot(&sim).0, 1);
        assert!(!slot(&sim).1.key_right);
        sim.step(40);
        assert!(slot(&sim).1.key_right);
        sim.step(60);
        assert_eq!(slot(&sim).0, 3);
        assert!(slot(&sim).1.key_right);
        assert_eq!(slot(&sim).1.weapon_scroll, 0);
        sim.set_input(id, 3, PlayerInput::default());
        for i in 4..11 {
            sim.step(i * 20);
        }
        assert_eq!(slot(&sim).0, 10);
        assert!(!slot(&sim).1.key_right);
        sim.set_input(id, 100, right);
        sim.step(300);
        sim.step(320);
        assert_eq!(slot(&sim).0, 100);
        assert!(slot(&sim).1.key_right);
        for seq in 101..121 {
            sim.set_input(id, seq, PlayerInput::default());
        }
        sim.step(340);
        assert_eq!(slot(&sim).0, 120);
        assert!(sim.players.slots[0].stream.pending.is_empty());
    }

    #[test]
    fn weapon_scroll_is_applied_once_per_input_packet() {
        let mut sim = sim(4);
        sim.join(PlayerId(1), "a".to_string()).ok().unwrap();
        sim.step(0);
        sim.players.states[0].weapons = [true; crate::constants::WEAPON_COUNT];
        sim.players.states[0].ammo = physics_core::constants::FULL_AMMO;
        let before = sim.players.states[0].current_weapon;
        let scroll = PlayerInput {
            weapon_scroll: 1,
            ..Default::default()
        };
        sim.set_input(PlayerId(1), 1, scroll);
        sim.set_input(PlayerId(1), 1, scroll);
        for tick in 0..4 {
            sim.step(tick);
        }
        let total = crate::constants::WEAPON_COUNT as i32;
        assert_eq!(sim.players.states[0].current_weapon, (before + 1) % total);
    }

    #[test]
    fn weapon_scroll_skips_weapons_without_ammo() {
        let mut state = PlayerState::new(1);
        state.weapons = [true; crate::constants::WEAPON_COUNT];
        state.ammo = physics_core::constants::FULL_AMMO;
        state.ammo[2] = 0;
        state.ammo[3] = 0;
        state.current_weapon = 1;
        let next = PlayerInput {
            weapon_scroll: 1,
            ..Default::default()
        };
        apply_input_to_state(&next, &mut state);
        assert_eq!(state.current_weapon, 4);
        let prev = PlayerInput {
            weapon_scroll: -1,
            ..Default::default()
        };
        apply_input_to_state(&prev, &mut state);
        assert_eq!(state.current_weapon, 1);
    }

    #[test]
    fn movement_keys_decide_facing_and_aim_stays_in_front() {
        let mut state = PlayerState::new(1);
        let input = PlayerInput {
            key_right: true,
            aim_angle: 3.0,
            facing_left: true,
            ..Default::default()
        };
        apply_input_to_state(&input, &mut state);
        assert!(!state.facing_left);
        assert!(state.aim_angle.cos() > 0.0);

        let idle = PlayerInput {
            aim_angle: 3.0,
            facing_left: true,
            ..Default::default()
        };
        apply_input_to_state(&idle, &mut state);
        assert!(state.facing_left);
        assert!((state.aim_angle - 3.0).abs() < f32::EPSILON);
    }

    #[test]
    fn a_gliding_player_cannot_turn_away_from_the_glide() {
        let mut state = PlayerState::new(1);
        state.velocity_x = 2.0;
        let look_left = PlayerInput {
            aim_angle: 3.0,
            facing_left: true,
            ..Default::default()
        };
        apply_input_to_state(&look_left, &mut state);
        assert!(!state.facing_left);
        assert!(state.aim_angle.cos() > 0.0);
    }

    #[test]
    fn letting_go_mid_turn_faces_the_glide() {
        let mut state = PlayerState::new(1);
        state.velocity_x = 2.0;
        let run_left = PlayerInput {
            key_left: true,
            facing_left: true,
            ..Default::default()
        };
        apply_input_to_state(&run_left, &mut state);
        assert!(state.facing_left);
        let let_go = PlayerInput {
            facing_left: true,
            ..Default::default()
        };
        apply_input_to_state(&let_go, &mut state);
        assert!(!state.facing_left);
    }

    #[test]
    fn a_hit_from_the_front_does_not_turn_a_standing_player() {
        let mut state = PlayerState::new(1);
        state.velocity_x = -2.0;
        apply_input_to_state(&PlayerInput::default(), &mut state);
        assert!(!state.facing_left);
    }
}
