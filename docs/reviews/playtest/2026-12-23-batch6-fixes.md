# Play-test batch 6: the fixes, and one replay (2026-12-23)

Follows `2026-12-22-batch6.md`. Branch `playfix-batch6-sonnet`. The shared guide fix (`playfix-guide-opus`) was not on `main`, so it was merged into this branch first.

## What changed

- **Savanna, the storm.** It can be finished. The old cue sent her straight home, so she could leave before the herd had gathered. Now `savanna-herd` sends her to the resting herd by the tall rock first, then `savanna-home` sends her home with the herd following.
- **Silverleaf.** Every cue now starts with a verb. The overlook step has a way-point (`via`) round the garden's east side to the Tumble Yard and up the broken steps. The jar step goes via the gate until the jar is out.
- **Sunreed.** Each cue now says the action, the thing and the place.
- **Great Wall.** The cues name who waits at each pin, the next cold beacon's tower stair, and the magpie hop by hop. No way-point (see below).
- Rows were added to the four worlds' contract tests. No new test file, no baseline touched.

## Replay: the careful newcomer, once per world

| World | Before | After |
|---|---|---|
| Great Wall | 154 actions, not finished (step 5) | **finished**, 135 actions |
| Silverleaf | stuck at 2, 3, 4; not finished at 5 | finished with help; stuck at 3, 5, 6; 115 actions |
| Sunreed | 70 actions, not finished (step 1) | not finished (step 6); stuck at 5; 208 actions |
| Savanna | not finished (step 2) | not finished (step 2, the foot of the tall rock); 66 actions |

Gains: the Great Wall is finished, Silverleaf got further, and Sunreed got from step 1 to step 6.

**Savanna did not reach the storm.** The newcomer stopped at step 2 (`savanna-foot`, "walk to the foot of the tall rock"). The storm fix is therefore checked only by the contract test, not by a play-through. Step 2 is still unclear: the newcomer walked into water on the way.

## Not fixed, or not sure

- Great Wall: the far legs (about 61 m to the magpie) are unchanged. I added no way-point because the tower stair's shape was unclear.
- Savanna: the find step and step 2's route.
- Errand-race ring spacing.
- The Silverleaf way-point (-26, -31) was never checked against the real walls. The replay passed the overlook step only with help.
- Sunreed step 5 and Silverleaf steps 3, 5 and 6 still stuck. Not looked into.

## Pictures

`pictures/2026-12-23-*.jpg`: the last view of each run, plus Savanna at the foot of the rock.
