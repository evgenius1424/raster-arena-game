use game_sim::map::MapItem;
use game_sim::SimEvent;
use physics_core::projectile::Projectile;

const EVENT_STRIDE: usize = 8;

const WEAPON_FIRED: f64 = 0.0;
const PROJECTILE_SPAWN: f64 = 1.0;
const RAIL: f64 = 2.0;
const SHAFT: f64 = 3.0;
const BULLET_IMPACT: f64 = 4.0;
const GAUNTLET: f64 = 5.0;
const EXPLOSION: f64 = 6.0;
const DAMAGE: f64 = 7.0;

/// Numbers that the browser reads straight from WebAssembly memory. Each list is reused, so a
/// tick creates nothing for either side to clean up.
#[derive(Default)]
pub struct Mirror {
    pub events: Vec<f64>,
    pub projectiles: Vec<f64>,
    pub items: Vec<f64>,
}

impl Mirror {
    pub fn write_events(&mut self, events: impl IntoIterator<Item = SimEvent>) -> usize {
        self.events.clear();
        for event in events {
            self.events.extend_from_slice(&event_row(&event));
        }
        self.events.len() / EVENT_STRIDE
    }

    pub fn write_projectiles(&mut self, projectiles: &[Projectile]) -> usize {
        self.projectiles.clear();
        for p in projectiles {
            self.projectiles.extend_from_slice(&[
                p.id as f64,
                p.kind.as_u8() as f64,
                p.x as f64,
                p.y as f64,
                p.prev_x as f64,
                p.prev_y as f64,
                p.velocity_x as f64,
                p.velocity_y as f64,
                p.owner_id as f64,
                p.age as f64,
            ]);
        }
        projectiles.len()
    }

    pub fn write_items(&mut self, items: &[MapItem]) -> usize {
        self.items.clear();
        self.items.extend(items.iter().map(|item| {
            if item.active {
                0.0
            } else {
                item.respawn_timer.max(1) as f64
            }
        }));
        items.len()
    }
}

fn event_row(event: &SimEvent) -> [f64; EVENT_STRIDE] {
    match *event {
        SimEvent::WeaponFired {
            player_id,
            weapon_id,
        } => row(WEAPON_FIRED, player_id, [weapon_id as f32]),
        SimEvent::ProjectileSpawn {
            id,
            kind,
            x,
            y,
            velocity_x,
            velocity_y,
            owner_id,
        } => {
            let mut out = row(
                PROJECTILE_SPAWN,
                owner_id,
                [0.0, kind as f32, x, y, velocity_x, velocity_y],
            );
            out[2] = id as f64;
            out
        }
        SimEvent::Rail {
            player_id,
            start_x,
            start_y,
            end_x,
            end_y,
        } => row(RAIL, player_id, [start_x, start_y, end_x, end_y]),
        SimEvent::Shaft {
            player_id,
            start_x,
            start_y,
            end_x,
            end_y,
        } => row(SHAFT, player_id, [start_x, start_y, end_x, end_y]),
        SimEvent::BulletImpact {
            player_id,
            x,
            y,
            radius,
        } => row(BULLET_IMPACT, player_id, [x, y, radius]),
        SimEvent::Gauntlet { player_id, x, y } => row(GAUNTLET, player_id, [x, y]),
        SimEvent::Explosion {
            id,
            owner_id,
            x,
            y,
            kind,
        } => {
            let mut out = row(EXPLOSION, owner_id, [0.0, kind as f32, x, y]);
            out[2] = id as f64;
            out
        }
        SimEvent::Damage {
            attacker_id,
            target_id,
            amount,
            killed,
        } => {
            let mut out = row(
                DAMAGE,
                attacker_id,
                [0.0, amount as f32, killed as u8 as f32],
            );
            out[2] = target_id as f64;
            out
        }
    }
}

fn row<const N: usize>(kind: f64, player: u64, values: [f32; N]) -> [f64; EVENT_STRIDE] {
    let mut out = [0.0; EVENT_STRIDE];
    out[0] = kind;
    out[1] = player as f64;
    for (slot, value) in out[2..].iter_mut().zip(values) {
        *slot = value as f64;
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn events_keep_their_ids_and_values() {
        let mut mirror = Mirror::default();
        let id = (1_u64 << 40) + 3;
        let count = mirror.write_events([
            SimEvent::ProjectileSpawn {
                id,
                kind: 2,
                x: 1.5,
                y: 2.5,
                velocity_x: -3.0,
                velocity_y: 4.0,
                owner_id: 9,
            },
            SimEvent::Damage {
                attacker_id: 1,
                target_id: 2,
                amount: 35,
                killed: true,
            },
        ]);
        assert_eq!(count, 2);
        assert_eq!(
            mirror.events[..8],
            [1.0, 9.0, id as f64, 2.0, 1.5, 2.5, -3.0, 4.0]
        );
        assert_eq!(
            mirror.events[8..],
            [7.0, 1.0, 2.0, 35.0, 1.0, 0.0, 0.0, 0.0]
        );
    }
}
