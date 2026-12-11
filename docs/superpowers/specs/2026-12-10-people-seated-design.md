# People who sit: a seated pose for the visitors (design, 2026-12-10)

Design only: no code under `src/` or `test/` changes. Builds on `2026-11-20-lifelike-people-design.md` (the jointed figure).
Its siblings (people-hands, -faces, -hair, -clothes, -walk) had not landed when this was written, so none of their
numbers are repeated here; where this design touches the same seam the doc says so ("shared seam").

## Why

Today a person can stand, walk, wave, show dismay, kneel, bow or juggle (`POSE_MODES`, `src/people/pose.js:31`). Every
bench, stool and rug in the worlds is empty and every villager and visitor is on their feet all day. A shopkeeper who sits
down between customers, a reader on a Park bench and a fisher on a Docks bollard-seat make a place look lived in, and cost
no triangles. It also gives the cat a reason to walk up to someone who is not already standing at their post.

## Pictures

Mock-ups, not the game: the **real figure** (people kit) posed with joint numbers set by hand in a throwaway page
(`tools/verify/people-seated.html`; `src/people/pose.js` has no sit). Bench, stool and rug are plain boxes at the real
bench's size (seat 0.54 m, 1.6 x 0.5).

| Picture | What to judge |
|---|---|
| `img/people-seated/2026-12-10-people-seated-bench.png` | Bench: stand, down at 0.28 s and 0.52 s, hold with hands on knees, hold with one arm along the back, up. Does the sit-down read as gentle (weight forward, hips back, feet planted)? Do the hands and the back arm look natural? |
| `img/people-seated/2026-12-10-people-seated-stool.png` | Stall stool (0.42 m): the keeper resting, elbows on knees, then hands in the lap; a reader; a child on the bench with feet hanging. Is "a rest between customers" readable from the side? |
| `img/people-seated/2026-12-10-people-seated-ground.png` | Ground and rug: down onto a picnic rug, cross-legged hold, a child on the grass, up. Does it read as sitting rather than kneeling? |

## The pose mode

Add `'sit'` to `POSE_MODES`. A sit has three **seat kinds** (below) and a few **arm sets**; the spot's data row picks them.
Like the kneel it is a *held* pose with a gentle change (`POSE_TIMES.SIT = 0.7`, same constant style as `POSE_TIMES.KNEEL`;
`GENTLE()` in `pose.js` gains `'sit'`, so a change into or out of a sit takes 0.7 s whatever ease the caller passes; ease 0 still snaps).

### Where seated differs from the kneel

| | Kneel | Sit |
|---|---|---|
| Feet | The legs take turns (`kneelLegs`): right foot lifted back, then left foot out and forward, so no foot slides | **Both feet stay planted** through the whole move: no leg choreography, `kneelPath` is not used; a plain per-joint blend plus one rule (below) keeps the soles still |
| Where the hips go | Straight down, at the standing spot | **Down and back**: the pelvis moves back by `Lt * sin(thigh pitch)` as the thighs come forward, so the ankles do not move |
| Hips' final height | One knee's height | The seat's top plus a thigh radius (`seat.top + 0.9 * thR[0]`) |
| Older people | Never kneel; they bow instead (`pose()` swaps the mode) | **Do sit** (they are the likeliest to). No swap. Slower: 0.9 x the weight-forward lean, hands to the arms of the bench |
| Children | Never kneel | Sit; on a seat too high for their legs the feet **hang** (below) |
| Reaching for the cat | Right hand low, palm down | Not needed to start with (below) |
| Bump circles | Three (body, knee, foot) | **The standing body circle, unchanged** |

### Joints (figure frame, faces -z; thigh +x swings the leg forward; adult of 1.75 m, bench)

`Lt` thigh length (`hipY - kneeY`, 0.42 m), `Ls` shin length. For a seat top `h`:

- hip height `hs = h + 0.9 * thR[0]` (0.625 m on the 0.54 m bench), pelvis offset down `hs - hipY` (-0.295 m);
- thigh pitch from vertical `phi = acos(clamp((hs - kneeY) / Lt, -1, 1))` (1.26 rad), shin `-phi` (so the shin is vertical), foot `-(thigh + shin)` (flat);
- pelvis offset back (+z) `Lt * sin(phi)` (0.40 m), which is what keeps the feet where they were.

If `(hs - kneeY) > Lt` the seat is higher than the leg is long (a child on the bench): the feet cannot reach. The thigh goes
nearly horizontal (`phi` 1.45), the shin hangs, the feet **swing** by about 0.12 rad out of phase (not in reduced motion).

| Joint | Bench, hands on knees | Bench, arm along the back | Stool, a rest | Stool, lap | Ground, cross-legged |
|---|---|---|---|---|---|
| pelvis | 0 | 0 | 0 | 0 | 0, down to the ground, back 0.23 m |
| chest (x) | -0.08 | +0.02 | -0.5 (elbows to knees) | -0.04 | -0.12 |
| neck / head | 0 | 0 | 0 | +0.08 | +0.1 / 0 |
| thighs | `phi`, splay 0.07 out | same | `phi` (about 1.55: level) | same | 1.4, splay 0.9 out |
| shins | `-phi` | `-phi` | `-phi` | `-phi` | -2.6 (folded under) |
| feet | flat | flat | flat | flat | +0.5 |
| upper arms | 0.72 fwd, 0.1 out | left 0.72 fwd; right: out 1.05, back 0.15 | 0.62 | 0.35 | 0.72 |
| forearms | 0.3 | left 0.3; right 0.25 | 0.55 | 1.45 | 0.3 |

Those numbers are what the strips show. They are a starting point for the build to tune, not a ruling.

### Frames: sit-down, hold, stand-up (adult, bench, 0.7 s; `k` = eased progress, smoothstep as `applyPose`)

| t (s) | k | Pelvis (y, z) | Thighs | Chest | Feet | Notes |
|---|---|---|---|---|---|---|
| 0 | 0 | 0, 0 | 0.02 | -0.01 | flat | standing, back to the bench, one step in front of it |
| 0.28 | 0.35 | -0.10, +0.18 | 0.44 | -0.30 (the most: weight forward) | flat, planted | knees bend, hips go back |
| 0.52 | 0.84 | -0.25, +0.36 | 1.06 | -0.10 | flat, planted | hips settle onto the seat; chest coming up |
| 0.70 | 1 | -0.295, +0.40 | 1.26 | -0.08 | flat | hold; hands land on the knees over the last third |
| hold | 1 | same | same | breath only | flat | breath, a slow weight shift of the head (small: 0.4 of the standing sway); nothing else |
| up, 0.35 s | 0.5 | -0.15, +0.20 | 0.63 | leans forward before the hips rise (the run reversed) | planted | getting up is the down run backwards |
| up, 0.70 s | 0 | 0, 0 | 0.02 | -0.01 | flat | standing, facing out |

The weight-forward chest lean is `0.32 * sin(pi * s)` (zero at both ends, so it never sticks). The arms follow the
existing arm blend (`armEase`, `ARM_MASK`) so a scratch arm still comes from where the bones are.

## The three seats

A seat has the hip's point and a facing, never a collider.

1. **Bench** (`b.bench(x, z, rotY)`, `src/world/builder.js:3433`; used in the Neighborhood and Park, `neighborhood.js:343-344`, `park.js:402`, and the Market's own). The sitter takes **one end**: hip at the bench's local x = ±0.5 m, not the middle (see Safety). Seat top 0.54 m. Arm sets: hands on knees (default), one arm along the back (the arm on the bench's middle side, so the other end stays visibly free), a book (chest -0.12, neck +0.42; the book is a later prop).
2. **Low stool** at a stall (0.42 m top; the Fair's juggler stool, `fairparts.js:665`, is the model). Arm sets: elbows on knees (resting between customers), hands in the lap. The hips are level with or a little under the knees, so the thigh is level or slopes down; the same formula covers it.
3. **Ground**: on the grass, or on a **picnic rug** (`picnicRug`, `fairparts.js:850`, or the Den's rugs). Cross-legged: thighs forward and out, shins folded under, hands on the knees. A rug changes nothing about the pose; the seat's `top` is the rug's pile (0.02 m).

## How a place declares a seat (a data row, no new world code)

A villager's spawn row already carries `x`, `z` (and sometimes `standOff`), for example
`{ type: 'villager', x: 4, z: 27, standOff: {...} }` (`park.js:496`). A seat is one more field on that row:

```js
{ type: 'villager', x: 3, z: 26, sit: { kind: 'bench', at: [3, 26, -0.5], end: -1, arms: 'knees' } }
{ type: 'villager', x: 10, z: 4, sit: { kind: 'stool', top: 0.42, yaw: 1.2, arms: 'forward' } }
{ type: 'villager', x: 2, z: -6, sit: { kind: 'ground', rug: true, yaw: 0.4 } }
```

- `bench`: `at` is the bench's own `(x, z, rotY)` (copied from the `b.bench` call, a test checks they match); `end` is -1 or +1.
- The people layer derives the figure's origin from the seat (the feet, one thigh in front of the hips: `Lt * sin(phi)` along the facing) and the facing from the bench's `rotY`. The row's `x, z` is the *seat*, not the feet.
- No world file needs new builder code: `PersonDef` (`src/types/people.d.ts`) gains an optional `sit`; `createCritters` passes it to the pose call, which poses `'sit'` instead of `'stand'` and never walks (a sitter has no wander route).
- A sitter is **not** a walker: it does not take part in the villager wander, the pair-walking or the bumps' moving circles. Its bump circles are the standing ones, built once.

## Gaze and the head scratch

- **Gaze** (`gaze.js`): turns the head and eyes toward the cat inside its limits after `applyPose`. A seated body cannot turn with its feet, so the gaze's body turn is capped (to about 0.3 rad from 0.6; shared seam with people-faces / -hands: they change what the head does, not the limit) and the head's reach is the same. A reader looks down at the book until the cat comes within 3 m, then up (a glance, not a stare; one `GAZE` value, a data row, not code).
- **The head scratch** (`reach.js`, `REACH.PERCHED_ABOVE`, the kneel's low hand): **build 1 and 2 do not offer it to a sitter**: a seated person is not a scratch target, so no reach code is touched. Build 3 turns it on: a sitting adult's head is already lower (about 1.15 m on a bench), the same hand can reach the cat's head at the knee with the existing "perched" arm path, the chest leaning -0.2 (the bow's lean); the sitter stays seated through the scratch (they do not stand: cheaper, and nicer). Children and older people keep their current behaviour (never kneel; the bow).

## Safety: never in the way

1. **No new colliders.** A sitter's bump circles are exactly the standing circles (`bumps.js`, built once at the figure's origin, which is where the feet are). The torso over the bench is covered by the bench's own collider where it has one, or is where the cat does not go (a perch is not a collider; the Market's note says she walks under the seat).
2. **Perches stay free.** A bench is a perch (`neighborhood.js:426`, `y: 0.58`, at the bench's middle). The sitter takes an end (0.5 m off the middle), and a test pins that every sitter's hip is at least 0.55 m from every perch and every job step in its area.
3. **Job steps and paths stay free.** A seat is rejected (test) if within 1.5 m of a job step, a goal spot or a path node (`jobs`), or if the seat's feet circle overlaps a walkable corridor the area declares. Sitters are placed only on spots that already have no step.
4. **No stuck cat.** The feet circle is the standing circle, so no area that had room before has less now. Where a shopkeeper is behind a stall counter, the stool is behind the counter too.
5. **Always able to stand.** The up run needs the standing footprint: a 0.7 s stand-up that begins when a job step starts within 2.5 m (the walk's `HOLD_R`) so no one is sitting on a step.

## Reduced motion

A reduced-motion player gets the **same posed seats** (a sit is a posture, not a motion). The 0.7 s change stays 0.7 s (it is one gentle run, not a loop; the kneel is the same). Dropped: the weight-forward lean (set to 0, so the hips lower straight and the chest only comes up), the breath and head sway in the hold, the child's swinging feet, the book glance.

## Which places and people first

| Place | Who | Seat | Arms |
|---|---|---|---|
| Park | a reader | the bench at `park.js:402`, end -1 | book |
| Neighborhood | a villager | the bench at (28, 28) | hands on knees |
| Docks | a fisher | a mooring seat or a crate edge: a **stool** row (not new geometry) | elbows on knees |
| Market | stallholders (the baker, the cheesemonger) | a stool behind their stall, while no cat is near (rise when she comes within 4 m, which is `GAZE` distance, and stand to serve) | lap / rest |
| Fairground | the quiet visitors | the bench by the carousel; one picnic rug with a pair | hands on knees; cross-legged |
| Anywhere | older people | benches first (they tire sooner) | arm along the back |

Which villagers sit is the row's choice (no random draws: the spots keep their looks, and the **draw counts pinned in
`test/critters.test.js` do not change**: nothing here uses `Math.random`).

## Tests (in `test/people.pose.test.js`, in the kneel's style)

- `POSE_MODES` includes `'sit'`; `POSE_TIMES.SIT` is 0.7 and frozen, also from the kit.
- Sits gently: down and up over 0.7 s whatever ease is passed; ease 0 snaps.
- A bench sit leaves **both ankles' world positions unchanged** (within 1 cm) at every frame of the down and up, for each of the four preset looks.
- The hold: the lowest point of the figure is the ground (feet flat) on the bench and the stool for adults; for a child on the bench the feet are above the ground and nothing is below it.
- The pelvis ends within 2 cm of `seat.top + 0.9 * thR[0]`.
- The sitter's bump circles equal the standing circles (`bumpCircles` for the look is unchanged).
- Data rows (in each area's contract test, a row, not a new file): every `sit` row's bench matches a real `b.bench` call; the hip is at least 0.55 m from every perch and 1.5 m from every job step.
- Reduced motion: the hold is bit-for-bit still over 10 s; the 0.7 s change is the same.
- `test/critters.test.js` draw counts stay as they are.

## Cost

- Triangles: **none** (the same figure, the same far and near meshes).
- Start-up kB: **none**. `src/people/` loads with the place packs, not in start-up (`index.js`'s note on chunk placement). The sit pose is about 90 lines plus a `sit` field in `PersonDef`; in the people chunk it is about **+1.0 kB gzipped**, a lazy stage. The build must keep it a new module (`src/people/sitpose.js`), because `pose.js` is at 771 lines and is on the filesize baseline.
- Per frame: nothing new for a standing person. A sitter does one blend like the others, and a held sit is still.

## Build order (three finishable jobs)

1. **The sit pose and the bench**: `sitpose.js` (joints, the planted-feet rule, `POSE_TIMES.SIT`), the pose tests above, the `sit` field in `PersonDef`, `critters` using it, and the first two rows: the Park reader and the Neighborhood bench. Pictures from the real game. Nothing about the scratch.
2. **Stool and ground**: the stool and the cross-legged / rug arm sets, the child's hanging feet, the data rows for the Market keepers (with the rise when the cat is near), the Docks fisher and the Fair's rug; the contract-test rows for the safety rules.
3. **The sitter's gaze and scratch**: the capped body turn and the book glance, then the scratch with the existing perched-arm path, with `people.reach.test.js` rows.

## What the mock-up does not show

- It is the real figure with hand-set joints, **not** the game's `pose()`: no blend code, no grounding, no gaze, no clothes' drape (a skirt or a coat over a seat is not drawn and **will need a look**, as `bumps.js`'s cloth circles did for the kneel).
- The ground strip's cross-legged sit reads a little as a squat: the folded shins are partly hidden, and the knees need more splay and the feet a turn. Tune in the build.
- The child on the bench: the hanging legs are barely readable from the side and the feet look cut off; the build should check from the front.
- "Hands in the lap" shows forearms forward, not yet resting; the book, the basket's contents and the stall are not drawn.
- The bench is plain boxes (no textures); no cat, no shadows beyond one sun, no dusk, no motion: the 0.7 s timing is judged from the frames, not from a moving clip.
