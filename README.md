# Raster Arena

**Fast-paced 2D arena deathmatch in your browser.**

Pick up weapons, hunt other players, dominate the scoreboard. Matches are instant — no installs, no accounts.

---

## How to Play

- **Move** — `A` / `D`, jump `W`, crouch `S`
- **Aim** — mouse or `↑` / `↓`, face left or right with `←` / `→`
- **Shoot** — left click or `Space`
- **Switch weapon** — `Q` / `E` for previous / next, or with the right hand the key left of right `Shift` (`/`, `-` on German keyboards) / right `Shift`; `PgUp` / `PgDn` and the scroll wheel work too. `1`–`9` jumps straight to a weapon. Cycling skips weapons that are out of ammo.
- **Auto-switch** — picking up a stronger weapon takes it out right away, and an empty weapon switches to your best one with ammo. Change it under `Esc` → Settings → _Switch weapon on pickup_ (If better · Always · Never). Strength order: Nova/BFG › Lance/Rail › Hornet/Rocket › Arc/Shaft › Ion/Plasma › Scatter/Shotgun › Lobber/Grenade › Stinger/MG › Breaker/Gauntlet.
- **Scores** — `Tab`, **next theme** — `T`
- **Menu** — `Esc` or `Ctrl`/`Cmd` + `K`. Type what you want, such as `duel spire 3 bots` or `lance friends`, and press `Enter`. `←` / `→` change the selected row in place.
- **Dev panel** — `~` (FPS meter, net stats, autopilot and other tweaks)

---

## Quick Start

```
npm install
npm run play
```

Opens on a live bot fight at http://localhost:8080. Press `Enter` or any movement key to take over. Add `?bots=3` for more bots or `?mapfile=spire` for another map. No server needed.

Multiplayer screens are being rebuilt; see [docs/spec](docs/spec/README.md).

---

## Themes

Every sprite and sound is generated in code, and a theme decides how the same nine weapons look, sound and are named. Sound is positional: enemies are heard from their side and distance, muffled through walls, with a theme reverb (see `docs/spec/phase-8-audio.md`). Press `T` to swap it live, pick one in the menu, or use `?theme=`.

- **Neon Foundry** (`foundry`) — Breaker · Stinger · Scatter · Lobber · Hornet · Lance · Ion · Arc · Nova
- **Wizard Duel** (`wizard`) — Staff · Sparks · Shards · Flask · Fireball · Bolt · Orbs · Sunbeam · Curse

Weapons and ammo spawn on the map and respawn on a timer. Control the power pickups to stay on top.

---

## Arena

Maps are tile-based grids with platforms, corridors, and open areas. Health, armor and a damage-boosting power-up are scattered across the arena — movement and map control matter as much as aim.

---

## Multiplayer Rooms

- Rooms are public and open — share the link to invite friends
- Up to 8 players per room
- The host starts the match from the lobby
- Sessions are in-memory; closing the tab leaves the room automatically

Update the VPS game server to the latest `main` (rooms in progress are dropped):

```sh
scripts/update-vps.sh            # ssh host "vps"; or pass a host, e.g. scripts/update-vps.sh me@1.2.3.4
```

---

## Tech

Built with [PixiJS](https://pixijs.com) (rendering), [Rust](https://www.rust-lang.org) + [Axum](https://github.com/tokio-rs/axum) (game server), and [React](https://react.dev) (UI). Physics runs as shared Rust/WASM logic on both client and server.
