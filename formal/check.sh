#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
jar=${TLA_JAR:-tla2tools.jar}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p traces
run() {
  local model=$1 variant=$2 inv=$3 expected=$4 rc=0
  local log=traces/$model-$variant.log
  {
    echo "CONSTANT Case = \"$variant\""
    if [[ $model == Match ]]; then
      echo 'SPECIFICATION Spec'
      echo 'PROPERTY Progress'
    else
      echo 'INIT Init'
      echo 'NEXT Next'
    fi
    if [[ $variant == Vote ]]; then echo "PROPERTY Ballot"; else echo "INVARIANT $inv"; fi
    if [[ $model == Match && $variant == Base ]]; then echo "PROPERTY Ballot"; fi
  } > "$tmp/test.cfg"
  java -Xmx512m -XX:+UseParallelGC -cp "$jar" tlc2.TLC -workers 1 -metadir "$tmp/states" -config "$tmp/test.cfg" "$model" > "$log" 2>&1 || rc=$?
  echo "$model $variant"
  grep 'distinct states found' "$log" | tail -1
  if [[ $expected == ok ]]; then
    [[ $rc == 0 ]] && grep -q 'No error has been found' "$log" || { tail -30 "$log"; exit 1; }
  elif [[ $variant == Vote ]]; then
    [[ $rc == 13 ]] && grep -q "Action property Ballot is violated" "$log" || { tail -25 "$log"; exit 1; }
  else
    [[ $rc == 12 ]] && grep -q "Invariant $expected is violated" "$log" || { tail -30 "$log"; exit 1; }
  fi
}
run Lobby Base 'Exclusive Integrity Capacity HasHost' ok
run Lobby Double Exclusive Exclusive
run Lobby Replace Integrity Integrity
run Lobby Retry Integrity Integrity
run Session Base 'Agreement Preserve' ok
run Session Reject Agreement Agreement
run Session Prune Agreement Agreement
run Session Repeat Preserve Preserve
run Match Base 'Safety FairAward' ok
run Match Batch FairAward FairAward
run Match Vote Ballot Ballot
run Teams Base Valid ok
run Teams Count Valid Valid
run Input Base AtMostOnce ok
run Input Hold AtMostOnce AtMostOnce
run Input Equal AtMostOnce AtMostOnce
