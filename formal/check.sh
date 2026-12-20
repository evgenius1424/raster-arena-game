#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
jar=${TLA_JAR:-tla2tools.jar}
sha=936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88
if [[ -z "${TLA_JAR:-}" && ! -f $jar ]]; then
  curl -fsSL https://github.com/tlaplus/tlaplus/releases/download/v1.7.4/tla2tools.jar -o "$jar.part"
  echo "$sha  $jar.part" | shasum -a 256 -c - >/dev/null
  mv "$jar.part" "$jar"
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
printf 'SPECIFICATION Spec\nINVARIANT Safety FairAward\nPROPERTY Progress Ballot\n' > "$tmp/Match.cfg"
java -Xmx512m -XX:+UseParallelGC -cp "$jar" tlc2.TLC -workers auto -metadir "$tmp/states" -config "$tmp/Match.cfg" Match
