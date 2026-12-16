use crate::constants::{
    BFG_LIFETIME_TICKS, BOUNDS_MARGIN, GRENADE_AIR_DRAG, GRENADE_FLOOR_RESTITUTION, GRENADE_FUSE,
    GRENADE_GRAVITY, GRENADE_GROUND_FRICTION, GRENADE_MAX_FALL_SPEED, GRENADE_REST_SPEED,
    GRENADE_WALL_RESTITUTION, HIT_RADIUS_BFG, HIT_RADIUS_GRENADE, HIT_RADIUS_PLASMA,
    HIT_RADIUS_ROCKET, ROCKET_LIFETIME_TICKS, TILE_H, TILE_W,
};
use crate::tilemap::TileMap;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u8)]
pub enum ProjectileKind {
    Rocket = 0,
    Grenade = 1,
    Plasma = 2,
    Bfg = 3,
}

impl ProjectileKind {
    pub fn from_u8(value: u8) -> Option<Self> {
        match value {
            0 => Some(Self::Rocket),
            1 => Some(Self::Grenade),
            2 => Some(Self::Plasma),
            3 => Some(Self::Bfg),
            _ => None,
        }
    }

    pub fn as_u8(self) -> u8 {
        self as u8
    }

    pub fn hit_radius(self) -> f32 {
        match self {
            Self::Rocket => HIT_RADIUS_ROCKET,
            Self::Grenade => HIT_RADIUS_GRENADE,
            Self::Plasma => HIT_RADIUS_PLASMA,
            Self::Bfg => HIT_RADIUS_BFG,
        }
    }
}

#[derive(Clone, Debug)]
pub struct Projectile {
    pub id: u64,
    pub kind: ProjectileKind,
    pub x: f32,
    pub y: f32,
    pub prev_x: f32,
    pub prev_y: f32,
    pub velocity_x: f32,
    pub velocity_y: f32,
    pub owner_id: u64,
    pub age: i32,
    pub active: bool,
}

impl Projectile {
    pub fn new(
        id: u64,
        kind: ProjectileKind,
        x: f32,
        y: f32,
        velocity_x: f32,
        velocity_y: f32,
        owner_id: u64,
    ) -> Self {
        Self {
            id,
            kind,
            x,
            y,
            prev_x: x,
            prev_y: y,
            velocity_x,
            velocity_y,
            owner_id,
            age: 0,
            active: true,
        }
    }
}

#[derive(Clone, Debug)]
pub struct Explosion {
    pub x: f32,
    pub y: f32,
    pub kind: ProjectileKind,
    pub owner_id: u64,
}

/// Step a single projectile forward one tick.
/// Returns Some(Explosion) if the projectile exploded, None otherwise.
pub fn step_projectile(
    proj: &mut Projectile,
    map: &impl TileMap,
    bounds: (f32, f32),
) -> Option<Explosion> {
    if !proj.active {
        return None;
    }

    proj.prev_x = proj.x;
    proj.prev_y = proj.y;
    proj.age += 1;

    if proj.kind == ProjectileKind::Grenade {
        step_grenade(proj, map);
    } else {
        let new_x = proj.x + proj.velocity_x;
        let new_y = proj.y + proj.velocity_y;
        if is_solid_at(map, new_x, new_y) {
            return Some(explode(proj));
        }
        proj.x = new_x;
        proj.y = new_y;
    }

    // Grenade fuse timer
    if proj.kind == ProjectileKind::Grenade && proj.age > GRENADE_FUSE {
        return Some(explode(proj));
    }
    if proj.kind == ProjectileKind::Rocket && proj.age > ROCKET_LIFETIME_TICKS {
        return Some(explode(proj));
    }
    if proj.kind == ProjectileKind::Bfg && proj.age > BFG_LIFETIME_TICKS {
        return Some(explode(proj));
    }

    // Bounds check
    let (max_x, max_y) = bounds;
    if proj.x < -BOUNDS_MARGIN || proj.x > max_x || proj.y < -BOUNDS_MARGIN || proj.y > max_y {
        proj.active = false;
    }

    None
}

/// Gravity, drag and axis-separated bounces that settle on floors.
pub fn step_grenade(proj: &mut Projectile, map: &impl TileMap) {
    proj.velocity_y = (proj.velocity_y + GRENADE_GRAVITY).min(GRENADE_MAX_FALL_SPEED);
    proj.velocity_x *= GRENADE_AIR_DRAG;

    let new_x = proj.x + proj.velocity_x;
    if is_solid_at(map, new_x, proj.y) {
        proj.x = surface(new_x, proj.velocity_x, TILE_W);
        proj.velocity_x = -proj.velocity_x * GRENADE_WALL_RESTITUTION;
    } else {
        proj.x = new_x;
    }

    let new_y = proj.y + proj.velocity_y;
    if is_solid_at(map, proj.x, new_y) {
        proj.y = surface(new_y, proj.velocity_y, TILE_H);
        if proj.velocity_y > 0.0 {
            proj.velocity_y = -proj.velocity_y * GRENADE_FLOOR_RESTITUTION;
            if proj.velocity_y.abs() < GRENADE_REST_SPEED {
                proj.velocity_y = 0.0;
            }
            proj.velocity_x *= GRENADE_GROUND_FRICTION;
            if proj.velocity_x.abs() < 0.05 {
                proj.velocity_x = 0.0;
            }
        } else {
            proj.velocity_y = -proj.velocity_y * GRENADE_WALL_RESTITUTION;
        }
    } else {
        proj.y = new_y;
    }
}

/// Mark projectile as inactive and return explosion data.
fn explode(proj: &mut Projectile) -> Explosion {
    proj.active = false;
    Explosion {
        x: proj.x,
        y: proj.y,
        kind: proj.kind,
        owner_id: proj.owner_id,
    }
}

fn is_solid_at(map: &impl TileMap, x: f32, y: f32) -> bool {
    map.is_solid((x / TILE_W).floor() as i32, (y / TILE_H).floor() as i32)
}

fn surface(blocked: f32, velocity: f32, tile: f32) -> f32 {
    let cell = (blocked / tile).floor();
    if velocity > 0.0 {
        cell * tile - 0.01
    } else {
        (cell + 1.0) * tile + 0.01
    }
}

/// Calculate bounds for projectile out-of-bounds check.
pub fn calculate_bounds(cols: i32, rows: i32) -> (f32, f32) {
    let max_x = cols as f32 * TILE_W + BOUNDS_MARGIN;
    let max_y = rows as f32 * TILE_H + BOUNDS_MARGIN;
    (max_x, max_y)
}

#[cfg(test)]
mod tests {
    use super::{step_projectile, Projectile, ProjectileKind};
    use crate::constants::{TILE_H, TILE_W};
    use crate::tilemap::FlatTileMap;

    fn floor_map() -> FlatTileMap {
        let mut bricks = vec![0_u8; 32 * 32];
        for col in 0..32 {
            bricks[20 * 32 + col] = 1;
        }
        FlatTileMap::new(32, 32, bricks)
    }

    #[test]
    fn grenade_settles_on_floor_without_sinking() {
        let map = floor_map();
        let mut g = Projectile::new(1, ProjectileKind::Grenade, 100.0, 300.0, 3.0, 0.0, 7);
        for _ in 0..100 {
            step_projectile(&mut g, &map, (2000.0, 2000.0));
        }
        assert!(g.active);
        assert!(g.y < 20.0 * TILE_H && g.y > 20.0 * TILE_H - 1.0);
        assert_eq!(g.velocity_x, 0.0);
        assert_eq!(g.velocity_y, 0.0);
        assert!(g.x > 100.0 + TILE_W);
    }

    #[test]
    fn rocket_explodes_on_wall() {
        let map = floor_map();
        let mut r = Projectile::new(1, ProjectileKind::Rocket, 100.0, 300.0, 0.0, 7.0, 7);
        let mut exploded = false;
        for _ in 0..20 {
            if step_projectile(&mut r, &map, (2000.0, 2000.0)).is_some() {
                exploded = true;
                break;
            }
        }
        assert!(exploded);
    }
}
