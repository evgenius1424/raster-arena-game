# Glossary

One word per concept, for people and agents. Use the word on the left in code, issues, PRs and chat. The words under _Not_ are retired: rename them when you meet them.

Paths starting with `src/` are inside `apps/client/`.

## The world

| Term            | Means                                                                                                                                                            | Where                                                                      | _Not_             |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------- |
| **Map**         | A text grid of tiles, spawns and items                                                                                                                           | `apps/client/public/maps`, `src/game/map.ts`, `crates/game_sim/src/map.rs` | level             |
| **Tile**        | One 32×16 px grid cell. It is **solid** or open                                                                                                                  | `crates/physics_core/src/tilemap.rs`                                       | brick, block      |
| **Terrain**     | Tiles that act on a player: jump pads, lava, teleporters                                                                                                         | `src/game/terrain.ts`, `src/render/terrain.ts`, `src/themes/terrain.ts`    | hazard            |
| **Jump pad**    | A tile (`^`) that throws a player about 13 rows up                                                                                                               | `crates/physics_core/src/movement.rs`                                      | bouncer, launcher |
| **Lava**        | A liquid tile (`~`) that burns. Each theme draws its own: metal, brew, live water, ice water, embers, a river of fire, hot cheese, a volcanic vent, tomato sauce | `burn_players` in `crates/game_sim/src/sim.rs`                             | acid, water       |
| **Teleporter**  | An entrance (`u`, `v`) and its one-way exit (`U`, `V`). Speed is kept                                                                                            | `crates/physics_core/src/movement.rs`                                      |                   |
| **Spawn**       | A grid cell where players appear (`R` in the map file)                                                                                                           | `crates/game_sim/src/map.rs`                                               | respawn point     |
| **Item**        | A thing on the map: weapon, health, armor or boost                                                                                                               | `crates/game_sim/src/map.rs`                                               | powerup           |
| **Pickup**      | The event of a player taking an item                                                                                                                             | `crates/game_sim/src/game.rs`                                              |                   |
| **Boost**       | The timed damage multiplier item                                                                                                                                 | `crates/physics_core/src/constants.rs`                                     | quad, power       |
| **Readability** | How clearly solid tiles stand out from the background in brightness                                                                                              | `src/themes/readability.ts`                                                | contrast          |
| **Breeze**      | The gust that crosses a map and moves grass, ivy, cloth and flames. Looks only                                                                                   | `src/render/breeze.ts`                                                     | wind              |
| **Tick**        | One 20 ms simulation step, 50 per second                                                                                                                         | `crates/physics_core/src/constants.rs`                                     | frame             |
| **Frame**       | One drawn picture, at the display's rate                                                                                                                         | `src/render/index.ts`                                                      | tick              |

## Players and combat

| Term              | Means                                                        | Where                                                              | _Not_              |
| ----------------- | ------------------------------------------------------------ | ------------------------------------------------------------------ | ------------------ |
| **Player**        | Anyone in a match, human or bot                              | `src/game/player.ts`, `crates/physics_core/src/types.rs`           | character, model   |
| **Bot**           | A computer player that only presses keys, like a human       | `src/bot/bot.ts`                                                   |                    |
| **Autopilot**     | A bot brain driving the local player                         | `src/app/main.ts`                                                  | autobot            |
| **Name**          | What others call a player. They can change it mid-match      | `src/core/playerName.ts`, `Sim::rename`                            | nickname           |
| **Name tag**      | The name drawn above a player                                | `src/render/nameTags.ts`                                           | label              |
| **Skin**          | A player's colours. In team modes, the team's                | `src/core/outfits.ts`                                              | model              |
| **Look**          | The figure a player wears, 0 to 3. It never changes physics  | `src/themes/*/looks.ts`                                            | class, model       |
| **Outfit**        | A look and a colour. What a player leaves open is automatic  | `src/core/outfits.ts`, `Outfit` in `crates/match_rules/src/lib.rs` | loadout            |
| **Input**         | Raw keyboard and mouse state                                 | `src/core/input.ts`                                                |                    |
| **InputFrame**    | What a human or bot asks for in one tick                     | `src/game/input.ts`                                                | command            |
| **Facing**        | Left or right: the run key, else the glide. Hits never turn  | `resolve_facing` in `crates/game_sim/src/sim.rs`                   |                    |
| **Pitch**         | Aim up or down, relative to where the player faces           | `src/game/input.ts`                                                |                    |
| **Aim angle**     | World-space firing direction, from pitch and facing          | `src/game/player.ts`                                               |                    |
| **Projectile**    | A flying shot: rocket, grenade, plasma or bfg                | `crates/physics_core/src/projectile.rs`, `src/game/projectiles.ts` | bullet, missile    |
| **Hitscan**       | A shot that lands instantly                                  | `crates/physics_core/src/weapon.rs`                                |                    |
| **Beam**          | The `shaft` shot, redrawn each frame from the weapon's tip   | `src/render/effects.ts`                                            | ray                |
| **Splash**        | Area damage around an explosion                              | `crates/physics_core/src/explosion.rs`                             |                    |
| **Contacts**      | Which surfaces a player touches: floor, ceiling, low ceiling | `crates/physics_core/src/movement.rs`                              | collision flags    |
| **Knockback**     | Velocity added by a hit or explosion                         | `crates/physics_core/src/explosion.rs`                             | push               |
| **Kill**          | The event: a victim, an attacker and a weapon                | `src/game/match.ts`                                                |                    |
| **Frag**          | The score unit. A suicide or team kill costs one             | `crates/match_rules/src/lib.rs`                                    | point              |
| **Run**           | Frags in one life. It ends when the player dies              | `src/game/moments.ts`                                              | streak, spree      |
| **Moment**        | A frag worth naming, such as a double frag. Most are not     | `src/game/moments.ts`                                              | medal, achievement |
| **Rival**         | Whoever just fragged you. Red or ringed tag for a moment     | `src/render/nameTags.ts`                                           | killer, nemesis    |
| **Personal best** | Best aim and run per mode. Mentioned only when beaten        | `src/core/personalBest.ts`                                         | record             |

## Weapons

Code uses the core id. Theme names are display text and belong only in `src/themes` and `src/ui`.

| Id  | Core id    | Kind       | Neon Foundry | Wizard Duel | Rain Noir  | Christmas Eve | Sakura Dawn | Firebird Vespers | Fortissimo | Speak Now | Buzzer Beater  | Coral Crown   | Extra Cheese |
| --- | ---------- | ---------- | ------------ | ----------- | ---------- | ------------- | ----------- | ---------------- | ---------- | --------- | -------------- | ------------- | ------------ |
| 0   | `gauntlet` | melee      | Breaker      | Moonblade   | Cane       | Candy Cane    | Katana      | Mace             | Baton      | Bouquet   | Foam Finger    | Trident       | Pizza Cutter |
| 1   | `machine`  | hitscan    | Stinger      | Sparks      | Typewriter | Nutcracker    | Senbon      | Rattle           | Cello      | Almonds   | Popcorn        | Pistol Shrimp | Pepper Mill  |
| 2   | `shotgun`  | hitscan    | Scatter      | Shards      | Sawn-off   | Cracker       | Matchlock   | Samovar          | Trumpet    | Rice      | Air Horn       | Pufferfish    | Grater       |
| 3   | `grenade`  | projectile | Lobber       | Flask       | Cocktail   | Gift          | Horoku      | Kolobok          | Metronome  | Toaster   | Game Ball      | Urchin        | Artichoke    |
| 4   | `rocket`   | projectile | Hornet       | Fireball    | Stovepipe  | Firework      | Fire Arrow  | Gorynych         | Tuba       | Champagne | T-Shirt Cannon | Swordfish     | Hot Chili    |
| 5   | `rail`     | hitscan    | Lance        | Bolt        | Longshot   | Icicle        | Yumi        | Needle           | Violin     | Diamond   | Telephoto      | Narwhal       | Olive Oil    |
| 6   | `plasma`   | projectile | Ion          | Orbs        | Flashbulb  | Snowballs     | Shuriken    | Gusli            | Accordion  | Doves     | Pom-Poms       | Conch         | Ananas       |
| 7   | `shaft`    | hitscan    | Arc          | Sunbeam     | Livewire   | Tinsel        | Foxfire     | Lantern          | Theremin   | Speech    | Cooler         | Eel           | Mozzarella   |
| 8   | `bfg`      | projectile | Nova         | Curse       | Blackout   | North Star    | Dragon      | Firebird         | 1812       | Cake      | Last Shot      | Kraken        | Family Size  |

`src/core/weaponId.ts` and `WeaponId` in `crates/game_sim/src/game.rs` hold the ids.

## Matches

| Term            | Means                                                                    | Where                                                | _Not_              |
| --------------- | ------------------------------------------------------------------------ | ---------------------------------------------------- | ------------------ |
| **Match**       | One contest: phases, scores, teams, winner                               | `crates/match_rules/src/lib.rs`, `src/game/match.ts` | game, session      |
| **Mode**        | `practice`, `ffa`, `duel`, `team`, `rail`, `arena`                       | `crates/match_rules/src/recipe.rs`                   | game type, `lance` |
| **Quick Match** | What Play starts when alone: free-for-all to 10 frags, 5 minutes at most | `QUICK_MATCH` in `src/ui/menu/catalog.ts`            | short match        |
| **Recipe**      | A mode plus its limits and phase lengths                                 | `crates/match_rules/src/recipe.rs`                   | config, settings   |
| **Rules**       | What a mode allows: loadout, instakill, pickups, rounds                  | `crates/match_rules/src/recipe.rs`                   |                    |
| **Loadout**     | The weapons a player spawns with                                         | `crates/match_rules/src/recipe.rs`                   | kit                |
| **Phase**       | `warmup`, `countdown`, `live`, `overtime`, `ended`                       | `crates/match_rules/src/lib.rs`                      | state              |
| **Round**       | One life each in `arena`. Frags carry over, rounds win the match         | `crates/match_rules/src/lib.rs`                      |                    |
| **Quick start** | What a player types in the menu, such as `duel spire 3 bots`             | `src/ui/menu/catalog.ts`                             | recipe             |

## Online

| Term           | Means                                                                                                                                              | Where                                                     | _Not_             |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------- |
| **Room**       | The place friends meet, named by a code                                                                                                            | `src/app/roomControl.ts`, `apps/server/src/room.rs`       | lobby             |
| **Transport**  | Where the match runs: `server` or `p2p`                                                                                                            | `src/net/transport.ts`                                    | lobby, connection |
| **Server**     | The Rust process that runs rooms                                                                                                                   | `apps/server`, `src/net/serverUrl.ts`                     | backend           |
| **LAN match**  | A server room that one computer serves to its own network                                                                                          | `scripts/lan.mts`                                         | local host        |
| **Host**       | The browser that runs a `p2p` match                                                                                                                | `crates/game_sim/src/host.rs`, `src/net/host`             | owner             |
| **Guest**      | A player joined to a host                                                                                                                          | `src/net/p2p/room.ts`                                     | client            |
| **Member**     | A player in a server room                                                                                                                          | `src/net/p2p/room.ts`                                     |                   |
| **Owner**      | The first player still in the room. Only they set the recipe                                                                                       | `crates/game_sim/src/host.rs`                             | admin, host       |
| **Peer**       | One connection, as seen by the host                                                                                                                | `crates/game_sim/src/host.rs`                             |                   |
| **Signaling**  | Swapping WebRTC offers before a connection exists                                                                                                  | `src/net/p2p/signaling.ts`                                |                   |
| **Move**       | Everyone in a room going from the host's browser to the server. Whoever arrives first tells the rest, and the room never goes back                 | `src/app/roomControl.ts`, `src/net/p2p/signaling.ts`      |                   |
| **Turn**       | Everyone's inputs and the joins, leaves and votes of one tick. It is all the host sends, and each turn is sent again until the browser confirms it | `crates/binary_protocol/src/turns.rs`                     | snapshot, update  |
| **Keyframe**   | The whole match, sent when a browser joins, falls too far behind or drifts                                                                         | `crates/game_sim/src/host.rs`                             | snapshot          |
| **Replica**    | The match as one browser runs it: confirmed up to the last turn it has, and predicted from there to now                                            | `crates/game_sim/src/replica.rs`, `src/net/replica.ts`    | playback          |
| **Correction** | Sliding a player to the right place after a wrong prediction, instead of jumping                                                                   | `src/game/player.ts`                                      | interpolation     |
| **Sim**        | The only copy of the rules. Runs in every browser and in the server                                                                                | `crates/game_sim/src/sim.rs`, `src/game/sim.ts`           | world, engine     |
| **Sim event**  | Something the sim did in a tick: a shot, hit, explosion or kill. Drives sound and effects                                                          | `crates/game_sim/src/events.rs`, `src/app/simEvents.ts`   | server event      |
| **Highlight**  | One of the three most spectacular frags of a match. Every browser in a room picks the same ones                                                    | `crates/game_sim/src/highlights.rs`                       | play of the game  |
| **Clip**       | A few seconds of a match: its state at the start and everyone's inputs from there                                                                  | `crates/game_sim/src/clip.rs`                             | recording, video  |
| **Replay**     | A clip played by its own sim, with its own camera and slow motion around the frag                                                                  | `src/game/replay.ts`, `src/app/replayScreen.ts`           | killcam           |
| **Recap**      | The highlights shown when a match ends                                                                                                             | `src/app/recap.ts`                                        |                   |
| **Frag link**  | A web address that holds a whole clip, at most 2,000 characters. No server stores it                                                               | `src/app/fragLink.ts`, `crates/game_sim/src/clip_code.rs` | share link        |
| **Model**      | A TLA+ description of one part of the game, checked in every state it can reach                                                                    | `formal/*.tla`                                            | spec              |

## Bots

| Term          | Means                                                                                                | Where                                             | _Not_             |
| ------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------- |
| **Bot level** | How well a bot plays: `potato`, `rookie`, `regular`, `veteran`, `nightmare`. Its name starts with it | `src/bot/levels.ts`                               | difficulty, skill |
| **Notice**    | The moment a bot reacts to an enemy it can see. Until then it does not fight                         | `notices` in `src/bot/bot.ts`                     | spot              |
| **Perch**     | A place with a long view and little open behind it, where a bot crouches and aims                    | `src/bot/perches.ts`                              | camp spot         |
| **Hold**      | Going to a perch and waiting there, until time runs out, it hurts or an enemy is close               | `src/bot/bot.ts`                                  | camping           |
| **Throw**     | A crouched bot's grenade: off a wall, or far, at where an enemy was last seen                        | `src/bot/throws.ts`                               | lob               |
| **Hunt**      | What a bot does after some seconds without a hit: it goes straight for its enemy and stops waiting   | `chooseMode` in `src/bot/brain.ts`                | search            |
| **Memory**    | Where a bot got hurt and where it did well. It fades, but outlives deaths and rounds                 | `src/bot/memory.ts`                               | danger map        |
| **Nav graph** | Where a player can stand and how to get between those places                                         | `src/bot/nav/graph.ts`                            | waypoints         |
| **Script**    | The key presses that carry a player along one edge                                                   | `src/bot/nav/climb.ts`                            | macro             |
| **Bake**      | Computing something slow ahead of time: nav graphs, map textures                                     | `apps/client/botlab/bake.ts`, `src/render/map.ts` |                   |
| **Bot lab**   | Headless matches that test and tune bots                                                             | `apps/client/botlab`                              |                   |

## Look and sound

| Term              | Means                                                                                                                                                      | Where                                                 | _Not_              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------ |
| **Theme**         | All art, sound and names for one look: `foundry`, `wizard`, `noir`, `christmas`, `sakura`, `folklore`, `fortissimo`, `wedding`, `buzzer`, `coral`, `pizza` | `src/themes`                                          | skin, style        |
| **Loader**        | The title, placeholders and a glow while the game starts, until the arena fades in                                                                         | `src/loader`                                          | splash, spinner    |
| **Glow**          | A tiny blurred picture of a theme's opening screen                                                                                                         | `src/loader/glows.json`                               |                    |
| **Placeholder**   | Blank copy of a control on the opening screen. Edit with `Title.tsx`                                                                                       | `src/loader/loader.html`                              | skeleton           |
| **Character**     | A theme's body art for one look                                                                                                                            | `src/themes/types.ts`                                 | model, player      |
| **Rig**           | The jointed parts that animate a character                                                                                                                 | `src/render/rig.ts`                                   | skeleton           |
| **Ragdoll**       | A defeated player’s jointed fall against the map                                                                                                           | `src/render/ragdoll.ts`                               |                    |
| **Prop**          | Hanging art that can swing without affecting play                                                                                                          | `src/render/props.ts`                                 |                    |
| **Open floor**    | First floor below a column’s solid top border                                                                                                              | `src/themes/grid.ts`                                  |                    |
| **Garland**       | String of lights, paper lanterns or berries that twinkle and go dark after a blast                                                                         | `src/render/garland.ts`                               |                    |
| **Bulb**          | One light on a garland                                                                                                                                     | `src/themes/types.ts`                                 | lamp               |
| **Large map**     | A map bigger than one screenful. The camera follows the player                                                                                             | `src/render/camera.ts`                                |                    |
| **Scenery**       | Layers behind a large map that move slower than it does                                                                                                    | `src/render/scenery.ts`, `src/themes/scenery.ts`      | parallax           |
| **Flyover**       | Art that crosses the sky behind the platforms now and then                                                                                                 | `src/render/flyover.ts`                               |                    |
| **Scoreboard**    | A hanging screen in the scenery with the match clock and the top two scores                                                                                | `src/render/scoreboard.ts`, `src/game/scoreFace.ts`   | match HUD          |
| **Score bar**     | The match clock and score at the top of the screen. `H` hides it; Tab still shows the scores                                                               | `src/ui/matchHud.ts`                                  | scoreboard, timer  |
| **Oven**          | The wood oven in Extra Cheese: a pizza bakes in it, and its fire rises after a frag                                                                        | `src/render/oven.ts`                                  |                    |
| **Sea**           | Moving water behind the map picture, drawn by a shader. It mirrors the painted scenery. Looks only                                                         | `src/render/sea.ts`                                   | water              |
| **Cheese strand** | Melted cheese that hangs from a pizza platform and lets a drop fall. Looks only                                                                            | `src/render/cheese.ts`                                | drip               |
| **Stands**        | Seats in the scenery whose fans jump and take photos when someone is fragged. In Coral Crown, fish that dart                                               | `src/render/stands.ts`                                | crowd              |
| **Weather**       | Slow rain, snow, petals, leaves or embers that land on open floors, or bubbles that rise                                                                   | `src/render/weather.ts`                               |                    |
| **Bake ahead**    | A worker paints the next themes, what the highlighted menu row leads to, and in the demo the next map, before a player asks. It returns plain data and art | `src/render/bakeAhead.ts`, `src/render/bakeWorker.ts` | precache           |
| **Wipe**          | The sweep from the old picture to the new one on a theme or map change                                                                                     | `src/render/wipe.ts`                                  | transition         |
| **Scraps**        | Paper or petals thrown by a theme's explosions                                                                                                             | `src/render/effects.ts`                               |                    |
| **Street**        | Bottom-row floors with a baked city reflection                                                                                                             | `src/themes/noir/map.ts`                              |                    |
| **Effect**        | A short visual such as sparks, trails or smoke                                                                                                             | `src/render/effects.ts`                               |                    |
| **Desktop app**   | The website in its own Mac window (Swift and WebKit), without the browser's mouse message                                                                  | `apps/desktop`                                        | client             |
| **Bundle**        | The copy of the game inside the desktop app. Used when the website can't be reached, and always in the store build                                         | `apps/desktop/native/GameBundle.swift`                | cache              |
| **Store build**   | The desktop app for the Mac App Store. Electron in Apple's sandbox, always playing from the bundle                                                         | `apps/desktop/scripts/store.ts`                       |                    |
| **App link**      | A `raster-arena:` address that opens a match in the desktop app                                                                                            | `apps/desktop/native/Address.swift`                   | deep link          |
| **Invite door**   | The screen that asks a Mac visitor with an invite link to open the desktop app or play in the browser, before anyone joins                                 | `src/ui/InviteDoor.tsx`                               |                    |
| **Bridge**        | The script the desktop app adds to the page: settings, fullscreen and the mouse lock                                                                       | `apps/desktop/native/bridge.js`                       | preload            |
| **Quality**       | The `low`, `high` or `ultra` set of effects                                                                                                                | `src/render/quality.ts`                               | graphics settings  |
| **Preset**        | The data a sound is generated from                                                                                                                         | `src/themes/foundry/sound.ts`                         |                    |
| **Voice**         | One playing or synthesised layer of a sound                                                                                                                | `src/audio/synth.ts`                                  | channel            |
| **Harmony**       | The chords and recorded instruments a theme plays its sounds with. The chord follows the audio clock                                                       | `src/audio/harmony.ts`                                | music, key         |
| **Bar**           | How long one chord lasts                                                                                                                                   | `src/audio/harmony.ts`                                | beat               |
| **Score**         | The notes one sound plays. Each moves to a pitch in the current chord, unless it is fixed                                                                  | `src/audio/score.ts`                                  | melody             |
| **Quads**         | A layer drawn from one fixed vertex buffer, instead of a Pixi object per picture                                                                           | `src/render/quads.ts`                                 | sprites, particles |
| **Pen**           | The shared object that carries numbers into `quad`, because V8 allocates each fraction passed to a function                                                | `src/render/quads.ts`                                 |                    |
| **Atlas**         | Many pictures packed in one texture                                                                                                                        | `src/render/atlas.ts`                                 | sprite sheet       |
| **Studio**        | The worker that renders sounds, so that a match never waits for one                                                                                        | `src/audio/studio.ts`, `src/audio/studioWorker.ts`    |                    |
| **Lab**           | The page for judging art and sound, `/lab.html`                                                                                                            | `src/lab`                                             | sandbox            |
| **Guide**         | The page that explains the game to people and search engines, `/guide`                                                                                     | `src/guide`                                           | docs, landing page |
| **Demo**          | The live bot fight behind the opening menu                                                                                                                 | `src/app/main.ts`                                     | attract mode       |
