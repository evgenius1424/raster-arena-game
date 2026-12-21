#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

for name in game host; do
    out="packages/$name-wasm/pkg"
    cargo build -p "${name}_wasm" --release --target wasm32-unknown-unknown
    wasm-bindgen --target web --out-dir "$out" --out-name "$name" \
        "target/wasm32-unknown-unknown/release/${name}_wasm.wasm"
    wasm-opt -O3 --enable-bulk-memory --enable-nontrapping-float-to-int --enable-sign-ext \
        --enable-mutable-globals --enable-reference-types --enable-multivalue \
        "$out/${name}_bg.wasm" -o "$out/${name}_bg.wasm"
done
