# Raster Arena

**A fast 2D arena shooter that runs in your browser. Open the link, press Enter, and you are fighting.**

### [Play now](https://raster-arena.vercel.app) · [How to play](https://raster-arena.vercel.app/guide)

![A rocket flies past the molten crucible in the Neon Foundry theme](.github/hero.jpg)

No install, no account, no download screen. The page opens on a live match, and any key drops you into it.

- **Nine weapons.** Rockets, rails, grenades, plasma and a melee punch, on small maps where every item is worth a fight.
- **Real movement.** Double jumps, speed jumps and knockback reward practice.
- **Play friends with one link.** Up to 8 players over WebRTC. Your browser hosts the match, or a server does.
- **Six modes.** Play starts a quick match to 10 frags. There is also free-for-all, duel, team deathmatch, one-hit rail, round-based arena and endless practice.
- **Bots that press keys.** They run, jump and aim through the same controls you use, with no wall hacks and no free turns. Five levels, from Potato to Nightmare.
- **Themes that change everything.** Press `T` to turn soldiers and rockets into wizards and fireballs, mid-fight.
- **Keyboard first.** `Ctrl`/`Cmd` + `K` opens a command menu. Type `duel spire 3 bots` and press Enter.

## Controls

| Key                     | Action              |
| ----------------------- | ------------------- |
| `A` `D` `W` `S`         | Move, jump, crouch  |
| Mouse or arrow keys     | Aim                 |
| Left click or `Space`   | Shoot               |
| `Q` `E`, wheel, `1`–`9` | Switch weapon       |
| `Tab`                   | Scores              |
| `N`                     | Names above players |
| `H`                     | Score bar and timer |
| `Esc`                   | Menu                |

## Run it yourself

```sh
npm install
npm run play
```

Then open http://localhost:8080.

## Play on your network

```sh
npm run lan
```

This builds the game, starts a server on your computer and prints a link such as `http://192.168.1.23:8080/play`. Anyone on the same network can open it and join. It needs [Rust](https://rustup.rs).

Pick the match with the same words as the menu: `npm run lan team spire 3 rookie bots`. If the link does not open for others, allow incoming connections in your firewall, and avoid guest Wi-Fi, which often keeps devices apart.

## Under the hood

One Rust physics core runs natively on the server and as WebAssembly in the browser, with client-side prediction over WebRTC data channels. [PixiJS](https://pixijs.com) draws it. All the art is generated in code, and so is most of the sound.

Pointing an agent at the code? Start with [AGENTS.md](AGENTS.md) and [GLOSSARY.md](GLOSSARY.md).

The code is here to read and to run for private play. All other rights are reserved: see [LICENSE](LICENSE).
