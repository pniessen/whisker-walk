# Cat walk and trot: a real cat's gait (design, 2026-12-07)

The owner's standing goal: more lifelike cats, with more lifelike motion. This page covers the walk and the trot (the jump is
separate: branches `cat-jump`, `cat-jump-2`). Round 1 is built (`src/cat/gait.js`); round 2 waits for a decision because it
changes things round 1 had to leave alone.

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
