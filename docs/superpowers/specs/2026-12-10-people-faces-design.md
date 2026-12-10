# The people's faces: a few expressions without more draws (design)

Status: DESIGN ONLY, 2026-12-10. No game code, no test and no save change in this pull request. Players: a girl of 11 and a boy of 9.

**Verdict: BUILD WITH CHANGES.** Two expressions first (glad, "oh!"), on the street villagers, using only the joints that exist. At the usual camera the difference is very small (section 6), so the owner should look at the true-size pictures before anything is built.

## OWNER READ REQUIRED BEFORE ANY BUILD

1. **Is it worth it?** At 6 m on a 1280x720 screen a head is about 13 pixels wide. Glad is hard to tell from today (`game-size.png`). It reads when zoomed in, in the head-scratch moment, and better on a 2x screen (not tried on a device).
2. **The two faces.** Do they look friendly on a child (`near-children.png`)?
3. **The brief's first slice is changed** (section 8): the Market already has faces, and nobody in the game holds out a treat.
4. **Left out:** sleepy and a frown (section 3). Say if you want either looked at again.

No build job starts from this page until the owner has answered 1.

## 1. The problem

Every person has the same face: two eyes with a catchlight (`src/people/parts.js:409`), two brows in the hair colour darkened to 0.75 (`parts.js:44`, `:415`), a closed smile on its own joint (`parts.js:218`, `:439`) and eyes that turn to the cat (`parts.js:215`, `src/people/gaze.js`). On a villager the face changes in three ways only: it blinks, the eyes follow her, and the smile widens 15% by 10% while she is looked at (`gaze.js:28-29`, `:268`). So the villager kneeling to scratch her head, and the one saying "oh!" because she knocked something over (`src/critterpeople.js:74`), have the same face as one standing about.

## 2. What exists already, and what this adds

| Where | What it decided or built | This design |
|---|---|---|
| `2026-11-20-lifelike-people-design.md` | The jointed figure, one draw a person; the "Expression" section (smile widening, eye follow, blinks); anti-goals: no eye whites, no open mouth, **no frowns** | Keeps all of it. Adds two named states on top |
| Market beauty pass 13 (`src/world/marketrhythm.js:217`, `:549`) | **Stallholders already have faces**: a glance led by the eyes with a blink, a smile and squint (mouth 1.75 x 1.55, eyes 0.55) when she sits still nearby, a wink with a "psst" | Not changed. It is the proof that this method works |
| People passes (clothes, poses), `people-seaside-folk` | Looks and poses | Nothing about faces |
| "people-hands-design" (hands only) | Named in the brief; no such file is in `docs/` on `origin/main` | No overlap to check |

New here: a face that goes with **what the person is doing**, for the people outside the Market.

## 3. The expression set

| Expression | Earns its place? | Why |
|---|---|---|
| **Glad** | **Yes** | It is the answer to the two kind things she can do: ask for a head scratch, and meow hello |
| **"Oh!"** (startled) | **Yes** | The dismay pose already exists; the face is the missing half |
| Curious (head tilt, one brow up) | Later (slice 3) | It reads mostly from the head's tilt. Needs a brow joint to be more than a tilt |
| Sleepy | **No** | No person in the game sleeps in view, so it has no trigger; half-shut eyes on a child read as unwell (`rejected.png`) |
| Frown (grumpy stall-holder) | **No** | Against the 2026-11-20 anti-goal "No frowns, no angry poses". It also does not work: turning the mouth joint over sinks the smile into the face and leaves two marks (`rejected.png`). The Market's shoo stays a broom, not a face |

## 4. How each is built

Values are multipliers on the rest face. Eyes and mouth are joints already; only their scale changes.

| Expression | Eyes (x, y) | Mouth (x, y) | Brows (slice 2) | Head |
|---|---|---|---|---|
| Rest | 1, 1 | 1, 1 | as built | as posed |
| Looked at (today) | 1, 1 | 1.15, 1.1 | as built | follows her |
| Glad | 1.05, 0.55 | 1.5, 1.45 | up 0.06 of head half-height (6 mm) | follows her |
| "Oh!" | 1.15, 1.3 | 0.7, 0.75 (still a closed smile) | up 0.15 (16 mm) | dismay pose |
| Curious (slice 3) | 1, 1.08 | 1.05, 0.9 | one up 0.14 | roll 0.14 rad |

Rules for every face, so a child never looks hurt:

- The mouth stays a closed smile. It is never turned over, mirrored (a negative scale) or opened.
- Brows only move up. The inner end is never raised above its rest tilt (raised inner ends read as worried or sad).
- Eye height stays between 0.5 and 1.3 times, blinks aside.

**Brows (slice 2).** They are bound to the head (`parts.js:416`), so they cannot move today. Slice 2 adds two joints, `browL` and `browR`, **at the end** of `JOINTS` so no existing joint's index moves, and binds the near build's brows to them. No new part, triangle or draw. The tests that pin 20 joints and 60 pose values change with it (`test/people.contract.test.js`), which the builder states in the PR.

**Where the code goes.** `stepGaze` already writes the eyes' and mouth's scale outright every frame (`gaze.js:262-268`), so it stays the single owner for gaze users: a new `opts.face` (`'glad'`, `'oh'` or null; add it to `GazeOpts` in `src/types/people.d.ts`) and an eased weight in the gaze state (0.25 s in and out, twice that with reduced motion; the name is held while it fades). Eyes multiply with the blink. The mouth blends from the looked-at smile to the face's value, so the two never stack. Nothing is made per frame.

## 5. Triggers

| Expression | Trigger | Hook | Slice |
|---|---|---|---|
| Glad | The head-scratch kneel (or the older person's bow) | `critterpeople.js:74`, mode `kneel` (set by `scratchHello`) | 1 |
| Glad | The wave back at her meow | the same file: mode `wave` with `meowWaveT > 0` | 1 |
| "Oh!" | Something knocked over nearby | the same file: mode `dismay` (`critters.dismayNear`) | 1 |
| Brows | Both of the above | `parts.js` joints | 2 |
| Curious | The first 2 s after she comes near | the gaze's `looking` turning true | 3 |
| Glad at the coo | A stallholder cooing at her has a neutral face today (pass 13 smiles only while "calm") | inside `marketrhythm.js` `faces()`, which owns those joints | 3, optional |

- A wave only because she is within 5 m keeps today's face: otherwise glad would simply replace today's smile.
- `reach.js` needs no change: the kneel is chosen before it runs.
- **Night:** no trigger (see sleepy). **A treat offered:** no person offers one in the game; in the Market she takes it from the counter. **Story beats and job actors:** `opts.face` is there for them later; nothing now.
- The Fairground is not touched. Two players: each device works out its own faces; nothing is sent.

## 6. Far away

Walk camera: 70 degree lens (`src/main.js:139`), 4.5 m back and 2.2 m up at the default zoom (`src/camzoom.js:30-35`), so a person she is near is usually 5 to 7 m from it (est.). Sizes below are computed for a 720-high picture (pixels = 514 x metres / distance), not measured on a device; a 2x screen doubles them.

| Distance | Head width | Smile: rest / glad | Brow lift ("oh!") |
|---|---:|---|---:|
| 3.5 m | 22 px | 5 / 8 px | 2.3 px |
| 6 m | 13 px | 3 / 4.5 px | 1.4 px |
| 9 m | 9 px | 2 / 3 px | 0.9 px |
| 12 m | 6 px | 1.5 / 2 px | 0.7 px |

**Rule: a face is drawn only on the near build.** The weight goes to 0 unless `person.detail === 'near'`. The near switch is 12 m (7 m on low rungs), which is where a head reaches about 6 pixels, so there is no second distance to tune. The far build keeps its two eyes, blinking and following as today.

## 7. Cost

| | Slice 1 | Slice 2 (brows) |
|---|---|---|
| Draws | 0 | 0 |
| Triangles, near / far (today about 2,400 / 440, measured on three looks; caps 2,800 / 600) | 0 | 0 |
| Real `Math.random` draws (`PERSON_REAL_DRAWS = 36`, `src/people/figure.js:19`) | unchanged | unchanged (bones are made inside the local stream) |
| Segment table (`parts.js:37`) | unchanged | unchanged |
| Joints per person | 20 | 22 |
| Bone texture | 12x12 | 12x12 (computed from three's formula, not measured) |
| Start-up gzip | under 0.1 kB (est.; `critterpeople.js` is in start-up) | 0 |
| Lazy people chunk gzip | about 0.3 kB (est.) | about 0.2 kB (est.) |
| CPU a person a frame | a few multiplications | plus two bone matrices (est.) |

## 8. First slice (one builder, under a day)

**Glad and "oh!" on the street villagers (Neighborhood, Park, Docks, Seaside), eyes and mouth only.** No new joint, no brow, no new switch.

The brief suggested "brow lift when the cat is close, wider smile when a treat is held out, Market only". Changed because: the Market already smiles and squints at her (pass 13); stallholders are posed once and never run the gaze, so they would need a second path; no person holds out a treat; and a brow lift is about 1 pixel at the usual camera.

1. `src/people/gaze.js`: the two-row face table, `opts.face`, the eased weight.
2. `src/critterpeople.js`: set `gazeOpts.face` for each person (the child gets the grown-up's); null otherwise.
3. `src/types/people.d.ts`: the one field.
4. If `test/editions.test.js` asks for it, a line in `features/editions.json`.

**Done when:** the tests below pass, `test/flattrace.test.js` is unchanged (only bones move), headroom is green, and the owner has a close and a true-size picture from a real walk (kneel and knock-over).

**Slice 2** (only if the owner sees slice 1 on their own device and wants more): the brow joints. **Slice 3:** curious, and the coo.

## 9. Test plan

New rows in `test/people.contract.test.js` (a `people contract: faces` block; no new test file):

- With no `face`, every eye and mouth scale is what it is today (rest, looked-at smile, blink).
- `glad` and `oh` reach their table values after 0.5 s and return **exactly** to rest when cleared.
- A blink during glad still shuts the eyes.
- A far-detail person is not changed by `face`.
- Friendly bounds for every table row: mouth scales above 0, mouth rotation 0, eye height 0.5 to 1.3.
- Wiring: kneel gives `glad`, dismay gives `oh`, a meow wave gives `glad`, a near wave and standing give none; the child matches the grown-up.
- No allocation per frame (the existing pattern).

Slice 2 adds: 22 joints with the first 20 in the same order; brows bound to their joints on the near build; brows never below rest; triangle counts unchanged.

The existing `test/people.gaze.test.js` must pass unedited.

## 10. Pictures

Mock-ups in `tools/verify/people-faces/` (page `faces.html`) in the `people-faces-design` worktree. They are **not committed** (the PNGs are gitignored; the page was left out of the commit). They use the game's own figure, joints and lens; the face values are the proposal, brows are moved in the mock-up by shifting their vertices, and the light and background are the page's own, not a walk's.

| Picture | What to judge |
|---|---|
| `near-grownups.png` | Do glad, curious and "oh!" read, and are they friendly? |
| `near-children.png` | Nothing on a child should read as hurt, scared or cross |
| `game-size.png` | Is the difference worth building at the size the game draws it? |
| `far.png` | Far people stay quiet |
| `rejected.png` | Why sleepy and a frown are left out |

To render again, with `npx vite --port 5417 --strictPort` running:

```
node scripts/record-page.mjs --url http://localhost:5417/tools/verify/people-faces/faces.html --out tools/verify/people-faces --size 1280x760 --shots near-grownups,near-children,game-size,far,rejected
```
