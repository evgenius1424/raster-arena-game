use std::collections::HashMap;

pub trait Coder {
    fn bit(&mut self, context: u32, bit: bool) -> bool;

    fn number(&mut self, context: u32, value: u32) -> u32 {
        let wanted = 32 - (value + 1).leading_zeros() - 1;
        let mut width = 0;
        while self.bit(context | width << 8, width < wanted) {
            width += 1;
        }
        let mut out = 1_u32;
        for i in (0..width).rev() {
            let bit = (value + 1) >> i & 1 == 1;
            let context = context | 0x80 << 8 | width << 8 | (width - i).min(3) << 16;
            let node = if width - i <= 3 { out & 7 } else { 0 };
            out = out << 1 | self.bit(context | node << 20, bit) as u32;
        }
        out - 1
    }

    fn signed(&mut self, context: u32, value: i32) -> i32 {
        let folded = (value << 1 ^ value >> 31) as u32;
        let folded = self.number(context, folded);
        (folded >> 1) as i32 ^ -((folded & 1) as i32)
    }

    fn raw(&mut self, value: u32, width: u32) -> u32 {
        (0..width).rev().fold(0, |out, i| {
            out << 1 | self.bit(u32::MAX, value >> i & 1 == 1) as u32
        })
    }
}

#[derive(Clone, Default)]
pub struct Model {
    counts: HashMap<u32, [u32; 2]>,
}

impl Coder for Model {
    fn bit(&mut self, context: u32, bit: bool) -> bool {
        self.counts.entry(context).or_default()[bit as usize] += 1;
        bit
    }
}

impl Model {
    fn zero_share(&self, context: u32) -> u32 {
        if context == u32::MAX {
            return 2048;
        }
        let [zeros, ones] = self.counts.get(&context).copied().unwrap_or_default();
        let share = (zeros as f64 + 0.4) / (zeros as f64 + ones as f64 + 0.8);
        ((share * 4096.0) as u32).clamp(8, 4088)
    }

    pub fn contexts(&self) -> usize {
        self.counts.len()
    }
}

pub struct Encoder<'a> {
    model: &'a Model,
    low: u64,
    range: u32,
    out: Vec<u8>,
}

impl<'a> Encoder<'a> {
    pub fn new(model: &'a Model) -> Self {
        Self {
            model,
            low: 0,
            range: u32::MAX,
            out: Vec::new(),
        }
    }

    pub fn finish(mut self) -> Vec<u8> {
        let end = self.low + self.range as u64 - 1;
        for keep in 1..=4 {
            let mask = (1_u64 << (32 - keep * 8)) - 1;
            let value = end & !mask;
            if value >= self.low {
                self.low = value;
                self.carry();
                for i in 0..keep {
                    self.out.push((self.low >> (24 - i * 8)) as u8);
                }
                break;
            }
        }
        while self.out.last() == Some(&0) {
            self.out.pop();
        }
        self.out
    }

    fn carry(&mut self) {
        if self.low >> 32 != 0 {
            self.low &= 0xffff_ffff;
            for byte in self.out.iter_mut().rev() {
                *byte = byte.wrapping_add(1);
                if *byte != 0 {
                    break;
                }
            }
        }
    }
}

impl Coder for Encoder<'_> {
    fn bit(&mut self, context: u32, bit: bool) -> bool {
        let bound = (self.range >> 12) * self.model.zero_share(context);
        if bit {
            self.low += bound as u64;
            self.range -= bound;
        } else {
            self.range = bound;
        }
        self.carry();
        while self.range < 1 << 24 {
            self.out.push((self.low >> 24) as u8);
            self.low = self.low << 8 & 0xffff_ffff;
            self.range <<= 8;
        }
        bit
    }
}

pub struct Decoder<'a> {
    model: &'a Model,
    code: u32,
    range: u32,
    bytes: std::slice::Iter<'a, u8>,
}

impl<'a> Decoder<'a> {
    pub fn new(model: &'a Model, bytes: &'a [u8]) -> Self {
        let mut bytes = bytes.iter();
        let code = (0..4).fold(0, |code, _| {
            code << 8 | bytes.next().copied().unwrap_or(0) as u32
        });
        Self {
            model,
            code,
            range: u32::MAX,
            bytes,
        }
    }
}

impl Coder for Decoder<'_> {
    fn bit(&mut self, context: u32, _: bool) -> bool {
        let bound = (self.range >> 12) * self.model.zero_share(context);
        let bit = self.code >= bound;
        if bit {
            self.code -= bound;
            self.range -= bound;
        } else {
            self.range = bound;
        }
        while self.range < 1 << 24 {
            self.code = self.code << 8 | self.bytes.next().copied().unwrap_or(0) as u32;
            self.range <<= 8;
        }
        bit
    }
}
