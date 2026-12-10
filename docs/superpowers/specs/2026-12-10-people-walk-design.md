# How the people walk and wait: a few more gaits, no more draws (design)

Status: DESIGN ONLY, 2026-12-10 (lane E3, people pass). No game code, no test and no save change in this pull request. Players: a girl of 11 and a boy of 9; the people in the game are the grown-ups, children and older neighbours the cats meet.

**Read this first.** The pictures are **2-D side-view mock-ups with a hand-made leg**, not the game's solver and not the real figure (section 9). They show the idea of each gait, not its final look. Nothing here has been seen on the jointed figure yet; the first slice's own pictures of the real figure are the thing the owner approves.

## 1. The problem, in one paragraph

Every person who walks walks the same way. `strideFor` (`src/people/pose.js:65`) turns metres walked into a phase at "twice a step", and a step is 0.8 of the hip height (`STEP`, `:128`; `stepOf`, `:140`), shorter only for older people (the swing is 0.3 rad instead of 0.4, `amplitudeOf` at `:138`). `walking` (`:272`) swings the thigh by that one amplitude, the arms by 0.75 of it, and leans the chest by a fixed -0.05 rad. The pose layer knows seven modes (`POSE_MODES`, `:31`): stand, walk, wave, dismay, kneel, bow, juggle. So a shopkeeper in a hurry, a visitor with all day and a child on the way to the swings move alike, and a standing person only breathes and shifts weight on a 12.6 s sine (`standing`, `:96`). The Fairground's visitors already differ in *speed* (`pace: VISITOR.WALK * (0.85 + rng() * 0.3)`, `src/fairvisitors.js:122`) but not in *how they move*. Today only the Fairground's visitors walk (the one call is `src/fairshowfolk.js:139`); every other place's people stand. So **the waiting variation reaches far more people than any new walk.**

## 2. What this adds, and what it does not

I looked for the two sibling designs, `people-faces-design` and `people-hands-design`, in this checkout and on `origin` (no file, no branch with that name on 2026-12-10), so I could not read them. The boundary below is therefore drawn by **which joints each piece may write**, and the first slice's builder must re-check it against those two documents before starting.

| Piece | Owns | This design touches it? |
|---|---|---|
| faces (design) | eyes, mouth, brows, the face texture, blinks | **No.** The sky glance tips the *head joint*, never the face |
| hands (design) | the `hand` joints, fingers, what a hand holds | **Only to ask for a relaxed hand** in the hands-behind-back gait (the hand joint stays at rest) |
| five people passes | clothes, hair, who stands where, which pose a person holds (stand, wave, juggle) | **No.** They choose *who* and *where*; this chooses *how they walk* and *how a standing person fills the time* |
| **this design** | pelvis roll and yaw, chest lean, thigh/shin step length and lift, shoulder (`upperArm`) swing and elbow (`forearm`) bend, the idle's head tip | **Yes, only these** |

What it adds that none of those do: **a per-person gait**, chosen once from the person's seed, that changes step length, arm swing, lean and rhythm of the same walk; and **one new idle** (a held look at the sky) for standing people. No new part, no new mesh, no new texture.

## 3. The gait set, and the verdict on each

| # | Gait | Who | What you see | Verdict |
|---|---|---|---|---|
| 0 | **plain** (today's) | everyone | exactly today's walk and stand | **Stays, the default.** Must be byte-identical |
| 1 | **brisk** | adults, some children | a longer step, a bigger arm swing with the elbow bent, a small forward lean | **Build (slice 1).** The clearest difference for the least work |
| 2 | **stroll**, hands behind the back | adults | a shorter, easy step, the arms still behind, the head a little up | **Build (slice 1).** Needs the hands design's nod (section 2) |
| 3 | **amble** (older people's stroll) | older people | today's stoop and step, the arms still behind, the lift low and even | **Build (slice 1), folded into stroll.** See the "tired" decision below |
| 4 | **skip** | children | a step-hop: the lead knee lifts, the body rises a hand's breadth, the arms swing loose | **Build (slice 2).** It needs one small seam in grounding (section 4), so it waits for a yes |
| 5 | **sky** (waiting) | standing people of any kind | the usual weight shift, then every 10 to 20 s a slow held look up for about 2.5 s | **Build (slice 1).** Reaches every place's people |
| - | "tired older walk" as its own gait | older | | **Rejected.** See below |
| - | foot tap, checking a watch, shielding the eyes | | | **Not now.** Each needs a hand and a prop (hands design) |

**Why the "tired older walk" is rejected as a separate gait.** Any real tiredness cue (a drag, an uneven step, a hand on the lower back, a deeper stoop) reads as hurt on a short loop, and the owner's rule is that nothing may read as a limp or mock an older person. Today's older walk already has the shorter step and the stoop. The one cue that is safe is **calm**: the arms still behind, a low even lift, both sides identical. That is the amble, and it is the same machinery as the stroll, so it costs nothing extra.

**Friendliness rules that every gait must pass** (and the test plan checks): both legs have the same amplitude over a cycle (no limp); no gait adds stoop; no gait lowers the head below today's; the step is never shorter than 0.8 of today's for that person; nothing hunches, shuffles or drags a foot (the swing's lift is never below 0.5 of today's).

## 4. How each gait is built from the joints that exist

The walk is a planted-foot solver: each foot's ground contact is fixed through its stance and a two-joint solve puts the leg on it (`footAt` `:208`, `legTo` `:237`), and the hips are then lowered until the lowest sole is on y = 0 (`ground`, `:766`). That is why no foot skates, and the gaits keep it: **a gait is a small table of numbers the existing `walking()` reads, not a second solver.** The numbers are:

| Knob | Today | Where it is read |
|---|---|---|
| thigh amplitude `A` | 0.4 (older 0.3, child 0.46) | `amplitudeOf`, `:138` |
| step length | `STEP * hipY`, older x sin 0.3 / sin 0.4 | `stepOf`, `:140` |
| swing lift | `LIFT` 0.08 leg lengths | `footAt`, `:208-232` |
| hip yaw / roll | 0.08 / 0.025 rad | `HIP_YAW`, `HIP_ROLL`, `:135-136` |
| chest lean | -0.05 rad | `walking`, `:299` |
| arm swing | 0.75 A at the shoulder; elbow 0.22 + 0.32 x forward part | `walking`, `:308-310` |

**New file `src/people/gaits.js`** holds a frozen table (one row per gait: `{ ampK, stepK, liftK, yawK, rollK, lean, armK, elbow, armsBack, headTip }`) and the chooser (section 5). `walking()` and `standing()` read the row; with the plain row every product is `x 1` and every sum `+ 0`, so today's numbers come out **bit for bit** (the test plan pins it).

| Gait | The row, in the existing knobs (est.; tuned on the real figure in the slice) |
|---|---|
| plain | all 1 / 0: today |
| brisk | `ampK` 1.18, `stepK` 1.15, `armK` 2.0 (so the swing is 0.6 rad at the shoulder), elbow base 0.75, chest lean -0.12, `yawK` 1.2 |
| stroll | `ampK` 0.8, `stepK` 0.85, `liftK` 0.9, `yawK` 1.3 and `rollK` 1.6 (a rolling, easy hip), arms back: `upperArm` x about -0.3, in a little (z), `forearm` about 0.55, the `hand` joint left at rest, chest lean -0.02, neck up 0.05 |
| amble | the stroll's arms, today's `ampK` and `stepK` for an older person, `liftK` 0.9, **no** extra stoop |
| skip | see below |
| sky | in `standing()`: after the weight shift, `NECK` x and `HEAD` x go back by about 0.5 rad in total (a held look, eased in and out over 0.6 s), the chest lean back 0.06, the weight shift unchanged |

**The skip is the one that needs a seam.** A skip has a moment with both feet off the ground, and `ground()` (`:766`) always brings the hips down until a sole touches. Two ways:

| Way | What | Verdict |
|---|---|---|
| **A. Post-ground lift** | `applyPose` adds a small `st.air` to the pelvis *after* `ground()` (about 0.04 of the hip height, a half sine over each hop, 0 in every other mode); the legs are given the hop's flight phase by the skip row | **Recommended** for slice 2. About 6 lines, only the skip row ever sets it, and the figure's frame stays y = 0 when it is 0 |
| B. No flight: a "bouncy walk" | a long-short rhythm (the phase warped so one step takes 0.6 of the cycle), higher knee lift, a bigger bob from the hip ride, no feet off the ground | Fallback if the owner does not want the seam. Reads as a happy gait, not quite a skip |

Everything else stays inside `walking()` and `standing()`, so **the pose layer's joint set, the bone count (20), the skinned mesh, the near/far geometry and the blend state do not change.**

**Where the code goes (the file-size gate).** `pose.js` is 771 lines and the limit is 800, so the edits there are a few lines each (read the row, scale) and everything else is in `gaits.js` (about 90 lines, est.). If `standing()` grows, the sky idle moves into `gaits.js` as a function `skyGlance(r, t, look)` rather than into `pose.js`.

## 5. How a gait is chosen

**Seeded per person, never rolled.** Like the look (`src/people/look.js:1-3`: "a hash of the spawn position and a salt, never a roll, so two co-walkers see the same person"), a person's gait is a pure function of their look, so a person always moves the same way and two co-walkers agree.

`gaitOf(look, mode)` takes `u = frac(look.seed * 4096)`. `look.seed` is a 32-bit hash in [0, 1), and the idle's phase uses its high bits; `frac(seed * 4096)` is its **low 20 bits**, an independent-looking number, so **no new field on the look and no change to any existing hash or fixture** (a salt in `look.js` would have been 36 draws' worth of risk for nothing). A pair's child already has its own seed (`CHILD_SEED_SALT`, `look.js:27`), so the grown-up and the child draw separately.

| Kind | walk | stand |
|---|---|---|
| adult | plain 40 %, brisk 30 %, stroll 30 % | plain 70 %, sky 30 % |
| older | plain 50 %, amble 50 % | plain 70 %, sky 30 % |
| child | plain 40 %, skip 40 % (slice 2; plain until then), brisk 20 % | plain 60 %, sky 40 % |

The cut points are numbers in the table, so tuning them never touches code. The sky idle's timing uses the same seed (a period of 10 to 20 s from `look.seed`, so a crowd never looks up together).

**Optional, slice 3: lean on the pace the simulation already has.** At the Fairground, `v.pace` is already seeded (`fairvisitors.js:122`). A person in the top fifth of pace would take brisk and one in the bottom third stroll, so the speed and the arms agree, with no new random draw. It needs `fairshowfolk.js` to pass `spec.pace`; it is left out of slice 1 because it touches a second area's file and a hurrying gait on a slow walker is the main way this could look wrong.

**Interactions.**
- *Looking at the cat.* The gaze adds its turns after `applyPose` (`gaze.js`), and a person who is looking at her (`looks` in `fairshowfolk.js`) must not also look at the sky: the caller passes `spec.calm = false` and `sky` is skipped (eased out over 0.6 s), so the head is never fighting two things.
- *Hello.* Wave, kneel and bow replace the gait as they do today (the walk's stride is stopped for `STRIDE_STOP` first, `fairshowfolk.js:29`); coming out of a hello the person resumes *their own* gait.
- *Changing gait.* A person never changes gait mid-walk, so no new blend is needed; the existing mode blend (`st.w`) covers walk to stand.

## 6. Reduced motion

`spec.reducedMotion` already exists and is passed by every caller (`src/people/index.js:44-48`). Under it `gaitOf` returns **plain** for both walk and stand: today's walk (it keeps its stride, as now) and today's stand with no sky glance and no extra sway. So a reduced-motion player sees exactly what they see today, and the test plan pins it byte for byte.

## 7. Cost (est. unless marked)

| | Today | With the gaits | Measured? |
|---|---|---|---|
| Draws per person | 1 skinned mesh (3 per spot with shadows, `lifelike-people-design.md:121-124`) | **same** | by construction: no mesh, material or part is added |
| `PERSON_REAL_DRAWS` (`figure.js:19`) | 36 | **36** | by construction: nothing here makes a uuid'd object; the pinned draw count (`people.contract.test.js:42`) stays |
| Triangles | 428-484 per person | **same** | by construction |
| Bones / joints | 20 | **20** | by construction |
| Per-frame CPU | one `walking()` or `standing()` solve | the same solve plus one table lookup (est. under 1 % of a person's pose cost) | not measured |
| Allocation per frame | 0 | **0**: the row is a frozen constant, scratch stays at module level | pinned by the existing Vector3/Matrix4 counting test |
| Start-up size | `src/people` is lazy; `src/critterpeople.js` imports only three | **0 kB** (est.) | `npm run headroom` in the slice |
| Lazy chunk | | about +1.5 kB (est.) for `gaits.js` | the build |
| `pose.js` lines | 771 (gate 800) | about +20 (est.); the rest in `gaits.js` | `npm run filesize` |
| Save, network, storage | | **none** (gait is derived from `look.seed`, never stored) | |

## 8. The first slice (one builder)

**Slice 1: the table, plain/brisk/stroll/amble, and the sky glance.** Not the skip.

1. `src/people/gaits.js`: the frozen table, `gaitOf(look, mode, reducedMotion)`. A row for plain that equals today.
2. `walking()` and `standing()` read the row (`ampK`, `stepK` through `stepOf`/`amplitudeOf`, `armK`, the arm-back overrides, the lean; the sky in `standing()`).
3. `PoseSpec` gains an optional `gait?` (an explicit gait name, for the picture sheet and the tests) and `calm?` (default true) in `src/types/people.d.ts:71`. With neither given, `gaitOf` chooses.
4. `fairshowfolk.js`: pass `calm: !looks` (one line).
5. Pictures from the real figure on `verify-people.html`: today and each gait as a six-frame strip, an adult and a child, plus the Fairground midway at the walk's normal camera. **No merge until the owner has seen them** (this is a look change).

Not in slice 1: the skip's `st.air` seam, the pace tie-in, any prop.

**Slice 2 (after a yes):** the skip, with way A. **Slice 3 (optional):** the pace tie-in. Slice 1 is worth shipping alone: the sky glance reaches every place's standing people.

## 9. Pictures (mock-ups; throwaway, gitignored)

Rendered with `scripts/record-page.mjs` from `tools/verify/people-walk/*.html` (generated by `gen.mjs` beside them; the folder is **not committed**). Each is a side view of six equal frames of one cycle.

| File | What to judge |
|---|---|
| `tools/verify/people-walk/out/pw-1-brisk.png` | today vs brisk, an adult and a child: does it read as hurrying, friendly, not running? |
| `tools/verify/people-walk/out/pw-2-stroll.png` | today vs stroll (adult) and today vs amble (older): relaxed, not stiff; nothing that reads as hurt |
| `tools/verify/people-walk/out/pw-3-skip.png` | today vs the child's skip: joyful and even on both sides? (The hop's height is exaggerated in a side view: the hop is about 4 % of hip height in the build.) |
| `tools/verify/people-walk/out/pw-4-wait.png` | today's stand vs the held look at the sky, an adult and a child: calm, not a twitch? |
| `tools/verify/people-walk/out/pw-5-lineup.png` | the same four people (adult, adult, child, older) in one frame, today vs the mix: four moods instead of four copies? |

What the mock-ups cannot show: pelvis roll and chest counter-turn (they are side-on), the real clothes, the real hands, the camera angle of the game, and the hands-behind-back pose against the real hip and the clothing (the hand must not sink into the body or the skirt: the real figure is the test).

## 10. Test plan (new rows in `test/people.contract.test.js`, no new test file)

A new `describe('people contract: gaits')` beside the existing three (`:41`, `:136`, `:242`):

| Row | Checks |
|---|---|
| plain is today | `pose()` with the plain row writes `target.rot` and `target.pelvis` **identical** (`toEqual`, no tolerance) to values recorded from `main` for walk and stand at fixed `walked` / `t` values, for an adult, an older person and a child |
| choice is seeded | the same look gives the same gait on every call; no `Math.random` is called (spy), no new look field (`Object.keys(look)` unchanged) |
| the mix | over 2,000 seeds per kind, the share of each gait is within 3 points of the table; an older person never gets skip or brisk, a child never gets stroll or amble |
| reduced motion | with `reducedMotion: true`, every seed gets the plain walk and the plain stand: `target` equals the plain row's, and the sky is never on |
| no skating | for each gait and kind, the planted heel's world position is constant over its stance (the test `people.pose.test.js` already uses for the walk) |
| grounded | after `applyPose`, the lowest sole point is within 1 mm of y = 0 in every frame of a cycle (not the skip, slice 2: its row asserts exactly `st.air`) |
| even legs, no limp | over one cycle the left and right thigh amplitudes and knee peaks agree within 1e-6 |
| friendly floors | step >= 0.8 of today's for that person, swing lift >= 0.5 of today's, chest lean never more forward than today's older stoop, neck/head never lower than today's |
| hands behind | the hand joints are at rest, and the wrist point stays outside the pelvis's capsule by its radius (computed from `bodyDims`) at every frame |
| the sky yields | with `calm: false` the sky offset is 0 after 0.6 s of frames; with gaze engaged the head turn is not the sum of both |
| budgets | `PERSON_REAL_DRAWS` is 36; the figure's bone count is 20; per-frame allocation is 0 (the existing counting helper) |
| no save | no storage key is read or written (nothing imports a save module from `gaits.js`: a source-text row using `readSource`) |

Also: `npm run filesize` (pose.js), `npm run typecheck` and `typecheck:nia` (the new file typed in place), `npm run headroom` (start-up unchanged within 0.5 kB), the frozen flat-trace fixtures untouched (this touches no world code).

## 11. Verdict

**Build it, in the order above, small.** Three of the five candidates (brisk, stroll/amble, the sky glance) earn their place on the existing joints for **zero draws, zero triangles and zero start-up**; the child's skip earns its place but needs one small grounding seam and a yes; the "tired older walk" does not earn a place as its own gait because every real cue for tiredness risks reading as hurt (the calm amble gives older people a different walk without that risk). The honest limits: it is a modest change in a game whose walking people are, today, only at the Fairground, and **I have not seen any of it on the real figure**; the mock-ups are 2-D. The standing-people sky glance is the part with the widest reach.

## OWNER READ REQUIRED BEFORE ANY BUILD

1. **The mix and the shares in section 5** (a third of adults brisk, a third strolling, half of older people ambling, 30 % of standing people glancing at the sky now and then). Too many, too few, or a gait you do not want (for example hands behind the back on a child, which the table excludes)?
2. **The older amble.** Is "arms still behind, calm even step, no extra stoop" something you are happy to see on an older neighbour, and is it clearly not mocking? (If any doubt, drop it and keep today's older walk: nothing else in this design depends on it.)
3. **The skip's seam** (section 4, way A: a post-grounding lift, about 6 lines in `applyPose`) or the no-flight fallback (way B), or no skip.
4. **The hands design.** I could not find `people-hands-design` or `people-faces-design` in the repository to check the boundary in section 2. Please confirm the hands-behind-back gait may leave the hand joint at rest, or say what the hands design needs instead.
5. **The look.** These pictures are 2-D side views with a hand-made leg. Approving the idea is not approving the look: the slice's pictures from the real figure will come back to you before anything merges.
6. **Pace tie-in (slice 3):** yes, no, or later.
