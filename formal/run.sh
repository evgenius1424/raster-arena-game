#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ -z "${TLA_JAR:-}" ]]; then
  expected=936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88
  if [[ ! -f tla2tools.jar ]]; then
    tmp=$(mktemp ./tlc.XXXXXXXX)
    trap 'rm -f "$tmp"' EXIT
    curl -fsSL https://github.com/tlaplus/tlaplus/releases/download/v1.7.4/tla2tools.jar -o "$tmp"
    echo "$expected  $tmp" | shasum -a 256 -c -
    mv "$tmp" tla2tools.jar
  else
    echo "$expected  tla2tools.jar" | shasum -a 256 -c -
  fi
fi
./check.sh
./replay.sh 2>&1 | tee traces/replay.log
echo "Audit reproduced. Known failures are expected. See formal/traces/."
