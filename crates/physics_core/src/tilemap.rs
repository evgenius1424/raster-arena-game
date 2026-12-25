use crate::constants::{TILE_H, TILE_W};
use crate::types::trunc_i32;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Physics {
    #[default]
    Arena,
    Nfk,
}

impl Physics {
    pub fn parse(name: &str) -> Self {
        match name {
            "nfk" => Self::Nfk,
            _ => Self::Arena,
        }
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[repr(u8)]
pub enum Tile {
    #[default]
    Open,
    Solid,
    JumpPad,
    Lava,
    EntranceA,
    ExitA,
    EntranceB,
    ExitB,
}

impl Tile {
    pub fn from_char(ch: char) -> Self {
        match ch {
            '0' | '1' | '2' => Self::Solid,
            '^' => Self::JumpPad,
            '~' => Self::Lava,
            'u' => Self::EntranceA,
            'U' => Self::ExitA,
            'v' => Self::EntranceB,
            'V' => Self::ExitB,
            _ => Self::Open,
        }
    }

    pub fn exit(self) -> Option<Self> {
        match self {
            Self::EntranceA => Some(Self::ExitA),
            Self::EntranceB => Some(Self::ExitB),
            _ => None,
        }
    }
}

pub trait TileMap {
    fn rows(&self) -> i32;
    fn cols(&self) -> i32;
    fn tile_in_bounds(&self, col: i32, row: i32) -> Tile;
    fn physics(&self) -> Physics;

    #[inline]
    fn tile(&self, col: i32, row: i32) -> Tile {
        if row < 0 || col < 0 || row >= self.rows() || col >= self.cols() {
            return Tile::Solid;
        }
        self.tile_in_bounds(col, row)
    }

    #[inline]
    fn tile_at(&self, x: f32, y: f32) -> Tile {
        self.tile(trunc_i32(x / TILE_W), trunc_i32(y / TILE_H))
    }

    #[inline]
    fn is_solid(&self, col: i32, row: i32) -> bool {
        self.tile(col, row) == Tile::Solid
    }

    fn find(&self, wanted: Tile) -> Option<(i32, i32)> {
        (0..self.rows())
            .flat_map(|row| (0..self.cols()).map(move |col| (col, row)))
            .find(|&(col, row)| self.tile_in_bounds(col, row) == wanted)
    }
}

#[derive(Clone)]
pub struct FlatTileMap {
    rows: i32,
    cols: i32,
    tiles: Vec<Tile>,
    physics: Physics,
}

impl FlatTileMap {
    pub fn new(rows: i32, cols: i32, tiles: Vec<Tile>) -> Self {
        Self {
            rows,
            cols,
            tiles,
            physics: Physics::default(),
        }
    }

    pub fn with_physics(self, physics: Physics) -> Self {
        Self { physics, ..self }
    }

    pub fn from_text(text: &str) -> Self {
        let lines: Vec<&str> = text.trim_end_matches(['\r', '\n']).lines().collect();
        let cols = lines
            .iter()
            .map(|line| line.chars().count())
            .max()
            .unwrap_or(0);
        let tiles = lines
            .iter()
            .flat_map(|line| {
                let blank = std::iter::repeat_n(' ', cols - line.chars().count());
                line.chars().chain(blank).map(Tile::from_char)
            })
            .collect();
        Self::new(lines.len() as i32, cols as i32, tiles)
    }

    #[inline]
    fn idx(&self, col: i32, row: i32) -> usize {
        row as usize * self.cols as usize + col as usize
    }
}

impl TileMap for FlatTileMap {
    fn rows(&self) -> i32 {
        self.rows
    }

    fn cols(&self) -> i32 {
        self.cols
    }

    fn tile_in_bounds(&self, col: i32, row: i32) -> Tile {
        self.tiles[self.idx(col, row)]
    }

    fn physics(&self) -> Physics {
        self.physics
    }
}
