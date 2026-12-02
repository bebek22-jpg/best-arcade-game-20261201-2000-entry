# Comet Catcher

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/bebek22-jpg/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/bebek22-jpg/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game built for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

Slide a glowing net along the bottom of a night sky and catch what falls.
Star shards are points. Golden comets are rare and worth five times as much.
Dead rocks cost a life — and the net only holds three.

## How to play

- **Catch cyan star shards** — +10 points each.
- **Catch golden comets** — +50 points, fast and rare. Worth the risk.
- **Dodge the dead rocks** — catching one costs a life. Three lives, then the sky wins.
- **Chain catches to build a combo** — every 5 catches raises your multiplier, up to ×5. Missing a shard resets it.
- **Catch near the net's centre** — a PERFECT catch pays +50%.
- **Every 25 shards raises the wave** — faster falls, denser sky, new patterns: shard streams, zigzag drifts, and crosswind gusts that shove everything sideways.
- **Game over** shows your final score, best wave and max combo. Restart is instant.

## Controls

| Input | Action |
| --- | --- |
| ← → or A / D | Slide the net |
| Mouse | Drag the net to the pointer |
| Click / Space | Start |
| R or click | Instant restart after game over |
| M | Mute the synthesized sounds |

## Run it

No build step, no network requests, no libraries. Serve `game/` with any
static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

Sounds are synthesized live with WebAudio oscillators — there are no audio files.

## Screenshots

The four shots in `screenshots/` are real renders of this game's own code,
taken in headless Chrome from the `?shot=` scenes in `game/src/shots.js`:

1. `1-play.jpg` — gameplay at its best: golden comet, combo ×3, full lives
2. `2-wave.jpg` — wave 3, score 1,980, dense sky, combo ×2
3. `3-end.jpg` — game over with final score, best wave and max combo
4. `4-start.jpg` — title screen over a living night sky

## Structure

- `game/index.html` — the page: one canvas, one module script
- `game/src/config.js` — tuning knobs, palette, seeded random
- `game/src/input.js` — keyboard + mouse controls
- `game/src/world.js` — rules: spawning, waves, patterns, scoring, lives
- `game/src/render.js` — all drawing: sky, net, sprites, HUD, screens
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/particles.js` — sparks, floating score text, screen shake
- `game/src/shots.js` — scripted `?shot=` scenes for screenshots
- `game/src/main.js` — the game loop and screen flow
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
