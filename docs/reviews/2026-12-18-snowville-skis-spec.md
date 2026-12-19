# Audit: the Snowville skis and snowmobile spec (2026-12-18)

Spec: `docs/superpowers/specs/2026-11-27-snowville-skis-snowmobile-design.md`. Compared with `docs/superpowers/specs/2026-12-10-cat-ski-area-design.md`.
Documentation only: nothing under `src/`, `test/` or `scripts/` changed. Checked against `main` at `9b9e3097b`.
No earlier or open job covers this (`gh pr list --state all --search "snowville skis"` found only the merged type-the-live step #645, the merge train and unrelated Snowville PRs).

States: BUILT, PARTLY, NOT BUILT, CUT-ON-PURPOSE (the spec's own "default" lines win). Line numbers are the lines I read; "not measured" means I did not run it.

**Short answer.** Both parts are built end to end and wired (`src/world/snowville.js:98-100`, the prompts at `:101`). The skis match the spec almost everywhere. The snowmobile does too, but it differs on three things the spec states plainly (where it is, how long the ride is, the triangle figure), and both parts pay paws "once a walk", not "once a day". The spec was never updated after the build, so its cost and milestone lines are out of date.

## Status table

### Part A: skis

| Item | State | file:line |
|---|---|---|
| Slope on the sled hill's WEST flank, sled run east, never cross | BUILT | Ski line x 11 to 20 (`snowvilledetailplan.js:31` `SKI_KEEP`); sled line x 22 to 27 (`:29` `SLED_KEEP`); `test/snowvilleskis.test.js:34` ("west of the sled run") |
| Rack of two skis and poles at the top | BUILT (drawn; "two" not counted) | `snowvilleskisplan.js:57` `RACK`; drawing in `snowvilleskisparts.js` |
| Gate arch of two stakes and a pennant | BUILT | `snowvilleskisplan.js` `ARCH` (left and right posts at 2.3 m) |
| Marked line of stakes, green and blue, down to a Finish flag | BUILT | `snowvilleskisplan.js` `MARKS`, `FINISH_FLAG` |
| "Put on the skis" at the rack | BUILT | `snowvilleskiswords.js` `snowville.skis.on`; `snowvilleskislive.js:259-260` (`decide`), reach 2.9 m (`snowvilleskisplan.js` `REACH`) |
| Two thin skis on her feet, in her normal standing pose | BUILT, as a separate mesh | `snowvilleskislive.js:37-50` (`skis`, `partnerSkis`, both `noMerge`); the pose is `'follow'` (`:12`, `seatRec`) |
| `pathride.js` open run, 2.0 to 5.0 m/s, 2 m either side | BUILT | `snowvilleskisplan.js:22` `SKI_SPEC` (`vMin 2.0, vMax 5.0, laneHalf 2.0, loop false`) |
| Stick left/right swings her through S-turns; speed never past the cap | BUILT | `snowvilleskislive.js` `step` (stick turned into fwd/side), `stepPath` clamps to `vMax`; test "a sweep of sticks" `test/snowvilleskis.test.js:226` |
| Six small gates (flag pairs) along the line, chime and snow puff | BUILT | `snowvilleskisplan.js:36-47` (6 gates, alternating sides, `GATE_C 1.1`, `GATE_TOL 0.95`); chime and burst `snowvilleskislive.js:165-166`; test `:244` |
| Run always ends at the foot with "Swish! Lovely turns!", skis come off | BUILT | `snowvilleskiswords.js` `snowville.skis.land`; `snowvilleskislive.js:146-153` (`getOut` with cheer); test `:180` |
| Skis "hang on the rack again" | PARTLY | The skis mesh is hidden when she is off (`place()`, `snowvilleskislive.js:78`); the rack's own skis are drawn in the static bucket and never disappear, so there is no "hang back" step to see. Nothing wrong, but the spec sentence overstates it |
| Action button anywhere = "Take the skis off" onto a free spot | BUILT | `snowvilleskislive.js:255` (`decide`: riding gives `off`); `SKI_HOPS` `snowvilleskisplan.js` (20 free spots today, my run); test `:208` |
| No timer, no score shown, gates praise only | BUILT | `onRunEnd` is only a callback; lines only; test `:244` ("a line, never a score") |
| Touch/pad controls, no new button | BUILT | Reuses the action button (`interact`, `snowvilleskislive.js:283-288`). Pad pass not checked in this audit |
| Clear of summit rock, lantern, cottages, firs (tests check each) | BUILT | `test/snowvilleskis.test.js:48` and `:61` |
| Reward: Ski Goggles when 6/6 on one run | BUILT | `snowvilleskislive.js:150` (`all && giveGoggles()`), found-outfit entry `src/foundwear/face.js:27`, drawn `src/cat/foundface.js:137`; test `:345` |
| Goggles also on the rack's bench for a child who never gets 6/6 | BUILT, with a rule the spec leaves open | After 3 runs (`snowvilleskisplan.js:26` `GOGGLE_RUNS`), `snowvilleskislive.js:259`; test `:375` |
| Found-outfit path like the parka (mesh-delta fixture, catdrape, record count, off-words snapshot) | PARTLY | Goggles are in the catalog and drawn; `test/foundwear.test.js` and `test/fixtures/save-keys.json` mention `skigoggles`. I did not verify each of the four fixture rows the spec lists |
| "Also 3 paws once per day" | PARTLY | 3 paws **once a walk**: a flag local to the live (`snowvilleskislive.js:73`, `:149`), test `:258` ("once a walk"). Not once a day, and not saved |
| Cost: meshes +0, casters +0, draws +0 | PARTLY | Static drawing adds no mesh (row note in `test/fixtures/area-budgets.json:177`: "no mesh of its own"). But the skis on her feet are **two live meshes** (`skis`, `partnerSkis`), not a cat accessory. The row note books them as "the walk's life" and `test/lifebudget.test.js:30` raised its bound for them. The build row holds; the walk adds draws |
| Triangles about +1,400 | BUILT | Measured +1,356 (`area-budgets.json:177`) |
| Chunk: lazy stage b, about +9 kB gz, start-up unchanged | NOT MEASURED | Wired in stage b (`snowville.js:99`). I did not build, so no kB figure |
| Co-walk: one lane, partner sees the skier via `fair.riding = { id: 'snow-skis' }` (D2 default) | BUILT | `snowvilleskislive.js:130`; partner drawn on the skis `:108-120`; `PILLION_RIDES` has it, `src/coop/seatpillion.js:8`; test `:306` |
| Two lanes (lane A and B) | CUT-ON-PURPOSE (D2: "two lanes later") | not in code |
| Reduced motion holds effects still | BUILT | No lean (`snowvilleskislive.js:86`) and no puffs (`:166`); test `:295`. Not "she still glides": she does, as the spec says |
| Under 12 s at the slowest speed | BUILT | Line is 22 m (my run), 22 / 2.0 = 11 s; test `:45` |
| Tests file `test/snowvilleskis.test.js` | BUILT | Covers plan, sweep, hop-off, gates, goggles both ways, words, reduced motion, co-walk |
| Spec test line "budget row" and "start-up pin unchanged" | PARTLY | Row is pinned in `test/lifebudget.test.js:30` (shared row, not skis only); start-up pin is the shared gate, not a skis test |
| Picture page `tools/verify/verify-snowville-skis.html` | NOT BUILT (not in tree) | `ls tools/verify` shows only `verify-snowville-beauty*.html` and the ski-area mock-ups. (That folder's pictures are gitignored, but the HTML is not, so it was never kept) |
| Milestones S1 to S5 | BUILT | S1 to S3 and S5's live pieces are in the four `snowvilleskis*.js` files; S4 skis are a mesh, goggles a found outfit |
| S6 owner review from pictures and an iPhone run | NOT KNOWN | Owner's, no record in code |

### Part B: snowmobile

| Item | State | file:line |
|---|---|---|
| Chunky red snowmobile with a long two-person seat | BUILT | `snowvillemobileparts.js` (one mesh), `snowvillemobileplan.js:39` `MOBILE` (`len 2.3`, two seats); test `test/snowvillemobile.test.js:131` |
| Waits beside the **garage lean-to in the village's north-east corner, off the lantern lanes** | **DIFFERS** | The garage is on the **south-east lawn**: `snowvillemobileplan.js:3` and `GARAGE` at x 22.6, z 6 (my run; north is -z, so +z is south); ring `MOBILE_KEEP` z 10 to 27.5 (`snowvilledetailplan.js:33`); test `snowvillemobile.test.js:38` ("south-east lawn") |
| "Hop on" | BUILT | `snowvillemobilewords.js` `snowville.mobile.on` |
| She sits at the front seat | BUILT | `snowvillemobileplan.js:39` `seat0`; `seatRecord` `:46` |
| Solo is a single seat, no passenger figure (D4) | BUILT | no passenger drawn; `snowvillemobilelive.js` has only the partner's cat |
| Closed loop of packed lanes **around the pond**, about **160 m** | **DIFFERS** | The ring is **40.03 m** (my run of `MOBILE_LEN`) and the ride is **two laps, 80.06 m** (`snowvillemobileplan.js:33,36` `LAPS`, `RIDE_LEN`). It rings the south-east lawn (`MOBILE_KEEP`, `snowvilledetailplan.js:33`), not the pond |
| `pathride.js` closed loop, 3 to 6.5 m/s, 1.8 m either side | BUILT | `snowvillemobileplan.js:35` `MOBILE_SPEC` |
| "One loop, stops back at the garage" | **DIFFERS** | Two laps (`LAPS = 2`), then home with the cheer (`snowvillemobilelive.js:119`, test `snowvillemobile.test.js:189`). Under 40 s at the slowest speed (80 / 3 = 27 s; test `:46`) |
| Brrrm! Cosy ride! | BUILT | `snowvillemobilewords.js` `snowville.mobile.land` |
| Stick nudges speed and weaves inside the lane | BUILT | `latSpeed 2.4` in `MOBILE_SPEC`; sweep test `:236` |
| Headlight glow part of the paint's emissive | PARTLY | I did not find the headlight in `snowvillemobileparts.js` by name; the machine is one vertex-coloured mesh (test `:131`). Not verified |
| Slow chugging hum, sound only, off in reduced sound | PARTLY | Soft ticks every 0.3 s via `audio.tick` (`snowvillemobilelive.js:29` `CHUG`, `:133`), off under **reduced motion** (`:133`). The spec says "reduced sound"; the code keys it on `reducedMotion`, and I found no separate reduced-sound check. It is a tick, not a hum |
| Action button "Hop off" anywhere onto a free spot | BUILT | `snowvillemobilewords.js` `snowville.mobile.off`; `MOBILE_HOPS` 33 spots (my run); test `:218` |
| Second seat: a partner presses action at the machine for the back seat | BUILT | `snowville.mobile.back`; `snowvillemobilelive.js:94-95`; ids `snowvillemobileplan.js:90` `SEAT_IDS`; test `:352` |
| `fair.riding = { id: 'snow-mobile', seat: 0|1 }` | BUILT, with a changed id | The front seat is `snow-mobile`, the back seat is `snow-mobile-1` (`snowvillemobilelive.js:102`, `SEAT_IDS`), because remote cats read the id. The spec writes one id plus a seat |
| Partner joins a ride in progress, takes seat 1 | BUILT | `snowvillemobilelive.js:94-100`; test `:352` |
| One-rider, two-rider, partner-leaves-midway tests | BUILT | test `:331`, `:344`, `:352`, `:378` |
| Reward: Snowmobile Helmet, on the seat the first time, then on the bench | BUILT | `src/foundwear/head.js:42` (`snowhelmet`); `snowvillemobilekit.js:127` (first ride home), bench after 3 rides (`snowvillemobileplan.js` `HELMET_RIDES`, `snowvillemobilekit.js:115`); test `:400`, `:419` |
| Helmet is "a rounded cap with a visor" | NOT CHECKED | the drawn shape is in `src/cat/` (head find); not looked at in this audit |
| "3 paws per ride once a day" | PARTLY | 3 paws **once a walk** (`snowvillemobilekit.js:121,126`), test `:254`. Not per ride, not per day |
| Cost: +1,900 triangles, +1 non-casting mesh, 7 draws (9 with decor) | PARTLY | One mesh, not a caster (test `:131`) so +1 mesh and 7 draws: as the spec says. Triangles are lower: **686** for the machine (`area-budgets.json:177`; test bound 500 to 1200, `:136-138`), plus 1,162 of static drawing, against the spec's +1,900 for the body alone. Built 44,826, the spec said about 45,600 (`area-budgets.json:177`) |
| D3 (the +1 mesh) | BUILT (default taken) | The mesh exists; there was no owner answer on record in the files I read |
| Chunk: `snowvillestagec`, about +11 kB gz | NOT MEASURED | Wired as stage c (`snowvillestagec.js`, `snowville.js:100`). It also carries the fauna (`snowvillestagec.js:6`), so the chunk is not only the snowmobile |
| Tests `test/snowvillemobile.test.js` including "7 draws pinned" | PARTLY | The row test pins meshes and casters of the whole frame (32 / 3, `:455-463`), not "7 draws" by name. Draws not checked here |
| Picture page | NOT BUILT (not in tree) | same finding as the skis |
| Milestones M1 to M5, M6 | BUILT (M1 to M5); M6 owner review not known | files above |

### Recommendation and owner decisions

| Item | State | file:line |
|---|---|---|
| Skis first | BUILT in that order | Skis wired as stage b, snowmobile as stage c (`snowville.js:98-100`); the mobile plan imports the skis' colliders (`snowvillemobileplan.js:13`) |
| D1 Ski Goggles + bench fallback | BUILT | see goggles rows |
| D2 single lane first | BUILT (lane B is later) | see co-walk row |
| D3 +1 non-casting mesh, only after skis ships and the row is re-measured | BUILT | the row note records the re-measure (`area-budgets.json:177`) |
| D4 solo = one seat, no passenger | BUILT | see above |
| D5 quiet hum, off in reduced sound | PARTLY | ticks, keyed on reduced motion; see above |

## What the spec says but the code does not

1. The garage is in the **north-east** corner; it is on the **south-east** lawn (`snowvillemobileplan.js:3`, `GARAGE`).
2. The ride goes round the pond and is about 160 m; it is a 40 m ring round the lawn, ridden twice (80 m).
3. "One loop"; it is two laps.
4. Paws "once a day" (skis) and "per ride once a day" (snowmobile); both are once per walk, held only in memory.
5. The snowmobile adds about 1,900 triangles; the machine is 686 and the static part 1,162.
6. The skis on her feet are "a cat accessory counted in the cat mesh delta, not the place". They are two live meshes added to the scene (`snowvilleskislive.js:37-50`).
7. The hum is "off in reduced sound"; the code switches it off for reduced motion and is a 0.3 s tick.
8. Both picture pages in the spec (`tools/verify/verify-snowville-skis.html`, "Picture page" for the snowmobile) are not in the tree.
9. "Skis ... hang on the rack again"; the rack's skis never leave it.
10. One `fair.riding` id for the snowmobile; the back seat has its own id `snow-mobile-1`.

## What the code does but the spec does not say

1. The bench's goggles and helmet appear after **3** runs or rides (`GOGGLE_RUNS`, `HELMET_RIDES`); the spec says only "also findable on the bench".
2. A partner who is on the skis or machine on her own device is **drawn** on them (a second skis mesh; the machine put under the partner's seat), because each device runs its own ride (`snowvilleskislive.js:108-120`, `snowvillemobilelive.js:9-11`).
3. A walk that ends while she rides sets her down on a free spot and gives the fair back (`snowvilleskislive.js` `dispose`, `groundSpot`; tests `:273` and mobile `:269`).
4. The three fairs chain (sled, skis, snowmobile): one at a time, the walk ends with the fair as it was (tests skis `:325`, mobile `:301`).
5. She leaps onto the skis and the machine through the ride-leap helper and the camera is handed back gently (`createRideLeap`, `createCameraHandback`, `snowvilleskislive.js:25,71`).
6. Hop-off goes on a precomputed free spot, and `groundSpot` is set so a saved walk never ends on the slope.
7. Stage c also holds the animals' near shapes (`snowvillestagec.js:6`), so "stage c is the snowmobile's chunk" is no longer the whole story.
8. The snowmobile's ring and the ski slope keep-outs shaped the detail plan (`SKI_KEEP`, `MOBILE_KEEP`, `snowvilledetailplan.js:31,33`; tests "the detail plan's things are where they were").
9. The editions line names skis but not the snowmobile: `features/editions.json:21` reads "Snowville (Tilly, Lantern Night, sled, skis)".

## Compared with the 2026-12-10 cat ski area design

The two agree on the facts they share: 6 gates, 2.0 to 5.0 m/s, 2 m either side, Ski Goggles, a snowmobile loop, the row 6 / 3 / 47,400 and 44,826 built after the snowmobile (`cat-ski-area-design.md` section 1; `area-budgets.json:177`). Points to note:

- The 12-10 design calls the slope "Bunny Run", at "the foot of the sled hill". The code puts it on the hill's west flank next to the sled run (`snowvilledetailplan.js:29,31`). Not a conflict, but a reader of both sees two descriptions of the same slope.
- It also calls the Snowmobile "a snowmobile loop" with no length. This audit's 40 m ring, ridden twice, is not the 160 m "round the pond" the 11-27 spec gives. The newer design is the one to trust.
- The 12-10 design says "a 150 kB Snowville download ceiling" and "one more Snowville stage, about 20 kB (est.)". I did not check either figure against a build.
- The 12-10 design says path motion is shared and "the ride kit is still a design" (`ridekit.js` not on main). I did not recheck that today.
- It says nothing was saved. This audit agrees: only the two found outfits go through the found-outfit path.

## For the owner

1. D3 (the +1 non-casting mesh, 7 draws, 9 with decor) was taken as the default in the build. If you meant to decide it, say so; undoing it means a static display only (`snowvillemobilelive.js`).
2. Paws: the spec promises once a day. The build gives once a walk. A daily limit would need a saved day stamp, which is a **save-format change** (yours to approve). Or accept "once a walk" and fix the spec.
3. Where the snowmobile lives: the build chose the south-east lawn and a 40 m ring ridden twice. Keep it, or move it round the pond as the spec says (bigger job, touches the pond's solids).
4. Two lanes for the skis (D2, "later"): still wanted?
5. S6 / M6 owner review from pictures (and one iPhone run): I found no record that it happened.
6. Whether the editions line (`features/editions.json:21`) should name the snowmobile (small wording change).

## Suggested jobs

1. Update the 11-27 spec to match the build: garage place, ring length, two laps, triangles, paws once a walk, id `snow-mobile-1`. Docs only, small (about 40 lines).
2. Add the snowmobile to the `place-snowville` desc in `features/editions.json:21` (one line; `test/editions.test.js` checks the file).
3. Pin the draws: a row test that counts the draws of the whole Snowville frame (7, 9 with decor) in `test/lifebudget.test.js`, so the spec's "7 draws" is checked rather than assumed. Small.
4. Keep the headlight and hum claims honest: check `snowvillemobileparts.js` for the headlight; make the hum follow reduced **sound** if the game has such a setting (`snowvillemobilelive.js:133`). Small, needs an owner look at "hum" versus "tick".
5. Re-add the two missing picture pages (`tools/verify/verify-snowville-skis.html`, and one for the snowmobile) or strike them from the spec. Small.
6. Skis lane B (two skiers side by side), only if the owner says yes: `snowvilleskislive.js` and `snowvilleskisplan.js`, medium.
7. Daily paws, only if the owner approves a save step: medium, with a save-format change.
8. Measure the two chunks (`snowvillestageb`, `snowvillestagec`) in gz and write the figures into the spec: small, needs a build.

## Not checked

Chunk sizes in kB; draw counts; the headlight's drawing; the helmet's shape; the four found-outfit fixture rows by name; pad and phone behaviour; the owner reviews.
