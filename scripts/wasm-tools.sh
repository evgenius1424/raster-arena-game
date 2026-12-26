#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

BINDGEN=$(grep -A1 '^name = "wasm-bindgen"$' Cargo.lock | sed -n 's/^version = "\(.*\)"/\1/p')
BINARYEN=131
DIR=target/wasm-tools

main() {
    mkdir -p "$DIR"
    case "$(uname -s)-$(uname -m)" in
        Linux-x86_64) platforms="x86_64-unknown-linux-musl x86_64-linux" ;;
        Linux-aarch64) platforms="aarch64-unknown-linux-musl aarch64-linux" ;;
        Darwin-arm64) platforms="aarch64-apple-darwin arm64-macos" ;;
        Darwin-x86_64) platforms="x86_64-apple-darwin x86_64-macos" ;;
        *) echo "No ready-made WebAssembly tools for this system" >&2 && exit 1 ;;
    esac
    read -r rust_platform binaryen_platform <<<"$platforms"

    rustup target list --installed | grep -q wasm32-unknown-unknown || rustup target add wasm32-unknown-unknown &
    fetch "bindgen-$BINDGEN" sha256sum \
        "https://github.com/wasm-bindgen/wasm-bindgen/releases/download/$BINDGEN/wasm-bindgen-$BINDGEN-$rust_platform.tar.gz" &
    fetch "binaryen-$BINARYEN" sha256 \
        "https://github.com/WebAssembly/binaryen/releases/download/version_$BINARYEN/binaryen-version_$BINARYEN-$binaryen_platform.tar.gz" &
    for job in $(jobs -p); do wait "$job"; done
    echo "$PWD/$DIR/bindgen-$BINDGEN:$PWD/$DIR/binaryen-$BINARYEN/bin"
}

fetch() {
    local name=$1 checksum=$2 url=$3 tmp
    [[ -d $DIR/$name ]] && return
    tmp=$(mktemp -d "$DIR/partial.XXXXXX")
    curl -fsSL --retry 3 --remote-name-all --output-dir "$tmp" "$url" "$url.$checksum"
    echo "$(cut -d' ' -f1 "$tmp"/*."$checksum")  $(ls "$tmp"/*.tar.gz)" | shasum -a 256 -c - >&2
    mkdir "$tmp/tools"
    tar xzf "$tmp"/*.tar.gz -C "$tmp/tools" --strip-components 1
    mv "$tmp/tools" "$DIR/$name"
    rm -rf "$tmp"
}

main
