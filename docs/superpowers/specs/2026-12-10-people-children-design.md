# How the children move and play (design, 2026-12-10)

Status: DESIGN ONLY. Nothing under `src/` or `test/` changes. Builds on `2026-11-20-lifelike-people-design.md` (the jointed
figure). Lane E3, people pass.

**Verdict: build in three small slices.** Slice 1 (hold hands standing, squat, the child's own wave) moves no figure and is
the best value. Slice 2 (hands while walking, skip) and slice 3 (running to say hello) need more care.

## Owner questions (none blocks slice 1)

1. **Running toward the cat.** Today no person ever steps toward her within arm's length. This design keeps that, and lets a
   child trot toward a cat who is **sitting still**, stopping 1.4 m short. Do you want it at all?
2. **The look.** The pictures are the game's real figures with joint numbers set by hand. Each slice should send you pictures
   of the built poses before it merges.
3. **Skip.** It needs the small "both feet off the ground" seam that the walk design also asks for (a branch,
   `people-walk-design`, not merged). One yes covers both.

## The problem

A child is a spot's second figure: 18% of spots (`spotKind`, `src/people/look.js:15-20`), paired with a grown-up
(`pairFor`, `:23-31`). The pose code treats a child as a small adult: a bigger, quicker weight shift (`standing`,
`src/people/pose.js:97-103`) and a bigger swing (`amplitudeOf`, `:138`: 0.46 against 0.4). The wave is the adult's wave. The
pair stands side by side with arms hanging and never touches, and when the grown-up kneels to the cat the child just stands.

## Pictures

Made by `tools/verify/people-children.html` (a throwaway page; the people, their stand, walk and wave, the gaze and the cat
are the game's own). To make them again, start `vite --port 5433`, then:

```
node scripts/record-page.mjs --url http://localhost:5433/tools/verify/people-children.html \
  --out tools/verify/people-children-pics --shots hold,squat,wave,skip,run --size 1450x520
```

| Picture | What to judge |
|---|---|
| ![holding hands](img/people-children/hold.png) | Today, then hand in hand standing and walking, then a wave with the free hand. The hands meet within 1 cm with nobody moved from where the game puts them. |
| ![squat](img/people-children/squat.png) | The child squats to look at her, alone and beside a kneeling grown-up. |
| ![wave](img/people-children/wave.png) | Today's wave on a child against the child's own. |
| ![skip](img/people-children/skip.png) | Step and hop, side view. |
| ![run](img/people-children/run.png) | The trot toward a sitting cat, the stop, the squat. |

The pictures do not show the eased changes between poses, timing, or the game camera's distance. At that distance the arm
line (holding hands, the high wave) and the change of height (squat, hop) read; hands and knees do not.

## The motions

| Motion | When | What you see | How it is made | Slice |
|---|---|---|---|---|
| **Hold hands** | the pair is side by side and both are standing (later: walking) | a joined arm line; the child's elbow a little bent, the grown-up's arm nearly straight | a **layer** on any mode, not a mode: `spec.hold = { side, at }` | 1 stand, 2 walk |
| **Squat** to look | she is near and still and the pair is looking, or the grown-up is kneeling for her | both feet stay put, hips down and back, hands on knees, head up to her | new mode `'squat'` | 1 |
| **Child's wave** | when the child would wave today (`pose.js:414`) | arm high, the whole arm swinging, up on the toes | no new mode: `waving()` branches on `look.kind === 'child'` and takes a hand | 1 |
| **Skip** | walking, for some children | step, hop on the same foot, other knee up | **no new mode**: the `skip` gait row of the walk design | 2 |
| **Run to say hello** | she has sat still for 2 s, 2 to 4.5 m away | a short trot, elbows bent, a flight between steps; slows, stops, squats | new mode `'run'` | 3 |

So `POSE_MODES` (`src/people/pose.js:31`) gains **two** entries, `'squat'` and `'run'`. The name is `squat`, not `crouch`,
because the Fairground already uses `helloKind: 'crouch'` for a grown-up's kneel (`src/fairvisitors.js`).

### Holding hands

- A small two-joint solve (shoulder and elbow) puts each held hand on one meeting point: 55% of the way from the grown-up's
  shoulder to the child's, at 0.62 of the child's height. The mock-up does this on the real bones.
- Which hand: the child on the grown-up's right (`childSide`, or the sign of the villager's offset) takes the grown-up's right
  hand in the child's left, and the other way round.
- The held arm overrides whatever the mode or gait gave that arm. The free arm is untouched. The walk design's
  hands-behind-back stroll must give way to a held hand.
- Blend in and out over 0.4 s, so hands never jump.
- **Let go** when: the child is not beside (`childAt` is `'behind'` or `'back'`), the middles are more than 0.8 m apart, the
  grown-up kneels or bows, the child squats or runs, or a story is leading them (`led`, `src/placestory/fair/crowd.js`).
- A wave keeps one hand held and waves the free one.
- A villager pair whose child stands behind (`PAIR_BEHIND`, `src/critters.js`) never holds hands.

### Squat

Numbers from the mock-up, for the build to tune. `leg` is hip height minus ankle height, `k` eases 0 to 1 over 0.5 s (up:
0.5 s): hips down to `leg * (1 - 0.6k)` above the ankles and back `0.2k * leg`; thigh and knee from the same two-length
solve as the walk, so the soles stay planted; thighs splayed 0.12 rad; chest -0.32, neck +0.14, head +0.1; hands to the
knees over the last third. The gaze turns the head as usual. Older children and small ones use the same fractions.

When: the grown-up is `looks`-ing (it already rules the child: R27), she is within 2 m, her speed is under 0.1 m/s for 1 s.
Up again when she moves or leaves 2.5 m. During the grown-up's kneel the child squats instead of standing
(`childMode`, `src/critterpeople.js`; `src/fairshowfolk.js`). Dismay and wave still win.

**Bump check (build must do).** The child has one soft circle, `BUMP.CHILD` (`src/people/bumps.js`), sized standing, with the
comment that children never kneel. By arithmetic the squat's knees reach about 0.24 m forward and the circle's front edge is
about 0.22 m on a small child. The builder measures it on the posed vertices and, if needed, raises `CHILD` or shortens the
squat. The cat must not pass through the knees.

### Child's wave

Upper arm out 2.55 rad, swinging 0.32 either side with the elbow nearly open (0.35 to 0.65), palm forward, head tipped
0.1 rad, heels up (feet -0.3, pelvis +2 cm). Same `t * 7` clock as the grown-up's wave, offset by the child's own seed so
they are not in step.

### Skip

This design **does not define a second skip**. The walk design owns the gait table and gives a `skip` row with a hop lifted
after grounding (`st.air`, about 6 lines in `applyPose`), chosen once from the child's seed. This design adds only the pair
rules: a skipping child may hold hands (the arm solve follows the hop); a child that has fallen more than 0.4 m behind its
spot skips to catch up whatever its seed says; no skip under reduced motion. If the walk design is not built, slice 2 builds
that one row and its seam, in its shape.

### Run to say hello

The one motion that moves a child on its own, so the limits matter more than the pose.

- Only a **still** cat (under 0.1 m/s for 2 s), 2 to 4.5 m from the child, in front of the grown-up (the gaze's `BEHIND`).
- It stops **1.4 m** short: outside `VISITOR.KEEP` (1.0) and `VISITOR.NEAR` (1.15). If she moves, it stops at once and walks back.
- Trot speed 1.8 m/s, so it never reads as a charge. A step is 1.1 hip heights; thigh 0.95 forward and 0.5 back, elbows 1.45,
  chest -0.22; the flight uses the same `st.air` seam as the skip. Metres drive the phase, so feet do not skate.
- Never further than `PAIR.TRAIL` (2.5 m) from the grown-up. If the stop point is further, it goes only to the leash and waves.
- It goes only along ground `stepOk` allows (`src/fairvisitorchild.js`), never through water, a stall or a ride.
- Squat or wave for up to 6 s, then walks back to its spot. Not again for 20 s.
- **Fairground first.** Its soft bumps move with the figures each frame (`placeBumps`, `src/fairshowfolk.js`). A villager's
  circles are fixed for the walk (`src/people/bumps.js`), so the Park's child cannot run until those can move.

## How the pair stays together

| Motion | Who moves | What keeps them together |
|---|---|---|
| hold, squat, wave | nobody | positions are the game's own (0.65 m beside) |
| walk, skip | both | `stepChild` as today: beside, else behind, never past 2.5 m; hands held only while beside and within 0.8 m |
| run | child only | 2.5 m leash, 20 s rest, walks back; the grown-up turns to watch (the gaze already does) |

A story that leads a crowd, a job actor (`src/jobs/actors.js`) or a seated child keeps its own rules: no squat, run or hands.

## Reduced motion

No run, no skip. Hands are held (still). The squat happens, with the same gentle ease as the kneel. The wave is the high arm
held still, as today's still wave is.

## Where it shows first

| Place | Children today | Notes |
|---|---|---|
| **Park** | one pair: the villager at (-8, -22) (`src/world/park.js`) | slice 1 in full: hands, squat (when she meows or asks for the head scratch), wave |
| **Fairground** | visitors 4, 5 and 8 of 8 (computed from the spot hash) | all three slices. With 5 visitors there are two pairs; on the lowest rungs (3 or 2 visitors) **there are none** |

Docks and Neighbourhood each have one child villager and get slice 1 for free. The Seaside's own folk
(`src/world/seasidefolk.js`) place children by hand and are not in this design.

## What the other people designs own (not repeated here)

| Design | Owns | Here |
|---|---|---|
| walk | gaits, including the child's skip; the sky glance | skip is theirs; a held hand overrides their arms; a squatting or running child takes no sky glance |
| hands | hand shapes, gestures at stalls | held hands use today's open hand |
| talk | adult talking pairs | children are not paired to talk |
| seated | sitting, a child's dangling feet | no sit here |
| faces, hair, clothes | the face, hair, clothes | no joint or part touched; a skirt or coat must be checked in the squat |

## Cost

- **Draws, triangles, bones: unchanged** (one skinned mesh a person, 20 joints). No new part.
- **`PERSON_REAL_DRAWS` stays 36**; no new `Math.random`. Choices come from the child's seed and the clock.
- **Save, network: none.** Nothing is stored. Co-walkers may see a run start at different moments, as each cat differs.
- **Per frame:** two small arm solves per pair holding hands; no allocation (module scratch).
- **Start-up: 0 kB (est.)**: the people and Fairground code load with their places. `npm run headroom` confirms it.
- **Files:** `src/people/pose.js` is 771 of 800 lines, so squat, run, the hold solve and the child's wave go in a new
  `src/people/childpose.js` (about 120 lines, est.), with only the dispatch in `pose.js`. When to hold, squat or run goes in
  `src/critterpeople.js` (Park) and `src/fairshowfolk.js` with `src/fairvisitorchild.js` (Fairground).

## Tests (rows in the existing contract files; no new test file)

| File | Rows |
|---|---|
| `test/people.contract.test.js` | **hold:** both hands within 3 cm of each other for every child height at 0.65 m, standing and over a walk cycle; the far arm is unchanged. **squat:** both feet unmoved (1 cm) and on the ground through the whole ease; head lower than standing. **wave:** the child's hand is above its head; adult and older waves are byte-identical to before. **run:** lowest sole equals `st.air`; legs even left and right. `PERSON_REAL_DRAWS` still 36; no allocation per frame |
| `test/park.contract.test.js` | the Park's child squats while the grown-up kneels, waves with the grown-up, and holds hands only when beside; the squat's vertices stay inside the child's bump circle |
| `test/fair.contract.test.js` | a pair holds hands only while beside and within 0.8 m, and lets go on a hello's kneel; a running child never ends within 1.4 m of a still cat, never steps toward a moving one, never leaves the 2.5 m leash; reduced motion: no run, no skip |

The build also adds its line to `features/editions.json`. The frozen flat-trace fixtures are untouched (no world code).

## Slices

1. **Hands standing, squat, the child's wave** (`childpose.js`, `critterpeople.js`, `fairshowfolk.js`). Pictures to the owner.
2. **Hands while walking, skip** (after, or with, the walk design's slice).
3. **Run to say hello**, Fairground only, if the owner says yes.

## Not checked

- Coats, skirts and dresses in the squat and with a held hand.
- A child's contact shadow while running (only the grown-up is registered with the shadows, `src/critters.js:130`).
- The largest and smallest children in the hand solve on the real build (the mock-up used the Park's and one Fairground pair).
- The pictures' walking frames pose both at the same metres walked; in the game the two stride lengths differ.
