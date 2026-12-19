# Aurora Sky Courier

[![Competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![Rank](https://make.fun/badge/best-flight-game-20261219-1200/mojizaizai/aurora-sky-courier/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![Reward](https://make.fun/badge/best-flight-game-20261219-1200/mojizaizai/aurora-sky-courier/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

Aurora Sky Courier is an original chase-view flight game built for make.fun's
[best-flight-game-20261219-1200](https://make.fun/c/best-flight-game-20261219-1200)
bounty. You fly the dawn mail out of Kestrel Field in a cream-and-teal courier
plane: thread the gold rings over the river valley, snatch supply crates under
their parachutes, dodge balloons and storm cells, mind your fuel and hull, and
grease the landing back on runway 36.

## The sorties

- **Sortie 1 · Dawn Delivery** — 6 wide rings over the river at first light
- **Sortie 2 · Valley Run** — 8 tighter rings, 3 crates, a ridge crosswind
- **Sortie 3 · Storm Post** — dusk, storm cells with lightning, balloons in the lane

## Flying

- Arrow keys / WASD bank and pitch; Shift and Ctrl work the throttle
- The mouse steers like a stick, the wheel trims power, touch drag flies
- `G` gear, `F` flaps, `P` pause, `M` mute
- A lit glass HUD shows heading ribbon, airspeed and altitude tapes, attitude,
  throttle, fuel and hull; stall, low-fuel and storm warnings included
- Centre a ring for bonus points; a gentle gear-down landing finishes a sortie,
  a rough-field stop costs hull, and an empty tank turns you into a glider

## Run it

Play locally with `node serve.ts`, then open http://localhost:8080.
The game is static files under `game/` — no build step, no libraries, no network.

Hand it in with:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22.18+, standard library only. Layout: `main.ts` (hand-in program),
`game/index.html`, and `game/src/` split by job — `config.js` (tuning and
missions), `terrain.js` (the procedural valley), `world-objects.js` (rings,
town, storms), `flight-model.js` (throttle, stall, landings), `camera.js`
(chase projection), `sky-render.js` (sky and terrain mesh),
`objects-render.js` (runway, town, rings), `aircraft-render.js` (the mail
plane), `hud-render.js` (lit instruments), `input.js`, `audio.js` (synthesised
engine and chimes), `effects.js`, `screens.js`, `shots.js` and `game-main.js`
(the sortie director).
