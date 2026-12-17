# The people pass: one build plan for six designs (2026-12-10)

Design only. No change under `src/` or `test/`, and the six specs are not edited. Where this plan and a spec disagree, build to this
plan, except for the points in section 7, which are the owner's.

**The six**, each `docs/superpowers/specs/2026-12-10-people-<name>-design.md` on `origin/people-<name>-design`, none merged to `main`:
hands (PR #988), walk (#952), faces (#989), hair (#992), clothes (#994), seated (#975). This builds on the two-design review (PR #978,
`docs/reviews/2026-12-10-people-designs-set-review.md`) and does not repeat it.

Code claims below were checked on `origin/main` (`204877834`) unless marked **(unchecked)**. Nothing visual was rendered.

## 1. The short answer

- **Build one seam first** (slice 0, no look change): split `pose.js` and `personParts`, and fix the order in which things write a pose.
- **The Market cannot take all the first slices.** It has 258 triangles spare; apple, aprons and Market hair ask for about 402.
  Give the Market the apple and the aprons (212) and put the first curls and braid on villagers elsewhere.
- **One thing in the hand, one field**: use `carry` from the open Fairground pass (#547), not a second `held`.
- **No design changes the draw budgets**: 0 new draw calls and `PERSON_REAL_DRAWS` stays 36 (`src/people/figure.js:19`).

## 2. Shared seams

| Seam | Written by | Rule for builders |
|---|---|---|
| `src/people/pose.js` (771 of 800 lines; `POSE_MODES` :31, `standing` :96, `walking` :272, `pose` :317) | walk (+about 20), hands (arm poses), seated (a mode), faces slice 3 (head roll) | Slice 0 splits it. Hands and seated get their own modules |
| Write order on a person: `pose()`, `applyPose()` (:566, then `ground` :766), `stepGaze()`, `stepScratch()` | all but hair and clothes | Layer order in section 3 |
| `ground()` always brings the lowest sole or knee to y = 0 | walk's skip (an air lift), seated (a seat height) | One "support" rule in `applyPose`: feet (default), or a set hip height, plus a lift. Built once, by whichever of the two lands first (seated) |
| Arm joints `upperArm*`, `forearm*`, `hand*` | hands, walk, seated, `dismayed`/`waving` (:414), `marketrhythm.js:268` (left arm: wave and bun), `marketfolk.js:130` (fiddler), #547's `fairwatch.js` | Section 3 |
| `chest`, `neck`, `head` | walk (sky), seated (leans), faces slice 3, `gaze.js` (adds its turn after `applyPose`) | The gaze stays last. Nothing else reads the cat |
| Eye and mouth joint **scale** | faces, `gaze.js`; `marketrhythm.js` for the Market keepers | `stepGaze` stays the one owner off the Market (faces §4) |
| `JOINTS` (`parts.js:17`, 20 bones) | faces slice 2 adds `browL`, `browR` at the end | Walk's "bone count is 20" row must compare with `JOINTS.length`. Faces slice 2 updates `people.parts.test.js:33` and `people.contract.test.js:71,77` |
| `personParts` (`parts.js:233-501`, 269 lines; the `fnlength` limit is 300) | hair, clothes, hands, faces (brows), #547 (+6) | Slice 0 moves head, hair and hats out. Without that, the second of these fails the gate |
| Geometry bound to more than one joint (only `tag: 'flare'` is allowed, `people.parts.test.js`, "one joint per vertex") | hair's braid and headscarf tail (head + chest), clothes' apron (chest, pelvis, thighs) | One tag, `drape`, and one test branch (weights add to 1, listed joints). The first of hair or clothes adds it. The clothes spec does not mention this test |
| `personFor` (`look.js:94-102`) copies only the fields it names | `hands` (hands), `wear` (clothes), `carry` (#547) | A new def field needs `PersonDef`, `PersonLook` **and** `personFor`, or it is silently dropped. `sit` stays on the def (it is not a look) |
| `PersonDef`, `PoseSpec`, `GazeOpts` (`src/types/people.d.ts`) | all but hair | `PoseSpec` gets `gait`, `calm`, `gesture`; `GazeOpts` gets `face`. Text conflicts only |
| `TRADE_DRESS` (`src/marketkeeper.js:79`) | hands (a new `fruit` row: there is none today), hair (`milk`, `butcher`), clothes (`baker`, `cheese`, `butcher`) | One key added per slice; merge in slice order |
| Pose callers: `critterpeople.js:74` (start-up), `fairshowfolk.js:35`, `jobs/actors.js:164`, `marketkeeper.js:99` | walk, faces, seated | Each new spec field is decided per caller (section 4) |
| `test/people.contract.test.js` | all six | Rows only; no new test file |

### Budgets

| | Near triangles a person | Market (spare 258) | Draw calls | Bones | Start-up |
|---|---|---|---|---|---|
| hands | 0; apple about +20 | +20 | 0 | 0 | 0 |
| walk | 0 | 0 | 0 | 0 | 0 |
| faces | 0 | 0 | 0 | slice 2: +2 | slice 1 under 0.1 kB (`critterpeople.js`) |
| hair | curls +78, braid about +112, headscarf about -22 (net) | +190 (slice 1), -22 (slice 2) | 0 | 0 | 0 |
| clothes | apron +64; waistcoat +80; hat +126; wellies +64 | +192 (three aprons) | 0 | 0 | 0 |
| seated | 0 (more people where a row is **added**) | 0 | 0 for the figure | 0 | the `sit` hand-off in `critters.js`/`critterpeople.js` is start-up code **(size unchecked)** |

Measured here: the Market square's people are **23,382** of **23,640** (`test/marketlive.test.js:414`). Keepers are 2,150 to 2,462 near,
under the 2,800 ceiling; the fruit keeper, in a coat, is the heaviest. The other triangle figures are the specs' estimates **(unchecked)**.

## 3. One rule for who writes what (built in slice 0, used by every slice)

1. **Base**, one only: stand, walk, kneel, bow, juggle, or sit. Kneel and bow replace everything below (as today).
2. **Gait**: changes walking only. **Idle** (sky glance): `mode === 'stand'` only.
3. **Gesture** (hands, `fairwatch`): static or eased arm angles on top of the base.
4. **Event arm** (wave, dismay; later talk or work): wins over a gesture while it runs; the gesture returns after.
5. `applyPose`: blend, then ground or support.
6. `stepGaze` (head, eyes, mouth, face), then `stepScratch`.

Today wave and dismay already run "on top of `standing()`" (`pose.js:342-346`). Making that "on top of the base" is what lets a seated
person wave without standing up.

## 4. Clashes, pair by pair

| # | Pair | Where | What happens with both on | Recommended answer |
|---|---|---|---|---|
| 1 | hands × clothes × hair | hands §4; hair §3; clothes §4 | Market first slices need about 20 + 192 + 190 = 402 of 258 | Apple + three aprons = 212 (46 left). Market curls and braid wait. Do not raise the pin (section 7) |
| 2 | hands × #547 | hands §7 (`held`) against `carry` and `src/people/carry.js` on `origin/people-fair-visitors` | Two fields and two builders for a thing in the right hand | Use `carry`, add kind `apple`. If #547 is dropped, move its `carry.js` seam over under the same names. #547 merges with `main` cleanly today |
| 3 | hands × #547 | hands §6 (point at the wheel); `fairwatch.js` (#547) | #547 already shades the eyes and points at the rides | Drop hands slice 3. Its `point` hand shape can later be set on those visitors |
| 4 | walk × the Market and juggler | walk §3, §4; `marketkeeper.js:99-111` | A keeper is posed once at `t: 0`. If their seed's glance is on at 0, they stare at the sky for good and `headY` (the bubble) is wrong. The juggler also runs through `standing()` | Idle only for `mode === 'stand'`; `personKeeper` passes `calm: false` |
| 5 | walk × gaze | walk §5 against §8 step 4 | Only `fairshowfolk.js` is told to pass `calm`. Villagers and job actors who look at the cat would also look at the sky | All three live callers pass `calm: false` while there is a gaze target |
| 6 | walk × jobs | walk §1 says only Fairground visitors walk; `jobs/actors.js:188` walks job people too | Job walks would pick up gaits unannounced | Job actors pass `gait: 'plain'` in slice 1 |
| 7 | walk × clothes | clothes §7 says every first wearer stands; the Market job's cheese seller trots home (`jobs/places/marketacts.js`) | An apron on a walking person, with a longer step, can show legs through it | Clothes slice 1 includes the stride row for the apron; wearers stay `plain` |
| 8 | walk × hands, #547 | walk §3 (hands behind the back) | A visitor holding a balloon would carry it behind their back | A person with `carry` or a gesture never takes stroll or amble |
| 9 | walk × hands | hands §6 (shade the eyes) | The sky glance tips the head away from the hand | A person with a gesture gets `calm: false` |
| 10 | hands × clothes | hands §6 (hip: cheese, plants, butcher); clothes §6 (aprons: cheese, butcher) | A hip hand sits at the apron's waist tie | One builder checks both in pictures; the later slice owns the fix. Contract row: the left hand is outside the apron |
| 11 | hands × Market life | `marketrhythm.js:268,375-385` | The left arm waves and eats; it saves the rest pose and restores it, so a hip hand comes back | Keep the hip on the left (the right holds the broom). Picture the wave from the hip **(unchecked)** |
| 12 | hair × clothes | hair §5 (headscarf as a hat kind); clothes §3 (sou'wester) | A headscarf with a braid, or a brim long at the back over a braid | A headscarf draws no hair at all. No braid under a sou'wester |
| 13 | hair × clothes | hair §4-5 (braid outside the top's back); clothes §3 (apron straps and tie) | The braid can sink into straps | Not the same person in slice 1. Test the braid against `wear` when one has both |
| 14 | hair × faces | faces §3 (brows rise 16 mm) | A fringe, curls or headscarf can hide the raised brow **(unchecked)** | Faces slice 2 adds a row: raised brows below every hair and hat front line |
| 15 | seated × grounding | seated, "Joints" and "Tests" (a child's feet hang) | `ground()` pulls the child to the floor; cross-legged would rest on feet or knees, not the seat | The support rule (section 2). Without it the spec cannot be built |
| 16 | seated × faces, villagers | `critterpeople.js:74` picks one mode | A sitter who waves or says "oh!" would stand up | Wave and dismay layer on the sit (section 3). Face triggers then work seated |
| 17 | seated × walk | walk §4 (skip's `st.air`) | Two after-grounding offsets | The same support rule; walk's skip uses its lift |
| 18 | seated × clothes | seated "does not show" (skirts and coats over a seat); clothes §3 | Aprons and skirts through the thighs or the seat | No `wear` on a sitter until a seated pose row covers it |
| 19 | seated × hands | seated "first places" (Market stools); hands §8 | A stool replaces the hip pose and moves `headY` and the broom grip | Stools for keepers are seated slice 2, after hands; measure `headY` and grip from the pose used. The apple seller stays standing |
| 20 | seated × code | seated "Gaze" says to cap a body turn from 0.6 to 0.3 rad | There is no such limit in `gaze.js` (`HEAD_IN: 0.6` is seconds; the turn is shared chest, neck, head up to `LOOK_MAX` 75°) | Leave the gaze alone in seated slice 1. Slice 3 designs a cap if pictures need one |
| 21 | seated × job actors | `jobs/actors.js` `sit()` means **kneel** | One word, two poses | The pose mode may be `'sit'`; do not rewire `act('sit')` |
| 22 | faces × walk | walk's sky glance | A glad face on a head tipped to the sky | Cannot happen with clash 5's rule |

Pairs with nothing to settle: faces with hands or clothes, walk with hair, seated with hair.

## 5. Build order

One job per slice. **No slice needs a `?switch`**: these are look changes like #509 and #485, held until the owner has seen the pictures,
and undone by reverting the merge. Add one only if the owner wants to try a slice on a device first (then it needs its
`features/editions.json` line). Every slice also runs `fnlength`, `filesize`, `headroom` and the flat traces; **if a flat-trace fixture
would change, stop and report**. Module names marked * are new.

**Before slice 1:** merge #547, or decide it will not merge. It edits `look.js`, `parts.js`, `fairshowfolk.js` and the types.

| Slice | What | Files | Flag | Test |
|---|---|---|---|---|
| **0. Seams** | Pure moves: walk solver and grounding out of `pose.js`; head, hair and hats out of `personParts`; wave and dismay as a layer on the base | `src/people/pose.js`, `stride.js`*, `grounding.js`*, `parts.js`, `headparts.js`* | none | Existing people tests unedited; one row pinning pose targets and vertex positions equal to today's. `pose.js` keeps its exports |
| 1. Walk | plain, brisk, stroll, amble; sky glance | `gaits.js`*, `stride.js`, `pose.js`, `fairshowfolk.js`, `critterpeople.js`, `jobs/actors.js`, `marketkeeper.js`, types | none | walk §10 rows, plus clashes 4-6 and 8 |
| 2. Hands | apple, hip keepers, `hold` | `gestures.js`*, `carry.js`, `parts.js`, `look.js`, `marketkeeper.js`, types | none | hands §9; hand outside the footprint check; pin at most 23,402 |
| 3. Clothes | apron (Market); coat, sou'wester, wellies (Docks) | `wear.js`*, `look.js`, `parts.js`, `headparts.js`, `marketkeeper.js`, `jobs/places/docks.js`, `marketacts.js`, types | none | clothes §8, the `drape` branch, clashes 7 and 10; pin at most 23,594 |
| 4. Faces | glad and "oh!" on villagers | `gaze.js`, `critterpeople.js`, types | none | faces §9; `people.gaze.test.js` unedited |
| 5. Hair | curls and braid on the Park `(4, 27)` and Docks `(14, 7)` women (adult spots, no pair), not the Market | `shapes.js`, `headparts.js`, `world/park.js`, `world/docks.js` | none | hair test plan, `drape`; flat traces with `hairStyle` on a spawn row **(effect unchecked)** |
| 6. Seated | support rule, sit, bench, first two sitters | `sitpose.js`*, `grounding.js`, `pose.js`, `critters.js`, `critterpeople.js`, two world rows, types | none | seated "Tests"; clash 16 and 21 |
| 7. Hair 2 | headscarf | `headparts.js`, `marketkeeper.js` or a villager row | none | counts; no hair under it |
| 8. Hands 2 | shade the eyes (Docks `(-10, -8)`, the grown-up of a pair) | `gestures.js`, `world/docks.js` | none | hands §9; scratch and wave still win |
| 9. Clothes 2 | baker, pier fisherman, sellers, teller | `wear.js`, `jobs/places/*`, `world/seasidefolk.js` | none | each outfit under 2,800/600 |
| 10. Seated 2 | stool and ground | `sitpose.js`, place rows, contract tests | none | safety rows |
| 11. Walk 2 | skip (after slice 6) | `gaits.js`, `grounding.js` | none | feet leave the ground only by the lift |
| 12. Faces 2 | brows | `parts.js`, `gaze.js`, tests that pin 20 | none | clash 14 |
| later | faces curious and coo; seated gaze and scratch; walk pace tie-in | | | |

**Side by side:** after slice 0, slices 1 and 4 can run together (merge walk first: both edit `critterpeople.js`). Slices 2, 3 and 5
share `parts.js`/`headparts.js` and the first two share `marketkeeper.js`: run them one after another, or accept hand merges. Slice 6 runs alone.

**Cost in jobs:** 13 numbered slices, plus 3 later ones. Slices 0 to 6 are the pass worth having; stop there if the pictures say so.

## 6. Two more designs outside this set

`people-work-design` (PR #1004: sweep, knead, stack) and `people-talk-design` (#990) also exist. Both fit the layer order in section 3
(work as an event arm on the base; talk as the same). They were only skimmed. Do not build either before slice 0.

## 7. For the owner (not decided here)

1. **The Market's triangle pin.** Keep it, with apple and aprons only (recommended); or trade one apron for the braid and take the
   headscarf's saving (about 238 of 258, estimates, tight); or raise the pin.
2. **Market hair.** Curls and braid first on Park and Docks villagers (recommended), or wait for room in the Market.
3. **The seated people.** The seated spec's first bench rows need a person added or moved: the Neighbourhood bench at `(28, 28)` has no
   villager. Moving one changes who they are (the look comes from the spot). Add, move, or only sit new job people?
4. **#547** (Fairground visitors): merge it first, or drop it?
5. **From the specs, still open:** moving hair (the braid), the headscarf at all, the older amble, the skip, whether faces are worth it
   at their on-screen size, the Docks fishmonger as a man, and every look picture.
