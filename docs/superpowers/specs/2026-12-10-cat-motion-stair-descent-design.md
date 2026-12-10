# Cat motion, down a stair: braced fore paws, haunches low, a small hop off the last step

Status: DESIGN ONLY, 2026-12-10. No code under `src/`, no test, no save change in this pull request. The owner approves from the three
sheets below; a build is queued when the merge queue has room. The climb it mirrors is `src/cat/stairclimb.js`
(`2026-12-07-cat-gait-design.md`). Rounds 1 to 10, the kitten and the review of the set (`docs/reviews/2026-12-10-cat-motion-set.md`,
open pull request) were read: none draws anything for a descent. The nearest is round 3's look over the edge (a **drop hop**, not a
stair), and round 2's trot-skip (a hop on the flat after greeting a friend, not on a stair).

## What happens today

On the way down (`stairclimb.js:6`) she does the plain walk, pitched to the rail by `traversalrun.js` `lateTouches`, and the only
change is the head tipping down by `CLIMB.head` (0.14 rad). `climbShare` is already negative going down (`-1` on a Lighthouse flight),
but every other line of the layer is gated on `up = max(0, s)`.

The Lighthouse flights are the only stairs: three of them, 10.14 m each, 1 m of flat ledge at both ends (`lighthouseplan.js`,
`STAIR`), walked at `STAIR_SPEED` 2.4 m/s. A descent is about 4 s per flight.

## OWNER READ BEFORE ANY BUILD

1. **Pick which of the three you want.** Recommendation: all three as one build (one function, one test file), weight 2. If only one,
   take **haunches low**.
2. **The changes are small.** The cat seen from the walk camera is small on screen, and on the sheets the brace is the hardest to
   tell from today's walk. The tail going up in "haunches low" is what reads first. The values below are already stronger than the
   first draft; a build should record the real walk and may push them further, within the paw test.
3. **No shorter step.** The brief suggested one. A pose layer cannot shorten the stride without the paws sliding (the stride's speed is
   fixed to the ground speed, `gait.js` `strideFor`). It would need a gait change in the start-up bundle, or a slower stair speed,
   which is gameplay. Neither is proposed.

## Pictures (mock-ups, the real cat)

The real `buildCat('tabby')`, walked by the real `animateCat` and `stairClimb` on a drawn flight at 1 in 3.3, with a prototype of
each motion added (`tools/verify/cat-motion-stair-descent-proto.js`). Page `tools/verify/cat-motion-stair-descent.html`, shot by
`tools/verify/cat-motion-stair-descent-shot.mjs`. Rows: today (side), proposed (side), proposed (3/4). Six frames each.

| Sheet | File | What to judge |
|---|---|---|
| 1 braced fore paws | `docs/superpowers/specs/img/cat-motion-stair-descent/strip-brace.png` | Do the fore legs reaching further out read as "propping herself", or just as a longer step? |
| 2 haunches low | `docs/superpowers/specs/img/cat-motion-stair-descent/strip-haunches.png` | Is the tail up and the rump sunk a cat going carefully down? |
| 3 hop off the last step | `docs/superpowers/specs/img/cat-motion-stair-descent/strip-hop.png` | Frames 3 and 4: is the little spring onto the ledge nice, or does it look like a stumble? |

The drawn steps, camera and lighting are the mock-up's own, not the Lighthouse's.

## How each is laid over the walk

All three go inside `stairClimb(cat, dt, t, reducedMotion, pitch, speed)`, after the climb's lines, with `down = max(0, -c.s)`. So
they run AFTER the pose, from `traversalrun.js` `lateTouches`, only on a `'stair'` crossing, as the climb does. They write the
`position` and `rotation` of her parts (`body`, `head`, `tail`, `legs`; the chest piece is a child of `body`) and the hind legs'
limb vertices. They never write the cat's group (`cat.position`, `rotation`, `scale`), so the rail, speed, collision, the save and the
flat traces cannot change. The next frame's pose rewrites every part place used here (checked in a throwaway probe, walking and still,
with and without reduced motion), so nothing piles up.

**What reads her parts.** A bump with a person reads the head's and body's world `x, z` (`playermove.js` `catPoints`). The brace and
the crouch leave the head's place alone; the body's pitch, and its 1.6 cm drop inside the pitched group, move its ends by about 5 mm.
The hop moves parts **only in `y`**, on the ledge, where the group is level. So `userData.drawnShift` is not needed (the climb's bob
change is of the same order); a build that adds any `x` or `z` move must use it.
A thing on her head or back rides its parent and moves with it, which is right.

### 1. Braced fore paws

| Part | Change at `down` = 1 |
|---|---|
| fore legs `rotation.x` (+ is forward) | `+0.24`, plus `0.08 x` the swing's forward share |
| `body.rotation.x` (+ is nose up) | `+0.03` |

The swing share is read as the climb reads it (`rotation.x / userData.gaitAmp`). The fore paw lands further out ahead and props her.

### 2. Haunches low

| Part | Change at `down` = 1 |
|---|---|
| hind legs | `giveLeg(leg, true, 0.7, w)` (`cat/landgive.js`) with `leg.position.y -= 0.7 x giveLift(leg, true)`: the hip sinks about 5.6 cm and the paw stays put |
| `body.rotation.x`, `body.position.y` | `+0.11` (back nearer level), `-1.6 cm` |
| `tail.rotation.x`, `tail.position.y` | `-0.45` (up, as a counterweight), `-3.2 cm` (the root rides the rump) |

The knee and hock bend is the landing's own shape, so no new geometry is made. `w` is the leg's current stride bend
(`leg.userData.stride.w`), so the walk's swing stays on top. `giveLeg` sets `stride.w` to `NaN`, so `stride.js` writes the plain leg
again on the next frame. A leg with no `stride` or `folds` is skipped.

### 3. The hop off the last step

When the eased share rises past `-0.3` from below (she has just left the slope), and this flight's coin says yes:

| `u` = time / 0.3 s, `k = sin(pi u)` | Change |
|---|---|
| `body`, `head`, `tail`, all legs `position.y` | `+5 cm x k` |
| fore legs `rotation.x` | `+0.45 x k x (1 - u/2)` (reaching for the ledge) |
| hind legs `rotation.x` | `-0.55 x k x (1 - u/2)` (trailing) |
| `body.rotation.x` | `+0.12 x k` |

At speed 2.4 the share passes `-0.3` at progress 0.061 of the crossing, just after the slope ends, so the hop is over the ledge. If
the crossing ends (she steps off) the layer stops and the next pose is the plain walk. It never starts going up, standing
(`speed < 1.2`) or on the level without a flight behind it. Hang the landing's give (`giveLeg`, fore, 0.35 at touch-down, 0.1 s) on it
only if the recording shows the touch-down is stiff.

## Grade

The same as the climb, mirrored: `down` starts at a rail pitch of `-CLIMB.from` (0.06 rad) and is whole at `-CLIMB.full` (0.24 rad),
eased at `CLIMB.ease`. A Lighthouse flight (about -0.29 rad) is whole. The hop also needs the share to have reached `-0.6` before it
fell back, so a short dip never hops.

## Seeded frequency

- Braced paws: every descent, as the climb is.
- Haunches low: every descent. Its strength is per cat, `0.7` to `1.0` x the table (hash of `userData.idleSeed`), so a partner's cat
  does not move in step.
- The hop: a coin of 0.4 on `rnd(seed, 310, n)`, `n` counting the flight ends this cat has reached. About one flight in two or three.
  Salt 310 is unused in `src/cat` and named by none of the open designs read.

No `Math.random`, no clock. The record `cat.userData.stairClimb` gains `n`, `hop` (its start time, or -1) and `deep` (the deepest
share since the last ledge). Nothing is allocated per frame.

## Reduced motion

The climb under reduced motion is a held pose (the means of the reach and push, no bob change). The descent is the same kind:
brace held at `fore 0.24 + half of reach`, no swing following; haunches at **half** strength, held; the tail's lift held at half;
**no hop**. Today's reduced-motion descent is the head tip only. If the owner prefers it left like that, it is one line.

## Never touched

The cat's group; her speed and the crossing's rail; the head's place except the hop's `y`; the camera; collision; the save and the net
pose; `test/fixtures/flat-trace.*.json`. Hagrid and rigs with no folds get nothing, as for the climb.

## Cost and start-up

All of it is in the lazy `stairclimb.js` (first stair only), plus an import of `landgive.js`, already lazy (the jump poses load it; the
bundler will share the chunk). Start-up growth 0; run `npm run headroom` to confirm. About 0.5 to 0.7 kB gzip in the stair's chunk.
Per frame while descending: two hind legs' vertex blends (about 220 points, as a landing does, but for the whole flight) and a few
additions. No new triangles, no new draw calls. If the two legs' re-send shows on an older iPad, step the give in thirds, as crowd
legs do. `stairclimb.js` is 66 lines, so no file or function limit is near; if the function passes about 60 lines, lift the descent
into `stairDescend` in the same file.

## Tests a build adds (rows in `test/catstair.test.js`, no new file)

- Going down at pitch -0.28 the fore legs reach further forward, the hips are lower, the back is more nose-up and the tail higher than
  the plain walk; going up and on the level every part equals today's.
- The existing "walking down" paw test passes **unchanged** (lowest paw within 3 cm of the rail, none sunk past 3 cm). With these
  values the prototype measured on all three flights: lowest -2.0 cm, highest float 0.9 cm (today -1.7 and 0.6). Run it with the hop
  forced on too: it starts at progress 0.061, outside the test's 0.1 to 0.9.
- The head's and body's world `x, z` differ from the plain walk's by under 1 cm in every frame of a descent.
- The hop is a pure function of (seed, flight count); it fires at most once per ledge, never going up, never under reduced motion; at
  its end every part equals the plain pose.
- Reduced motion: the additions do not follow the stride (the existing frozen-delta row, with pitch -0.28).
- Hagrid and a bare group: untouched (the existing row, with a negative pitch).
- The next walk frame off the stair has the hind legs' vertices exactly standing or striding (no give left behind).

## Switch and editions line, when built

`?stairdown=0` turns the three off (they ship on, as the climb did, once the owner has approved the pictures). The build adds to
`features/editions.json`:

```json
{"id":"cat-stair-descent","kind":"system","desc":"Lifelike cat: braced paws, low haunches and a small hop going down a stair","switches":["?stairdown"],"default":"on; ?stairdown=0 turns it off","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"}}
```

If the owner would rather try it first, the other form is `"default":"off; ?stairdown=1 turns it on"` with `flag` statuses.

## Not decided here

- The Roofs and the old house have `kind: 'stair'` entries in their plans that are not traversal crossings; whether they should ever
  get these motions is for later.
- A sound for the hop's touch-down: the sound work's.
