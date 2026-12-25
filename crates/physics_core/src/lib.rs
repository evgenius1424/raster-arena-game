#![forbid(unsafe_code)]
#![deny(rust_2018_idioms)]

pub mod constants;
pub mod explosion;
pub mod movement;
pub mod nfk;
pub mod projectile;
pub mod tilemap;
pub mod trig;
pub mod types;
pub mod weapon;

pub use explosion::apply_knockback;
pub use movement::{step_player, Contacts};
pub use projectile::{calculate_bounds, step_projectile, Explosion, Projectile, ProjectileKind};
pub use tilemap::Physics;
pub use types::{player_hitbox, segment_aabb_t};
