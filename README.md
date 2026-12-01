# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/haofanjiuju/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/haofanjiuju/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Lantern Run** — an original three-lane night-bridge arcade game, built for the
make.fun `best-arcade-game-20261201-2000` bounty. A little lantern spirit runs
along a night bridge carrying a paper lantern: switch lanes with ←/→ (or A/D)
to dodge stone lanterns, jump paper walls with ↑/Space, catch fireflies to
build a combo (golden moths pay 50 × combo), and earn BRAVE +25 for near
misses. Three lantern flames are your lives; waves escalate in speed, density,
double-stone patterns and drifting moth swarms. Synthesized WebAudio sound,
instant restart, pause with P. Everything is drawn in code — no assets, no
network, plays offline in a desktop browser from static files.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static server and open `game/index.html`.

## Layout

- `game/index.html` + `game/src/` — the game (config, world, render, input, audio, shots).
- `screenshots/` — 4 real renders of the game running in a browser.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with `vendor/makefun-game.ts`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=405m9yvv&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
