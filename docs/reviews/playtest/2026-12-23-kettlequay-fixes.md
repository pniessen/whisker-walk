# Kettle Quay story: play-test fixes (2026-12-23)

No word changed. No save change.

## Causes found (hand-play and cat-view pictures)

- **Step 2 (round of plates):** the garden plate glows across the ramp's side wall, so a newcomer walks straight at it
  and pins against the wall or enters the dead-end side-street pocket beside the ramp. The old way-point (29, 22) sat on
  the ramp edge and counted as reached too early. The plate prompt reach (1.5 m) was shorter than where people stop (2 to 3 m).
  After the garden plate, the pin pointed through the walls to the west plates.
- **Step 3 (kitten):** same ramp problem on the way in; the cue now sends the cat up the ramp's middle.
- **Step 4 (home):** the pin pointed through the garden walls; the deck prompt needs the cat within 3.2 m of the deck and the
  kitten close behind (overshooting the deck breaks the prompt until the kitten catches up). That needs words to explain; none changed.

## Fixes

- Way-points up the ramp's middle (30, 27.5), (30, 21), (30, 12) for plate d4, the kitten and home.
- A cat inside the garden leaves by its gap first (`GARDEN_OUT`), then follows its own way-points.
- Lane way-point (-4, 26) for the west plates and the home walk.
- Plate prompt reach 1.5 to 2.5 m.
- `kettlequay` added to the play-test places (`scripts/playtest/worlds.mjs`).

## Careful newcomer, actions

| Run | Result | Actions |
|---|---|---|
| Before (PR 2415) | stuck at 2, 3, 4, not finished | 153 |
| After | finished (judge `done`), still slow at 2, 3, 4 | 164 |

Honest reading: completion improved, the action count did not. Remaining misses: a cat lying on the quay in the way (step 2),
approaching the kitten from the east of the garden (step 3), and the deck prompt needing the kitten close (step 4).
