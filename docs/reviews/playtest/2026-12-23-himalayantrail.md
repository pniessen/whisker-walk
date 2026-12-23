# Himalayan Trail story: play-through before the switch-on (2026-12-23)

Tools: `scripts/playtest/run.mjs --item himalayantrail-story`, a control (has a guide and a `go` tool) and a careful newcomer (keys and the screen only).

## Control
Passed, 46 actions. Flask at the gateway, up the winding trail (east to the first bend, back west up the slope, east along the rim) to Tufty at the bridge, across the bridge, stove, wool, told. No job notice covered the story card.

## Careful newcomer
| Run | Change | Step 1 flask | Step 2 Tufty | Step 3 cross | Step 4 stove | Step 5 wool |
|---|---|---|---|---|---|---|
| 1 | none | unaided (9) | stuck (40) | stuck (28) | stuck (40) | unaided (0) |
| 2 | way-points `HELLO_VIA` on the Tufty step | unaided (7) | stuck (40) | stuck (26) | stuck (32) | unaided (0) |
| 3 | plainer words: "Follow the stone trail up to Tufty, at the rope bridge" | unaided (8) | moved on (34) | stuck (45) | stuck at 28 actions | not reached |

"stuck" means the judge had to move the player on. The newcomer walks to the first bend of the trail but often does not take its turn west up the slope. The way-points and plainer words helped (run 3 got further) but did not fully clear it. Job notices did not cover the story card in any run. Still open: a clearer marker at the bend.

## Play-fix rounds (branch playfix-himalayantrail-opus)
Changes, in the brief's order:
- **The way.** At the bend there is a wide, worn, lit path. The wrong way is closed by low rim stones and lip colliders. Cairns with a quartz glint stand at each turn of the switchbacks.
- **Way-points.** They follow the trail itself (trail-measured), and once the cat is over the bridge they point straight across the yard and round the tea house.
- **Waits.** The waits now say that they wait ("Tea is on the stove. Wait: Tufty is coming").
- **The yard.** The wool lies in the yard.

The look is unchanged elsewhere, and the triangles are 39444 against the 39500 ceiling.

Each line below is a careful-newcomer run, step by step. The numbers are the play-test's sub-steps; 2 is the climb to Tufty, 5 is the stove after the bridge. "game" means the judge had to help.

| Round | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| h (the way, cairns) | helped at 11 | helped at 10 | helped at 2, 5 |
| i (nudge kept to the trail) | helped at 2, 5 | helped at 2, 5 | finished unaided (2 confused, 30 actions) |
| j (straight marks across the yard) | finished unaided (2 confused, 34) | helped at 2 | helped at 2, 5 |

The j round falls short of the bar (two of three unaided, the third with at most one help).

Still open:
- **Step 2.** The newcomer loses time on the shy cat and the switchbacks. One run stood about 18 actions on the south lip of the west-rim landing, by the bench.
- **Step 5.** Holding forward after the bridge carries the cat east, past the tea house, to the pen fence or the far wall corner.
