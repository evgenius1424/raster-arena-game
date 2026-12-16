# Phase 5 — Weapon physics

Shots now leave the drawn weapon, and the grenade behaves like a thrown object. All of it lives in `crates/physics_core`, so the browser, bots and the Rust server agree.

## Fire origin

- `weapon::fire_origin(map, x, y, crouch, aim, weapon)` returns the muzzle point.
- Pivot (shoulder grip) relative to the body centre, mirrored by aim direction: standing `(1, -3)`, crouching `(7.5, 6.5)`. These match the rig.
- `BARREL_LENGTH` per weapon is added along the aim. It matches the Foundry art; other themes should draw their muzzle at the same length.
- If a wall sits between the body centre and the muzzle, the origin is pulled back to 1 unit in front of the wall. You can't shoot through a wall you're hugging.
- Hitscan rays, projectiles and the gauntlet all start there. `PROJECTILE_OFFSET` and `WEAPON_ORIGIN_CROUCH_LIFT` are gone.
- Melee hit tests still sweep from the body centre, so point-blank hits land.
- The rig draws each gun anchored at its muzzle, at exactly the physics muzzle (`WEAPON_PIVOT` + `BARREL_LENGTH` from WASM). The barrel always lies on the fire line, standing, running or crouching, and the arms reach for the grips. Body facing follows the aim direction, like physics.
- Against a wall the gun never moves: the part of the barrel past the wall face is cropped (at least 8 units stay visible), so the tip sits on the wall. The crosshair is placed from the uncropped muzzle, so it stays at a fixed distance from the body near walls and corners.
- The client no longer blends projectiles from the muzzle. Beams snap to the drawn muzzle only when it is within 10 units.

## Grenade

- Launch: aim direction × 5.5 plus a 1.5 upward loft. The old speed fudge and the rise damping are removed.
- Gravity 0.12 per tick, air drag 0.997, max fall speed 7.
- Moves one axis at a time and snaps to the surface it hits: walls and ceilings bounce at 0.55, floors at 0.45 with 0.88 rolling friction. Small bounces stop, so grenades settle instead of jittering.
- Fuse is 110 ticks (about 1.8 s).

## Ranges

- Gauntlet reach is 3 units past the fist.
- Shaft range is 2.5 tiles from the muzzle. It used to be 3 tiles from the body.

## Next: server-owned scoring for multiplayer

Today `game/match.js` counts frags on the client. That is fine for bot matches, but online play needs the server to own it:

1. The server keeps frags and deaths per player. They go up in `apply_damage` when health crosses zero, with the attacker id and weapon.
2. A new `EffectEvent::Kill { attacker, victim, weapon }` is sent in the binary protocol, and frags and deaths are added to the player snapshot.
3. When online, `Match` stops counting locally. It mirrors snapshots for the scoreboard and drives the kill feed from `Kill` events.
4. Names come from the room roster.
