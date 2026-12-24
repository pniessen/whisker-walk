# Scottish Highlands story: play-through before the switch-on (2026-12-23)

The world stays off (`?scottishhighlands=1`) until a Scottish reader has read its words. This pass makes it ready.

Tools: `scripts/playtest/run.mjs --item scottishhighlands-story`. The control has a guide and a `go` tool. The careful newcomer has only the keys and the screen.

## Control
Passed, 30 actions, all unaided. The cat takes the lantern at the bothy door, lights it at the peat fire, carries it over the stepping stones to Bramble, shows her the light, leads her home and hangs the lantern on its hook. Told.

## Careful newcomer
"stuck" means the judge had to move the player on. A number in brackets is the run's action count.

| Round | Change before it | Run 1 | Run 2 | Run 3 |
|---|---|---|---|---|
| 1 | none | 1 help | stuck at step 3 | stuck at step 3 |
| 2 | the step-3 and step-4 marks go turn by turn over the stones (`33c1ed275`); newcomers had swum the loch | 0 helps | stuck at step 3 | finished, 0 helps (85) |
| 3 | from past the bothy the step-3 mark goes back to the path first (`5cd41b5c5`); a newcomer had wandered south | finished, 0 helps (89) | finished, 0 helps (125) | finished, 0 helps (50) |

Round 3 meets the bar: every run reached the end with no help. There were 0 page errors, and no job notice covered the story card.

**Words changed: none.** The newcomer understood every line, so no player text was changed.

## Couch (two pads, real pad events)
- **Run 3** found a dead end: cat two was offered "pick up" for the lantern in cat one's mouth, and the press did nothing. Fixed in `fbbda479a`: the lantern is offered only when it lies on the ground. There is a contract row for it.
- **Run 5**, on the final code, did every step with 0 errors. The cats took turns:

  | Step | Time | Pad |
  |---|---|---|
  | take | 50 s | pad 2 |
  | light | 380 s | pad 1 |
  | cross | 433 s | pad 2 |
  | lead | 769 s | pad 1 |
  | hang | 1180 s | pad 2 |
  | told | 1218 s | |

  Both cats moved the story on, and they were never more than 8.5 m apart.
- **The couch row** is `scottishhighlands: [45600, 153, 128]` in `test/fixtures/coop-budgets.json`. That is the place plus both dressed cats, measured, plus 5%.
- **The triangles drawn live** at each step were 91–123k (the last 600 frames, p95: 130k). These are frames as the renderer drew them, so they are not the same measure as the static row. One whole-run maximum of 930k came from a loading frame.

## Pictures (in `tools/verify/highlands-ready-pics`, not committed)
- Every story spot, from `scottishhighlands-story-shot.mjs`.
- The arrival, far north, overhead and landmark views, from `scottishhighlands-look-shot.mjs`.
- Pad-run frames.
- A real dusk walk with the glow collar.

Nothing floats or sinks, and the cat stands on the stepping stones. At dusk the light dims to grey. The white diagonal lines on the hills are the burns (`scottishhighlandsridge.js`), and they are meant.

## Still open
- In TV mode the story card sits over the "Errands: later" button and the edge of the minimap.
- The Highlands dusk sky is the day sky, so dusk is only a dimming; a dusk sky would make it plainer.
