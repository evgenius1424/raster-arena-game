pub trait TileMap {
    fn rows(&self) -> i32;
    fn cols(&self) -> i32;
    fn is_solid_in_bounds(&self, col: i32, row: i32) -> bool;

    fn is_solid(&self, col: i32, row: i32) -> bool {
        if row < 0 || col < 0 || row >= self.rows() || col >= self.cols() {
            return true;
        }
        self.is_solid_in_bounds(col, row)
    }
}

#[derive(Clone)]
pub struct FlatTileMap {
    rows: i32,
    cols: i32,
    tiles: Vec<u8>,
}

impl FlatTileMap {
    pub fn new(rows: i32, cols: i32, tiles: Vec<u8>) -> Self {
        Self { rows, cols, tiles }
    }

    #[inline]
    fn idx(&self, col: i32, row: i32) -> usize {
        row as usize * self.cols as usize + col as usize
    }

    pub fn tiles(&self) -> &[u8] {
        &self.tiles
    }

    pub fn tiles_mut(&mut self) -> &mut [u8] {
        &mut self.tiles
    }
}

impl TileMap for FlatTileMap {
    fn rows(&self) -> i32 {
        self.rows
    }

    fn cols(&self) -> i32 {
        self.cols
    }

    fn is_solid_in_bounds(&self, col: i32, row: i32) -> bool {
        self.tiles[self.idx(col, row)] != 0
    }
}
