# Gobble's Great Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/sillasill/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/sillasill/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Thanksgiving morning, and Gobble the turkey is on the menu. Run him out of the
farmyard, slip through the barn, dodge the oven in the kitchen, and reach the
forest gate — while the farmer chases, searches the haystacks, and sprints
whenever he spots you. Jump the fences and pumpkins, slide under the
clotheslines, hide in the hay, grab the corn, and mind the falling carving
knives and the oven's jets of steam. Three stages, three lives, one best
escape to beat.

## How to run it

Serve the `game/` folder with any static server and open it in a desktop
browser — no build step, no network requests, no assets to download:

```sh
node serve.ts
# then open http://localhost:8080
```

Or: `python3 -m http.server --directory game 8080`.

## How to play

- **← / →** (or **A / D**) — slow down / speed up. Outrun the farmer when he sprints.
- **Space / ↑ / W / click** — jump.
- **↓ / S** — slide under clotheslines; hold it inside a haystack to hide.
- **P** — pause. **M** — mute. **1 / 2 / 3** — difficulty on the title screen.

The farmer's suspicion grows while he can see you and drains while you hide.
When it fills he sprints — run fast or duck into the hay before he closes the
gap. Getting caught costs a life; three lives and Thanksgiving wins.

## Screenshots

The shots in `screenshots/` are real renders of the game, staged with
`?shot=start|play|chase|end&seed=N` (see `shots.json`): the title screen, a
run through the barn, a chase past the kitchen oven, and the caught-for-dinner
ending.

[Play the bounty on make.fun](https://make.fun/bounty/turkey-run-game-01)
