# Cat walk and trot: a real cat's gait (design, 2026-12-07)

The owner's standing goal: more lifelike cats, with more lifelike motion. This page covers the walk and the trot (the jump is
separate: branches `cat-jump`, `cat-jump-2`). Round 1 is built (`src/cat/gait.js`); round 2 waits for a decision because it
changes things round 1 had to leave alone.

## Status (audit, 2026-12-19; the design text below is unchanged)

Checked against `src/cat/gait.js` and `src/cat/animator.js` on `main`. The header above ("round 2 waits for a decision") is out of
date: round 1 is built, round 3 (the bound) is built, and **items 1, 2, 4 and 5 of round 2 are built** (some by a different route than
the one written below). Items 3, 6, 7, 8 and 9 still wait.

**Round 1: built** (PR #319, commit `a5f317ca2`). Its constants still match the text: `trotFrom` 1.8 and
`trotTo` 2.8 (`gait.js:52`), `walkBob` 0.8 cm and `trotBob` 2.8 cm (`:53`), `track` 0.1 / 0.08 rad (`:55`), `settle` 0.18 s (`:56`).
`gait.js` is now 179 lines, not "~90" (it also holds round 2 items 1-2, the bound, the kitten and the elder cat).

**Round 2, by item number:**

| # | Item | State | Where |
|---|---|---|---|
| 1 | Plant the paws | **Built**, PR #434 (kitten version: #1605) | `gait.js:38-47` (the idea), `:81-107` `strideFor` (freq = pi x duty x speed / (leg x sin amp)), `:144-164` `walkTrot` |
| 2 | Longer stance than swing | **Built**, PR #434 | `duty` 0.65 walking, 0.5 trotting (`gait.js:57`, `:101`); the phase warp is `legPose` (`:113-117`) |
| 3 | Roll once a stride toward the planted side, spine flex (yaw), shoulders rising and falling | **Waits** | The roll is still `sin(t * freq * 0.5) * 0.03` (`animator.js:922`). The bound's pitch (`gaitPitch`, `gait.js:135`, PR #1747) is a spine rock in the bound only; it is not the walk or trot spine flex. No shoulder-blade morph exists |
| 4 | Turning: head, then shoulders, then hips | **Built**, PR #336, by drawn parts only | `src/cat/turn.js` (`turnCat`, called at `animator.js:119`; the heading `rotation.y` is never written, so the bump needed no unblock) |
| 5 | Starting and stopping weight shift | **Built**, PR #596, drawn parts only | `src/cat/startstop.js` (`startStopCat`, `animator.js:119`); the stop settle of round 1 is `settleLegs` (`gait.js:169`) |
| 6 | Head bob and steadiness | **Waits** | `headlife.js:3` states the head is held still by design; no counter-turn against the roll |
| 7 | Gallop (5.4-7 m/s) | **Waits** (partly met) | The trot-to-bound blend (round 3, PR #1747) stops at her full pace 3.5 m/s (`boundTo`, `gait.js:52`); no rotary gallop for zoomies or chases |
| 8 | The roll's own clock | **Waits** | Same line, `animator.js:922`: still on `t x freq x 0.5`, not `gaitClock.ph` |
| 9 | Tail locked to the stride | **Waits** | The tail's sway is `0.1 + moveSpeed * 0.03` on its own clock (`animator.js:929`); `taillife.js` reads no stride phase. (The stride's clock it needs exists: `userData.gaitClock`, also read by `trotskip.js:89` and `stairclimb.js:97`.) |

No open pull request claims a waiting item. Open "cat motion" PR #1740 is the sunny roll (a lying-down roll, not the walk's roll). The
trot-skip (#1311) is round 2 of the *other* series (`2026-12-10-cat-motion-round-2-design.md`), not this spec's item 2.

**The measured table below no longer describes the game.** It is the state before round 1. Today, by the code (formulas, not re-measured
with `tools/verify/cat-gait.html`): the walk's bob is 0.8 cm, not 2.8 cm; the planted paw moves back at the ground speed by construction
(slip about 0, was 0.33-0.38); the hind legs slide to a trot between 1.8 and 2.8 m/s, so the "same lateral walk at 3.5 m/s" row is gone
(she trots, then bounds); the legs run on the stride's clock, so they no longer spin at a start or stop; stopping settles over 0.18 s.
Still true: the roll runs once per two strides at +-0.03 rad (item 8), the head does not bob (item 6), the tail sways on its own clock (item 9).
The strides' sound is untouched: `avatar.js:493` `stepPhase` is still separate from the stride's clock.

**Planted paws, round 3 (2026-12-21, look only): built.** `src/cat/planted.js` holds each paw that is on the ground at the spot the
ground gave it (an anchor in the cat's frame; the hip angles are solved to put the paw back on it), steps a paw ahead when a stride
outruns the leg's reach, and puts the last paws down at home when she stops or turns on the spot. Measured by
`test/helpers/pawdrift.js` (numbers pinned in `test/pawdrift.test.js`): the worst drift of a planted paw fell from 6.6 cm (start),
13.9 cm (stop) and 29.5 cm (turn on the spot) to 1 cm or less on the ground (the stop's whole-stance figure is 3.8 cm: a paw
lifting off), and the steady walk from 1.0 cm to under 0.1 cm. Pictures:
`node tools/verify/cat-planted-paws-shot.mjs`. A walk the group's position does not follow, and crowd cats, keep the old gait.

**Decisions the owner must make for what waits:**

- **Items 3 and 8** (the roll toward the planted side, spine yaw, shoulders, and the roll on the stride's clock): they move the body's matrix
  that `playermove.js` bumps people with. Choose: (a) let the bump read the cat's rest pose, a one-time change HQ must sign off (the original
  proposal), or (b) do them as drawn parts only, the way turning and starting were done, leaving the bump alone. Without either, they stay waiting.
- **Item 6** (head bob): it moves the head that the mouth's carry and people's gaze read; same choice as above, or leave the head still.
- **Item 7** (gallop): whether zoomies and chases, above her 3.5 m/s walking pace, should look different from the bound at all; it needs item 3's spine flex to read.
- **Item 9** (tail): whether the tail should lock to the stride (the clock exists) or keep its own sway; a small, low-risk look change.

## How she walks today (measured)

The strips come from `tools/verify/cat-gait.html` (one stride in 12 frames, side, 3/4 and rear views, a scrolling ground, paws in
stance marked, a gait diagram under the strips, and the numbers below in its header). `?ramp=start|stop` draws her start or stop
instead, at 60 fps, as `player.js` eases her speed, ten minutes into a walk.

| | Walk (1.4 m/s, a stray's wander) | Her pace (3.5 m/s) |
|---|---|---|
| Footfalls | lateral sequence LH, LF, RH, RF, hind 25% ahead of its fore: right | **the same lateral walk** (a fast walk/amble, not a trot) |
| Body bob | 2.8 cm, lowest as the front legs pass under | 2.8 cm |
| Body roll | +-0.03 rad, but **once every two strides** (`t * freq * 0.5`) | the same |
| Paw slip | a planted paw moves back at **0.38** of the ground speed | **0.33**: the paws skate forward |
| Head | perfectly still (it does not ride the body's bob) | the same |
| Tail | sways on its own 2.6 rad/s clock, not the stride's | the same |
| Speeding up / slowing down | legs swing on `t * freq(speed)`; with `t` the walk's clock, each change of speed **spins the legs 0.5 - 1 rad a frame** for the half second she takes to start or stop | the same |
| Stopping | at 0.1 m/s the legs snap from a 0.26 rad swing to standing in one frame | the same |

Turning: the whole cat turns as one (`avatar.rotation.y` is set from her velocity); nothing leads.

## What a real cat does

- **Walk**: lateral sequence (left hind, left fore, right hind, right fore), each foot on the ground about 60-70% of the stride;
  the hind paw lands in or near the fore paw's print ("direct register"); the shoulder blades rise and fall over the planted fore
  legs; the back stays nearly level; the head is steady with a small bob; the spine flexes gently side to side; the tail is carried
  loosely with a slight sway. Paws land close under the midline.
- **Trot**: diagonal pairs (left fore with right hind), each foot down about half the stride; the back dips as each pair takes the
  weight; more spine flex; the tail steadier.
- **Turning**: the head turns first, then the shoulders, then the hips.
- **Starting**: the weight shifts forward (head and shoulders lower, a push from the hind legs) before the first step; **stopping**:
  the weight rocks back, the fore legs brace, the last step finishes and the feet come together.

## Round 1 (built): look only

Kept exactly: her speed, walkGait's stride (its frequency and amplitude for a speed, so how far and how fast a paw goes), turning,
gameplay, `test/fixtures/flat-trace.gameplay.json`, triangles. Also kept: **everything a bump, a carried thing or a person reads**.
`playermove.js` bumps her against people with her body's and head's world matrices (x and z), the mouth carries things on the
head's, the people's gaze and touch read the head. So round 1 moves only the legs, the body's height and nothing else; a test
(`test/catgait.test.js`) holds the body's x, z, turn and roll and the head's place and turn to today's values in a walk.

In priority order (biggest win first):

1. **The stride's clock.** The legs' phase runs on, `freq x dt` a frame; at a steady speed it is today's `t x freq`. No more
   spinning legs on every start and stop (measured: 0.5-1.0 rad a frame before, under 0.1 after).
2. **Walk to trot.** Above 1.8 m/s the hind legs' phase slides a quarter stride later, so by 2.8 m/s (and at her full pace) she
   trots in diagonal pairs; strays and clan cats at 0.75-1.5 m/s keep the lateral walk.
3. **The back.** Walking, a nearly level back (0.8 cm, highest as the fore legs pass under the shoulders); trotting, today's
   2.8 cm dip as each diagonal pair lands.
4. **The track.** Walking, each leg leans in at the hip (0.1 rad fore, 0.08 hind): the paws come in under her, which reads most from
   the walk camera behind her.
5. **The stop settle.** Stopping, the legs ease from their last swing to standing over 0.18 s instead of snapping there.

Where: cats with folds (every cat, not Hagrid), in a walking `follow` and the walking shake. The stalk, the wade, the swim, the
fights and Hagrid keep today's gait. `animator.js` keeps its line count (the code is in `src/cat/gait.js`, ~90 lines, in the
start-up bundle because every cat walks from the first frame).

## Round 3 (built, 2026-12-18): look only: the bound

Above `trotTo` (2.8 m/s) up to her full pace (3.5 m/s), the trot gives way to a bound by smooth share
(like `trotShare`): all four paws reach out and push together (the leg pairs stay in phase from the trot),
the spine flexes and extends with the stride (pitch rocking), the body bobs higher as the energy increases,
and the tail streams out behind. The head stays level, and nothing a bump, a carried thing or a person reads moves
(the body's x, z, turn and roll, the head's place are unchanged). Stalk, wade, swim, fights and Hagrid keep today's.
Reduced motion drops the pitch and body bob.

## Round 2 (needs a decision: each changes something round 1 froze)

In priority order:

1. **Plant the paws** (the biggest remaining fault). A planted paw moves back at a third of her speed, so every cat skates.
   Retune walkGait's stride for a speed (longer, slower strides: amplitude and frequency) so the stance speed matches the ground
   speed; with that, direct register (the hind paw into the fore print) can be tuned by the stride length. Changes "foot speed"
   by definition, and the footstep rhythm (`avatar.js` stepPhase is separate, so the sound would not follow unless tied to it).
2. **Longer stance than swing** (walk duty factor ~0.65, trot ~0.5): warp each leg's phase so it spends longer on the ground.
   Changes how fast a paw moves within the stride.
3. **Roll once a stride, toward the planted side**, and **spine flex** (a small body yaw, more at the trot), **shoulders rising and
   falling**: the roll and yaw move the body's matrix that `playermove.js` bumps people with; the shoulder blades need a torso
   vertex morph (the torso is one mesh) and must leave the cached body box alone. Unblock all three at once by having the bump read
   the cat's rest pose rather than the animated one (a tiny one-time change to people-bumping that HQ should sign off).
4. **Turning: head, then shoulders, then hips.** Needs her yaw rate (a per-cat memory like the stride's clock) and moves the head
   and body (the bump, the mouth's carry, people's gaze). Same unblock as 3.
5. **Starting and stopping weight shift**: a forward lean and push on the first step, a rock back and brace on the last; the
   first step's swing eased in (round 1 only settles the stop). Moves the body's pitch (same unblock) and the start changes foot
   motion for a few frames.
6. **Head bob and steadiness**: a small bob with the fore stance, counter-turned against the body's roll. Moves the head.
7. **Gallop** for zoomies and chases (5.4-7 m/s): a rotary gallop needs the spine's flex and extension (3) to read.
8. **The roll's own clock**: today's roll still runs on `t x freq x 0.5`, so it jitters (+-0.03 rad) while she speeds up; moving it
   onto the stride's clock changes the body's matrix (3).
9. **Tail**: sway locked to the stride needs the stride's clock (done) plus a damped follow so its phase does not jump at a start;
   a steadier tail at the trot.

## Verification

- `tools/verify/cat-gait.html`: frame strips and numbers; `?ramp=start|stop` for the start and stop.
- Before/after sheets: `tools/verify/cat-gait-pics/` (not in git): walk, trot, start/stop, track, and `sheet.png` with all four.
- `test/catgait.test.js`: the lateral walk at 1.4, diagonal pairs at 3.5, the same reach and cadence at every steady speed, no
  leg jumps while speeding up or slowing down ten minutes in, the stop settle, the track, the bob, nothing a bump reads moves,
  Hagrid/stalk/wade unchanged, determinism.
