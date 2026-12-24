pub mod constants;
pub mod dice;
pub mod events;
pub mod game;
pub mod host;
pub mod input_stream;
pub mod map;
pub mod physics;
pub mod replica;
pub mod sim;

#[cfg(test)]
mod bad_internet;
#[cfg(test)]
mod soak;
#[cfg(test)]
mod turns_model;

pub use binary_protocol::PlayerInput;
pub use events::SimEvent;
pub use game::WeaponId;
pub use host::{Host, Outgoing};
pub use map::GameMap;
pub use replica::Replica;
pub use sim::{JoinError, PlayerId, Sim, SimConfig, SimState};
