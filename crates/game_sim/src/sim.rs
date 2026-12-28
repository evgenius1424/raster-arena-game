use binary_protocol::{Command, MatchCmd, PlayerInput};
pub use match_rules::Outfit;
use match_rules::{Loadout, Match, Mode, Recipe, DRAIN_HP_PER_S};
use physics_core::tilemap::Tile;
use rand::Rng;
use serde::{Deserialize, Serialize};
use smallvec::SmallVec;

use crate::constants::{
    LAVA_DAMAGE, LAVA_DAMAGE_TICKS, MAX_AMMO, MEGA_HEALTH, RESPAWN_TIME, SPAWN_PROTECTION,
};
use crate::dice::Dice;
use crate::events::SimEvent;
use crate::game::{
    apply_explosions, apply_hit_actions, apply_projectile_hits, process_item_pickups, try_fire,
    update_projectiles, EventVec, Explosion, HitAction, Projectile, WeaponId,
};
use crate::map::{GameMap, MapItem};
use crate::physics::{stands_in, step_player, PlayerState};

#[derive(Clone, Copy, Debug, Eq, PartialEq, Hash, Ord, PartialOrd)]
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

#[derive(Clone, Serialize, Deserialize)]
pub struct SimState {
    pub(crate) seed: u64,
    pub(crate) tick: u64,
    pub(crate) resets: u64,
    pub(crate) items: Vec<MapItem>,
    pub(crate) projectiles: Vec<Projectile>,
    pub(crate) players: Vec<PlayerState>,
    pub(crate) inputs: Vec<PlayerInput>,
    pub(crate) game: Match,
}

#[derive(Clone)]
pub struct Sim {
    config: SimConfig,
    map: GameMap,
    state: SimState,
    events: EventVec,
    pending_events: EventVec,
    hit_actions: Vec<HitAction>,
    explosions: Vec<Explosion>,
    pending_hits: Vec<(u64, u64, f32)>,
}

impl SimState {
    pub fn to_bytes(&self) -> Vec<u8> {
        postcard::to_allocvec(self).unwrap_or_default()
    }

    pub fn from_bytes(bytes: &[u8]) -> Option<Self> {
        let state: Self = postcard::from_bytes(bytes).ok()?;
        let sound = state.players.len() == state.inputs.len()
            && state.players.iter().all(PlayerState::is_sound)
            && state.game.is_sound();
        sound.then_some(state)
    }

    pub fn tick(&self) -> u64 {
        self.tick
    }

    pub fn fits(&self, sim: &Sim) -> bool {
        self.items.len() == sim.state.items.len()
    }
}

impl Sim {
    pub fn new(mut map: GameMap, config: SimConfig) -> Self {
        let seed = config.room_id.bytes().fold(0_u64, |acc, byte| {
            acc.wrapping_mul(31).wrapping_add(byte as u64)
        });
        let mut game = Match::new(Recipe::preset(Mode::Ffa), 0);
        game.take_reset();

        Self {
            state: SimState {
                seed,
                tick: 0,
                resets: 0,
                items: map.take_items(),
                projectiles: Vec::new(),
                players: Vec::new(),
                inputs: Vec::new(),
                game,
            },
            map,
            config,
            events: EventVec::new(),
            pending_events: EventVec::new(),
            hit_actions: Vec::new(),
            explosions: Vec::new(),
            pending_hits: Vec::new(),
        }
    }

    pub fn state(&self) -> &SimState {
        &self.state
    }

    pub fn restore(&mut self, state: &SimState) {
        self.state.clone_from(state);
        self.pending_events.clear();
    }

    pub fn checksum(&self) -> u32 {
        self.state
            .to_bytes()
            .iter()
            .fold(0x811c_9dc5, |hash: u32, byte| {
                (hash ^ *byte as u32).wrapping_mul(0x0100_0193)
            })
    }

    pub fn game(&self) -> &Match {
        &self.state.game
    }

    pub fn map(&self) -> &GameMap {
        &self.map
    }

    pub fn map_name(&self) -> &str {
        &self.map.name
    }

    pub fn set_recipe(&mut self, recipe: Recipe) {
        let now = self.clock_ms();
        self.state.game.set_recipe(recipe, now);
        self.apply_match_reset();
    }

    pub fn restart(&mut self) {
        let now = self.clock_ms();
        self.state.game.restart(now);
        self.apply_match_reset();
    }

    pub fn load_map(&mut self, mut map: GameMap) {
        self.state.items = map.take_items();
        self.map = map;
        self.restart();
    }

    pub fn resets(&self) -> u64 {
        self.state.resets
    }

    pub fn items(&self) -> &[MapItem] {
        &self.state.items
    }

    pub fn projectiles(&self) -> &[Projectile] {
        &self.state.projectiles
    }

    pub fn player_state(&self, player_id: PlayerId) -> Option<&PlayerState> {
        self.index_of(player_id).map(|idx| &self.state.players[idx])
    }

    pub fn owner(&self) -> Option<PlayerId> {
        self.state
            .game
            .entries()
            .first()
            .map(|entry| PlayerId(entry.id))
    }

    pub fn tick_rate(&self) -> u64 {
        self.config.tick_rate
    }

    pub fn max_players(&self) -> usize {
        self.config.max_players
    }

    pub fn current_tick(&self) -> u64 {
        self.state.tick
    }

    pub fn player_count(&self) -> usize {
        self.state.players.len()
    }

    pub fn is_finite(&self) -> bool {
        let state = &self.state;
        let players = state
            .players
            .iter()
            .flat_map(|p| [p.x, p.y, p.velocity_x, p.velocity_y]);
        let shots = state.projectiles.iter().flat_map(|shot| [shot.x, shot.y]);
        players.chain(shots).all(f32::is_finite)
    }

    pub fn is_empty(&self) -> bool {
        self.state.players.is_empty()
    }

    pub fn contains(&self, player_id: PlayerId) -> bool {
        self.index_of(player_id).is_some()
    }

    pub fn player_ids(&self) -> impl Iterator<Item = PlayerId> + '_ {
        self.state.players.iter().map(|player| PlayerId(player.id))
    }

    pub fn command(&mut self, command: &Command) {
        match command {
            Command::Join { id, username } => {
                let _ = self.join(PlayerId(*id), username);
            }
            Command::Leave { id } => {
                self.leave(PlayerId(*id));
            }
            Command::Dress {
                id,
                username,
                look,
                color,
            } => {
                self.rename(PlayerId(*id), username);
                self.set_outfit(PlayerId(*id), Outfit::new(*look, *color));
            }
            Command::Match { id, cmd } => self.match_command(PlayerId(*id), cmd),
        }
    }

    pub fn match_command(&mut self, player_id: PlayerId, cmd: &MatchCmd) {
        if !self.contains(player_id) {
            return;
        }
        match cmd {
            MatchCmd::Ready(ready) => self.state.game.set_ready(player_id.0, *ready),
            MatchCmd::Recipe {
                mode,
                time_limit_s,
                frag_limit,
            } => {
                if self.owner() == Some(player_id) {
                    self.set_recipe(Recipe::parse(mode, *time_limit_s, *frag_limit));
                }
            }
        }
    }

    pub fn join(&mut self, player_id: PlayerId, username: &str) -> Result<(), JoinError> {
        if self.contains(player_id) {
            self.rename(player_id, username);
            return Ok(());
        }
        if self.player_count() >= self.config.max_players {
            return Err(JoinError::RoomFull);
        }
        let others = living_positions(&self.state.players);
        let mut state = self.spawn_state(player_id, &others);
        self.state.game.add_player(player_id.0, username);
        if !self.state.game.can_respawn(player_id.0) {
            state.dead = true;
            state.health = 0;
        }
        self.state.players.push(state);
        self.state.inputs.push(PlayerInput::default());
        Ok(())
    }

    pub fn rename(&mut self, player_id: PlayerId, username: &str) {
        self.state.game.rename_player(player_id.0, username);
    }

    pub fn set_outfit(&mut self, player_id: PlayerId, outfit: Outfit) {
        self.state.game.set_outfit(player_id.0, outfit);
    }

    pub fn leave(&mut self, player_id: PlayerId) -> bool {
        let Some(idx) = self.index_of(player_id) else {
            return false;
        };
        self.state.players.remove(idx);
        self.state.inputs.remove(idx);

        self.state
            .projectiles
            .retain(|shot| shot.owner_id != player_id.0);
        self.state.game.remove_player(player_id.0);
        true
    }

    pub fn drive(&mut self, player_id: PlayerId, input: PlayerInput) {
        if let Some(idx) = self.index_of(player_id) {
            self.state.inputs[idx] = input;
        }
    }

    pub fn drive_all(&mut self, inputs: &[PlayerInput]) {
        for (held, input) in self.state.inputs.iter_mut().zip(inputs) {
            *held = *input;
        }
    }

    pub fn place(&mut self, player_id: PlayerId, x: f32, y: f32) {
        if let Some(idx) = self.index_of(player_id) {
            let state = &mut self.state.players[idx];
            place_at(state, x, y, &self.map);
            state.spawn_protection = 0;
        }
    }

    pub fn equip(&mut self, player_id: PlayerId, weapon: WeaponId) {
        if let Some(idx) = self.index_of(player_id) {
            let state = &mut self.state.players[idx];
            state.weapons[weapon as usize] = true;
            state.ammo[weapon as usize] = MAX_AMMO[weapon as usize];
            state.current_weapon = weapon as i32;
            state.health = MEGA_HEALTH;
        }
    }

    pub fn advance(&mut self) -> bool {
        if self.is_empty() {
            return false;
        }
        self.state.tick += 1;
        self.simulate();
        let now = self.clock_ms();
        self.state.game.step(now);
        self.apply_match_reset();
        true
    }

    pub fn inputs(&self) -> &[PlayerInput] {
        &self.state.inputs
    }

    pub fn last_events(&self) -> &[SimEvent] {
        &self.events
    }

    pub fn take_events(&mut self) -> EventVec {
        std::mem::take(&mut self.pending_events)
    }

    fn index_of(&self, player_id: PlayerId) -> Option<usize> {
        self.state
            .players
            .iter()
            .position(|player| player.id == player_id.0)
    }

    fn dice(&self) -> Dice {
        Dice {
            seed: self.state.seed,
            tick: self.state.tick,
            resets: self.state.resets,
        }
    }

    fn spawn_state(&self, player_id: PlayerId, others: &[(f32, f32)]) -> PlayerState {
        let mut state = PlayerState::new(player_id.0);
        spawn(
            &mut state,
            &self.map,
            others,
            self.state.game.rules().loadout,
            &mut self.dice().roll(player_id.0),
        );
        state
    }

    fn clock_ms(&self) -> u64 {
        self.state.tick * 1000 / self.config.tick_rate.max(1)
    }

    fn apply_match_reset(&mut self) {
        if !self.state.game.take_reset() {
            return;
        }
        self.state.resets += 1;
        self.state.projectiles.clear();
        for item in &mut self.state.items {
            item.reset();
        }
        let mut placed: Positions = SmallVec::new();
        for idx in 0..self.state.players.len() {
            let id = PlayerId(self.state.players[idx].id);
            self.state.players[idx] = self.spawn_state(id, &placed);
            placed.push(position(&self.state.players[idx]));
        }
    }

    fn record_kills(&mut self) {
        let game = &mut self.state.game;
        let mut hitters: SmallVec<[u64; 8]> = SmallVec::new();
        for event in &self.events {
            match *event {
                SimEvent::WeaponFired { player_id, .. } => game.record_shot(player_id),
                SimEvent::Damage {
                    attacker_id,
                    target_id,
                    killed,
                    ..
                } => {
                    if attacker_id != target_id && !hitters.contains(&attacker_id) {
                        hitters.push(attacker_id);
                        game.record_hit(attacker_id);
                    }
                    if killed {
                        game.record_kill(target_id, Some(attacker_id));
                    }
                }
                _ => {}
            }
        }
    }

    fn simulate(&mut self) {
        let dice = self.dice();
        let map = &self.map;
        let SimState {
            tick,
            items,
            projectiles,
            players,
            inputs,
            game,
            ..
        } = &mut self.state;
        let tick = *tick;
        let frozen = game.frozen();
        let rules = game.rules();
        self.events.clear();
        self.hit_actions.clear();
        self.explosions.clear();
        let mut living = living_positions(players);

        for (held, player) in inputs.iter_mut().zip(players.iter_mut()) {
            let input = if frozen { held.released() } else { *held };
            *held = held.held();
            apply_input_to_state(&input, player);

            if !player.dead && input.mouse_down {
                try_fire(
                    player,
                    projectiles,
                    map,
                    &mut self.hit_actions,
                    &mut self.events,
                    dice,
                );
            }

            step_player(player, map);
            player.team = game.team_of(player.id);
            player.one_shot = rules.instakill;
            if player.dead && player.respawn_timer <= 0 && game.can_respawn(player.id) {
                let rng = &mut dice.roll(player.id);
                spawn(player, map, &living, rules.loadout, rng);
                living.push(position(player));
            }
        }

        apply_hit_actions(&self.hit_actions, players, &mut self.events);
        update_projectiles(map, projectiles, &mut self.explosions);
        apply_projectile_hits(projectiles, players, &mut self.events, &mut self.explosions);
        apply_explosions(
            &self.explosions,
            players,
            &mut self.events,
            &mut self.pending_hits,
        );

        for explosion in &self.explosions {
            self.events.push(SimEvent::Explosion {
                id: explosion.projectile_id,
                owner_id: explosion.owner_id,
                x: explosion.x,
                y: explosion.y,
                kind: explosion.kind.as_u8(),
            });
        }

        if rules.pickups {
            process_item_pickups(players, items);
        } else {
            for item in items {
                item.active = false;
                item.respawn_timer = item.respawn_timer.max(1);
            }
        }
        if game.draining() && tick % self.config.tick_rate == 0 {
            drain_players(players, &mut self.events);
        }
        if tick % LAVA_DAMAGE_TICKS == 0 {
            burn_players(players, map, &mut self.events);
        }
        self.record_kills();

        self.pending_events.extend(self.events.iter().cloned());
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
        if state.weapons.get(weapon as usize) == Some(&true) {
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
    resolve_facing(
        input.key_left,
        input.key_right,
        input.facing_left,
        state.key_left != state.key_right,
        state.facing_left,
        state.velocity_x,
    )
}

/// The same steering rule used by input devices and the authoritative simulation.
pub fn resolve_facing(
    left: bool,
    right: bool,
    wanted_left: bool,
    was_running: bool,
    facing_left: bool,
    velocity_x: f32,
) -> bool {
    if left != right {
        return left;
    }
    if velocity_x != 0.0 && (was_running || wanted_left != facing_left) {
        velocity_x < 0.0
    } else {
        wanted_left
    }
}

pub fn aim_pitch(angle: f64, facing_left: bool) -> f64 {
    normalize_angle(if facing_left {
        std::f64::consts::PI - angle
    } else {
        angle
    })
}

pub fn steer_aim(angle: f64, facing_left: bool, next_left: bool, delta: f64) -> f64 {
    let pitch = (aim_pitch(
        aim_within_facing(angle as f32, facing_left) as f64,
        facing_left,
    ) + delta)
        .clamp(-std::f64::consts::FRAC_PI_2, std::f64::consts::FRAC_PI_2);
    normalize_angle(if next_left {
        std::f64::consts::PI - pitch
    } else {
        pitch
    })
}

fn normalize_angle(angle: f64) -> f64 {
    if !angle.is_finite() {
        return 0.0;
    }
    let pi = std::f64::consts::PI;
    if (-pi..=pi).contains(&angle) {
        angle
    } else {
        (angle + pi).rem_euclid(2.0 * pi) - pi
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
    events.push(SimEvent::Damage {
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
        sim.join(PlayerId(1), "A").unwrap();
        sim.state.players[0].armor = 20;
        sim.state.players[0].spawn_protection = 0;
        for _ in 0..20 {
            sim.advance();
        }
        assert_eq!(sim.state.players[0].armor, 0);
        assert_eq!(sim.state.players[0].health, 100);
        for _ in 0..100 {
            sim.advance();
        }
        assert!(sim.state.players[0].dead);
        assert!(sim.take_events().iter().any(|event| matches!(
            event,
            SimEvent::Damage {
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
        sim.join(PlayerId(1), "a").ok().unwrap();
        let mut state = sim.state.players[0].clone();
        let state = &mut state;
        assert_eq!(state.current_weapon, WeaponId::Machine as i32);
        assert_eq!(state.ammo, physics_core::constants::DEFAULT_AMMO);
        assert_eq!(state.weapons.iter().filter(|&&owned| owned).count(), 4);
        apply_input_to_state(
            &PlayerInput {
                weapon_switch: Some(WeaponId::Bfg as u8),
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
        spawn(
            state,
            &sim.map,
            &[],
            Loadout::Default,
            &mut sim.dice().roll(1),
        );
        assert!(!state.dead);
        assert_eq!(state.fire_cooldown, 0);
        assert_eq!(state.ammo, physics_core::constants::DEFAULT_AMMO);
        assert_eq!(state.current_weapon, WeaponId::Machine as i32);
    }

    #[test]
    fn players_spawn_protected_and_away_from_each_other() {
        let mut sim = sim(2);
        sim.join(PlayerId(1), "a").ok().unwrap();
        sim.join(PlayerId(2), "b").ok().unwrap();
        for _ in 0..20 {
            sim.restart();
            let states = &sim.state.players;
            assert!((states[0].x - states[1].x).abs() > 32.0);
            assert!(states
                .iter()
                .all(|s| s.spawn_protection == SPAWN_PROTECTION));
        }
        assert_eq!(sim.resets(), 20);
    }

    #[test]
    fn a_broken_state_is_refused() {
        let mut sim = sim(1);
        sim.join(PlayerId(1), "a").ok().unwrap();
        assert!(SimState::from_bytes(&sim.state.to_bytes()).is_some());
        sim.state.players[0].speed_jump = 7;
        assert!(SimState::from_bytes(&sim.state.to_bytes()).is_none());
    }

    #[test]
    fn driven_input_applies_on_the_next_tick() {
        let mut sim = sim(1);
        let id = PlayerId(1);
        sim.join(id, "a").ok().unwrap();
        let input = PlayerInput {
            mouse_down: true,
            weapon_switch: Some(WeaponId::Rocket as u8),
            ..Default::default()
        };
        sim.drive(id, input);
        assert!(sim.advance());
        assert!(matches!(
            sim.take_events()[..],
            [
                SimEvent::WeaponFired { weapon_id: 4, .. },
                SimEvent::ProjectileSpawn { .. },
                ..
            ]
        ));
        assert_eq!(sim.player_state(id).unwrap().ammo[4], 4);
    }

    #[test]
    fn join_is_idempotent_and_leave_removes_player() {
        let mut sim = sim(8);
        assert!(sim.join(PlayerId(10), "alice").is_ok());
        assert!(sim.join(PlayerId(10), "alice").is_ok());
        assert_eq!(sim.player_count(), 1);
        assert!(sim.leave(PlayerId(10)));
        assert!(!sim.leave(PlayerId(10)));
        assert!(sim.is_empty());
    }

    #[test]
    fn full_room_rejects_new_player() {
        let mut sim = sim(1);
        assert!(sim.join(PlayerId(1), "a").is_ok());
        assert_eq!(sim.join(PlayerId(2), "b").err(), Some(JoinError::RoomFull));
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
