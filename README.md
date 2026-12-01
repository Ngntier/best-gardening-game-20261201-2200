# best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Ngntier/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Ngntier/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Sunpatch Garden

A complete, original gardening game that plays offline in a desktop browser
from static files — no build step, no network requests, keyboard + mouse.

## The game

You are Pip the gardener, tending twelve beds through a full year — Spring,
Summer, Autumn, Winter, seven days each. Plant seeds, water them with the
watering can, watch them grow from seed to sprout to ready, harvest at the
golden moment, and sell the basket at the market. Beat the **120-coin goal**
by the end of Autumn.

- **One rule in ten seconds:** crops grow only on watered days.
- **Depth over a season:** four crops on different schedules (fast Sunberry,
  steady Starcarrot, round Moonmelon, rare Goldpumpkin); each loves some
  seasons and sulks in others. Dry beds wilt after two days. Aphids move in
  overnight and stop growth until you shoo them. Rain waters every bed for
  free; storms knock growth back.
- **Scoring:** coins earned, harvests, and perfect harvests (never wilted,
  never bugged) all count, with a market bonus for selling three or more of
  one crop at once. A season-end report and a final grade (S/A/B/C) close the
  year.

## Controls

- Click a bed to use the current tool; click a seed card (or press `1`–`4`)
  to plant that crop.
- `W` watering can · `P` plant · `H` harvest · `X` shoo pests · `B` buy a
  seed · `Space` end the day · `R` restart.

## How it is built

Vanilla JavaScript on one canvas, split into files with one job each:

- `game/src/config.js` — crops, seasons, weather, tuning
- `game/src/state.js` — the game state and bed geometry
- `game/src/simulation.js` — planting, watering, growth, weather, pests,
  seasons, selling
- `game/src/render.js` — all drawing: beds, plants, gardener, HUD, calendar
- `game/src/input.js` — mouse and keyboard
- `game/src/shots.js` — deterministic screenshot scenes, staged by playing
  the real simulation
- `game/src/main.js` — bootstrap and game loop

Screenshots are real renders of the game's own code (`?shot=cover|water|
harvest|end`). `main.ts` at the repo root hands the game in with the
make.fun dossier library (`vendor/makefun-game.ts`).

## Run it

```sh
python3 -m http.server --directory game
# open http://localhost:8000 in a desktop browser
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
