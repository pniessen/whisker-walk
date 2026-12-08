# The cat's jump: look and feel like a real cat (2026-12-07)

Part of the evergreen goal: more realistic cats, more lifelike motion. The owner: the jump "in particular needs work".
He approves cat changes from pictures: the before/after strip is `tools/verify/verify-catjump.html`
(`?old=1` draws today's jump; `breed=`, `dressed=1`, `hop=`), pictures under `tools/verify/catjump-pics/` (not in git).

## What drives the jump today

- **The pounce** (the jump button on open ground): `game/interactactions.js` sets `session.pounceTime = arc.time` (0.3 s;
  the Moon's is longer) and `player.js` lifts the drawn cat by `hopOffset`, a parabola 0.35 m high (0.9 m with Spring
  Paws), render only. When the timer runs out `game/avatar.js` plays the thump and holds `'land'` for 0.12 s.
- **A perch climb drawn as a jump** (`climbarc.js`, `session.climbT`, 0.28-0.6 s) shares the `'pounce'` pose and the thump.
- **A traversal hop** (`traversal.js` HOP: leap, climb, drop): a crouch phase drawn as `'stalk'`, the air as `'pounce'`,
  the landing as `'land'`, plus a whole-cat pitch in a leap and a small bounce (`traversallive.js late()`).
- **Clan kits and co-walk cats** pose `'pounce'` with no clock at all (held for as long as their own timer says).

So every jump in the game is two static poses: `'pounce'` for the whole flight and `'land'` for a beat.

## What is wrong today, frame by frame (tabby, Spring Paws arc; side and 3/4)

| Frame | Today | A real cat |
|---|---|---|
| before take-off | nothing: standing, then airborne the next frame | an anticipation crouch: hindquarters lowered, weight shifted back onto the hind legs, tail low behind as a counterweight, eyes fixed on the target |
| take-off (u 0-0.15) | the flight pose at once: level body, front legs straight forward, hind legs straight back | nose-up body (the launch angle), hind legs fully extended down and back (the push), forelegs lifted and folded to the chest |
| rise (0.15-0.45) | the same pose | forelegs reach forward and up toward the target, the spine at full extension, hind legs trailing straight |
| apex (0.45-0.6) | the same pose | the spine starts to flex: hind legs begin to swing forward, the body levels |
| descent (0.6-1) | the same pose | the body tips nose-down along the arc; forelegs straighten and reach down for the ground; hind legs fold and tuck under the belly; the tail rises to balance the dropping front; the head stays near level, the eyes on the landing spot |
| touchdown, landing (0.12 s) | a cartoon squash: the torso widened and flattened, all four legs straight, the tail jumping to its curl | forelegs land first and take the load (the chest dips, elbows give), hind paws come down just behind them and the rump sinks, then a small settle back to standing; the tail sweeps down to its carriage |
| all through | the tail a straight horizontal spike; the body stretched to 1.15 its length; stiff, over-long legs (the long-leg fit lengthens any swung leg so its paw would reach the ground) | the tail streams behind and steers; the body changes shape through the leap (extended, then gathered); legs fold at the joints |

The worst three, in the owner's terms: it does not move (one held pose for the whole flight), it does not prepare
(no crouch, no push) and it does not land (no forelegs-first, no give).

## How the three kinds of jump differ (for later rounds)

- **The high jump up onto a ledge** (a perch climb, a traversal climb): a deeper, longer crouch; the body steep, nearly
  vertical at take-off; the forelegs reach UP and hook over the edge first, the hind legs push and then scrabble or
  tuck up after; the landing is on the forelegs at the edge, the hind legs brought up under, no deep give.
- **The long jump across a gap** (Long Leap, a traversal leap): a lower, shallower crouch and a flatter launch; the
  body at full stretch for longest (the classic extended flight); the forelegs reach forward to the far side; the hind
  legs tuck late; a running landing, forelegs first, the hind legs passing close behind.
- **Dropping down** (a traversal drop, hopping off a perch): little or no crouch; the cat leans out and reaches down
  with its forelegs first, often sliding them down the face; the body nose-down the whole way; the tail up high as a
  counterweight; the landing takes the most give (the chest nearly to the ground for a big drop), then a settle.

## What to change, in priority order

1. **The flight as a sequence, not a pose** (round 1, done): take-off nose-up with the hind legs extended and the
   forelegs folded, the forelegs reaching at the top, the gather on the way down (hind legs forward and folded, forelegs
   straight and reaching down, nose down), the tail streaming low on the way up and rising on the way down, steering
   gently, the head near level and looking at the landing.
2. **The landing as forelegs-first and a give** (round 1, done): chest dips and the body pitches nose-down over the
   planted forelegs while the hind legs are still folding in, then the rump sinks and the cat settles back to standing;
   the resting tail curl comes in as it settles instead of snapping.
3. **An anticipation crouch before take-off** (round 2: needs a pre-launch beat, which delays the hop: physics).
4. **A longer landing** (round 2: the landing beat is 0.12 s, half a real cat's; lengthening it touches `landTime`).
5. **Per-kind jumps** (round 2): the traversal knows leap, climb and drop; the pounce clock could take the kind too,
   and each get its own curves (above). The leap's whole-cat pitch (`traversallive.js LEAP_PITCH`) would then be
   folded into the body pitch, so the two never add up.
6. **A real spine** (round 3, rig): the torso is one rigid shape, so the extension and flexion of the back are only
   a stretch and a gather of its scale. A two-part torso or a skinned spine would let the back arch and flex.

## Round 1 (this change): look only

The jump's gameplay is exactly as before: arc, timing, reach, controls, the landing thump and the frozen flat trace
(`test/fixtures/flat-trace.gameplay.json`) are untouched. Only the drawn pose changes.

- `src/cat/jumppose.js` (new, loaded lazily so start-up does not grow): `poseJump(cat, state, u, t, reducedMotion, c)`
  poses `'pounce'` from `u` (0 at take-off, 1 at touchdown) and `'land'` from `v` (0 at touchdown, 1 settled), each
  channel a curve of keys (`AIR`, `LAND`), eased without overshoot. In the air the hips, head and tail root ride the
  pitched body; the legs keep their own length (not the ground re-fit) and bend with the walk's own stride shapes
  (`stride.js`, now `leg.userData.bend` too), so no new triangles. A caller without a clock gets the reach (`AIR.rest`)
  or the settle (`LAND.rest`), so the clan's kits and co-walk cats get a better still pose than the superman.
- `src/game/jumpclock.js` (new, tiny): her own cat's progress through the air window or the landing, from
  `pounceTime`, `climbT`, `landTime` and the traversal's own progress, kept on `cat.userData`. Writes nothing a rule reads.
- `src/cat/animator.js`: the 7th argument `jump`; the jump's pose once loaded (cats with folds; Hagrid keeps his);
  every leg's hip height reset each frame (the jump moves it); a leg in the air skips the long-leg ground fit; the
  tail root rides the body in the jump as in the stretch. Line-neutral.
- Tests: `test/catjump.test.js` (the curves, the sequence, paws out of the ground on the unskilled arc for every
  preset bare and dressed, the landing on the ground, nothing left behind after a jump, no triangles, Hagrid unchanged,
  the clock).

## Round 2 (needs a physics or timing change: not done here)

- The anticipation crouch (a pre-launch beat of ~0.1-0.15 s before the hop leaves the ground) for the pounce; the
  traversal already has its crouch phase, drawn as the walking stalk, which could become a real gathered crouch
  (haunches down, weight back, tail low, rump wiggle already there).
- A landing beat of ~0.2-0.25 s instead of 0.12 s, so the give and the settle can read.
- The kind of jump (high, long, drop) passed to the pose, each with its own curves.
- Co-walk cats: their pounce has no clock (the wire carries the pose, not the time); a local clock from when the pose
  started would animate them too.
- Under reduced motion the hop is flat, so the take-off and touchdown frames put a paw 2-3 cm into the ground for a
  frame or two; a flat arc could hold the reach pose instead.

## Round 2 (2026-12-07): look only, the gameplay exactly as before

The arc, its timing and reach, the input and the frozen flat trace are untouched; no pre-take-off beat was added.

- **Three kinds of jump** (`cat/jumppose.js` `HIGH`, `LONG`, `DROP`, each overriding only the curves it changes): up onto
  a ledge or perch (steep off the hind legs' push, the forelegs reaching up past level and then hooking down over the
  edge, the hind legs tucked after; the landing on the forelegs with the rump still low, no deep give), across a gap
  (flatter, the leap's whole-cat `LEAP_PITCH` left to carry the tilt, at full stretch for longest, the hind legs straight
  back and tucked late; a running landing) and down (no push, leaning out nose-down, the forelegs straight and reaching
  down early, the hind legs kept back, the tail high; the deepest landing). `jumpKind(rise, dist)` picks one from the
  jump's own numbers: a traversal hop by its kind (a leap is long unless it is steep), a perch climb by its climb arc's
  rise and reach (`player.climbArc`, new read-only getter); a plain pounce, or a short level hop, keeps round 1's poses.
  The clock keeps the kind as `cat.userData.jumpClock.kind`, through the landing.
- **Partner cats** (co-walk, remote and the couch's cat two, `remotecats.js`): `game/jumpclock.js partnerJump` runs the
  clock from when the wire's pose began, picks up or down from the change in her sent height, lands for 0.12 s when the
  wire goes straight from 'pounce' back to standing (the couch cat never sends 'land'), and draws a remote cat's hop (her
  sent height leaves it out; the couch cat's carries its own). Under reduced motion a remote stays down and holds the reach.
- **The reduced-motion pounce** stays on the ground (`FLAT_POUNCE_ARC`), so its air now holds the reach (no clock)
  instead of the take-off and touchdown poses that put a paw 2-3 cm into the ground; the landing still plays.
- Start-up: the kinds and the partner's steps live in the lazy `jumppose.js`; `jumpclock.js` only asks it.
- Tests: `test/catjump2.test.js`. Pictures: `verify-catjump.html?kind=high|long|drop|partner&round=1|2&rows=2`.

Still for the owner: **the anticipation crouch before a pounce** needs a beat before the hop leaves the ground (the
arc starts at the press and leaves at full speed, so a crouch cannot be squeezed into its first frames without
showing a crouched cat already in the air). A traversal hop already has a crouch phase (0.08-0.5 s, drawn as the
walking stalk) that could become a gathered crouch with no change to its timing: a candidate for round 3, with the
longer landing beat and the real spine.

## Landing round 1 (2026-12-07): the landing from a drop, look only

The landing beat (`s.landTime` 0.12 s, a traversal hop's land phase), the controls, the physics and the frozen flat
trace are untouched. The give is drawn over a short span that starts at touchdown and runs on past the beat, laid over
the walk or the stand, so the player moves on at once and the cat recovers as it goes.

- **How far she fell** (`cat/jumppose.js landStep`, called by `game/jumpclock.js`): a pounce's highest hop (`player.hopY`),
  a perch climb's or a traversal hop's arc from its top down to where it lands (`fallOf`).
- **Depth** (`landDepth`): scales every landing curve's swing from standing. It is nearly 1 for a Spring Paws pounce (the
  depth round 1's landing was drawn at), `LANDING.min` for a tiny step or the flat reduced-motion pounce, and capped at
  `LANDING.deep`. Reduced motion keeps `LANDING.rm` of it.
- **Span** (`landSpan`): 0.14 s plus 0.2 s times the depth, under 0.4 s. The beat draws its first part; `landGive` draws the
  rest over `'follow'`. A new jump or any other pose ends it. The hind paws come down in the first quarter of the span.
- **The legs give** (`cat/landgive.js`): a planted leg's limb blends toward a GIVE shape (elbow back and wrist forward;
  knee forward and hock low), and its hip comes down by the same lift, so the paw stays planted. A walking leg's stride
  bend blends on top. No new triangles.
- **The head stays steady**: it follows `LANDING.head` of the chest's drop and keeps `LANDING.tip` of the landing's nod.
- Partners and kits (no span) land as round 2 drew them; Hagrid is unchanged.
- Tests: `test/catland.test.js`. Pictures: `tools/verify/verify-catland.html?scene=wall|long`, served from this build and
  from one before it.
