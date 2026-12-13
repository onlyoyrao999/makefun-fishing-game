# First Light Fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/onlyoyrao999/makefun-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/onlyoyrao999/makefun-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One dawn-to-dusk day on a painted lake. Cast far, strike on the dive, play
the tension, and fill the basket before the light goes.

## How to play

- **Aim** with ← → / A D or the mouse; the gold ring marks your target water.
- **Hold** Space (or mouse) to charge the cast, **release** in the gold zone
  of the power meter for a perfect cast onto the spot.
- Watch the bobber through the nibbles — **strike** (Space / click) the
  instant it dives. Strike fast for a *perfect hook* and a growing combo
  that multiplies coin value. Striking early spooks the fish.
- **Reel in**: hold to reel, ease off when the tension needle hits the red.
  Sustained red-zone strain snaps the line; too much slack lets the fish
  shake free. Surging fish tire over time — watch the stamina bar.
- **S** opens the lakeside tackle shop (rod, line, bait, basket upgrades,
  keys 1–4), **L** the catch log, **P** pauses, **M** mutes, **R** restarts.

## The lake

- 12 species across 5 rarity tiers, from Sun Perch to the Dawn Leviathan,
  each with its own depth, weight range and coin value.
- Distance, lure depth, bait tier, weather (clear dawn, breeze, warm rain,
  lake mist) and time of day all bend what bites — golden hour at dawn and
  dusk stirs the rare fish, and the far weed bed hides Golden Carp.
- The sun crosses the sky from 06:00 to 19:00; the sky, light and birds
  follow it. Your best day's worth is remembered between visits.
- All sound is synthesized WebAudio (oscillators and filtered noise):
  cast whoosh, plop, bite chime, reel ticks, coin and fanfare — no files.

## Run it

Static files, no build, no network: open `game/index.html` in a desktop
browser, or serve it:

```sh
node serve.ts        # http://localhost:8080
```

`?seed=N` replays the same day; `?shot=start|play|catch|log&seed=1` stages
the screenshot scenes (see `shots.json`). The entry program is `main.ts`
(Node 22, standard library only): it copies `game/` and `screenshots/` to
`/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the
vendored make.fun library in `vendor/makefun-game.ts`.

MIT licensed — see `LICENSE`.
