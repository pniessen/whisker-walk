# The people's hands: more life without more draws (design)

Status: DESIGN ONLY, 2026-12-10. No game code, no test and no save change in this pull request. It adds nothing to the world: no new people, and nobody is moved.

**Verdict: build with changes.** Spend the effort on **arms and wrists**, not on finer hands. Add two extra hand shapes (**hold** and **point**) that cost no extra triangles. Add no fingers and no swapping of shapes while the game runs. Start in the Market with two gestures.

Mock-ups (built from the game's own figure code, with the new shapes and poses set by hand in the page): `tools/verify/people-hands/`, gitignored. Section 10 lists them.

## OWNER READ REQUIRED BEFORE ANY BUILD

1. **Look at `options-size.png` first.** At the cat's distance the three hand shapes are very hard to tell apart, while the arm poses are plain. This design therefore keeps today's hand as the everyday hand. If you want a visibly better hand even though it will mostly show close up, say so (option B or C in section 4).
2. **First slice (section 8):** the fruit seller holds up an apple, and two or three Market keepers stand with a hand on the hip. The job brief also suggested "hand cupped to the eyes" in the Market. I moved it out: the keepers stand under awnings with nothing far off to look at, and the Docks and Seaside are where it makes sense.
3. **Two places get nothing.** The Old House has no people, by your earlier decision (`src/world/house.js:21`). No person hands the cat a treat today (treats are taken from the stalls); a "here you are" gesture would be a new interaction, so it is not in this design.
4. The look cannot be tested. Whoever builds it should send you before and after pictures.

## 1. The problem

A person's hand is a flattened egg 18 cm long and 6.6 cm thick, plus, on the near figure only, a 16-triangle stub of a thumb (`src/people/parts.js:371-374`; segments at `:38-39`). It has its own joint at the wrist (`handL`, `handR`, `parts.js:21-33`), but the poses mostly leave the arms hanging (`relaxedArms` in `src/people/pose.js`) apart from walk, wave (`pose.js:414`), dismay (`:428`), juggle, kneel and bow. So the eight stallholders, the fruit and flower sellers and the villagers nearly always stand the same way, and nothing a person does with a hand says anything: nobody holds up what they sell, rests a hand on a hip or points.

Two things the job brief had slightly differently, checked in the code:

- **The near hand already has a thumb.** "Mitten plus one thumb" is today (the lifelike-people design, `2026-11-20-lifelike-people-design.md:238`).
- **`PERSON_REAL_DRAWS = 36` (`src/people/figure.js:19`) is not a draw-call budget.** It is the number of `Math.random` draws a person's build takes, pinned so area builds stay the same. Nothing here may change it, and nothing here needs to. Render draws are one per person (a villager's shadow adds one), and this design keeps that.

## 2. What the camera can see

The game camera is 70 degrees (`src/main.js:139`) and by default 4.5 m behind and 2.2 m above the cat (`src/camzoom.js:32`). On an 800 px high view:

| Distance to the person | Hand height | Hand thickness |
|---|---|---|
| 5 m (near figure) | about 21 px | about 7 px |
| 12 m (the near/far switch, `src/people/index.js` `LOD.NEAR`) | about 9 px | about 3 px |

A thumb is 2 or 3 px at 5 m. Fingers would be under a pixel. An arm is 58 cm: where it is, and where the elbow points, reads at both distances. **So the gesture is the arm, the wrist turn says which way the palm faces, and the hand's shape only matters when it holds something.**

## 3. What this adds over earlier work

| Earlier work | What it did | What it did not do |
|---|---|---|
| Lifelike people design (2026-11-20) | the jointed figure, hand joints, mitten with thumb, wave, kneel, head scratch | more than one hand shape; gestures per place |
| Market keepers pass (`TRADE_DRESS`, `src/marketkeeper.js:78`) | clothes, height, girth per trade | arms: every keeper is posed once, standing |
| Fairground visitors pass | clothes and poses (its brief is not on the machine that wrote this) | the hand itself |
| Seaside folk pass (`src/world/seasidefolk.js`) | shade the eyes (`:211`), hold a book (`:206`), throw and catch (`:213`), written as upper arm and forearm angles | wrist turns and hand shapes |

New here: a choice of hand shape per person, wrist angles as part of a gesture, a held thing inside the person's own mesh, and a short list of gestures by place.

## 4. The options

Triangles for **one person (both hands)**. Today's figures were measured with `personParts` on a 1.75 m adult man (near 2,246 in all, far 430; ceilings 2,800 and 600). Other rows come from the segment tables and are marked (est.). `[6, 4]` is 36 triangles, `[5, 3]` 20, `[4, 3]` 16.

| Option | Near, hands | Far, hands | Extra draws | Joints | Notes |
|---|---|---|---|---|---|
| **A. Today:** mitten `[6,4]` + thumb `[4,3]` | 104 | 32 | 0 | 20 | measured |
| **B. Same parts, thumb splayed further and mitten flatter** | 104 (est.) | 32 | 0 | 20 | a few px better at best; the splayed thumb in the mock-up reaches past the room the head scratch allows for the hand (section 7) |
| **C. Palm + finger pad + thumb** (`[6,4]` twice) | 176 (est.) | 32 | 0 | 20 | +72 a person: **breaks the Market's pin** (below) |
| C small (`[5,3]` twice) | 112 (est.) | 32 | 0 | 20 | +8; little to see at `[5,3]` |
| **D. Build-time shapes** (open, hold, point from the same two parts) | 104 (est.) | 32 | 0 | 20 | **recommended** |
| E. Shapes swapped while running (all hidden in the mesh, or a rebuilt mesh) | 104 more for each extra shape (est.) | 32 or more | 0 | 22+ | or an allocation at every change; not worth it |
| F. Four separate fingers | about 230 (est.) | 32 | 0 | 20 or more | fingers are under a pixel |

**The tight budget is the Market's, not the person's.** `test/marketlive.test.js` holds the ten stallholders, all near, with their brooms, to 23,640 triangles. Measured today: **23,382, so 258 are spare**, about 25 a keeper. Option C needs 720. The Market story's 75,000 test assumes the same figure (`test/placestorymarket.walk.test.js:374-376`). Do not raise either.

A held thing:

| How | Near | Far | Extra draws |
|---|---|---|---|
| **A part of the person's own mesh, bound to `handR`** (recommended) | +20 for an apple (est.) | +16 or less (est.) | 0 |
| A separate mesh parented to the hand bone (as the broom is) | the same | the same | +1 each, or +3 like the broom |

## 5. The recommended hand set

Three shapes, chosen when the person is built (a `hands` field on the person's def, left and right; none given means `open` and `open`). They are the same two ellipsoids with different sizes and places, so the triangle count never changes. The far figure is the same for all three.

| Shape | What it is | Used for |
|---|---|---|
| `open` | **exactly today's hand** | everything by default: hanging, wave, hand on hip, shading the eyes, the held-out hand of a kneel ("flat" is this shape with the wrist turned) |
| `hold` | a shorter, rounder palm with the thumb across the front | a held fruit, cup or book |
| `point` | the `hold` palm with the thumb part laid out as a forefinger | pointing (the missing thumb does not show) |

Keeping `open` identical means nobody changes unless a place asks, and the head scratch is untouched.

## 6. Gestures, by place

A gesture is: upper arm, forearm and wrist angles, a shape, and sometimes a held thing. "Static" means posed once, so it costs nothing per frame and is unchanged under reduced motion.

| Place | Gesture | Who | Cost and fit | Earns its place? |
|---|---|---|---|---|
| Market | **hold up a fruit** | the fruit seller (serve stall, no broom) | static, `hold`, apple part | **Yes, first slice.** It says what the stall is |
| Market | **hand on hip** | two or three keepers, left hand (the right keeps the broom grip) | static, `open` | **Yes, first slice.** The cheapest way to make a row of keepers differ |
| Market | shade the eyes | none | nothing to look at under an awning | No |
| Fairground | **point** at the wheel or the juggler | a visitor who has stopped to watch | a new live pose; `point` | Later (slice 3). A hello (wave, kneel) must still win |
| Seaside | hand shape under the book | the reader | existing pose, `hold` | Later, small. Shading and throwing already read through the arm |
| Docks | **shade the eyes** looking over the water | the villager at (-10, -8) (`src/world/docks.js:470`), standing as now | static arm, `open` | Later (slice 2). Check the head scratch and wave still take over |
| Old House | none | there are no people | | No |
| Park, Neighbourhood, villagers elsewhere | none beyond today's wave | | the scratch uses their right hand | No |

Pointing sideways reads; pointing at the camera foreshortens to a blob (the first try at `gesture-point.png` did). The builder should point across the view.

## 7. How it attaches, and the traps

- **A held thing** is one more part in `personParts` (`src/people/parts.js`), painted and bound whole to `handR` like the hand itself, from a `held` field on the def. It then follows every pose for free. `src/people/reach.js` and `src/people/gaze.js` need no part in it: `reach.js` moves the right arm for the head scratch, `gaze.js` turns chest, neck and head. Neither carries things.
- **The head scratch** (`reach.js`) treats the hand as a fixed envelope (`rHand`, the palm point, a tip 1.92 half-lengths from the wrist), and `test/people.reach.test.js` keeps that envelope clear of the cat's ears. `hold` is thicker than that and `point` longer. **So `hold`, `point` and held things go only on people the scratch never reaches** (stallholders, folk, visitors watching), never on critter villagers. If that ever changes, `reach.js` must learn the shape first; the test is not to be loosened.
- **The gaze** turns the head up to 75 degrees but not the arms, so a hand at the brow would be left behind. A shade-the-eyes person gets no gaze, or a small turn only (the Seaside one turns 0.3 rad).
- **Heights measured from the posed figure.** The keeper's `headY` is the top of the whole posed group (`src/marketkeeper.js`), so a raised hand above the head would lift the speech bubble. Neither first-slice gesture goes that high; keep it so.
- **The footprint.** An elbow out on the hip reaches about 0.42 m from the person's middle (est.). Stalls are 2.2 m wide or more. Check by test.
- **The broom** is measured from the right hand at the standing pose. The first slice poses the broom keepers' left arm only.
- **Lazy loading:** all of this is in the people and Market chunks. Start-up should not move.

## 8. The first slice (one builder)

1. `hands` on the person def with `open` (today's) and `hold`; `held: 'apple'`. Types in `src/types/people.d.ts`.
2. Two static arm poses, hip (left) and hold-up (right), as small tables beside `TRADE_DRESS` or in a new small module in the people folder (`pose.js` is long; check `filesize` and `fnlength`).
3. `TRADE_DRESS` rows: `fruit` holds the apple; two or three of the broom keepers (suggested: cheese, plants, butcher) rest the left hand on the hip.
4. Pictures before and after, at 1280x800 and 390x844.

Not in it: `point`, any live gesture, any other place, option B's thumb.

## 9. Test plan

New rows in the existing contract files; **no new test file**.

`test/people.contract.test.js`:

- no `hands` and `['open','open']` build the same geometry, near and far, as today (positions equal);
- every shape gives the same near triangle count, within 2,800; the far geometry is identical whatever the shape;
- a held thing is inside the one mesh (one mesh a person), bound whole to `handR`, within both ceilings;
- `hands` and `held` take no extra `Math.random` draws: `PERSON_REAL_DRAWS` stays 36;
- a villager built the ordinary way has `open` hands and holds nothing.

`test/market.contract.test.js`:

- the fruit keeper holds the apple, above the counter and inside the stall's footprint;
- each hip keeper's left hand is by the hip (within a set distance of `hipR` at waist height), inside the footprint, and the right arm's broom grip is where it was;
- the keepers' `headY` is unchanged.

Existing, unchanged: the Market people pin (23,640), the Market story's 75,000, `test/people.parts.test.js` (far drops the thumb) and `test/people.reach.test.js`.

## 10. The pictures

All in `tools/verify/people-hands/` (not committed). The people are the game's real geometry; the new shapes and arm angles are set by hand in `hands.html`, so a build will not match them to the pixel. The ground, light and sky are plain stand-ins.

| File | What to judge |
|---|---|
| `options-close.png` | A, B and C close up. Which looks like a hand? (Closer than the game ever gets.) |
| `options-size.png` | The same three at true game size, with the pixels blown up and a 12 m view. Can you tell them apart? |
| `gesture-hip.png` | Hand on hip against today. Does it read as a different person standing? |
| `gesture-fruit.png` | The apple held up. Is it clear what they are doing? |
| `gesture-eyes.png` | Shading the eyes. |
| `gesture-point.png` | Pointing. |

To make them again: `node tools/verify/people-hands/shots.mjs` (the files are local to the machine that wrote this).
