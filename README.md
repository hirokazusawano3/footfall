[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) [![rank](https://make.fun/badge/best-open-world-game-20261224-0000/hirokazusawano3/footfall/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) [![reward](https://make.fun/badge/best-open-world-game-20261224-0000/hirokazusawano3/footfall/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# FOOTFALL — the world exists only where you keep walking

**FOOTFALL — every road you lay crumbles in three dawns unless your feet prove it again, so each morning is a choice: push into the fog and starve your network, or patrol it and let the frontier wait · 128 × 128 = 16,384 tiles · 6 biomes · 24 landmarks · 8 sunshrines · 40 dawns — and every road on the ledger was walked, faded and re-walked by one pair of feet.**

An open world game with the genre's foundation turned over. An ordinary open world is a fixed map you uncover; FOOTFALL's map is your footprints, and the world takes back every road you stop walking. Ground exists — on the map, in the world, and in the link test that joins the sunshrines to your camp — only while it is fresh under your feet. Walking is not how you traverse this world. Walking is what the world is made of, and it is also the upkeep that keeps it from being unmade.

## How to play

- **Goal.** Link all **8 sunshrines** to the camp with living roads before the dawn of day 41 — the Long Night. A shrine is linked while a path of fresh (not yet faded) tiles joins it to the camp.
- **Walk** with the arrow keys or WASD. Every tile you stand on is *proved*: bright, mapped, and part of the network. You prove a 3×3 patch on foot.
- **Dawns.** Press **E** to sleep where you stand (a day is 460 steps). Each dawn, every tile you did not re-walk loses a third of its strength; after three dawns an unwalked road is fog again, and any shrine it held goes dark.
- **The handcart (C)** proves a 5×5 patch and moves faster on strong roads — but wheels cannot enter forest, marsh, snowfield or ember waste, and bog on weak ground.
- **The map (top right)** is your footprints: it shows only ground you have proved, fading as the roads fade. **The ledger (L)** totals what your walking has built: tiles proved, tiles alive, steps, dawns, and every linked shrine by name.
- **The world.** 16,384 tiles in 6 biomes — meadow, forest, marsh, desert, snowfield and ember waste around a caldera — with 24 named landmarks: 8 sunshrines, 6 watchtowers, 5 standing stones, 5 caravanserais. Names are drawn from 144 combinations, so each seed's world names its own places. Open water cannot be crossed; plan roads accordingly.
- **Win** by holding all 8 links at once. **Lose** when the 41st dawn comes first. The tension is the game: a shrine at the frontier is worth nothing if the road home dies behind you.

## Run it

The game is plain static files — serve `game/` with any static server and open `game/index.html` in a desktop browser. With Node 22:

```
node serve.ts          # serves the game at http://localhost:8080
```

To hand the entry in (copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored library):

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page.
- `game/src/config.js` — every shared number: world size, biomes, the decay rule, the landmark plan.
- `game/src/random.js` — the seeded RNG and value noise; a seed always grows the same world.
- `game/src/world.js` — world generation: island, biomes, caldera, camp, the 24 named landmarks.
- `game/src/state.js` — the rules: proving, dawn decay, the link flood-fill, winning and losing.
- `game/src/render.js` — all drawing: fog and ground, landmarks, HUD, the footprint map, the ledger.
- `game/src/input.js` — key tracking.
- `game/src/shots.js` — the four screenshot scenes, each a real state of the real rules.
- `game/src/main.js` — boot and the frame loop.
- `main.ts` — the hand-in program (kit standard). `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
