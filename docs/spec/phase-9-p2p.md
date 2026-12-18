# Phase 9: Link-sharing P2P multiplayer

Goal: one player opens a match and shares a link; friends join from their browsers. The host's browser runs the authoritative simulation. No game server to deploy.

## Architecture

- **game_sim** (`crates/game_sim`): the room simulation (rules, items, projectiles, snapshots) with no tokio or I/O. `Sim::join / leave / set_input / step(server_time_ms)` return the encoded bytes to send. The Rust server (`packages/server`) and the browser host both wrap it.
- **Host**: `game_sim::Host` (welcome, hello/join, inputs, ping, snapshots fanned out per peer) compiled to its own lazily loaded WASM package `packages/host-wasm` (`npm run build:wasm -w @game/host-wasm`; needs wasm-bindgen-cli matching Cargo.lock and binaryen's wasm-opt). `apps/client/src/net/host/hostSim.js` runs it in `hostWorker.js`, ticking at 50 Hz in a Web Worker so it keeps time when the tab is in the background. The host plays through an in-memory transport.
- **Guests**: the existing `net/client.js` prediction and interpolation, talking to the host over the same two data channels as today (`control` reliable, `game` unordered with no retransmits) and the same binary protocol.
- **Signaling**: Supabase Realtime broadcast, one channel per room code (`/play#r=<code>`). No tables.
- **TURN**: Cloudflare TURN (1,000 GB/month free) for networks that block UDP. A Vercel function mints short-lived credentials, including TURN over TLS on 443.

## Trying it locally

`npm run play`, then open `http://localhost:8080/?host=abc` in one tab and `http://localhost:8080/?join=abc` in another tab of the same browser. Until phase 4 the tabs find each other through a `BroadcastChannel`, so both must be in one browser profile. Add `&name=you` to set a player name and `&mapfile=spire` on the host to pick the map.

`net/host/hostSession.js` answers guests' WebRTC offers, routes reliable frames to the `control` channel and snapshots to `game`, and drops a guest that has sent nothing for 5 s. The host plays through an in-memory loopback link. `net/p2p/signaling.js` defines the signaling interface (`exchange(offerSdp)` for guests, `serve(handler)` for the host) over any `{ post, listen, close }` transport.

## Lobby and online signaling

Esc menu → "Host a match and get a link" reloads the page as `?host=<code>` and shows the invite link (`/?join=<code>`) with a copy button. Players set their name in the same menu (saved in localStorage). Guests whose host leaves see "The host ended the match."

Signaling uses Supabase Realtime broadcast on channel `raster-arena:<code>` when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set at build time (Vercel env vars). Without them it falls back to the same-browser `BroadcastChannel` and the menu says "Test mode". The Supabase project needs no tables; Realtime must allow public channels (the default). Only `@supabase/realtime-js` is loaded, lazily, by players who open a room link.

## TURN relay

`api/turn.ts` is a Vercel function. With `CLOUDFLARE_TURN_KEY_ID` and `CLOUDFLARE_TURN_API_TOKEN` set, it returns Cloudflare TURN credentials (6 h TTL, including `turns:` on 443) from `generate-ice-servers`; otherwise, or on error, STUN only. The client fetches it once per 4 h (`net/rtc.js`), and `window.__NFK_ICE_SERVERS__` still overrides it. `?relay=1` forces relay-only ICE to check that TURN works from a given network. A guest's menu shows the route (direct or relayed) and ping.

## Polish

ICE gathering waits at most 3 s, then sends the candidates it has, so a slow or unreachable STUN/TURN URL can't stall joining. A full room (8 players) answers with `join_rejected`; the guest's menu says "the match is full". The host's menu reminds them that their tab runs the match. Host migration is out of scope.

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
