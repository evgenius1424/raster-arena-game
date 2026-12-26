#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

PATH="$(scripts/wasm-tools.sh):$PATH"
out="packages/game-wasm/pkg"
cargo build -p game_wasm --release --target wasm32-unknown-unknown
wasm-bindgen --target web --out-dir "$out" --out-name game \
    target/wasm32-unknown-unknown/release/game_wasm.wasm
wasm-opt -O3 --enable-bulk-memory --enable-nontrapping-float-to-int --enable-sign-ext \
    --enable-mutable-globals --enable-reference-types --enable-multivalue \
    "$out/game_bg.wasm" -o "$out/game_bg.wasm"
