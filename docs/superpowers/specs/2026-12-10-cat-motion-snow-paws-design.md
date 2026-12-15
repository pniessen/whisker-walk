# Cat motion on snow: a cold-paw lift and a passing shiver (design, 2026-12-10)

Lane L3 (cat motion), the evergreen goal "more lifelike cats". **Design only**: nothing under `src/` or `test/` changes. Same
rules and shape as the round designs (`2026-12-09-cat-motion-round-design.md`, rounds 2 to 9 of 2026-12-10) and the set review
(`docs/reviews/2026-12-10-cat-motion-set.md`, findings F1 to F17, which this design was written to not repeat).

Goal: **a snow walk should look different from a street walk.** Today her cat stands in Snowville exactly as she stands on a
pavement. Two small motions of her own cat, look only, each approvable from a picture strip:

1. **The cold paw**: now and then, standing still on snow, she lifts one fore paw off the snow, shakes it, and puts it down.
2. **The passing shiver**: when she has stood a while and has got properly cold, a brief tremble in the shoulders (a small hunch,
   ears out, tail drooping, a fast small tremor), then it passes.

Both are driven by what the game already knows: the **cold value that tints her cheeks** (`src/world/snowvillewarmth.js`), so a
cat just arrived does neither, a cat out in the open for a minute or two starts to, and a cat that walks to the brazier, the
hearth or the cocoa stall stops. That arc, warm to cold to warm again, is what makes a snow walk read differently.

## The pictures (mock-ups)

Rendered with the real `buildCat()` posed by the real `animateCat()` in `'follow'` (standing, reduced-motion pose so nothing else
moves), on a stand-in snow ground with the cheeks tinted pink as `snowvillelight.js` does, then each motion drawn by hand at key
frames (`tools/verify/cat-motion-snow-paws.html`, shot by `tools/verify/cat-motion-snow-paws-shot.mjs` with the headless shell; the
PNGs under `tools/verify/` are gitignored, the copies below are in git). **Frame 1 of every strip is today's standing cat**
(no effect), so each strip is "today versus the sketch". They are mock-ups, not the build; the stand-in snow is a flat plane, not
Snowville's scene, so the pictures judge the cat's motion, not the place.

| Motion | Picture | What to look for |
|---|---|---|
| Cold paw (lift, hold, shake, down) | `docs/superpowers/specs/img/cat-motion-snow-paws/strip-lift.png` | Rows side and 3/4. Frame 1 is today. Frames 2 to 5: the near fore paw swings forward and clear of the snow (about 7 cm up, folded 0.75 rad, a little out from the chest), the body leans onto the other side (0.035 rad), the head dips and turns to the paw. Frame 6: put down. Judge: is it clearly a lifted paw and not a step, and is the fold the right size? |
| The shake, close up | `docs/superpowers/specs/img/cat-motion-snow-paws/strip-shake.png` | Rows front and side, frames 0.04 s apart (the shake beats about 7 times a second, so a still catches the paw at different points of its swing). Judge: does the fore-and-aft flick read as shaking snow off, from the front as well as the side? |
| The shiver | `docs/superpowers/specs/img/cat-motion-snow-paws/strip-shiver.png` | Rows side and 3/4. Frame 1 is today; frames 2 to 5 hunched, head lower, ears out, tail dropped; frame 6 back to today. Frames 3 and 4 are half a tremor apart (0.045 s). **A still cannot show a tremor**: judge the hunch, ears and tail, and say if the whole shape is too faint (the build proposes 0.09 rad of hunch, the mock-up draws exactly that). |

**What the mock-ups do not show:** the real Snowville ground, light and flakes; the real timing (strips are key frames); the
paw's contact with a soft snow surface (see "Never changes", no prints are made by this); the coat-worn cat (a parka over the
shoulders may hide the hunch, which is why the shiver is halved in one, below); and the tremor itself.

## What the child sees

**Cold paw.** She is standing in Snowville, still, a few seconds, her cheeks a little pink. Her head dips and turns to one fore paw,
the paw comes up off the snow and folds, it gives a quick flick or two (a shake, a little under a second), then it goes back down
and her head comes level. Her weight leans a hair to the other side while it is up. About 1.8 seconds. It is the near paw as often
as the far one (a seeded coin).

**Passing shiver.** She has stood still for a good while and is properly cold. Her shoulders hunch a little, her head drops, her
ears go out sideways and her tail droops; a fast, small tremor runs through her shoulders for a second or so; then it eases away
and she is back to standing. About 2.4 seconds. It is rare; it is not scared (the ears go out, not flat; no crouch, no pinned tail),
and the child can tell the difference from `'scared'` (`src/cat/scaredease.js`, a crouch with flat ears) at a glance.

## How the cat knows she is on snow (and cold)

Checked in the code on 2026-12-10:

- **`src/cat` has no signal.** `grep -n -i snow src/cat/*.js` finds only the snow hats and the Snow Parka (`foundhead.js`,
  `foundbody.js:121,131`); the animator does not know where she is.
- **The area id exists, and is not enough.** The walk session carries `areaId` (`src/types/session.d.ts:18`) and every cat's own
  walk is reachable as `cat.userData.walkOf()` (set in `src/game/avatar.js:542`), so `walkOf()?.areaId === 'snowville'`
  (`src/worldmap.js:81`) works with no change at all. But the area alone says "snow", not "cold": she would shiver in the first
  second, and at the hearth.
- **The cold value exists, and is the right signal.** `src/world/snowvillelight.js:244-249` already runs, every frame, `cold =
  coldStep(cold, dt, nearWarm(cx, cz))` from `snowvillewarmth.js`: 0 on arrival, creeping to 1 over `COLD.secsToCold` = 150 s in
  the open (`snowvillewarmth.js:8`), easing back in `secsToWarm` = 8 s at a warm spot (`WARM_SPOTS`, `snowvilleplan.js:130`: the
  brazier, the cocoa stall and the hearth). It is a local variable that drives only the cheek tint (`:249`, "owner's choice
  2026-11-27, O8: tint only"). It is never saved and gates nothing.
- **So a new signal is needed, and it is one line**: `snowvillelight.js`, beside `cheeks.set(...)` at `:249`, writes
  `session.cat.userData.coldShare = cold` (and the place's `dispose()` at `:251-252` deletes it, so any other place is exactly today).
  Render-only: not saved, not sent, not in the save format, no setting, no `features/editions.json` line (it is a look on a place
  that already has its line). The cat-life layer reads `ud.coldShare` and `ud.walkOf?.()`; with no `coldShare` (any other place, a
  remote or partner cat, a test) it returns first and the cat is exactly today's. **Not needed:** a surface lookup. The prints'
  `'snow'` surface (`src/render/pawprints.js:129`) is private to that ring and Snowville's whole ground is snow anyway; a snow
  versus path split (the cleared paths round the brazier) is not made by this design.
- **The owner's own choice already covers it**: the 2026-11-27 decision kept the cold *invisible* but for the cheeks. This design
  uses the same number to move her, still with no number on screen and no end state. If the owner wants the cold to stay a tint
  only, the fallback (`areaId` alone, no cold) is below under "Not decided".

## Channels written, and who else writes them

Both are a function of (the cat's seed, `t`, `ud.coldShare`, what the walk session already says), in **one new module,
`src/cat/coldlife.js`**, installed in the `bodyLook` list (`src/cat/catlife.js:18`) after `headLife` and `tailLife` (so it adds
over what they wrote). No walk-session state, no state name in `animateCat`. Its one memory is a per-cat record on `userData`
(`ud.coldLife`: the slot it last fired in, when it last ended, a sit-still counter), made once, never saved.

| Channel | Cold paw | Shiver | Anyone else who writes it |
|---|---|---|---|
| one fore leg: `position.y`, `rotation.x`, `rotation.z` | writes (+0.07 m, -0.75 rad, 0.3 rad out) | no | the ask-pet paw (`askpet.js:35`, sitting only); round 1 peek and round 5 listening paw (standing, on a glance); the idle weight shift (`idlelife.js:181`, `legs[i].rotation.z` a hair, harmless: it adds) |
| the other legs | no | the two fore legs' `rotation.x` +0.03 (the tremor) | none besides the weight shift |
| `body.rotation.z` | +0.035 at the top | +0.03 sin (the tremor) | none; round 7 flank rub writes the body's roll in `follow` beside a friend |
| `body.rotation.x`, `body.position.y` | no | +0.09 rad hunch, -0.01 m | the gait and sit pose only; round 7 sploot writes `position.y` (lying), exclusive by its own gate |
| the head (pitch and yaw) | dips 0.14, turns 0.22 to the paw | drops 0.12 | `headlife.js` glance (**excluded**, see below), tilt, nod, look-up, chatter (all on a glance, so excluded), the sneeze |
| the ears | no | **z only**, 0.4 rad out | the pose rewrites z every frame; **x and y are not written** (review F1: the idle life reassigns x and y after the hook and reduced motion lets a `-=` pile up) |
| `tail.rotation.x` (root) | no | +0.35 rad droop | `taillife.js` mood; round 9 tail tap (standing, still 6 s; **excluded**, below) |

**The head**: a head turn is a `turnHeadInPlace` call (about 3 us, review F10). This design uses **one** call per frame that
either motion is on, never both, never in a frame another head motion is on (below). If the head accumulator job (review fix job
`cat-head-accumulator`) lands first, it adds into the accumulator instead.

**Mutual exclusion (review F9, F11, "five still-on-open-ground motions with no mutex")**, written into the gates, not decided by
timing luck. Each of these runs only when none of the others is on:

- no glance on (`ud.headLife.w` under 0.01, the test `idlelife.js:176,178` already uses), which also keeps round 1, 5 and 6's glance
  family out (they need a glance);
- not `busy(s)` (`headlife.js:49`: fight, chase, freeze, job, card, ride, swim, climb, head scratch...);
- no sneeze or scratch in progress (reads the head record, not the sneeze's own slot: the sneeze turns the head too, so a cold
  motion never starts in a frame the head is already turned by more than 0.05 rad);
- the shiver and the paw lift are on **one record**: never both at once, and at least 8 s between the end of one and the start
  of the next (`ud.coldLife.lastEnd`), so a cat that has just shivered is not at once lifting a paw;
- round 9's tail tap (standing still 6 s, the tail lowers) and any round 1/7/8 rest event (sunny roll, wriggle, sploot, tail chase,
  peek) are all "still on open ground": **the cold motions yield to them** (if one's record is on, these do not start) and Snowville
  is deliberately not sunny (`userData.sunny` is a different flag), so the roll and wriggle do not occur there. If
  `cat-rest-scheduler` lands, the paw and the shiver join its one slot as two more entries rather than keeping their own timers.

## Timing and rarity

Cold paw: salt **270**. Shiver: salt **280** (each with +1 for a drift channel if a build wants one). The salts: checked against
`CH` in `idlelife.js:62` (11 to 150), `askpet.js:15` (131, 137), `taillife.js` (211, 212), `headlife.js` (227, 228) and the round
designs' named numbers (157 to 162, 170, 180/181, 190 to 192, 200/201, 240 to 242, 250, 260): 270 and 280 are free, and round 9 said
its drift would be 251 and 261. Each build re-greps `CH` and `git grep -nE "slotEvent\(.*, 2[78][0-9]"` before taking its number.

| | Cold paw | Passing shiver |
|---|---|---|
| gate on the cold value | `ud.coldShare` at least **0.25** (the cheeks' own start of pink, `COLD.tintFrom`: about 37 s in the open) | at least **0.6** (about 90 s in the open) |
| she has been still | at least **3 s** | at least **6 s** ("stood a while") |
| state | `'follow'` (standing) | `'follow'` (standing) |
| slot | `slotEvent(seed, 270, every 40, p 0.85, [1.8, 1.8], t)`, an armed window of 14 s | `slotEvent(seed, 280, every 70, p 0.7, [2.4, 2.4], t)`, an armed window of 20 s |
| latch | one shot per slot (`ud.coldLife.slot`, review F15) | the same |
| duration | 1.8 s | 2.4 s |
| most often | once per 40 s while she stands in the cold | once per 70 s |

**What it feels like in a minute and a half of standing:** the first 37 s, nothing (she has only just arrived); then, while she
stands, a cold paw about every 40 s; after about 90 s of being out in the open, an occasional shiver. A short stand never shows
the shiver. A child who keeps walking sees neither, which is right: walking in snow is the cat's gait and the snow prints
already; this is about standing and looking at the place. **At a warm spot** the value falls in 8 s and the gates close: a motion
already running is allowed to finish (its weight eases out over the last 0.3 s, as the shared list says) and no new one starts.

**Timeline, cold paw (s into the event):**

| s | what happens |
|---|---|
| 0 - 0.35 | head dips 0.14 and turns 0.22 to the paw, the paw lifts (smoothstep), weight leans 0.035 away |
| 0.35 - 0.55 | held |
| 0.55 - 1.2 | the shake: the paw's `rotation.x` swings 0.3 rad fore and aft at 7 Hz, damped at the ends |
| 1.2 - 1.45 | held |
| 1.45 - 1.8 | the paw is put down, the head and body return |

**Timeline, shiver:**

| s | what happens |
|---|---|
| 0 - 0.5 | the hunch comes in (smoothstep): body 0.09 rad, head 0.12, ears out 0.4, tail root 0.35 |
| 0.4 - 1.7 | the tremor: body roll +-0.03 rad and the two fore legs +-0.03 rad at 11 Hz, fading in over 0.2 s and out over the last 0.5 s of its run |
| 1.7 - 2.4 | it passes: everything eases back to today's pose |

## Reduced motion and Hagrid

**Reduced motion: none of either, the still pose stays.** A repeated quick movement (a paw flick, a tremor) is exactly what the
setting is for, and the idle life's own rule is "reduced motion keeps only the breathing and the slow blink". The cheeks still go
pink (that is not motion). So with reduced motion on, a snow walk differs from a street walk by the tint and the prints, as today.
There is **no** soft fallback for the paw (a held lifted paw is a pose, not a look, and "a cat that stands on three legs for no
reason" reads wrong). **Hagrid** (no folds): none, as `headLife` and `idleLife` guard (`!parts.legs[0].userData.folds`).

## Never changes

The shared list of the round designs: her place, heading and speed; the cat group's position, rotation and scale;
`userData.drawnShift`'s inputs; collision; the save; the world. Her own cat only (`userData.walkOf`). Not while `busy`. Not a
paw print (`pawprints.js` stamps by position and does not read the leg; a lifted paw leaves its print where it was set down, as
in a stride). **The cat's feet and the snow:** the lifted paw goes up by 7 cm, so it can only clear the surface, never go
through it; the standing paws do not sink (the snow is a drawn ground with a print ring, there is no sinking snow to match).
**Dressed cats:** the Snow Parka and the Snowflake Sweater are the cold-weather clothes of Snowville (`foundbody.js:121,131`):
**in either the shiver is halved and starts at a cold value of 0.8 not 0.6** (she is dressed for it; a cheap check,
`foundWear` on the torso's shell meshes, cached on the record at first use). A cape or backpack hides the hunch and the tail:
**no shiver while one is worn** (as round 9's tail tap), the paw lift still runs. A **tall hat** swings with a dipped head: the
head dip is capped at 0.08 rad when a hat is worn (round 6's look-up rule); pictures with hats are part of the build's own strip.

## Cost (no new triangles)

No new mesh, no material, no texture. The two motions are two `slotEvent` calls and a handful of rotation writes per frame for
her own cat only, plus at most one `turnHeadInPlace` (3 us, review F10) while one is on. Before any gate passes (the common case:
another place, not still, not cold) it is two property reads and a return. Estimated 0.6 to 0.9 kB minified for `coldlife.js`,
in the lazy cat-life chunk (`catlife.js`), **never in the start-up bundle**; the one line in `snowvillelight.js` is under 0.1 kB
and that file is already a Snowville chunk. Start-up growth: 0 (the rule is under 0.5 kB; `npm run headroom` is the judge).
Allocation: none per frame (hoist the `[1.8, 1.8]` and `[2.4, 2.4]` duration arrays, review F16e).

## Tests it would add (rows in an existing contract test, not a new file)

Rows in `test/idlelife.test.js` (the cat-life contract rows; round designs 1 to 9 say the same for theirs), plus one row in the
Snowville contract test for the one-line signal:

1. A pure function of (seed, t, `coldShare`): two evaluations alike, two seeds differ.
2. With `coldShare` undefined (any other place), `walkOf` missing (a partner, a remote), Hagrid, or reduced motion: `animateCat` in
   `'follow'` with the layer installed equals the layer not installed, every part's position, rotation and scale compared with
   `===`, over several `t`.
3. Over a simulated 10 minutes at `coldShare` 1 and still: the paw lifts at most once per 40 s and at least once in about 6
   minutes; the shiver at most once per 70 s and at least once in about 6 minutes; **none at `coldShare` 0.2** (paw) or 0.5
   (shiver); none while moving faster than `IDLE.still`, none while `busy`, none with a glance on, none within 8 s of the other.
4. At the start and end of each event every part's local transform equals today's pose within 1e-6; at the peak the named parts
   differ by the stated amounts (leg 0.75 rad and 0.07 m; body hunch 0.09 rad; ears z 0.4; tail root 0.35).
5. The ears' x and y are never written (equal to `ud.earBase` after 120 frames, normal and reduced motion): the review's F1 probe.
6. The cat group's position, rotation and scale, and `userData.drawnShift`'s inputs, never change.
7. **The fight poses are byte-identical**: `'rearUp'`, `'roll'`, `'cross'`, `'flinch'` and `'pinned'` with the layer installed equal
   the layer not installed, compared with `===`, over several `t`; and `'scared'` is untouched (`scaredEase` is not called by this).
8. Worn Snow Parka: shiver amplitude half and gate 0.8; worn cape: no shiver.
9. Snowville row: after `update()` with the cold value at 0.7 the session cat's `ud.coldShare` is 0.7, and after `dispose()` it is
   absent; a source-text pin (via `readSource`) that no other file writes `coldShare`.
10. Existing `idlelife`, `headlife`, `catpose`, `catgait` and animator tests pass unchanged; the frozen flat-trace fixtures stay
   byte-identical (neither motion touches the walk: the cat's speed and place are never written).

## Checked against the other rounds

| This design | Nearest | Why it is different, or how it is kept apart |
|---|---|---|
| Cold paw | round 1 peek (rises on hind legs at a critter), round 5 listening paw (a fore paw up at a sound), `askpet.js:35` (the sitting paw), round 8 paw-bat | those lift a paw to a *thing* (a glance on); this one lifts it for the *snow*, with no glance, and only when cold. Gated off any glance, so it never stacks on the fore legs with the peek or the listening paw (review F9). It is the same leg and position-y write as the ask-pet paw, which is sitting only. |
| Shiver | `scaredEase` (tremble in a crouch, `scaredease.js:14`), round 9 tail tap, round 3/5/6 ear and head motions | the scared tremble is a crouch with flat ears and a freeze; this is a standing hunch with ears *out*, no crouch. It does not call or share `SCARED_EASE`. It borrows only the idea of a damped fast sine in the fore legs (`leg 0.015` there, 0.03 here, because standing legs show less). |
| Both | the wet-fur shake (`shakewave.js`) | the wet shake is a body-wide event after swimming; the cold paw is one limb. Snowville's flakes do not wet her, and the cold motions never run in the water states. |

## The riskiest part

**The shiver, as a picture.** It is the one that cannot be approved from a still: the strip shows a hunch of 5 degrees and ears
out, and the tremor is invisible. The owner may find it too faint or, in motion, too much. The fix is a number (0.09 hunch, 0.03
tremor), so a build should offer a film (`scripts/record-page.mjs --tour`) beside the strip and be ready to turn it up or down.
The cold paw is the safer one: it is one limb and visible in a still. The one new plumbing is the one-line `coldShare`; nothing
else crosses a file boundary.

## Recommended build order

| # | Build | Weight | Why |
|---|---|---|---|
| 1 | Cold paw plus the `coldShare` line | **full** (0.07 m, 0.75 rad, 1.8 s, every 40 s) | The most visible difference between a snow walk and a street walk, one limb, safe in a still. Needs the signal, so it carries it. |
| 2 | Passing shiver | **full** (hunch 0.09, ears z 0.4, tremor 0.03 at 11 Hz) | Builds on the same module and record. Waits for the owner to see a film, not only the strip. |

One pull request or two (the second is a small add-on to the first's module). A real before/after strip (not a mock-up) from
`tools/verify/` is the picture for the owner for each.

## Not decided here

- Whether the cold should stay a **tint only** (the 2026-11-27 decision, O8). If it should, the fallback is `areaId === 'snowville'`
  alone with the paw lift's gate at "still 6 s" and no shiver (the cat would not stop at the hearth, which is a pity).
- A **relief shake** when she walks into a warm spot while cold (the cold value crosses 0.6 downward, `snowvillelight.js:248`
  already says "warm" there): a quick body ruffle. Charming, a third motion, left for a later round.
- Whether she should **hold the paw up two or three times** in a row when it is very cold (a count from the event's own value).
- Whether the **standing paws** should show a hint of sinking in deep snow (a body drop of a few millimetres): a bigger look
  change, and no deep snow exists in the scene.
- Other cold places (the Moon is cold and dusty, the Reef and Crystal Cave are not snow): a different signal and different motions.
- Whether the idle life's own motions should be **slowed** in the cold (tail twitching less): no.

## A reviewer's verdict

**Build with changes.**

*What to keep.* The cold paw: it is visible in a still, it needs only one line of plumbing, it hangs off a value the game already
keeps for the cheeks, and the gates keep it off every glance-family motion. The shiver's idea of being gated on being cold *and*
still for a while is the thing that makes a snow walk different from a street walk.

*Changes before building.*
1. **Build the cold paw first and alone** with the `coldShare` line (one pull request); the shiver follows once the owner has seen
   it as a film. A shiver approved from a still is a guess.
2. **Ask the owner about the tint-only decision** (O8, 2026-11-27) before the one line is merged: it uses the cold number for
   motion as well as the cheeks. It is a look, no save and no number on screen, so by the rule in `CLAUDE.md` it does not need
   the owner's yes to merge, but the decision's wording ("tint only") says to ask.
3. **Fold the head offsets into one call** (review F10) if the head accumulator has landed; and **join the rest scheduler** (F11)
   if it has, rather than adding two more private timers.
4. **Re-grep the salts and the hook order** the day it is built (270 and 280, `catlife.js:18`), as every round says.
5. Measure the paw's fold on every breed, not only the tabby the mock-up uses (the longer-legged breeds lift the paw higher for
   the same angle): a test over every breed that the lifted paw is at least 3 cm and at most 12 cm off the ground.

*What was not checked.* The pictures use a stand-in plane, not Snowville's real scene, and only the tabby. The code lines cited
were read on `origin/main` as of this branch (`79c83a879`); line numbers drift, so each build re-greps.
