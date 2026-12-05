# Tide trial: Seaside, "Pickle and the Tide"

**TRIAL ONLY. Not for merging.** The prototype tests whether the story's one idea (rising water, two clues, a follower) works.
No story, art polish or saving.

## Pass criteria (recorded before any result)

From the draft (`docs/story-drafts/seaside.md`, "The trial build"), word for word in meaning:

1. The 9-year-old, after two practice tries, picks the safe way in 4 of the next 5 shuffled forks, and can point to both clues.
2. After a wrong run he can say what went wrong.
3. Posts and foam are still readable on a phone screen shown in black and white.
4. It runs no worse than the Seaside does today.
5. In 20 runs the cat is never stuck and the follower never walks into water, even as water rises around it.
6. A run lasts 60 to 90 seconds, and the extra shapes fit the Seaside's size limit.

If 1 fails after one redesign, drop the story (draft). A failed trial drops the story (review 4).

How each is measured here:

| # | Measure | Who can run it |
|---|---|---|
| 1 | The panel logs the first way Pickle is led onto. 2 practice forks, then 5 scored; pass is 4 right and both clues pointed to. | the child only |
| 2 | After a failed run, ask "what happened?" before saying anything. Pass: he names the weed or the foam. | the child only |
| 3 | Phone-size browser (375 x 812 and 812 x 375), canvas in black and white: both clues visible from where she chooses, without turning the camera. | screenshots here; confirm on a real phone |
| 4 | Draw calls, triangles and frame work with and without the trial, same view. Then Safari on the family's oldest iPad. | browser here; iPad by the owner |
| 5 | Automated: at least 20 seeded runs with a wandering, dashing, paddling cat; every tick the live follower is on dry ground; the cat can always reach beach and rock. | test |
| 6 | Time of a direct run, plus choosing time. Seaside triangles with the extra shapes against `test/fixtures/area-budgets.json` (34,900). | test and browser |


## The prototype

Dev server only. `main.js` loads `src/dev/tide/` inside `if (import.meta.env.DEV)`, behind `?tide=1`, so no build carries it.

- Start: `npx vite --host` in this worktree, then `http://<this Mac>:5173/?tide=1&jobs=0` on the device. A Seaside walk starts by itself.
- `&tideseed=N` repeats a deck. `&bw=1` draws the game (not the buttons) in black and white.
- Two practice forks, then five scored. Tap the title ("Fork 1 of 5") for the log: pick, safe way, foam side, result, seconds.
- Nothing is saved by the trial. The dev address has its own save, apart from the real game's.

One fork, three ways, a post in each dip, foam creeping in from one side with gulls, a stand-in tortoise that is the game's own
follow-me mover (`src/jobs/movers.js` `leadMover`). The sea is wadeable everywhere in the lane and the map is 7 m wider for the walk.

## Results (2026-12-04)

| # | Result | Evidence |
|---|---|---|
| 1 | **Not run.** Needs the child. See "The fork rule" first. | |
| 2 | **Not run.** Needs the child. The two failures do look different: foam sweeps over the dip, or rings rise at the weedy post. | browser, seen before the shapes were slimmed for 6; not looked at again |
| 3 | **Partly.** Posts: pass, upright and sideways (shape reads with no colour). Foam: clear sideways; **upright it is clipped at the screen's edge** and is the weaker clue. Gulls do not read as gulls at that size. | headless-pane screenshots at 375 x 812 and 812 x 375, not a real phone |
| 4 | **Partly.** At the beach and the fork: +5 to +7 draw calls (about 180 to 210 today), under +1% triangles (about 81,000); step and redraw 0.003 ms a frame on this Mac. **The oldest iPad has not been tried.** | browser, WebGL calls counted |
| 5 | **Pass, with two changes to the follower** (below). 60 restless headless runs (wandering, dashing, paddling): follower never in water, cat never off ground she may stand on, beach to rock always open. 20 more in the browser with the real `player.update` and the real Seaside colliders: never wet, cat never stuck. | `test/tidetrial.test.js`; browser |
| 6 | **Pass, barely.** Direct runs 63 to 67 s with 5 s to choose (60 to 82 s in the browser). Added: 10 meshes, 713 triangles, no casters, on a bare Seaside of 72 meshes and 34,157 triangles: 82 of 85, 34,870 of 34,900. **30 triangles are left**, so the rock, pool, cave and girl cannot fit under today's ceiling. | test |

Not tried: a real phone, the old iPad (also whether its Safari runs the dev server at all), a touch-screen walk by a person, a co-walk,
reduced motion, the Seaside job running at the same time.

Gates run on the build box: typecheck, lint, anycheck, filesize, cycles, fnlength, build, headroom (no trial file in `dist/`),
and focused tests (the trial's, those that read `main.js` or scan `src/`, and the budgets). The full suite was not run.

## What the trial found

**The fork rule can be half-guessed.** The safe way is the middle in half of all forks, and whenever the middle post is bare, the middle
is safe. A child who reads only the posts ("middle if bare, else toss a coin") passes 4 of 5 half the time. The deck here keeps the
middle safe in only 2 of the 5, which does not remove this. Proposed rule, before the child plays: the weed may be on any post, and the
safe way is **the bare post farthest from the foam**. Safe is then left, middle and right equally often, and posts alone pass 19% of
the time. (Foam alone is right in 4 of 6 forks, so the deck must include forks where the farthest post is weedy.) Either way,
"point to both clues" is what proves condition 1.

**Changes the real thing needs**

- **Scouting.** Today's follower walks her whole trail, so a look down the wrong way and back becomes his way. The prototype drops
  loops from the trail (`pruneLoop`). A test shows him taking the wrong way without it.
- **Nothing may sink before the choice**, or the water answers for her. The tide here starts when Pickle is on a way.
- **The water usually closes ahead of him, not under him.** He would stand for ever, so the run must end then too (the draft only has
  "under him").
- **He calls with no explanation** if she cuts across water: he waits until she walks right back to him. At the beach end he can only
  get out by the mouth of the sandbar.
- **Waiting.** At 0.28 m/s, a minute's run is mostly waiting for him, and he stops if she is more than 6 m ahead.
- **Letting the other ways drown after the choice** shows a child who backs out which way is left. Only the first pick is scored.

## Verdict

**Change** (do not build the story yet, do not drop it). Machine-checkable parts hold. Before the child's trial: adopt the farthest-from-foam
rule, and either ask for the phone sideways or bring the foam into the upright view. Then run conditions 1, 2 and 4 on the iPad.
Building the story also needs the Seaside's triangle ceiling raised (the owner's call).

## Round 2

### Pass criteria (recorded before any round 2 code)

The new fork rule: the weed may be on any post; the safe way is the **bare post farthest from the foam**.

- **A. The rule.** All six forks (two foam sides, three weedy posts) have exactly that safe way, and left, middle and right are each safe in two.
- **B. No half-guessing, fixed habits.** Over 2,000 seeded decks, **no** fixed posts-only habit and **no** fixed foam-only habit (all of
  them, tried one by one) ever gets 4 of the 5 scored forks.
- **C. No half-guessing, coin tosses.** A child who reads one clue and tosses a coin for the rest (either bare post; or the farthest way
  or the middle) passes in under 25% of simulated runs; pure guessing under 8%. A child who reads both passes every time.
- **D. The deck.** Every scored five includes both forks where the farthest post is weedy; no fork twice running.
- **E. The foam on a phone.** At 375 x 812 either the foam is clearly visible, or the game asks for the phone sideways and holds the run
  still until it is turned. At 812 x 375, black and white, from the choosing place with the camera not turned: foam and three posts visible.
- **F. Safety.** The round 1 follower tests pass over all six forks: 60 restless runs, follower never wet, cat never stranded.
- **G. Still within round 1's limits.** 60 to 90 s by the safe way for every fork; no more shapes than the Seaside ceiling allows;
  nothing in a build; nothing saved; no budget or baseline raised.
