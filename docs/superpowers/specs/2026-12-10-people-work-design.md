# People at work: sweeping, kneading and stacking (design, 2026-12-10)

Design only: nothing under `src/` or `test/` changes. Builds on `2026-11-20-lifelike-people-design.md` (the jointed figure).
Siblings read from their branches: people-hands, -faces, -walk and -seated, and nothing here repeats them (faces changes
eye, mouth and brow scale through `stepGaze`, not the body, and may add two brow joints at the end of `JOINTS`, so work
rows must name joints, never number them). Hair, clothes, talk and children had no branch to read.

## Why

People stand, walk, wave, show dismay, kneel, bow or juggle (`POSE_MODES`, `src/people/pose.js:31`). None of them looks busy.
Three working poses on the same figure give a stallholder or a villager something to be doing when a cat arrives, and a
reason to stop doing it: the person notices the cat.

## Pictures

Mock-ups, not the game. The **real figure**, its real grounding and gaze, and the Market's real broom; the work poses are
hand-set in a throwaway page (`tools/verify/people-work.html`, shot by `people-work-shot.mjs`). Shelves, crates, dough and
the cat are plain shapes.

| Picture (in `img/people-work/`) | What to judge |
|---|---|
| `2026-12-10-people-work-sweep.png` | Does it read as sweeping from a distance? At the end she rests the broom upright and looks at the cat. |
| `2026-12-10-people-work-knead.png` | The baker turned to the back shelf, seen from behind as a cat sees them. Is "busy, not watching" clear next to the first frame (arms down)? |
| `2026-12-10-people-work-stack.png` | Bend, lift, carry, set down. Is the knee bend gentle and the crate believably in their hands? |

## The poses and the joints they drive

Figure frame (faces -z): `+x` on a thigh or upper arm swings it forward, `-x` on the chest leans forward. Angles are in
radians, found on one adult by putting each hand on a mark. They are a starting point to tune.

| | `sweep` (1.6 s a stroke) | `knead` (1.2 s a press) | `stack` (3 s a crate) |
|---|---|---|---|
| chest x | -0.24 to -0.34 | -0.14 to -0.36 | -0.95 bend, -0.35 lift, +0.08 carry, -0.28 set down |
| chest y (twist) | -0.28 to +0.28 | ±0.07 | 0 |
| neck / head x | +0.12 / +0.06 | -0.05 / -0.18 | +0.4 / +0.2 at the bend, near 0 carrying |
| thighs / shins (L, R) | 0.22, -0.08 / -0.30, -0.12 (a small stride) | 0.16, -0.06 / -0.16, -0.06 | up to 1.2, 1.0 / -1.6, -1.4 (knees take the bend) |
| feet | flat (`-(thigh + shin)`) | flat | flat |
| right arm: upper x, upper z, forearm x | -0.06 to -0.36, -0.50 to -0.35, 1.4 to 1.7 | 0 to 0.22, -0.2 to -0.3, 1.5 to 1.7 | 0.2 to 1.2, 0.06, 0.1 to 1.0 |
| left arm | 0.6 to 0.83, +0.32, 0.1 to 0.26 | mirror of the right, half a cycle later | mirror of the right |
| pelvis | none (grounding lowers it) | none | none (grounding lowers it) |

Nothing writes `hand*`, eyes or mouth. `applyPose`'s grounding puts the lower sole on the floor, so no pelvis numbers are
needed. One cycle is a smooth blend between two or four key rows of this table: a lookup and a lerp, no per-frame solving
(the mock-up's hand search is for the pictures only).

**Raking** (the brief's gardener) is not proposed yet. There is no rake mesh, and the Greenhouse gardener is drawn as dots,
not as a jointed figure (`src/world/greenhousegardener.js`). A rake would be `sweep` with a pull stroke once a prop exists.

## Who does what, and where

| Place | Who | Task | Prop |
|---|---|---|---|
| Market, treat stalls with a back shelf (all but the milk cart) | the baker first (`market.js:148`), then cheese and fish | `knead`, only while turned to the shelf | none: hands on the shelf's middle board (top 0.99 m), 0.3 m in front of the keeper spot |
| Market, toys, bric and plants stalls | those keepers | `knead` with smaller, slower hands (reads as arranging) | none (check each stall's shelf items) |
| Park (`park.js:496`, the villager at -8, -22) or Neighborhood (`neighborhood.js:402`, -16, 12) | one villager | `sweep` | the broom, `buildBroom` (`marketparts.js:1043`) |
| Market at dusk, fish, baker or cheese stall (`STACKED`, `market.js`) | that keeper | `stack` | the top crate of the dusk stack |

Choices behind this:

- **A Market keeper works only when the stall's rhythm says they are not watching.** `stallPhase` watches during `serve`
  and `busy` and turns them to the shelf for `away` (2.9 to 4.6 s). Work runs in `away` only, blending in as the turn ends
  and out as the turn back starts. A head bent over a task while `watching` is true would lie to a child sneaking up.
  Rhythm, timings, sight rules, coo and shoo are untouched.
- **No kneading on the front counter.** The keeper stands about 0.8 m behind it and it is full of goods; the back shelf is
  right there.
- **No sweeping behind a counter.** Counters are 0.9 m high and a cat's eye is about 0.5 m, so the broom head would never
  be seen, and the lane behind is too narrow for the stroke. The sweeper is a villager in the open.
- **The dough in the picture is a stand-in.** The game has no dough mesh and this design adds none; the baker's hands work
  on the bare board. Adding a lump of dough is an owner question (below).
- **Stacking needs a spot.** The dusk stack is about 1.2 m to one side of the keeper spot. The worker stands beside it for
  the dusk walk (a data row), or takes two small side steps; the pictures show only one short step forward.

A villager worker is one more field on the spawn row, in the seated design's style: `{ type: 'villager', x, z, work:
'sweep' }`. They do not wander.

## Noticing the cat, and going back (`gaze.js`)

Three states, no new gaze code:

1. **Working.** The pose cycles. No gaze target.
2. **Noticed.** The cat is within `GAZE.NEAR` (4 m) and not behind (`GAZE.BEHIND`, 110 degrees). The mode goes to `stand`
   (the ordinary 0.3 s blend), then `stepGaze` gets the cat's head as its target: eyes, head and chest turn, blink, smile,
   glance away after 4 s, all as today. A sweeper keeps the broom upright in the right hand (a fourth static row: upper arm
   forward, forearm up).
3. **Back to it.** The cat has been beyond `GAZE.FAR` (5 m), or behind, for 1.5 s. The mode returns to the task, which
   restarts at the beginning of its cycle.

`stack` finishes the crate before stopping if it is in the hands, then waits. A Market keeper turned to the shelf has the
cat behind them, so they do not look round: the stall's own coo and shoo remain the way a keeper reacts. Serve-only stalls
(flowers, fruit) have no rhythm; whether they take a work spell at all is an owner question.

Market keepers are posed once today and never again. A working one needs `kit.pose`, `applyPose` and (for state 2)
`stepGaze` each frame, only while near detail and in view. `marketliveshow.js`'s arm sway must skip a keeper who is
working, and `marketkeeper.js` gains a `work(dt, t)` method so the stall logic still reads nothing inside the figure.

## How `POSE_MODES` grows

`grep -rn POSE_MODES src test` finds the definition (`pose.js:31`) and one test file, `test/people.pose.test.js` (lines 7,
66 and 429). Both loops run over **every** mode, so the new names are checked at once:

- line 66, "feet on the ground", every mode and kind: the work poses pass if their feet stay flat and grounding does the rest;
- line 429, "allocates nothing" over 100 frames of every mode: the key rows are frozen constants.

Add `'sweep', 'knead', 'stack'` at the end of the list. The angles and the cycle live in a **new module,
`src/people/work.js`**, which writes into `person.target` after `standing()`; `pose.js` gains only the three names and one
`else if` (it is 771 of 800 lines). `work.js` imports `parts.js` only, so no import cycle. `PoseSpec.mode` is already a
string (`src/types/people.d.ts:71`). `POSE_TIMES` and the `GENTLE` kneel list are unchanged.

Shared seams: the seated design adds `'sit'` to the same line and the walk design edits `walking()`. Whoever lands second
rebases a one-line list. The hands design's held things also go on `handR`: a person takes a work mode or a hands gesture,
never both.

## Reduced motion

One still frame per task, no cycle: `sweep` at mid stroke with the broom on the ground, `knead` with both hands resting on
the board, `stack` with both hands on the top crate of the stack (the crate does not move). Noticing still works, with the
gaze's own reduced behaviour (no glance, turns twice as slow). The change between working and noticing is the usual 0.3 s
blend. Under reduced motion no phase offset or breath runs, so the pose is still frame for frame.

## Cost

- **Triangles and meshes on the people:** none.
- **Knead:** no draw, no mesh.
- **Sweep:** the broom exists as three meshes (about 90 triangles). A villager showing one adds a draw call. The build
  should merge it into one vertex-coloured mesh and move `buildBroom` into the people chunk, so the park does not load the
  Market's chunk. Net: **+1 draw while a sweeper is on screen**. This is the one place the "no new draws" aim is not met.
- **Stack:** the dusk crates are one merged mesh per stall (`makeKit`). The top crate has to become its own mesh to move,
  built with the stall rather than on the person: **+1 draw at dusk, 0 triangles**. It must not be a child of the keeper,
  because `test/marketlive.test.js:412` holds the people to 34 meshes.
- **Market triangles:** that test's people sum (23,640) has little room; this adds nothing to it.
- **Per frame:** a lerp and one `applyPose` per working person in near detail; at most six keepers can be near at once.
- **Start-up:** `work.js` loads with the people chunk (lazy), about +1 kB there (estimate). The villager row's `work` field
  is read in `critters.js`, which is in start-up: a few dozen bytes, well under the 0.5 kB rule. The build measures it.
- No `Math.random`, no new uuid draws, no save, no network.

## Tests the build would add (rows in existing files, no new test file)

`test/people.pose.test.js`:
- `POSE_MODES` lists the three; the every-mode tests above cover feet and allocation.
- Reduced motion: add the three to the "stills the standing and the wave" row (nothing moves from t = 0 to t = 5).
- `knead`: both hands stay between 0.95 and 1.15 m high and 0.2 to 0.5 m ahead through a cycle, for the baker's look.
- `sweep`: the broom grip from the right hand puts the head within 3 cm of the floor through a cycle.
- No hand passes through the chest or hips at any phase, all kinds.

`test/marketlive.test.js` and `test/market.contract.test.js`:
- A keeper is in a work mode only while `watching` is false; at `serve` and `busy` the bones equal today's pose.
- Coo, shoo, bubble and `headY` behave as now (existing rows stay green unchanged).

Villager rows (`test/critters.people.test.js`): a worker stops when the cat comes within 4 m, resumes after it leaves, and
does not wander; the draw counts pinned in `test/critters.test.js` do not change.

## Build order

1. `work.js` with `knead`, the baker only, `away` phase only. No draws, no start-up. Pictures from the real game.
2. The other shelf keepers, and `sweep` with one villager (merged broom, notice and return).
3. `stack` at dusk, if the first two read well: it costs the most work for the shortest time on screen.

## Owner questions

1. Is **+1 draw** acceptable for a sweeping villager and for a moving crate at dusk?
2. A lump of dough for the baker (one small mesh, +1 draw), or bare hands on the board?
3. Should the flower and fruit sellers turn to their shelves now and then, or always face the square?

## What the mock-ups do not show

- No motion: the cycle times are judged from frames.
- They are hand-set joints on the real figure, not game code: no blend between modes, no rhythm turn.
- The shelf's goods, the awning, the front counter and the dusk light are not drawn, so how much of the kneading a cat can
  see from the square is unchecked. From behind, the counter is not between them and a cat on an awning or behind the stall,
  but from the front it hides everything below 0.9 m. The build must look from the real camera first.
- In the stack strip the crates are plain boxes, and the hands miss their marks by a few centimetres at the bend.
- The broom's second hand sits close to the first; a wider grip would need the left elbow solved better.
- One adult each: older people and children are not drawn (children take no work mode).
