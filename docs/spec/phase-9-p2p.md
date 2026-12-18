# Phase 9: Link-sharing P2P multiplayer

Goal: one player opens a match and shares a link; friends join from their browsers. The host's browser runs the authoritative simulation. No game server to deploy.

## Architecture

- **game_sim** (`crates/game_sim`): the room simulation (rules, items, projectiles, snapshots) with no tokio or I/O. `Sim::join / leave / set_input / step(server_time_ms)` return the encoded bytes to send. The Rust server (`packages/server`) and the browser host both wrap it.
- **Host**: `game_sim::Host` (welcome, hello/join, inputs, ping, snapshots fanned out per peer) compiled to its own lazily loaded WASM package `packages/host-wasm` (`npm run build:wasm -w @game/host-wasm`; needs wasm-bindgen-cli matching Cargo.lock and binaryen's wasm-opt). `apps/client/src/net/host/hostSim.js` runs it in `hostWorker.js`, ticking at 50 Hz in a Web Worker so it keeps time when the tab is in the background. The host plays through an in-memory transport.
- **Guests**: the existing `net/client.js` prediction and interpolation, talking to the host over the same two data channels as today (`control` reliable, `game` unordered with no retransmits) and the same binary protocol.
- **Signaling**: Supabase Realtime broadcast, one channel per room code (`/play#r=<code>`). No tables.
- **TURN**: Cloudflare TURN (1,000 GB/month free) for networks that block UDP. A Vercel function mints short-lived credentials, including TURN over TLS on 443.

## Phases

| #   | Step                                                    | Gate                                                           |
| --- | ------------------------------------------------------- | -------------------------------------------------------------- |
| 1   | Extract `game_sim`; server becomes a thin tokio wrapper | Server tests pass; same inputs give byte-identical snapshots   |
| 2   | `game_sim` to WASM; host sim in a Worker                | Worker produces snapshots the client decodes                   |
| 3   | Host transport in `net/client.js`                       | Two tabs on one machine play through browser-to-browser WebRTC |
| 4   | Supabase signaling, lobby with "Copy link"              | Two machines join from a link                                  |
| 5   | Vercel TURN function, direct/relayed badge              | Join works with UDP blocked (relay over 443)                   |
| 6   | Host-left message, background-tab warning, ping display | Host closing the tab ends the match cleanly for guests         |

## Known trade-offs

- The host has zero latency. On one office network everyone is about 1 ms away; over the internet guests see their RTT to the host.
- The match ends when the host leaves (host migration is out of scope).
- The host can cheat. Acceptable for games among friends.
