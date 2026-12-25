use crate::constants::{
    DAMAGE, PLASMA_SPLASH_DMG, PLASMA_SPLASH_KNOCKBACK, PLASMA_SPLASH_RADIUS, SPLASH_RADIUS,
    WEAPON_KNOCKBACK,
};
use crate::nfk;
use crate::projectile::{Explosion, ProjectileKind};
use crate::tilemap::Physics;
use crate::types::PlayerState;

pub fn apply_knockback(
    player: &mut PlayerState,
    explosion: &Explosion,
    knockback_scale: f32,
    physics: Physics,
) -> Option<f32> {
    if physics == Physics::Nfk {
        return apply_nfk_knockback(player, explosion, knockback_scale > 1.0);
    }
    let (radius, knockback) = match explosion.kind {
        ProjectileKind::Rocket => (SPLASH_RADIUS[4], WEAPON_KNOCKBACK[4]),
        ProjectileKind::Grenade => (SPLASH_RADIUS[3], WEAPON_KNOCKBACK[3]),
        ProjectileKind::Plasma => (PLASMA_SPLASH_RADIUS, PLASMA_SPLASH_KNOCKBACK),
        ProjectileKind::Bfg => (SPLASH_RADIUS[8], WEAPON_KNOCKBACK[8]),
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
    let scaled_knockback = knockback * knockback_scale;

    // Push player away from explosion center.
    if dx > 0.01 {
        player.velocity_x += scaled_knockback;
    } else if dx < -0.01 {
        player.velocity_x -= scaled_knockback;
    }

    // Only kick upward (explosions below launch the player up).
    if dy > 0.01 {
        player.velocity_y -= scaled_knockback;
    }

    Some(falloff)
}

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
    ((radius - distance) / (radius * 2.0 / 3.0)).clamp(0.0, 1.0)
}

fn apply_nfk_knockback(
    player: &mut PlayerState,
    explosion: &Explosion,
    boosted: bool,
) -> Option<f32> {
    let radius = match explosion.kind {
        ProjectileKind::Plasma => PLASMA_SPLASH_RADIUS,
        _ => nfk::BLAST_RADIUS,
    };
    let distance = crate::trig::hypot(player.x - explosion.x, player.y - explosion.y);
    if distance >= radius {
        return None;
    }
    let force = nfk::blast_knockback(explosion.kind);
    nfk::knock_back(player, explosion.x, explosion.y, force, boosted);
    Some(explosion_damage_falloff(radius, distance))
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
