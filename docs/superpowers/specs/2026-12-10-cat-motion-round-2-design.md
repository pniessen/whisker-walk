# Cat motion, round 2 (design): a tail chase, a happy trot-skip, a swimmer's head bob (2026-12-10)

Part of the evergreen goal (more lifelike cats). **Design and picture mock-ups only: nothing under `src/` or `test/` changes
in this pull request.** The owner approves cat changes from pictures; each motion below has a 6-frame strip made by posing the
real cat model (`buildCat`, `animateCat`, the cat's life layer) and hand-setting the motion on top, at the numbers proposed. Builds
are queued the moment the merge queue has room (more than 20 pull requests are open today).

Round 1 (a curious head tilt, a meerkat peek, a sunny roll) is the queued job `cat-motion-round-design`, written as
`docs/superpowers/specs/2026-12-09-cat-motion-round-design.md` (not yet in `main` when this was written). Nothing here repeats it. Where the two
touch the same part of the cat it is said under "Order and overlaps".

All file and line numbers below were re-grepped on `origin/main` (`211a9ddd1`) on 2026-12-09; they move, so a build re-greps first.

## The pictures (mock-ups)

Made by `tools/verify/cat-motion-round-2.html` (a copy of the `cat-gait.html` / `cat-turn.html` / `cat-swim.html` setup: one `WebGLRenderer`,
one tabby, the real `animateCat`, the motion added inside a body-look hook so the neck fit follows). Row 1 of each strip is **today**, row 2
the **mock-up**. The strips are in git under `docs/superpowers/specs/img/` (the working copies are under `tools/verify/cat-motion-round-2-pics/`,
which is gitignored).

| Motion | Picture | What to look for |
|---|---|---|
| Tail chase | `docs/superpowers/specs/img/cat-motion-round-2-tail-chase.png` | From above, six frames over 2.55 s. Row 1 is a standing cat. In row 2 her head and the tail's tip curl toward each other (0.30 s), the whole drawn cat spins twice (0.75 s, 1.25 s), and by 1.90 s she is back to exactly today's pose and heading, with a head shake and ears forward. Frame 6 equals frame 6 of row 1. |
| Happy trot-skip | `docs/superpowers/specs/img/cat-motion-round-2-trot-skip.png` | Side view, six frames across the first 3.3 strides (about 1 s) after she sets off at 2.1 m/s, when one stride is 0.305 s. Row 2: the back rises about 2 cm on each stride (the number on each tile is the body height: 43.6 cm today, up to 45.7 cm; the proposed cap is 3 cm), the tail goes up and curls, the ears lean forward. The skip fades over strides 1.2 to 3 and frame 6 is the ordinary trot, equal to row 1. |
| Swimmer's head bob | `docs/superpowers/specs/img/cat-motion-round-2-swim-head-bob.png` | Side view, six frames over one 0.8 s stroke, water as a see-through sheet. The red dashed line is today's average head height. Row 1 the head is held nearly still; row 2 it rises a little above the line on the pull and dips below it on the recovery (39.5 cm down to 36.0 cm), the neck keeping up, the chin never at the water. |

Honest limits of the mock-ups. The tail chase's head and tail sides, and its curl, are one hand-set choice; a build tunes them in the
picture loop. The strips are drawn at the proposed amplitudes: the swim bob is deliberately small (about 3.5 cm top to bottom) and the dashed
line is there because it is hard to see without it. Whiskers are not drawn moving (see the swim section).

## The three motions at a glance

| | Tail chase | Happy trot-skip | Swimmer's head bob |
|---|---|---|---|
| Child sees | a kit or playful cat standing still spins after her own tail for one or two quick circles, shakes her head once, looks pleased | when a friend comes into view and she starts toward them, her first two or three strides are bouncy, ears up, tail high, then she settles to the trot | in the water her head rises and dips a little with each stroke, chin just over the surface |
| Kind | a rare idle event (seeded slot) | a walk-start event (a walk-start trigger, a seeded coin, a cool-down) | continuous, locked to the stroke |
| Rough size | about 1.6 s spin inside a 2.7 s event | about 3 strides, about 1 s at a trot | 0.8 s per stroke, always |
| New code (lazy) | `src/cat/tailchase.js` (about 130 lines) | `src/cat/trotskip.js` (about 80 lines) | `src/cat/swimbob.js` (about 40 lines) and 3 lines in `swimpose.js` |
| Riskiest part | the visual yaw of the whole drawn cat | not double-counting the start lean | the Reef's separate swim pose |

## 1. The tail chase

### What the child sees

A kitten, an apprentice or a playful grown cat, standing still, now and then notices her own tail. Her head turns back along her flank, the
tail's tip curls round toward her nose, and she spins on the spot after it, one or two quick circles in about 1.6 s on small paw steps. Then she
stops, gives her head one quick shake, ears forward, and stands as before. It is the "that was silly and I enjoyed it" beat. It is for
kits and apprentices most (`userData.roleScale < 1`, set in `src/game/owntag.js:42`), and for adults rarely.

### The question: can a turn on the spot be a visual yaw that returns to exactly today's heading, or must it be left out?

**It can be a visual yaw, with one condition, and a spike decides it before anything else is built.**

What is true today (read, not guessed):

- The group's `rotation.y` is the cat's heading and it is **persistent state with many writers** (`src/player.js:499`, `src/game/avatar.js:146`, `src/game/walkstart.js`,
  `src/game/interacthandle.js:71`, the fights). Nothing resets it each frame while she stands. So an added yaw cannot be "set afresh every frame" the way
  `swimGroup` sets `rotation.x` (`src/cat/reefswim.js:40`) or `applyWaterLook` sets `rotation.x`/`rotation.z` (`src/cat/waterlook.js`): it must be added and then
  taken out again exactly.
- Three readers care: the bump circle that reads `yaw - cat.rotation.y` and `avatar.rotation.y` (`src/playermove.js:84`, `:221`), the people's touch that reads
  her head box through the head's world matrix (`src/people/reach.js:119`, `src/cat/headbox.js`), and `turnCat`, which reads `cat.rotation.y` every frame to find
  how fast she turns (`src/cat/turn.js:78`, the `step(...)` call at the `dt` line) and would take a spin for a real turn (paws stepping, the tail swinging, the lean).
- `src/cat/turn.js`'s own whole-body bend (the torso's yaw about its centre, the legs' hips and the tail's root riding it, `bend` near `:120`) is capped at
  `TURN.bodyMax = 0.26` rad. Legs and the head are not re-oriented by it. It cannot be a full circle.

The design:

1. **Add the yaw late and take it out before anything reads it.** The yaw is added to `cat.rotation.y` as the last cat-side step of the frame (after
   `animateCat`, `applyWaterLook` and the name tag, in `src/game/avatar.js` where `sm.swimGroup` is called, about `:545`) and removed right after the frame
   is drawn, so that `playermove.js`, `turnCat`, the network and the next frame's logic only ever see her real heading. The record keeps `{ added, wrote }`;
   the removal subtracts `added` only if `cat.rotation.y === wrote` exactly (another writer touched the heading: drop the delta and write nothing).
2. **The spike (build step 0, an hour, no art):** find the seam after the render. If the loop has no "after render" callback, adding one (a few lines in
   `src/main.js`'s frame) is the cost of this motion. **If there is no clean seam, the tail chase is left out** (the fallback below is worse than nothing).
3. **Gates, so that nothing outside her can feel it.** It starts only when: she is standing (`follow`, speed under `IDLE.still`, `src/cat/idlelife.js:46`), no person
   is within 2.5 m (the head box moves in the world as she turns about the group's origin), no hand is on her head or a pet is asked for (`askPet`, `src/cat/askpet.js:20`), nothing
   aims her head (`headAim`, `noticeAim`), she is not in water or on a perch or in the Moon's low gravity (to be re-read at the spike), not in a fight, not on
   a traversal, not in the first walk's guide. A person coming within 1.5 m or any gate closing **cancels it by easing the yaw out to the nearest whole turn
   in 0.15 s** (the yaw is `2 pi n` times an ease, so the nearest whole turn is the end value; the only moment it is not today's heading is mid-event).
4. **What the world sees.** Her place never changes (the group's position is not written). Her heading is `cat.rotation.y` before and after, to within 1e-6, and during
   the 1.6 s the *drawn* cat spins about the group's own origin. Collision and bumps read the group at the start of the next frame, after the removal.
   The people's touch is gated off. Partners and other players never see it (the heading on the wire is the player's, not the group's; remote cats run their own
   seeded copy, in step with nobody).

The fallback (rejected unless the spike fails): spin the drawn parts only, the way `turn.js` yaws the torso, with each leg's hip carried round the body's
centre, `head.rotation.y` and the tail's root following, and the legs' and head's Euler order set to `'YXZ'` while the event runs so the swing axis turns with them. That
touches the legs, the underside, the scars, the worn pieces and the neck fit, and Hagrid's separate rig. It is a far larger change for the same picture. If the
visual yaw cannot be had safely, **leave the tail chase out**, and keep the head shake and the pleased look as a small standing event on their own (about 50 lines).

### Timing (seconds, within the event; two circles shown, one circle is the same with spin 1.0 s)

| Phase | Starts | Length | What moves |
|---|---|---|---|
| notice | 0.00 | 0.30 | head turns back along the flank (`head.rotation.y`, about 0.7 rad), the back curls (`body.rotation.y`, 0.3), the tail's links curl toward the nose (0.5 rad each, 2.5 in all), body dips 2 cm |
| spin | 0.30 | 1.60 for two circles (1.00 for one) | the drawn yaw goes from 0 to `2 pi n` on a smooth in-and-out ease (so it ends at exactly a whole turn); small quick paw steps at 3.4 per second, diagonal pairs (`rotation.x` 0.28 rad) |
| shake | 1.90 | 0.50 | the curl lets go (0.2 s); one quick head shake, 4 wobbles of 0.38 rad, a bell in size |
| pleased | 1.90 | 1.00 | ears forward (`rotation.x` -0.12 on both) in a bell; the tail rises a hair; then the standing idle life as before |

Event length: 2.7 s with two circles, 2.1 s with one. Which one, and which way she turns (left or right), come from the event's own two random values.

### Seeded frequency, never in step between cats

The idle events' own scheme (`slotEvent`, `src/cat/idlelife.js:82`; the channel salts in `CH`, `:60`; a pure hash of the cat's `idleSeed`, no `Math.random`, no clock).
Use the sneeze's window trick (`IDLE.sneeze`, `:45`): a slot of `every` s holds a window of `win` s with chance `p`, and the event is the window's first `dur` s, so two events of one
cat are never nearer than `win` s start to start.

| | `every` | `win` | `p` | Mean spacing | Never nearer than |
|---|---|---|---|---|---|
| kit or apprentice (`roleScale < 1`) | 240 s | 150 s | 0.8 | about 300 s | 150 s |
| grown cat | 240 s | 150 s | 0.25 | about 960 s | 150 s |

So a kit that stands still for ten minutes sees about two, never two within 2.5 minutes. Each cat's slots start at its own offset (`slotEvent` adds `rnd(seed, ch, 0x7ffff)`), and
each cat's own clock runs at its own rate (`idleClock`, `:120`), so two kits in the same den never chase in step. New channel salt: any number not in `CH` (for example 157); the build's test
asserts it differs from the others.

### What never changes

Her place (group position), her heading before and after (to 1e-6), her collision box and bump circle, the people's touch, the save (no key, no save-format number),
the network (no message, no new field), the camera (the group's yaw is not what the camera follows), the sounds (no footsteps are fired by the turn's paw steps, since the step sound is
`avatar.js`'s own clock). No new brain state. It is a layer after the pose, installed with the cat's life (`src/cat/catlife.js`), so the start-up bundle never carries it.

### Reduced motion

**None.** A spin is the strongest vestibular motion in this round; with reduced motion on, the event never runs (the head shake and pleased look alone also stay off, to keep it
simple). `idleLife` already returns before its events when `reducedMotion` (`src/cat/idlelife.js:172`), so the new event is put after that line and gets this for free.

### Hagrid

Left alone: `breed === 'hagrid'` and `!legs[0].userData.folds` return at the top, as `src/cat/stairclimb.js:36` does (`cat.userData.breed === 'hagrid'`), and as `idleLife` does (`:163`).

### Tests a build would add (rows in `test/idlelife.test.js`, which already has "the sneeze" and "the sit-and-scratch" blocks; no new test file)

- A pure function of the seed and `t`: `chaseAt(u, seed values)` returns `{ yaw, head, body, tail[5], legs[4], ear }`; the same inputs give the same numbers; no `Math.random`, no `Date.now` (a source-pin using `readSource`, `docs/pin-tests.md`).
- At `u = 0` and `u = 1` every channel equals today's pose within 1e-6, and the yaw is exactly `0` there (`2 pi n` is **not** the end value stored: the stored value is `0`, so the group's heading is `wrote - added` exactly).
- For a kit over 3000 simulated seconds: at least 5 events; every pair of starts at least 150 s apart; two kits with different seeds never start in the same second; one seed replays the same frames; an adult has about a quarter as many.
- After a full frame (the heading removed), `cat.rotation.y` equals its value before the event, and the group's position, scale and `userData.base` are untouched.
- Gates: no event with a person within 2.5 m, with `askPet` on, in water, with reduced motion, for Hagrid, or while `headLife.w > 0.01`; a gate closing mid-event eases the yaw out within 0.2 s and ends at today's heading.
- `turnCat` is not fooled: with the yaw applied *after* `animateCat`, a replay with the event on shows the same `ud.turn` record as with it off.
- The frozen flat traces (`test/fixtures/flat-trace.*.json`) stay byte-identical (the event only writes drawn parts and the late yaw, never a position).

### Start-up cost

None in the start-up bundle: the code is in the lazy cat-life chunk (`catlife.js`) like `sitscratch.js`. Lazy chunk: about 1.2 kB minified. The late-yaw seam in `avatar.js`/`main.js` is about 6 lines (about 0.1 kB). Under the 0.5 kB rule. A build runs `npm run headroom` to prove it.

### Risk

**The second riskiest of the three, and the one that can be cancelled by its own spike.** The yaw is the only motion here that touches something others read (the group's heading), and a missed
restore would turn her permanently or make a bump read a wrong heading. The mitigations are the exact-equality guard on the removal, the gates (nobody near, no hand), the 0.15 s ease-out
on any gate closing, and the late-add/early-remove order. The picture shows the look works; the spike decides the plumbing.

## 2. The happy trot-skip

### What the child sees

She sees a friend (a person, a clan cat, her partner), stops looking at them, and sets off toward them. For the first two or three strides she bounces: the back rises on each stride
(a hop in the bob), the ears lean forward, the tail goes up and curls at the tip. Then she settles into the ordinary trot. It reads as "I'm so happy to see you".

### Where, and how it is triggered

- `src/cat/gait.js`: `GAIT` (`:45`), `trotShare` (`:60`), `gaitBob` (`:85`, the back's height over its standing height at a stride phase), `walkTrot` (`:94`, returns the stride's phase and keeps `userData.gaitClock = { t, ph, last[4] }`).
  Called from `src/cat/animator.js:939-941`: `const ph = ... walkTrot(...)` then `body.position.y += ... gaitBob(ph, trot)`.
- The friend: `src/cat/headlife.js` already decides whom she looks at (`around`, `:60`; `weigh`, `:81`; the record's `friend` flag and `target`, `:44`, `:125`), sets `ud.greeting` while she looks at a friend standing still (`:159`), and works only for **her own cat** (`ud.walkOf`, `:138`). So the skip is her own cat's, as the greeting tail is. Clan cats, strays and her partner's cat (drawn by their own builds) do not skip. That is said so nobody expects a partner to see it.
- The set-off: `src/cat/startstop.js` (`startStopCat`, `:41`) already notices the first frame of a walk after at least `START_STOP.HOLD` (0.3 s) standing and records `startAt` (`:53`). The skip's trigger is that same moment, **read, not re-detected**: a new tiny record `ud.trotSkip = { at, arm }` is armed when `ud.headLife.friend && ud.headLife.target` was true in the last 1.0 s (a latch on `ud.greeting`) and `startStop.startAt` becomes fresh. A seeded coin on `startAt` (a hash of `idleSeed` and `floor(startAt)`, below 0.6) says whether this set-off skips, and a cool-down of 150 s on the game clock (`t`, not a wall clock) keeps it a treat. Walking *away* from a friend, or with no friend in view, never skips.
- She must also be facing roughly the friend: heading within 0.8 rad of the bearing to `headLife.target` at the set-off (the skip is "toward them"); otherwise no skip.

The skip itself lives in a new `src/cat/trotskip.js`, called from `bodyLook` in `src/cat/catlife.js:17` (after the pose and `gaitBob`, before the neck fit), so `gait.js`
and `animator.js` (start-up code) are **not** edited. It reads `ud.gaitClock.ph` for the stride phase.

### Not double-counting the start lean

`startstop.js` already gives the first 0.3 s of a walk a small nose-down pitch (`START.pitch` 0.05 rad) and a head dip (`START.head` 0.03), a bump zero at both ends (`bump`, `:35`), and
writes `parts.body.rotation.x`. The skip's own body pitch is the *opposite* sign (the front rising: `-0.06 * k`). Rules, each with a test:

1. The skip's pitch and the start lean are **summed, never both at full size**: the skip's pitch term is multiplied by `1 - go` where `go` is the start bump's current value (`bump((t - startAt)/START.dur)`), so over the first 0.3 s the lean is the whole story and the skip's pitch comes in as the lean lets go. The hop in the *height* (`body.position.y`) is not in the start lean, so it is not weighted.
2. The skip's head tilt (-0.05) is zero while the start's head dip is on, for the same reason.
3. The skip begins at 0 (a smooth in over a quarter stride), so at the set-off frame the pose is exactly today's.
4. The stop lean (`STOP`, braking) cannot overlap: the skip is over in about 1 s and a stop needs a walk of at least `HOLD` s.
5. If she stops again within the skip (she met the friend), the skip has `k` multiplied by the walking share and is gone in the 0.18 s `GAIT.settle` (`gait.js`'s own stop).

### Timing (seconds from the set-off; at a trot of 2.1 m/s a stride is 0.305 s: `2 pi / strideFor(2.1).freq`, `gait.js:66`)

| Phase | From | To | What moves |
|---|---|---|---|
| in | 0.00 | 0.08 | the skip's weight `k` comes in on a smooth ease (a quarter stride) |
| skip | 0.08 | 0.37 | `k = 1` (stride 0.25 to 1.2): the back rises up to 3 cm on each diagonal pair (`body.position.y += 0.03 * abs(sin(ph + 0.4))^1.5`; about 2 cm in the picture because the cap is met only at the top), the front lifts (pitch 0.06 rad), ears lean forward 0.12 rad, tail up (the greeting carriage `TAIL_LIFE.greet`, `src/cat/taillife.js:31`, scaled to 0.6) |
| fade | 0.37 | 0.92 | `k` falls to 0 between stride 1.2 and 3.0 on a smooth ease |
| trot | 0.92 | on | today's trot, exactly (the tail returns through `BLEND` (`taillife.js:48`), no snap) |

The skip's length is counted in strides, not seconds, so it scales with the speed (the stride's own clock is `strideFor(speed).freq`, `gait.js:66`, kept as `gaitClock.ph`). At her full pace of 3.5 m/s a stride is about 0.25 s and the skip is about 0.75 s.

### Seeded frequency

A seeded coin (probability 0.6) per set-off toward a friend, and a 150 s cool-down per cat, so a skip is never more than once per 2.5 minutes of game time, and two cats (only her own cat skips, so "in step between cats" cannot arise) differ by seed anyway. Hop height varies per cat by +-15% from the seed. No `Math.random`, no wall clock; the *shape* is a pure function of `(strides since set-off, phase, seed)`, and the trigger is the game's own walk-start event, so the test for "pure function of seed and `t`" is on the shape (below), and the trigger gets its own rows.

### What never changes

Her place and speed (the walk's own physics), her heading, collision, the footstep sounds (`avatar.js` stepPhase), the legs' swing and timing (the skip writes only the body's height and pitch, the head, ears and tail), the save, the network. The skip is **not** a new gait: `GAIT`, `strideFor` and the planted-paw maths in `gait.js` are untouched.

### Reduced motion

The hop and the pitch are **off** (the walk's bob feeds the camera, as the comment above `animateCat` says: "skips the vertical body-bob + slight roll, which is what actually feeds into the camera"). The *shapes* stay as a still mood: ears forward 0.12 and the tail's high carriage for the same second, the way `taillife.js` keeps carriages with reduced motion and scales movements to `soft` (0.35).

### Hagrid

Left alone (`breed === 'hagrid'` or no folds returns first; his gait stays today's full swing, as `gait.js`'s header says). Hagrid has no `headLife` friend record anyway (`headLife` returns for Hagrid, `:138`).

### Tests a build would add (rows in `test/catgait.test.js`, which already imports `GAIT, trotShare, gaitBob, strideFor`)

- `skipAt(v, ph, seed)` is a pure function: same inputs, same output; `skipAt(0, ...)` is zero in every channel and `skipAt(3, ...)` is zero within 1e-6, so the start and end equal today's trot.
- Over the skip, `body.position.y` never exceeds today's `gaitBob` plus 0.03 m, and never falls below today's (the hop only adds).
- No double count: at the set-off, with `startAt` fresh, the sum of the skip's and the start lean's pitch at every frame of the first 0.3 s is at most `START.pitch` in magnitude; the head's sum is at most `START.head`.
- The trigger: no skip without a friend latched; no skip when facing away; no skip within 150 s of the last; with the coin at 0.6, about 60% of a thousand seeded set-offs skip (within a stated band).
- The legs are byte-identical to today's trot during the skip (`leg.rotation.x`, `.z`, `userData.gait` equal with the skip off and on).
- Reduced motion: `body.position.y` equals today's exactly; ears and tail carriage as stated.
- Flat traces byte-identical.

### Start-up cost

None in the start-up bundle: `trotskip.js` is in the lazy chunk next to `catlife.js`, and `gait.js` and `animator.js` are not edited. Lazy chunk: about 0.8 kB minified. (Putting the code in `gait.js` instead would add the same to the start-up bundle, which is why it is not.)

### Risk

**The lowest of the three.** It writes only drawn parts the pose resets next frame, on a trigger that already exists. The two real risks are the double-count with the start lean (handled by the sum rule and its test) and the friend latch being wrong (a skip with no friend: harmless, a mild "happy" beat). The hop is bounded by a test, and the legs, which carry the foot-planting work of the gait rounds, are not touched.

## 3. The swimmer's head bob

### What the child sees

In the water she paddles, and today her head is held high and still. Each stroke her head now rises a little on the pull and dips on the recovery, the way a swimming dog's or cat's does, the chin just over the surface the whole time, the whiskers laid back. It is small and it makes the swim read as effort.

### Where

- `src/cat/swimpose.js`: `STROKE` (`:22`), `strokeAt(u)` (`:51`, one leg at `u` of its cycle: the pull is `STROKE.power`, 0.36 of the cycle, then the recovery), `swimLook` (`:117`) keeping the record `userData.swimLook` with the stroke phase `r.ph` (summed so a change of pace never jumps). Today the head is "held high and still, nose up: nothing of the stroke reaches it" (header, `:4`); `paddle` writes `v[5] = STROKE.noseUp` for the head's pitch. `swimLook` runs from `bodyLook` (`src/cat/catlife.js:17`) **before** the neck is fitted.
- The neck: `fitNeckSkin` and `fitNeck` run after `bodyLook` in `animateCat` (`src/cat/animator.js:185-186`; definitions `:625`, `:601`) and call `layNeck` (`src/cat/neck.js:101`) with the head's and body's matrices, so **a head moved in `swimLook` pulls the neck with it**; the mock-up picture shows it joined across the whole stroke. The neck is the part to watch in review (a 1.6 cm lift is well inside what `layNeck` already accepts for the sit's `NECK.SIT_DIP`).
- The Reef: `src/cat/reefswim.js` (`swimDo`, `:21`; `swimGroup`, `:40`) is a *separate* swim pose, only for her own cat while she floats, and `swimLook` steps aside for it (`ud.swimDo` set, `:121`). Its legs run on `w = t * a` at 6 rad/s (`:33`), not on `STROKE`'s clock.

### The design

A pure `bobAt(u)` in a new `src/cat/swimbob.js`: `x = cos(2 pi (u - 0.18))`; the head's height is `0.016 * x` metres (a dip is as big as the rise), and the head's pitch `+0.09 * x` rad (nose a little up as it rises; `+` is nose up in this file, `STROKE.noseUp`, `swimpose.js:30`). `u` is the front-left leg's cycle (`r.ph`), so the head is highest in the middle of the pull, as in the mock-up. Applied in `paddle` (the `v[3]` head height and `v[5]` pitch channels it already blends, so the wade-to-swim blend `STROKE.blend` (0.4 s) already eases it in and out, and it adds no new snap) and scaled to 0 when treading water (`m` near 0: a calm tread does not bob) and by `m` between, as the roll and lift are.

- **Chin above the water.** The test asserts that over a whole stroke the head box's lowest world y minus the waterline (`WATERLINE` 0.04 in `src/cat/waterlook.js`, plus the cat's own float bob `BOB`, 0.012 m) stays at least 1 cm for every breed's measured head, using `headBoxIn` (`src/cat/headbox.js`). If a breed fails, its bob is scaled down by `clamp(margin / 0.016)`, per cat, from its measured head (the cat's `waterFit`).
- **Whiskers back.** The whiskers are one fixed `LineSegments` that nothing moves (`src/cat/cathead.js:182-206`). The queued job `cat-whisker-quiver` adds `src/cat/whiskerlife.js` to move them; the swim bob **uses that lever when it exists** (a "swept back 15 degrees" state in the water) and otherwise leaves the whiskers out. It is not drawn in the mock-up.
- **The Reef.** Her own cat afloat in the Reef is drawn by `swimDo`, which sets `head.rotation.x` outright with `mix(...)`. The same `bobAt` can be added to it (a pitch term only, from `w * 6 / (2 pi)`, no height) in a second small step; a shared pure `swimbob.js` (not an import of `swimpose.js` from `reefswim.js`) keeps `npm run cycles` clean. Treat the Reef as optional in the first build.
- **Per cat, not in step.** `r.ph` starts at `(t * rate) % 1` per cat on its own clock and is summed after; the bob amplitude is scaled by `0.85 + 0.3 * rnd(seed, ch, 1)` from the cat's `idleSeed`, so two cats afloat together do not bob in unison.

### Timing (one stroke at the paddle rate, `STROKE.swim.rate` 1.25 strokes/s, so 0.80 s; a tread is 1.54 s and bobs at 0)

| Stroke fraction | Seconds | Head height | Head pitch |
|---|---|---|---|
| 0.00 | 0.00 | +0.007 (rising) | +0.04 |
| 0.18 (front paw mid-pull) | 0.14 | **+0.016, the top** | **+0.09 (nose up)** |
| 0.43 | 0.34 | 0 (crossing) | 0 |
| 0.68 (recovery) | 0.54 | **-0.016, the bottom** | **-0.09 (nose down)** |
| 0.93 | 0.74 | 0 (crossing) | 0 |
| 1.00 | 0.80 | +0.007 | +0.04 |

### Seeded frequency

**It is not a rare event; it is locked to the stroke.** A bob once every two or three minutes would read as a glitch, so the "at most once per 2-3 minutes" rule is met the other way: the bob exists only while she paddles (`moveSpeed > 0.1`), never treading, and is different per cat in phase and in size (above). The pure function of the seed and `t`: `bobAt(u, k)` with `k` from the seed.

### What never changes

Her place, heading, speed, the waterline and the sink (`waterlook.js` is not read or written), the paddle's legs, the roll, the lift and the tail (all `STROKE`), the save, the network, the camera. The head moves 1.6 cm up and down; its world box moves with it, and the water-touching bump (the people's touch of her head) does not run in the water.

### Reduced motion

**Scaled to 0.4.** The stroke's legs stay (reduced motion keeps "smaller legs, tail and steering", header `:15`) and the head moves 6 mm, so it still reads as a swimmer's head without a rhythmic vertical motion near the camera. (The roll and lift are already off with reduced motion; this one is the smallest of the three, so it keeps a trace.)

### Hagrid

Left alone: `swimLook` returns for a rig without folds (`:122`: "Hagrid"), and his plain pose stays. No change to `src/cat/henfight.js` or his float.

### Tests a build would add (rows in an existing swim test; `grep -ln swimpose test` finds it; no new file)

- `bobAt(u)` is periodic (`bobAt(u + 1) === bobAt(u)`), bounded (`|h| <= 0.016`, `|pitch| <= 0.09`), a pure function of `(u, k)`.
- The mean over a stroke is 0 within 1e-9 (the head is not lifted on average: the mean head height equals today's within 1e-6 over a whole stroke).
- At the start of the blend (`r.m` 0, treading) every channel equals today's within 1e-6; at the end of the water (`state !== 'swim'`) the wade's pose is the pose's own, untouched (`swimLook`'s "a settled wade is the pose's own", `:150`).
- The chin test above: lowest head point at least 1 cm above the surface for every breed in `BREEDS`, at the worst point of the stroke.
- The neck: `layNeck` receives a head within its limit (the neck's stretch ratio stays under today's maximum in the sit), at the top and the bottom of the stroke.
- Two cats with different seeds differ at the same `t`; one seed replays the same frames; reduced motion is 0.4 of the full size.
- The Reef's pose (`swimDo`) is unchanged if the Reef step is not built (byte-identical head channels).

### Start-up cost

None in the start-up bundle: `swimpose.js` is in the lazy cat-life chunk, `swimbob.js` joins it. About 0.4 kB minified. (`reefswim.js` is lazy too, loaded the first time a place has a float, `src/game/avatar.js`.)

### Risk

**Low to medium.** The head's height feeds the neck fit, so a bob too large shows as a stretched throat, and a head too low dips the chin into the water (both have tests). The bigger risk is **visibility**: at 1.6 cm the owner may find it too quiet; the dashed guide in the picture exists for that. The amplitude is two numbers in `STROKE` (`bob.rise`, `bob.pitch`), so a re-tune after a look is a one-line change.

## Order and overlaps

- **Round 1's head tilt and this round's tail chase** both write `head.rotation` through `turnHeadInPlace` (`src/cat/turn.js:144`; head turned about its box's middle, so the head stays where it was on the ground). They are never on together: the tail chase's gates include `headLife.w > 0.01` (the glance, where the tilt lives, `src/cat/headlife.js:157`) and a glance does not start during the event (`free` in `look`, `:115`). The build adds the event's `w` to `look`'s `free` test.
- **The meerkat peek** (round 1) and the tail chase are both standing idle events: they use different salts and the chase's gate includes "no other idle event running" (a per-cat `ud.idleEvent` flag, set by whichever starts first; the sneeze and scratch already skip while the head looks at something).
- **The trot-skip and the start lean** are in "Not double-counting" above.
- **The head bob and the sunny roll** never meet (one is in the water, one is for a dry cat in daylight).
- **The whisker job** (`cat-whisker-quiver`) lands first or after; the bob works either way.

## Recommended build order, with a weight for each

(Weights as the other jobs: 1 is a small look build of about an hour; 2 is a morning with a spike.)

1. **Swimmer's head bob. Weight 1.** One pure function and three lines in `paddle`; a real picture to approve; nothing outside the swim layer reads the head's height. Reef step optional (weight +0.5 later).
2. **Happy trot-skip. Weight 1.5.** A new lazy file and a trigger that already exists; the double-count test is the work. Own cat only.
3. **Tail chase. Weight 2, spike first.** Step 0 (an hour, no art) finds or adds the "after render" seam and decides *go* or *leave out*; the event itself is about 130 lines and the most tests. Last, because it is the only one that can be cancelled.

Total about 4.5 build-weight units. All three are look only: no save key (no `docs/save-format.md` number), no new brain state, no network field, no `features/editions.json` line (they are not new places, settings or switches), no change to the flat traces.

## What this pull request changes

`docs/superpowers/specs/2026-12-10-cat-motion-round-2-design.md` (this file); three pictures under `docs/superpowers/specs/img/cat-motion-round-2-*.png`; and the throwaway picture page `tools/verify/cat-motion-round-2.html`. Nothing under `src/` or `test/`; no baseline.
