# 🦃 Gobble Dash — The Great Thanksgiving Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/idn45-agent/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/idn45-agent/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An original turkey escape game for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01). Giblet the turkey is on the Thanksgiving menu tonight — outrun the farmer, leap the roasting ovens and hay bales, duck the farmer's thrown carving knives, eat corn on the run, and reach the pine forest 1,200 metres away.

## How to play

- **Jump** — `Space`, `↑`, `W`, or click. Hold the key for a higher jump; a tap clears a hay bale, a held jump clears a roasting oven.
- **Duck & slide** — `↓` or `S`. Duck under a spinning carving knife; pressing Down in the air stomps down fast.
- **Pause** — `P` or `Esc`. **Mute** — `M`. **Restart** — `R` on the end screen.
- **Score** — distance + corn (+10 each, with a growing combo bonus) + golden feathers (+50) + points for clearing each hurdle. Three stumbles and the farmer catches you; reach 1,200 m and you escape.

The farmer closes in with every stumble — the gap behind you is the pressure. The run speeds up as you go, and knives are never thrown while a hurdle is in your path, so every hit is one you could have dodged.

## The game

- A complete side-scrolling runner: title screen (with a self-playing attract mode), gameplay with a HUD (score, distance, combo, progress bar from farm to forest, feather lives), and caught / escaped end screens with restart.
- All art is drawn in code on canvas and all sounds and music are synthesised with WebAudio — no image or audio files, no network requests. The game is static files under `game/` and plays offline from `game/index.html`.
- Deterministic: `?seed=N` fixes the run, and `?shot=start|play|cover|end&seed=N` stages a screenshot scene from the real rules.

## Files

- `game/index.html` + `game/src/` — the game: `config.js` (tuning), `random.js` (seeded RNG), `world.js` (pure game logic), `audio.js` (synth SFX + music), `input.js` (keyboard + mouse), `render.js` (all drawing), `shots.js` (screenshot scenes), `main.js` (boot + loop).
- `screenshots/` — 4 real renders of the game: cover, title, play, end.
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — a tiny static server for local play: `node serve.ts`, then open http://localhost:8080.
