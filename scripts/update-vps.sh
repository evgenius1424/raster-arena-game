#!/usr/bin/env bash
set -euo pipefail

HOST="${1:-${VPS_HOST:-vps}}"
DIR="${VPS_DIR:-raster-arena-game}"
BRANCH="${VPS_BRANCH:-main}"

read -r -d '' REMOTE <<'SCRIPT' || true
set -euo pipefail
cd "$1"
source "$HOME/.cargo/env" 2>/dev/null || true
git fetch --quiet origin "$2"
git checkout --quiet "$2"
git reset --hard --quiet "origin/$2"
echo "Building $(git log -1 --format='%h %s')"
cargo build --release -p raster-arena-server
sudo systemctl restart raster-arena
for _ in $(seq 1 20); do
    if curl -fsS localhost:3001/health; then echo; exit 0; fi
    sleep 0.5
done
sudo journalctl -u raster-arena -n 30 --no-pager
exit 1
SCRIPT

ssh -t "$HOST" "bash -c $(printf '%q' "$REMOTE") _ $(printf '%q' "$DIR") $(printf '%q' "$BRANCH")"
