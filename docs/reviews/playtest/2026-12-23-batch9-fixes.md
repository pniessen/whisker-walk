# Batch 9 fixes: Chimney Valley, Kettle Quay, Railway Halt (2026-12-23)

Report for the findings in `2026-12-22-batch9.md`. One careful-newcomer replay per world, no other player.

## What changed

- **Judge seam** (`src/playtestseam.js`): `told` was only true when the story said so itself or a step went quiet; it now also counts a story whose cue is gone at its last beat (`beat >= 4`), so a finished story is seen as finished.
- **Chimney Valley 3.step**: cause found. The basket fills for 3 s (`LIFT.FILL_S`) and `E — step in` exists only after that, but the cue said only "The basket, filling", so a newcomer walked off. The two cue lines now say what to do: "Stay by the basket: it is filling", then "Press E at the step by the basket".
- **Kettle Quay** (no word touched, the native reader's words stay as approved): a soft glow now marks the plate she is sent to, the kitten, and the deck's end of the gangway; the pin leads round the walls by way-points (the tea garden's path, the quay's north walk, the gangway's mouth, and the bends to three of the plates), taken from the game's own route-finder.
- **Railway Halt**: the ticket's glow is larger and raised over the shelter wall, so it is seen from any side; a way-point at the shelter's open side for the ticket and one at the footpath's bend for the post and the bench.
- Tests: one row each in `chimneyvale`, `kettlequay` and `railwayhalt` contract tests. No new test file, no baseline touched.

## Replay, careful newcomer, once each (before: batch 9 report; after: this branch)

| World | Before | After |
|---|---|---|
| chimneyvale | stuck at steps 1, 2, 3, 4; 196 actions, 13.8 min | stuck at 3, 4, 5; 108 actions, 7.7 min |
| kettlequay | stuck at 3 and 4 (the judge placed the cat for 2 and 4); 152 actions, 13 min | stuck at 2, 3, 4; 153 actions, 18.6 min |
| railwayhalt | stuck at 1, 2, 3, reached 4; 119 actions, 9.3 min | stuck at 2 and 5; 93 actions, 10.6 min |

The harness printed totals only here; the per-step action counts were not available to me, so none are given.

## Not fixed / unproven

- Kettle Quay did **not** improve in the replay: the careful newcomer still stuck at 2, 3 and 4 with the same number of actions. The marks and way-points are in, but their effect on a newcomer is not shown. The words are locked, so the next lever is the marks' look and size, for the owner to judge on a picture.
- Chimney Valley steps 1 to 4 (27 to 30 actions each in batch 9) were not given a mark: no picture showed a missing one.
- Railway Halt 4.home: the way back was not given a way-point, because the route-finder gave a straight line.
- The replay is one run of one player: a single sample, not a measure.
