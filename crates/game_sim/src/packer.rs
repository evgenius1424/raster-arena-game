/// One description of a format serves both ways: a `Writer` stores each value it is given, and a
/// `Reader` ignores it and returns the stored one.
pub trait Packer {
    fn bit(&mut self, odds: &mut Odds, value: bool) -> bool;

    #[inline(never)]
    fn number(&mut self, sizes: &mut Sizes, value: u64) -> u64 {
        let length = 64 - value.leading_zeros() as usize;
        let mut node = 1;
        for place in (0..7).rev() {
            node = node * 2 + self.bit(&mut sizes.length[node], length >> place & 1 == 1) as usize;
        }
        let length = (node - 128).min(64);
        if length < 2 {
            return length as u64;
        }
        let mut out = 1;
        for place in (0..length - 1).rev() {
            let bit = value >> place & 1 == 1;
            let bit = if place + 2 == length {
                self.bit(&mut sizes.top[length], bit)
            } else {
                self.bit(&mut Odds::EVEN.clone(), bit)
            };
            out = out << 1 | bit as u64;
        }
        out
    }

    #[inline(never)]
    fn byte(&mut self, odds: &mut [Odds; 256], value: u8) -> u8 {
        let mut node = 1;
        for place in (0..8).rev() {
            node = node * 2 + self.bit(&mut odds[node], value >> place & 1 == 1) as usize;
        }
        node as u8
    }
}

#[derive(Clone, Copy)]
pub struct Odds {
    of_one: u16,
    seen: u16,
}

pub struct Sizes {
    length: [Odds; 128],
    top: [Odds; 65],
}

pub struct Writer {
    low: u32,
    high: u32,
    out: Vec<u8>,
}

pub struct Reader<'a> {
    low: u32,
    high: u32,
    at: u32,
    rest: std::slice::Iter<'a, u8>,
}

const SETTLED: u16 = 24;

impl Odds {
    pub const EVEN: Odds = Odds {
        of_one: 1 << 15,
        seen: 0,
    };

    fn learn(&mut self, bit: bool) {
        let target = if bit { 65_000 } else { 535 };
        let step = (target - self.of_one as i32) * 2 / (self.seen as i32 * 2 + 3);
        self.of_one = (self.of_one as i32 + step) as u16;
        self.seen = (self.seen + 1).min(SETTLED);
    }

    fn split(&self, low: u32, high: u32) -> u32 {
        low + ((high - low) as u64 * self.of_one as u64 >> 16) as u32
    }
}

impl Default for Sizes {
    fn default() -> Self {
        Self {
            length: [Odds::EVEN; 128],
            top: [Odds::EVEN; 65],
        }
    }
}

impl Default for Writer {
    fn default() -> Self {
        Self {
            low: 0,
            high: u32::MAX,
            out: Vec::new(),
        }
    }
}

impl Writer {
    pub fn finish(mut self) -> Vec<u8> {
        if self.low > 0 {
            self.out.push((self.low >> 24) as u8 + 1);
        }
        self.out
    }
}

impl<'a> Reader<'a> {
    pub fn new(bytes: &'a [u8]) -> Self {
        let mut reader = Self {
            low: 0,
            high: u32::MAX,
            at: 0,
            rest: bytes.iter(),
        };
        for _ in 0..4 {
            reader.pull();
        }
        reader
    }

    fn pull(&mut self) {
        self.at = self.at << 8 | self.rest.next().copied().unwrap_or(0) as u32;
    }
}

impl Packer for Writer {
    #[inline(never)]
    fn bit(&mut self, odds: &mut Odds, value: bool) -> bool {
        let middle = odds.split(self.low, self.high);
        if value {
            self.high = middle;
        } else {
            self.low = middle + 1;
        }
        odds.learn(value);
        while (self.low ^ self.high) >> 24 == 0 {
            self.out.push((self.high >> 24) as u8);
            self.low <<= 8;
            self.high = self.high << 8 | 255;
        }
        value
    }
}

impl Packer for Reader<'_> {
    #[inline(never)]
    fn bit(&mut self, odds: &mut Odds, _: bool) -> bool {
        let middle = odds.split(self.low, self.high);
        let value = self.at <= middle;
        if value {
            self.high = middle;
        } else {
            self.low = middle + 1;
        }
        odds.learn(value);
        while (self.low ^ self.high) >> 24 == 0 {
            self.low <<= 8;
            self.high = self.high << 8 | 255;
            self.pull();
        }
        value
    }
}
