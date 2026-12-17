# Cat motion, the kitten: a quick short-step trot, a pounce that overshoots and tumbles, a sleepy topple (design, 2026-12-10)

Lane L3 (cat motion), the evergreen goal "more lifelike cats". **Design only**: no look build is queued behind this. This
document and its three picture strips let the owner approve (or cut) each motion from pictures; a build for each is then
ready to queue when the merge queue has room. Nothing under `src/` or `test/` changes here.

Today a kitten is an adult cat's skeleton at half size with a bigger head and a shorter tail (`KITTEN_LOOK`, `src/kitten.js:103`:
size 0.5, head 1.28, tail 0.75). She stands, trots, pounces and naps with an adult's motion. All three motions below are
**kitten-only**: an adult never does them. They are look only, in the vocabulary of `2026-12-09-cat-motion-round-design.md`
(the merged round doc, whose shared rules this one reuses) and `2026-12-07-cat-gait-design.md`. Rounds 1-10 are not repeated:
the tail chase is round 2's, the rump wiggle before a pounce is round 8's (frame 1 of the pounce strip is just standing; the
wiggle, if built, would sit in front of it).

## Found while reading: the lost kitten is never animated today

`src/kitten.js` never calls `animateCat`. Mochi's `update` (`createHome`, `:182`; the follow in `createMeet`) only writes
`group.position` and `rotation.y`; nothing swings her legs, so she **glides** like a statue on a circle. The birthday kitten
(`ribbonkit`, `src/cat/model.js:63`, `src/cat/brain.js:17`) is a normal animated cat. So motion 1 has a **step 0** that is
itself a visible improvement: call `animateCat(group, 'follow', t, speed, reducedMotion)` (and `'requestPet'` when she waits)
from her `update`, with `speed` taken from how far she moved this frame. This should be verified in the first build's
pictures (the grep covers `src/` on 2026-12-10; nothing else is known to drive her).

## The pictures (mock-ups)

Rendered with the real `buildCat('calico', undefined, { kitten: true })` plus the real `kittenProportions`, posed by the real
`animateCat()`, then the motion drawn by hand at its key frames (`tools/verify/cat-motion-kitten.html`, shot by
`tools/verify/cat-motion-kitten-shot.mjs`; the PNGs under `tools/verify/` are gitignored, the copies below are in git).
Reduced-motion pose so nothing else moves. **They are mock-ups, not the build** (see each "what the mock-up does not show").

| Motion | Picture | What to look for |
|---|---|---|
| Short-step trot | `docs/superpowers/specs/img/cat-motion-kitten/strip-trot.png` | Rows side and 3/4, six frames over one stride (0.07 s apart). Small quick steps, the forelegs and hind legs a little out at the sides, the body springing; frame 6 is the tiny hop: all four paws off the ground, legs tucked. |
| Overshooting pounce | `docs/superpowers/specs/img/cat-motion-kitten/strip-pounce.png` | Rows side and 3/4. 1 standing; 2 the leap; 3 lands braced with the forelegs forward and the body sliding past them; 4 tumbling over once (mid-roll, tucked); 5 getting up; 6 sitting up with the chin raised and a head tilt, pleased. |
| Sleepy topple | `docs/superpowers/specs/img/cat-motion-kitten/strip-topple.png` | Rows 3/4 and front. 1 sitting; 2-3 the head sinks and the ears droop; 4 she sways over; 5 on her side; 6 settled into the nap pose. One smooth move, no getting up in between. |

## What all three share

- **A kitten is told from an adult by a flag on the cat, not a state.** One boolean, `userData.kitten`, set where the cat is built:
  in `buildCat` (`src/cat/model.js`, next to `userData.breed`) as `g.userData.kitten = !!(opts.kitten || s.kit)`. That covers
  the lost kitten (`opts.kitten`, both `createMeet` and `createHome`) and the birthday kitten (her style row's `kit`,
  `model.js:744`) with one line, and a hand-built kitten later by setting the same field. **No save change**: `userData` is never
  saved, the flag is derived from how she is built, and it is not in any sanitizer or wire shape (a remote partner's copy of
  the birthday kitten gets it from the same style row). **No new animator state**: `animateCat` and `brain.js` keep their
  states; the layers below read the flag and return at once for everyone else. **Start-up**: the flag is one line in
  `model.js` (about 30 bytes); every layer lives in the lazy cat-life chunk (`catlife.js`); the one start-up edit, the gait's
  stride constants (motion 1), is a few numbers (under 0.1 kB). Total well under the 0.5 kB rule; `npm run headroom` is the judge.
  Recommendation: the flag, not `KITTEN_LOOK` itself, because `KITTEN_LOOK` is frozen look data and a boolean is what a test can set.
- **A layer after the pose, no brain state.** Each is a function of (the cat's seed, `t`, what the walk already says) that writes
  over the pose after `pose()`, through the hook list in `src/cat/catlife.js` `bodyLook` (one new `kitLife(cat, state, t, moveSpeed, reducedMotion)` entry, placed after `sitMove`; the build checks the order), with a per-cat record on `userData.kitLife`, made once, never saved.
  The trot is the exception: its numbers are the gait's own (see 1).
- **Seeded and replayable.** Timers are `slotEvent(seed, channel, every, p, dur, t)` (`idlelife.js:82`) with new channel salts
  **190, 191, 192** (the table `CH`, `idlelife.js:60`, runs to 150; rounds 1-4 take 157, 160-162 and 170; rounds 5-10's are in
  open pull requests, so **the build must re-check the table when it starts** and move these if taken). Same seed and `t`,
  same pose; no `Math.random`, no clock. Her seed is `userData.idleSeed`.
- **Rare, and it needs an occasion.** The topple: a sit held 20 s or more. The pounce: the game's own pounce
  (`'pounce'` state, `posestates.js:384`, today reached by the clan kittens, `clancats-moves.js:231`, and the pouncer breeds)
  and 1 in 4 of them. The trot: always, it is how she walks. Never two tumbles within 60 s.
- **Never** (all three): her place, heading or speed, the cat group's position or rotation as the player's movement and the
  people's touch read them (`userData.drawnShift` carries the pose's own head and body shift, as `sitdown.js` keeps it), her scale
  (`KITTEN_LOOK.size` stays on the group), collision, the save, the world. Not Hagrid. Not while `busy` (a fight, a freeze, a job
  with `jobHeld`, a ride, a swim, a climb: `headlife.js:49`).
- **Gives way at once.** A change of pose, a move faster than `IDLE.still` (topple), the walk wanting her (the pounce's own
  state ending early), `busy` or a clock jump drops the motion in that same frame; the weight eases out over the last frames
  drawn, never snaps.
- **Reduced motion keeps only the trot** (owner's brief): the short quick steps and splay stay, the **hop is dropped** and the bob
  halved. The tumble and the topple are big whole-body moves and do not run (the pounce plays today's plain pounce and lands;
  the sit stays a sit).
- **The tumble and the topple never move her place and never collide.** They turn her about her own torso centre *inside* the
  group (a wrapper node, or the part-by-part form below), the group's position, rotation and scale never change, the footprint
  is unchanged, and the collision box and `drawnShift` inputs are never written. They run only on open ground with
  no person, cat or blocker within 1 m, none on a perch, boat, ride, ledge or stair, none indoors in a room with a low ceiling
  (the cheap rule, as round 1's peek: not in the Old House or the Den). If anything arrives within 1 m mid-tumble she rights herself in 0.3 s.
- **Tests (every build)**, the round doc's list: (1) a pure function of (seed, t); (2) over 10 simulated minutes a standing
  or sitting kitten fires within its stated frequency and never while moving, `busy` or `jobHeld`; (3) at the start and end
  every part's local transform equals today's pose within 1e-6; (4) at the peak the named parts differ by the stated amounts;
  (5) the group's position, rotation and scale never change, nor `drawnShift`'s inputs; (6) reduced motion and Hagrid as
  stated; (7) the fight poses are byte-identical with the layer installed; (8) the existing `idlelife`, `headlife`, `catpose`,
  `catgait` tests pass unchanged and the frozen flat-trace fixtures stay byte-identical. Plus one for the flag: **an adult
  (flag absent) is byte-identical** in every state with the layers installed, a test over the existing pose tests' cats.
  New rows go into existing test files (`test/idlelife.test.js`, `test/catgait.test.js`).
- **Cost**: layers in the lazy cat-life chunk, never start-up; figures are estimates, minified, before gzip.

## 1. The short-step trot

**What the child sees.** She moves like a kitten: little quick steps (about twice as many as an adult for the same ground), the
legs a touch out at the sides instead of tucked under, a springy bob in the back, and every fifth or so step a tiny hop with
all four paws off the ground.

**Where.** The gait: `src/cat/gait.js` `strideFor` (`:67`) sizes the stride for a leg of `GAIT.leg` 0.35 m; a kitten's world legs
are half that, so today she takes an adult's number of steps with half-length legs, and her paws slide on the ground. The
flag passes her real leg length (0.175) and a shorter swing: `freq = pi * duty * speed / (leg * sin amp)` then roughly doubles
by itself, which *is* the quick short step, with planted paws. The splay is `walkTrot`'s own track line (`gait.js:112`,
`leg.rotation.z = side * GAIT.track[i]`: the kitten's track is the opposite, `-0.11` fore, `-0.14` hind: the mock-up's). The bob:
`gaitBob` (`:89`) with `trotBob` raised for her (0.028 to 0.04 scaled to her size, her back springs more). The hop is the one
layer (`kitLife`): on a seeded count of 4-6 trot steps, for 0.17 s, every part rises 4.5 cm (in the mock-up, lifted together
inside the group), the forelegs tuck -0.35 rad, the hind +0.30, and it lands through `landGive` (the existing landing give, `animator.js:120`).

| Time into the hop (s) | What happens |
|---|---|
| 0 - 0.05 | the diagonal pair pushes, the parts rise (smoothstep) |
| 0.05 - 0.12 | airborne, legs tucked, 4.5 cm up |
| 0.12 - 0.17 | the parts come back down, legs reach, the next stride is the gait's own |

**Frequency.** The trot is every step. The hop: a seeded step count between hops (4 to 6), only above 1.6 m/s.

**Never changes.** Her speed and the distance she covers (the frequency changes how the legs swing, not the ground speed, which
the game sets); the group's height (a hop lifts the parts inside the group); the footstep sound's clock (`avatar.js stepPhase`,
as `gait.js` already guarantees).

**Reduced motion.** Kept: the short steps and the splay (a walk, not an effect); the bob halved; **no hop**.

**Tests it adds**: a kitten's paws do not slide (the planted-paw test, `catgait`, run with the flag); an adult at the same speed is unchanged; the hop is a pure function of (seed, step count), airborne for 0.07 s, never at rest or in reduced motion; ground speed and group position are untouched.

**What the mock-up does not show.** The mock-up runs the adult gait on a clock 1.9x faster with the swing x0.8 (the build
changes `strideFor`'s leg length and swing instead, which also fixes the slide); the one-hop frame lifts all parts by hand, where the
build also eases the landing; a dressed kitten (she wears nothing today, so none).

**Start-up cost.** About 0.1 kB (a kit row in `GAIT`, in `gait.js`) plus the hop, about 0.4 kB in the lazy chunk.

## 2. The pounce that overshoots and tumbles

**What the child sees.** She crouches, leaps, and lands **past** the thing, forelegs braced and the body sliding on over them,
loses her footing, and tumbles over once (a tucked, rolling somersault to the side), then sits up with her chin up and her
head tilted, looking pleased with herself. A funny tumble, never a punishment (the owner's ruling for kitten-only tumbles,
2026-12-06, `2026-12-06-new-arcs-design.md`, section 4.4 and the Mochi set pieces, which say "a funny tumble, not a punishment").

**Where.** The leap is today's `posePounce` (`src/cat/posestates.js:384`, dispatched at `:583`); the brace and the tumble are a
`kitLife` layer that starts when the `'pounce'` state ends and the cat is a flagged kitten (and the seed picks it, 1 in 4), so
the game's own pounce (its travel, its target, its catch) is untouched. The roll turns her about the torso centre: the same
wrapper question as round 1's peek and roll (`catPivot`'s `pivotY`, `src/cat/model.js:817`): **(a)** one wrapper inside the group,
rolled about the torso centre, the group untouched; **(b)** without a wrapper, a smaller tumble: a tucked **head-over-heels
by the parts' own rotations** (body scale, legs tucked, head and tail swinging) with no whole-body turn. **Build step 0 is
that spike**, shared with round 1's; take (a) if it exists, else (b). The mock-up shows (a), because that is the picture the
owner has to judge.

*The overshoot is drawn, not travelled.* The game's landing point is where it is; her feet do not move. The overshoot is
the body and head sliding **forward over braced paws** by about 5 cm (the mock-up's values: body +0.05, head +0.06,
forelegs -0.55 rad), then the roll. So there is no drawn slide of the whole kitten, which would skate and would move her place.

| Time (s) | What happens |
|---|---|
| 0 - 0.3 | the game's leap (today's pose) |
| 0.3 - 0.7 | lands past it: forelegs braced forward, body low and sliding on over them, head down |
| 0.7 - 1.9 | tumbles over once: tucked, rolling to one side through 360 degrees about the torso centre, legs curled, a short arc up (3 cm) at the middle |
| 1.9 - 2.6 | gets up into a sit (the `requestPet` pose); the ears forward, the chin up |
| 2.6 - 3.2 | held: a head tilt (about 10 degrees), pleased, then the layer lets go and the brain's own state (follow) carries on |

Total about 3.2 s after the leap. The side of the roll comes from the event's own value.

**Frequency.** 1 pounce in 4 of a kitten's pounces, never two tumbles within 60 s per cat; a kitten that never pounces never tumbles.

**Never changes.** The shared list, and the **tumble never moves her place or collides**: the roll is inside the group
(wrapper or part-wise), the lowest point of any part never goes below the ground, no part leaves the cat's own footprint by
more than 12 cm (a test), and the gates above (1 m clear of people, cats and blockers; open ground) stand. The pounce's target
(a critter, a toy, a ball) is not touched: it is caught or missed as today.

**Reduced motion.** None: she plays today's pounce and lands. **Hagrid.** Not a kitten.

**Tests it adds**: the tumble starts only after a `'pounce'` ends and only flagged; the footprint, the group transform and the
wrapper's low point stay (above); at 3.2 s every part equals today's pose within 1e-6; an adult's pounce is byte-identical; a
person within 1 m cancels and she rights herself within 0.3 s.

**What the mock-up does not show.** The ground contact during the roll (the mock-up turns the whole group about the torso centre
with a fixed offset, so she sometimes hovers and the back touches; the build measures the lowest point and lowers her, as round 1's roll); the
dust or the fluttering tail; the brain's own pounce in front of it (frame 1 is simply standing).

**Start-up cost.** About 1.2 kB minified (a new `kittumble.js` in the cat-life chunk), none at start-up.

## 3. The sleepy topple

**What the child sees.** A kitten that has been sitting a while gets drowsy: her head sinks in two or three nods, the ears droop,
she sways, then slowly tips over onto her side and is **asleep in one smooth move** (the nap pose, eyes closed). No waking and
resettling: when she is next called she wakes in the nap's own wake-up (`napEase`).

**Where.** The sit is `poseSit` (`posestates.js`, states `requestPet` and `perch`); the nap is `poseNap` (`posestates.js:195`, dispatched
in `poseState`). The layer starts only from `requestPet` (not `perch`: a kitten on a ledge does not tip) after 20 s or more of
sitting, still, with nothing to look at (no glance in progress: `userData.headLife`), draws the sit's pose part-way toward
the nap's with the same blend `sitdown.js` uses between standing and sitting, rolls her 70 degrees about the torso centre (the same wrapper or part-wise question as motion
2: with no wrapper, **(b)** she folds down into the nap's loaf by the part blend alone, a quieter picture), and at the end hands over: the animator is
then told `'nap'` by the brain's own rule, so there is nothing to undo (the layer ends exactly at the nap pose and the roll
is the nap's own settle). **A kitten's nap is today's `nap` state that the brain picks (`brain.js`, `nap` weight 0.4 for the birthday kitten)**; the topple is only a more
dramatic way into it, so it is offered at the moment the brain starts `nap` for a flagged kitten and the child is not near.

| Time (s) | What happens |
|---|---|
| 0 - 1.6 | the head droops (smoothstep), the ears go down and out |
| 1.6 - 2.2 | one jerk up, then sinks again; the body starts to lean |
| 2.2 - 3.0 | tips onto her side (smoothstep, 70 degrees), the sit folding toward the nap |
| 3.0 - 3.8 | settles into the nap pose; eyes close (the lids' own fade, `idlelife.js` `lidsTo`) |

Total about 3.8 s. The slow tip is the funny part and it must be one move: no frame has her stand up or reset.

**Frequency.** Only as a way into a nap she was going to take; at most once per 3 minutes per cat. Seeded.

**Never changes.** Shared list; no new state: the end is `poseNap` itself; her place and the footprint; the collision box (the tip is inside the group). It is never the way into a nap on a perch, a seat, or a ride.

**Reduced motion.** None (a whole-body move): she goes into the nap as she does today. **Hagrid.** Not a kitten.

**Tests it adds**: at 3.8 s every part equals today's `nap` pose within 1e-6 (so the hand-over has no jump, test (3) at the end); the group's transform and the footprint never change; no topple outside a flagged kitten's `requestPet` and nap start; a
person within 1 m cancels it into a plain sit within 0.3 s; the head never droops below the chest's top (no clipping).

**What the mock-up does not show.** Closing the eyes (the lids' own fade); the nap's chest breathing; the ground contact (the mock-up lowers her
by a fixed 2 cm, where the build lowers the low side onto the ground, measured); frame 6 is the nap pose rolled, which from this
angle reads as a dome: the build's tip is to about 70 degrees and the nap pose then settles her onto her own belly and side.

**Start-up cost.** About 0.9 kB minified in the cat-life chunk (`kitnap.js`), none at start-up.

## The riskiest: the tumble

The tumble. It is the one that turns the body (ground contact, a wrapper question that round 1's spike must settle first), it is
triggered by a game state (`'pounce'`) that is driven by game code rather than by the idle timer, and "lands past the target"
tempts a drawn slide that would move her place: the design above forbids it (the overshoot is drawn on the paws, not the
cat). The topple shares the wrapper question; the trot is the safest, and the one change that also fixes a real defect (paws that slide).

## Recommended build order and weights

| # | Build | Weight | Why this place |
|---|---|---|---|
| 1 | Short-step trot (with step 0: drive Mochi with `animateCat`) | **full** (swing x0.8, leg length 0.175, hop every 4-6 steps; reduced motion: no hop) | The most-seen, the only one in reduced motion, fixes the slide, and step 0 makes Mochi walk at all. About 0.1 kB at start-up. |
| 2 | Sleepy topple | **full** (70 degrees, 3.8 s) | Needs only the wrapper from round 1 or the quieter form; no game state of its own to listen to. |
| 3 | Overshooting pounce | **full**, 1 in 4 pounces | Last: it hangs off the pounce state and needs the roll's ground contact right; it can be cut or become the quieter form after the topple's pictures. |

Each build is one pull request with a before/after strip of the real motion, `features/editions.json` needs no line (no new
feature, place, setting or switch). The owner's approval from the three strips is all that is needed to queue them.

## Not decided here

- Whether Digit (a young frame, no `kit` row) and clan kits should have the flag: left out; only `opts.kitten` and `kit` rows are kittens today.
- The wiggle before a pounce (round 8) is meant to sit in front of the leap; the two share the `'pounce'` state's start and do not clash (the wiggle is before it, the tumble after).
- Sound (a tumble squeak, a yawn): none here; the sound team's.
