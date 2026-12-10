# Review: the people designs read as one set (2026-12-10)

Scope: the five people-pass designs (hands, faces, hair, clothes, walk), read together before any is built. No change under `src/` or `test/`.

## What I could read, and what I could not

Checked on `origin` on 2026-12-10 (`git ls-remote --heads origin`, `docs/superpowers/specs/`): **only two of the five are readable**.

| Design | Readable? | Where |
|---|---|---|
| hands | yes | `origin/people-hands-design`, `docs/superpowers/specs/2026-12-10-people-hands-design.md` |
| walk | yes | `origin/people-walk-design`, `docs/superpowers/specs/2026-12-10-people-walk-design.md` |
| faces | **no** (no branch, no spec) | only the job brief `people-faces-design.md` |
| hair | **no** | only the job brief `people-hair-design.md` |
| clothes | **no** | only the job brief `people-clothes-design.md` |
| seated (`people-seated-design`) | **no** | only the job brief |

The job said to write the note for what is readable when fewer than four are, and not to invent the rest. So sections 1 to 4 are a real two-design review. Section 5 lists only what the three **briefs** say they will touch (their stated seams, not designs), so the next review can be targeted. **This review must be re-run when faces, hair and clothes land**; the table, the build order and the budget sum below are provisional until then.

## 1. The designs in one table

| | Hands | Walk | Faces (brief only) | Hair (brief only) | Clothes (brief only) |
|---|---|---|---|---|---|
| Part / joint written | arm angles at `upperArm*`/`forearm*`/`hand*` (static gestures); a `hands` shape (`open`, `hold`, `point`) and a `held` part bound to `handR` | `pelvis` roll/yaw, `chest` lean, `thigh`/`shin`, `upperArm*`/`forearm*`, `neck`/`head` x (sky glance); hand joints left at rest | brow, `mouth` (`parts.js:218`), eyes (`eyeL/R`) | hair shell (`parts.js:457`), maybe a hair swing via pose | torso/limb shapes, new pieces (apron, scarf, oilskin) |
| Per-frame cost | 0 (poses are static) | one table lookup in `walking()`/`standing()`; 0 allocation | not known | "may swing": would add per-frame work | not known |
| Triangles per person | 0 for shapes; +20 near / +16 far for an apple (est.) | 0 | not known | not known | not known |
| Extra draws | 0 | 0 | not known | not known | not known |
| `PERSON_REAL_DRAWS` (36) | unchanged | unchanged | not known | not known | not known |
| Start-up kB | 0 (people chunk is lazy) | 0; about +1.5 kB lazy for new `gaits.js` (est.) | not known | not known | not known |
| Files touched | `parts.js`, `marketkeeper.js` (`TRADE_DRESS`), `pose.js` (or a new small module), `types/people.d.ts` | `gaits.js` (new), `pose.js` (+~20 lines), `types/people.d.ts:71`, `fairshowfolk.js` | `parts.js`, `gaze.js`, `reach.js` | `shapes.js:220-233`, `parts.js`, `look.js:70-84` | `look.js`, `parts.js`, `shapes.js` |
| First slice | Market: fruit seller holds an apple, 2-3 keepers hand on hip | gaits table, plain/brisk/stroll/amble, sky glance | brief suggests brow lift near the cat, Market only | not known | brief suggests apron + oilskin, Market and Docks |

## 2. Clashes found (hands vs walk; both named)

1. **Both want the same lines in `pose.js`.** `pose.js` is 771 lines against the 800 gate (29 spare). Walk budgets about +20 lines there; hands' step 2 says to add two static arm poses "beside `TRADE_DRESS` or in a new small module (`pose.js` is long)". If the hands builder puts them in `pose.js`, whichever PR lands second fails `npm run filesize`. *Fix: hands' poses go in their own module (J1).*
2. **Both write the arms of a standing person, with no stated order.** Hands sets a static hip/hold-up arm on a keeper who stands; walk's `standing()` changes `chest` lean and `neck`/`head` x for the sky glance, and its stroll/amble overrides `upperArm`/`forearm` while walking. They do not clash on a joint today (hands = arms while standing, walk = arms while walking, head/chest while standing), but neither document says who wins if a hands-gesture person is also given a gait or the sky idle. Walk admits it never read the hands design (its section 2 and owner question 4). *Fix: one written rule (J2).*
3. **The sky glance moves the head under a person whose `headY` is measured at rest.** `personKeeper` returns `headY` "as posed" (`src/marketkeeper.js:32`), and the hands design says nothing may lift the speech bubble. A head tipped back 0.5 rad moves the head top by a few centimetres. Small, but unchecked in either design (checked in J2).
4. **Hold/point hands next to the head scratch.** Hands rules that `hold`, `point` and held things go only on people the scratch never reaches. The scratch is for a kneeling person (`src/people/reach.js:1`), so walk's standing sky glance does not meet it. The two guard rails (hands: `test/people.reach.test.js`; walk: gaze runs after `applyPose`) are independent and compatible. Recorded so a builder does not re-argue it.
5. **Triangle numbers do not agree.** Hands measured one adult man at **2,246 near, 430 far** (ceilings 2,800/600). Walk writes "Triangles 428-484 per person", which is the far figure presented as the whole. A builder reading walk's table would think there is far more room than there is (J3).
6. **Both need owner pictures from the same page.** Both slices want real-figure before/after pictures (`verify-people.html`). Do not send one mixed sheet: the owner cannot tell which change he is approving (J6).

No two designs claim the same joint **name**: neither adds a joint (the figure stays at 20 bones, `JOINTS` at `src/people/parts.js:17`). Hands adds a part (the held thing), walk adds none.

## 3. Shared seams

| Seam | Used by | Risk |
|---|---|---|
| `src/people/pose.js` (771 / 800 lines) | hands (maybe), walk (+20) | the filesize gate; one file, two builders |
| `src/types/people.d.ts` (`PoseSpec` at :71; person def) | hands (`hands`, `held`), walk (`gait`, `calm`) | trivial text conflict |
| `test/people.contract.test.js` | both add rows | text conflicts only |
| `TRADE_DRESS` (`src/marketkeeper.js:79`) | hands (rows), clothes brief (outfits) | merge conflicts when both add keys |
| `PERSON_REAL_DRAWS = 36` (`src/people/figure.js:19`) | all | any design that makes a uuid'd object or a `Math.random` draw changes the pin and every area build |
| `fairshowfolk.js` | walk (`calm: !looks`), later pace tie-in | Fairground only, one line |

## 4. Cost, against the budgets

- **Market (the tight one).** `test/marketlive.test.js:414` holds the ten stallholders to 23,640 triangles; measured today 23,382, so **258 spare (about 25 a keeper)**. Hands: 0 for shapes, about +20 for one apple. Walk: 0. Together about 238 spare. **Faces, hair and clothes will all want the same 258**; hair (`[12, 8]` near segments) and clothes (apron, scarf) are the likely spenders, and the clothes brief aims at the Market first, where the room is smallest. Nobody has summed them. This is the open risk.
- **Fairground.** Twelve people share the 75,000 test (`test/placestorymarket.walk.test.js:374-376`). Walk changes no triangles, so it is safe there.
- **Start-up.** Both designs are lazy (the people chunk); walk's `gaits.js` is about 1.5 kB lazy. Neither moves start-up (the 720 kB ceiling and the 0.5 kB rule stay). No area row in `docs/beauty-backlog.md` is raised by hands or walk.
- **Per frame.** Walk adds a table lookup and no allocation; hands is static. No conflict.

## 5. What the three missing designs will probably meet (from their briefs only, not designs)

- **Faces**: writes brow, `mouth` and eye openness, with triggers from `reach.js`/`gaze.js`. Walk's sky glance tips the head joint "never the face", so they should coexist, but a person looking up with a startled face needs a stated order. Face parts count inside the 2,800 near ceiling.
- **Hair**: "may swing with the person's turn" would be a new per-frame path through `pose.js`, the same file walk needs lines in. If it adds a joint, `JOINTS` (20 bones) changes, which breaks walk's "bone count stays 20" test and the skinned mesh for everyone.
- **Clothes**: new pieces bind to existing limb joints and change the triangle count of the same Market keepers that hands' apple and hip gesture use. An apron sits where "hand on hip" ends up, so hand-on-hip needs a clearance check against any apron.
- **Seated** (not landed): a seat mode adds an entry to `POSE_MODES` (`src/people/pose.js:31`) and moves `pelvis`/thighs, which breaks walk's and hands' assumptions about standing, plus `gaze.js` head-turn limits and `reach.js`. It is the design most likely to disturb the others; read it against them as soon as it exists.

## 6. Recommended build order

1. **Walk, slice 1** (gaits table, brisk/stroll/amble, sky glance). Zero triangles, draws and start-up; it reaches the most people (the sky glance covers every standing person); it needs only a one-line `fairshowfolk.js` change. It introduces `gaits.js`, so the `pose.js` growth is settled first.
2. **Hands, slice 1** (fruit seller's apple, 2-3 hip keepers) after walk, with its poses in a new module and its contract rows after walk's.
3. **Faces, hair, clothes, seated**: hold until their designs exist and the Market triangle sum is done (section 4). Hair with a swing and seated both change shared files; review them against walk's `gaits.js` first.

Safe in parallel: walk slice 1 and hands slice 1, **if** hands uses its own module (different joints, modes and people).
Not safe in parallel: walk with anything else that edits `pose.js`; hands with clothes in the Market (same `TRADE_DRESS` rows and the same 258 triangles).

## 7. Follow-up jobs

| # | Job | Where |
|---|---|---|
| J1 | Reorder: hands' arm poses go in a new people-folder module, not `pose.js`; say so in the hands design's step 2 | hands spec section 8, step 2; `src/people/pose.js` (771 of 800 lines) |
| J2 | Write one rule between hands and walk: a person with a hands gesture takes no gait arm overrides and no sky chest-lean; check `headY` against the tipped head | both specs; a row in `test/market.contract.test.js`; `src/marketkeeper.js:32` |
| J3 | Correct walk's "Triangles 428-484 per person": that is the far figure; near is about 2,246 of 2,800 | walk spec section 7 |
| J4 | Re-run this review when faces, hair and clothes land, with a summed Market triangle budget against the 258 spare | `test/marketlive.test.js:414` |
| J5 | Read `people-seated-design` against walk's `standing()`/`walking()` and hands' poses when it lands | `src/people/pose.js:31` |
| J6 | Keep before/after picture sheets separate per design | the builders' pictures |

## How this was checked

Read the two specs from `origin`, the briefs of the other three, `src/people/pose.js`, `src/people/parts.js` (`JOINTS`), `src/marketkeeper.js`, and `test/marketlive.test.js:414`. The triangle figures are the specs' own; nothing was built or measured here.
