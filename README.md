# Senja Liga — Liga Sepak Bola Lima Lawan Lima

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/dikafebrianyanto-a11y/best-soccer-game-01/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/dikafebrianyanto-a11y/best-soccer-game-01/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

**Senja Liga** is a complete 5-a-side soccer game played in a desktop browser
from static files — no network, no build step. One season, five matchdays,
one trophy: take Pelita FC through a league campaign against five original
Indonesian clubs, earn coins from results, and spend them on pace, shooting,
stamina and goalkeeping upgrades between matches.

## Play

- **Move** — WASD / arrow keys; **Shift** sprints (drains stamina)
- **Pass** — Space (to the best-placed teammate)
- **Shoot** — X, or click anywhere to aim the shot there
- **Switch player** — Tab (auto-switches to the ball winner)
- **Pause** — P; **Restart** — R; **Mute** — M

A match is two halves on a 90-minute clock. Goals bring a GOOOL! banner, a
crowd roar and a commentary line. A drawn match on the final matchday is
decided by a penalty shootout for a bonus point.

## Run it

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static server. Hand the entry in with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/src/boot.js` — screen state machine and main loop
- `game/src/match.js` — kickoff, halves, goals, full time, penalties
- `game/src/players.js` — movement, stamina, tackling, passing, shooting, AI
- `game/src/physics.js` — ball rolling, friction, rising shots, goal detection
- `game/src/season.js` — league table, fixtures, simulation, shop, coins
- `game/src/render.js` — dusk stadium, pitch, players, ball, scoreboard, screens
- `game/src/config.js` — pitch, teams, tuning, upgrades
- `game/src/audio.js` — synthesized whistle, kicks and crowd (WebAudio, no files)
- `game/src/input.js` — keyboard and mouse
- `game/src/commentary.js` — Indonesian commentary lines
- `game/src/random.js` — seeded RNG and helpers

Built for the [make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).
MIT licensed.
