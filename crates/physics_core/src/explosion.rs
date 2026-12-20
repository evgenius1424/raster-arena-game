use crate::constants::{
    DAMAGE, PLASMA_SPLASH_DMG, PLASMA_SPLASH_PUSH, PLASMA_SPLASH_RADIUS, SPLASH_RADIUS, WEAPON_PUSH,
};
use crate::projectile::{Explosion, ProjectileKind};
use crate::types::PlayerState;

/// Apply knockback from an explosion to a player.
/// Returns the damage falloff (0.0-1.0) if player was in radius, None otherwise.
pub fn apply_knockback(player: &mut PlayerState, explosion: &Explosion) -> Option<f32> {
    apply_knockback_with_scale(player, explosion, 1.0)
}

pub fn apply_knockback_with_scale(
    player: &mut PlayerState,
    explosion: &Explosion,
    push_scale: f32,
) -> Option<f32> {
    let (radius, push) = match explosion.kind {
        ProjectileKind::Rocket => (SPLASH_RADIUS[4], WEAPON_PUSH[4]),
        ProjectileKind::Grenade => (SPLASH_RADIUS[3], WEAPON_PUSH[3]),
        ProjectileKind::Plasma => (PLASMA_SPLASH_RADIUS, PLASMA_SPLASH_PUSH),
        ProjectileKind::Bfg => (SPLASH_RADIUS[8], WEAPON_PUSH[8]),
    };

    if radius <= 0.0 {
        return None;
    }

    let dx = player.x - explosion.x;
    let dy = player.y - explosion.y;
    let distance = (dx * dx + dy * dy).sqrt();

    if distance >= radius {
        return None;
    }

    let falloff = explosion_damage_falloff(radius, distance);
    let scaled_push = push * push_scale;

    // Push player away from explosion center.
    if dx > 0.01 {
        player.velocity_x += scaled_push;
    } else if dx < -0.01 {
        player.velocity_x -= scaled_push;
    }

    // Only kick upward (explosions below launch the player up).
    if dy > 0.01 {
        player.velocity_y -= scaled_push;
    }

    Some(falloff)
}

/// Calculate explosion damage based on distance falloff and base damage.
pub fn calculate_explosion_damage(falloff: f32, base_damage: f32) -> f32 {
    base_damage * falloff
}

pub fn base_damage(kind: ProjectileKind) -> f32 {
    match kind {
        ProjectileKind::Rocket => DAMAGE[4],
        ProjectileKind::Grenade => DAMAGE[3],
        ProjectileKind::Plasma => PLASMA_SPLASH_DMG,
        ProjectileKind::Bfg => DAMAGE[8],
    }
}

pub fn explosion_damage_falloff(radius: f32, distance: f32) -> f32 {
    if radius <= 0.0 {
        return 0.0;
    }
    // Full damage in the inner third, then a continuous decline to zero at the edge.
    ((radius - distance) / (radius * 2.0 / 3.0)).clamp(0.0, 1.0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn splash_is_bounded_and_monotonic_at_every_radius() {
        for radius in [10.0, 60.0, 65.0] {
            let mut previous = 1.0;
            for i in 0..=1000 {
                let damage = explosion_damage_falloff(radius, radius * i as f32 / 1000.0);
                assert!((0.0..=1.0).contains(&damage));
                assert!(damage <= previous + f32::EPSILON);
                previous = damage;
            }
            assert_eq!(explosion_damage_falloff(radius, 0.0), 1.0);
            assert_eq!(explosion_damage_falloff(radius, radius), 0.0);
        }
    }
}
