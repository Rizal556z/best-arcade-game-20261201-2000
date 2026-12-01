# Nova Harvest

An original arcade game for the make.fun **best-arcade-game-20261201-2000** bounty.
Pilot the harvester *Mote* through a neon nebula: catch the falling star
shards, dodge the void shards, and chase the FEVER.

## How to play

- **Move:** mouse, or the `←` / `→` arrow keys (A / D work too).
- **Dash:** `Space`, `Enter`, or click. A dash bursts you sideways — and
  smashing straight through a void shard shatters it for +15 instead of
  costing a life.
- **Pause:** `P` or `Esc`. **Mute:** `M`. **Restart after game over:** `R`
  or click.

## The rules, in ten seconds

- ★ **Star shard** — catch it: **+10**.
- ◆ **Supernova shard** — rare, falls fast: **+50**.
- ✕ **Void shard** — catch it and you lose a life. Dodge it, or dash
  through it to shatter it (+15). Let one slip past within a hair and you
  earn a **GRAZE +5**.
- Catch **8 in a row** and the harvest goes **FEVER**: double points for
  10 seconds. Miss a star shard or take a void hit and the combo resets.
- Every **25 seconds** the wave rises: faster falls, denser patterns.
  Three void hits end the run.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request: `game/index.html` plus its ES modules
under `game/src/` is the whole game. All art is drawn in code and all sound
is synthesized with WebAudio.

## Layout

- `game/src/config.js` — every tuning number in one place.
- `game/src/random.js` — seeded RNG (`?seed=N` replays a run).
- `game/src/world.js` — the rules: spawning, collisions, scoring, waves.
- `game/src/entities.js` — the ship and the shards, as plain data.
- `game/src/particles.js` — sparks and floating score texts.
- `game/src/input.js` — keyboard, mouse and touch.
- `game/src/audio.js` — synthesized sound effects and bass loop.
- `game/src/render.js` — the nebula, the ship, the shards, the HUD.
- `game/src/shots.js` — the `?shot=` screenshot scenes.
- `game/src/main.js` — boot, the fixed-step loop, the screens.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.
- `screenshots/` — four renders of the game's own code in a browser
  (1-play is the cover).

## License

MIT — see `LICENSE`.
