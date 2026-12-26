#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

CACHE=.cache

main() {
    local graphs
    graphs=$CACHE/$(cat ./*.tla ./*.cfg check.sh | shasum -a 256 | cut -c1-16)
    if [[ -d $graphs ]]; then
        echo "The models have not changed since they last passed. Delete formal/$CACHE to check them again."
    else
        check_models
        save_graphs "$graphs"
    fi

    echo "Comparing the code with the models"
    graphs=$PWD/$graphs
    MATCH_GRAPH="$graphs/match.dot" TURNS_GRAPH="$graphs/turns.dot" INPUTS_GRAPH="$graphs/inputs.dot" \
        cargo test -q -p match_rules -p game_sim
}

check_models() {
    get_tlc
    tmp=$(mktemp -d)
    trap 'rm -rf "$tmp"' EXIT
    mkdir "$tmp/graphs"

    holds Match.cfg -dump dot "$tmp/graphs/match"
    holds Turns.cfg -dump dot "$tmp/graphs/turns"
    holds Inputs.cfg -dump dot "$tmp/graphs/inputs"
    holds Rooms.cfg
    holds Friends.cfg

    fails Match.cfg 'Bugs = {}' 'Bugs = {"countdown"}' WarmupStartsClean
    fails Match.cfg 'Bugs = {}' 'Bugs = {"blame"}' GoneShootersCostNothing
    fails Match.cfg 'Bugs = {}' 'Bugs = {"overtime"}' LeaderWins
    fails Turns.cfg 'Packet = 5' 'Packet = 3' 'Temporal properties'
    fails Inputs.cfg 'Bugs = {}' 'Bugs = {"stall"}' EveryChoiceIsPlayedOnceInOrder
    fails Inputs.cfg 'Bugs = {}' 'Bugs = {"merge"}' EveryChoiceIsPlayedOnceInOrder
    fails Rooms.cfg 'Bugs = {}' 'Bugs = {"retry"}' NobodyIsTurnedAway
    fails Friends.cfg 'Bugs = {}' 'Bugs = {"strand"}' 'Temporal properties'
}

save_graphs() {
    rm -rf "$CACHE"
    mkdir "$CACHE"
    rm "$tmp"/graphs/*_liveness.dot
    mv "$tmp/graphs" "$CACHE/partial"
    mv "$CACHE/partial" "$1"
}

holds() {
    local cfg=$1
    shift
    echo "$cfg"
    if ! tlc "$cfg" "$@" >"$tmp/log"; then
        cat "$tmp/log"
        exit 1
    fi
    grep 'distinct states found, 0 states left' "$tmp/log" | tail -1
}

fails() {
    local cfg=$1 good=$2 bad=$3 expected=$4
    echo "$cfg with $bad must break: $expected"
    grep -qF "$good" "$cfg"
    sed "s/$good/$bad/" "$cfg" >"$tmp/$cfg"
    if tlc "$tmp/$cfg" >"$tmp/log" || ! grep -q "$expected.* violated" "$tmp/log"; then
        cat "$tmp/log"
        exit 1
    fi
}

tlc() {
    local cfg=$1
    shift
    java -Xmx3g -XX:+UseParallelGC -cp "$jar" tlc2.TLC -workers auto \
        -metadir "$tmp/states" -config "$cfg" "$@" "$(basename "$cfg" .cfg)" 2>&1
}

get_tlc() {
    jar=${TLA_JAR:-tla2tools.jar}
    local sha=936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88
    [[ -f $jar ]] && return
    curl -fsSL https://github.com/tlaplus/tlaplus/releases/download/v1.7.4/tla2tools.jar -o "$jar.part"
    echo "$sha  $jar.part" | shasum -a 256 -c - >/dev/null
    mv "$jar.part" "$jar"
}

main
