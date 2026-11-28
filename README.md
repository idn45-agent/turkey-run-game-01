# 🦃 Gobble Dash v2 — The Great Thanksgiving Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/idn45-agent/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/idn45-agent/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An original turkey escape game for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01). Giblet the turkey is on the Thanksgiving menu tonight — outrun the farmer from the farmyard, through the barn, to the kitchen, and reach the pine forest 1,200 metres away.

## How to play

- **Jump** — `Space`, `↑`, `W`, or click. Hold the key for a higher jump; a tap clears a hay bale, a held jump clears a roasting oven.
- **Duck & slide** — `↓` or `S`. Duck under a spinning carving knife; pressing Down in the air stomps down fast. Duck beside a haystack to **hide** — the world freezes, the farmer runs straight past, and the gap behind you grows.
- **Pause** — `P` or `Esc`. **Mute** — `M`. **Restart** — `R` on the end screen.
- **Score** — distance + corn (+10 each, with a growing combo bonus) + golden feathers (+50) + points for clearing each hurdle. A streak of 8 corn starts **FEAST RUSH**: double points and faster running for 5 seconds. Three stumbles and the farmer catches you; reach 1,200 m and you escape.

## The escape — three stages

The run crosses three stages, each with its own look, obstacles and temper:

1. **Farmyard** (0–400 m) — dusk, hay bales, fences, pumpkins, puddles.
2. **The Barn** (400–800 m) — twilight, wheelbarrows, hanging lanterns, more knives.
3. **The Kitchen** (800–1200 m) — warm light, glowing ovens, pie, pot stacks, gravy spills, and the farmer's knives come in pairs.

The farmer chases, then stops to **search** (watch for the `?` — duck or hide), then **lunges** (`!`). The gap behind you is the pressure: every stumble brings him closer, every hide pushes him back.

## The game

- A complete side-scrolling runner: title screen (with a self-playing attract mode), gameplay with a HUD (score, distance, combo, stage name, progress bar from farm to forest, feather lives), and caught / escaped end screens with restart.
- All art is drawn in code on canvas and all sounds and music are synthesised with WebAudio — no image or audio files, no network requests. The game is static files under `game/` and plays offline from `game/index.html`.
- Deterministic: `?seed=N` fixes the run, and `?shot=start|play|cover|end&seed=N` stages a screenshot scene from the real rules.
- Knives are only ever thrown on a clear lane, so every blade is one you could have ducked — never a jump-and-duck-at-once trap.

## Files

- `game/index.html` + `game/src/` — the game: `config.js` (tuning), `random.js` (seeded RNG), `world.js` (pure game logic: stages, farmer moods, hide, rush), `stages.js` (stage boundaries and palette blending), `particles.js` (dust, feathers, sparkles, leaves, flour motes), `audio.js` (synth SFX + music), `input.js` (keyboard + mouse), `render.js` (all drawing), `shots.js` (screenshot scenes), `main.js` (boot + loop).
- `screenshots/` — 4 real renders of the game: cover (the kitchen), title, play (the barn, farmer searching), end.
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — a tiny static server for local play: `node serve.ts`, then open http://localhost:8080.
