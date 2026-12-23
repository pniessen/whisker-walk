# Batch 2 replay, after the story-word fixes (2026-12-23)

One replay of each world's story with the careful newcomer only (`scripts/playtest/batch.mjs run --players careful`), on a build of this branch.
The "before" figures are from `2026-12-22-batch2.md`. One run each, so these are single samples, not averages.

| World | Before | After | Actions per step, after |
|---|---|---|---|
| Bamboo Mist | 125 actions, finished with help | 151 actions, finished with help (stuck at steps 1, 2, 4, 5, 6) | 34 / 25 / 3 / 26 / 24 / 35 |
| Bonebrook Valley | 193, stuck at step 6 | 126, stuck at step 12 (six steps further) | 12 / 2 / 1 / 21 / 13 / 1 / 1 / 1 / 1 / 1 / 2 |
| Canal Lock | 220, stuck at step 9 | 126, finished with help (stuck at steps 5, 6, 8) | 12 / 4 / 1 / 3 / 30 / 24 / 15 / 21 / 12 |
| Cenote Pueblo | 220, stuck at step 6 | 171, stuck at steps 2 and 6 | 8 / 40 / 13 / 5 / 13 |

## What this says

- Canal Lock and Bonebrook clearly improved: the way-points and the plainer words got the player up the towpath and up the dig path.
- Cenote Pueblo improved only in length; it still stalls at the cord (step 2) and the handle. Not solved.
- Bamboo Mist did **not** improve (151 against 125 actions). The posts now say north, east or west, but the player still struggled to find and pick up the chime. Not solved, and one run may be noise.
- Not done: closing Bonebrook's intro card on the first key, a cue key for Bonebrook's last beats, hiding the errands box while a step is open in Cenote.

The run pictures stay in `playtest-out/` (not committed).
