# Lantern Tide — one day on the pier

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/xexdartono-prog/makefun-best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/xexdartono-prog/makefun-best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An entry for the [make.fun "best fishing game" bounty](https://make.fun/bounty/best-fishing-game-20261213-1200?ref=6k6wxasr).
New to make.fun? Join with ref **6k6wxasr**: https://make.fun/r/6k6wxasr

## The game

You have one day on the pier at Lantern Bay, from first light (06:00) to
lantern-light (20:00). Cast into three spots — the Lantern Shallows, the
Old Pilings and the Deep Channel — where ten species feed at their own
depths and hours: silver sprats at dawn, ember snapper in the deep
channel, velvet eels and the legendary Moon Koi as the light fails.

- **Read the bite.** Nibbles ripple the bobber as a warning; strike with
  SPACE only when it plunges, or you scare the fish off.
- **Work the tension.** Holding reels in but drives tension toward the
  snap line; fish surge without warning, so ease off and let the line
  breathe. Slack line during a surge lets the fish slip the hook.
- **The day has a worth.** Every catch is counted into your creel and
  written in the catch log (L). Sell at the harbour shop (B), upgrade
  bait and rod, and finish the day's quests before the lanterns light.
- Wind pushes your cast, the sky turns through the day, and your best
  day is remembered between visits.

Controls: **A/D** move spot · **hold SPACE / mouse** charge and reel ·
**release** cast · **L** log · **B** shop · **H** help · **P** pause.

## Run it

Static files, no build step, no network: serve `game/` with any static
server (or open `game/index.html`) in desktop Chrome.

`main.ts` (Node 22) hands the game in: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`.

## Layout

- `game/src/world.js` — the simulation: day clock, cast, bite, reel fight, economy
- `game/src/render.js` — sky, cutaway water, pier, angler, species-true fish
- `game/src/hud.js` — meters, catch card, log, shop, title/help/day-end screens
- `game/src/species.js` — fish, bait, rods, quests
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files
- `game/src/input.js` — keyboard and mouse
- `game/src/main.js` — boot, frame loop, screenshot staging
- `game/src/random.js` — seeded randomness

MIT licensed. All art and sound are drawn/synthesised in code.
