use rand::SeedableRng;
use rand_chacha::ChaCha8Rng;

#[derive(Clone, Copy)]
pub struct Dice {
    pub seed: u64,
    pub tick: u64,
    pub resets: u64,
}

impl Dice {
    pub fn roll(self, player_id: u64) -> ChaCha8Rng {
        let seed = [self.tick, self.resets, player_id]
            .into_iter()
            .fold(self.seed, |acc, part| {
                (acc ^ part)
                    .wrapping_mul(0x9e37_79b9_7f4a_7c15)
                    .rotate_left(29)
            });
        ChaCha8Rng::seed_from_u64(seed)
    }

    pub fn projectile_id(self, player_id: u64) -> u64 {
        self.tick << 16 | player_id & 0xffff
    }
}
