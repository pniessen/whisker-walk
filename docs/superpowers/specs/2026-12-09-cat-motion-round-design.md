# Cat motion, next round: a curious head tilt, a meerkat peek, a sunny roll (design, 2026-12-09)

Lane L3 (cat motion), the evergreen goal "more lifelike cats". **Design only**: more than 20 pull requests are open, so no
look build is queued. This document and its three picture strips let the owner approve (or cut) each motion from pictures;
a build for each is then ready to queue the moment the merge queue has room. Nothing under `src/` or `test/` changes here.

All three are **idle motions of her own cat**, look only, in the same family as the yawn, the sneeze and the sit-scratch
(`src/cat/idlelife.js`, `src/cat/sitscratch.js`) and the head's glance (`src/cat/headlife.js`). The vocabulary is the one of
`2026-12-07-cat-gait-design.md` and `2026-12-07-cat-jump-design.md`: a frame table, then what each motion never touches.

## The pictures (mock-ups)

Rendered with the real `buildCat()` posed by the real `animateCat()`, then the motion drawn by hand at its key frames
(`tools/verify/cat-motion-round.html`, shot by `tools/verify/cat-motion-round-shot.mjs`; the PNGs under `tools/verify/` are
gitignored, the copies below are in git). Tabby, bare, reduced-motion pose so nothing else moves. **They are mock-ups, not
the build**: the build draws the same shapes through the code described below, and will differ in small ways (see each
motion's "what the mock-up does not show").

| Motion | Picture | What to look for |
|---|---|---|
| Curious head tilt | `docs/superpowers/specs/img/cat-motion-round/strip-tilt.png` | Rows 3/4 and front. Frames 2-3: the head tips about 15 degrees to one side, ears pricked forward, the eyes on the thing; frames 4-5: it flips to the other side; frame 6: level again. The body, legs and tail do not move at all. |
| Meerkat peek | `docs/superpowers/specs/img/cat-motion-round/strip-peek.png` | Rows side and 3/4. Frame 2: she rises on her hind legs (about half the fight's rear-up), forepaws held up at the chest, head up and looking; frames 3-5: hold with a small rock; frame 6: down on four paws, exactly as in frame 1. |
| Sunny roll | `docs/superpowers/specs/img/cat-motion-round/strip-roll.png` | Rows 3/4 and front. Frames 2-3: she tips over onto her side to about 40 degrees, paws hanging loose; frame 4-5: held; frame 6: upright again. (The mock-up floats her a little: the build sinks her so the low side rests on the ground, see below.) |

## What all three share

- **A layer after the pose, no brain state.** Each is a function of (the cat's seed, `t`, what the walk session already says)
  that writes over the pose after `pose()` and its fits, like `sitdown.js` (`sitMove`) and `headlife.js` (`headLife`),
  through the hook list in `src/cat/catlife.js` `bodyLook` (`headLife`, `tailLife`, `askPet`, `sitMove` today). It adds no
  state to the walk session, no state name to `animateCat`, no save key, no setting. The only memory is a per-cat record on
  `userData` (like `userData.headLife`, `userData.sitMove`), made once, never saved.
- **Seeded and replayable.** Timers are `slotEvent(seed, channel, every, p, dur, t)` (`idlelife.js:82`), with a new
  channel salt each (the table `CH` at `idlelife.js:60`; 150 is the scratch's; the builds take 160, 161, 162 after checking
  the table). Same seed and `t`, same pose; two cats differ; no `Math.random`, no clock.
- **Rare.** At most once per 2-3 minutes per cat: a slot of 150 s (tilt, peek) or 180 s (roll) that holds an *armed window*
  (as the sneeze's `win`, `idlelife.js` IDLE.sneeze) and fires on the first moment inside the window that its condition
  holds. A cat that never meets the condition never does it.
- **Never**: her place, heading or speed, the cat group's position or rotation as the player's movement and the people's
  touch read them (`playermove.js`, `people/reach.js`; `userData.drawnShift` is how those read the pose's own head and body,
  as `sitdown.js` keeps it), her scale, collision, the save, the world. Her own cat only (`userData.walkOf`, as the glance).
  Not Hagrid (no folds), not any state but standing (`'follow'`) and the sit states where stated, not while `busy`
  (`headlife.js:49`: a fight, a chase, a freeze, a job, a card, a ride, a swim, a climb, a head scratch...).
- **Gives way at once.** Any change of pose, her moving faster than `IDLE.still` (`idlelife.js`, 0.1 m/s), a clock jump
  or `busy` drops the motion in that same frame; the weight eases out over the last frames it was drawn, never snaps.
- **Tests (every build)**: (1) a pure function of (seed, t): two evaluations alike, two seeds differ; (2) over a simulated
  10 minutes a still cat fires at most once per 120 s and at least once in some 6 minutes; none while moving faster than
  `IDLE.still`, none while `busy`; (3) at the motion's start and end every part's local transform equals today's pose
  within 1e-6 (the layer then writes nothing); (4) at its peak the named parts differ from today's pose by the stated
  amounts; (5) the cat group's position, rotation and scale never change, and nor do `userData.drawnShift`'s inputs; (6)
  reduced motion and Hagrid as stated; (7) **the fight poses are byte-identical**: `animateCat` in `'rearUp'` and `'roll'`
  (and `'cross'`, `'flinch'`, `'pinned'`) with the layer installed equals the layer not installed, every part's
  position, rotation and scale compared with `===`, over several `t`; (8) the existing `idlelife`, `headlife`, `catpose`,
  `catgait` and animator tests pass unchanged, the frozen flat-trace fixtures stay byte-identical. New rows go into the
  existing test files (`test/idlelife.test.js`, a head-life test) rather than new files where one exists.
- **Cost**: each lives in the lazy cat-life chunk (`catlife.js`, installed at start-up in its own chunk, as the idle life),
  never in the start-up bundle. The figures below are estimates, minified, before gzip; `npm run headroom` is the judge,
  and the rule is start-up growth under 0.5 kB.

## 1. The curious head tilt

**What the child sees.** She glances at something (a cat, a person, a moving critter: today's glance), and now and then
her head *tips*, about 15 degrees to one side, ears pricked toward it, as a curious cat's does: held for about a second,
and sometimes (4 in 10) it swings over to the other side before she looks back. Today the glance carries only "a hair of
tilt": 0.05 rad (3 degrees) of `rotation.z`, drifting, which no one can see.

**Where.** `src/cat/headlife.js:158`, inside `headLife` (defined `:136`), the line
`turnHeadInPlace(cat, parts.head, r.up * k, r.yaw * k, 0.05 * k * drift(...))`; the GLANCE table is at `:17` and its
reduced-motion share `GLANCE.soft` (0.6) is already in `k`. `turnHeadInPlace` (`src/cat/turn.js:144`) turns the head about
the middle of its own box, so the head stays where it was on the ground: the roll needs no new helper. Ears:
`src/cat/earaim.js` `aimEars` pricks and turns them toward a target (rotation.z toward upright, x -0.12); the tilt adds
its own forward share to the two ears on the same record, so no second ear writer is born.

**What changes in the code.** The third argument of that call becomes `0.05 * k * drift(...) + tilt(seed, t) * r.w * k`
(15 degrees = 0.26 rad at the event's peak, each event 0.21-0.31 rad = 12-18 degrees, its side from the event's own
value), and the ears get `x -= 0.14 * share`, `z *= 1 - 0.55 * share` (the mock-up's values). No other file.

| Time into the tilt (s) | What happens |
|---|---|
| 0 - 0.30 | the head eases (smoothstep) from level to the tilt; ears come forward |
| 0.30 - 1.20 | held; the glance's own pupils stay on the target |
| 1.20 - 1.50 | (4 in 10) it swings through level to the other side. Otherwise it eases out here |
| 1.50 - 2.20 | (flip only) held on the second side |
| 2.20 - 2.50 | (flip only) eases back to level, ears back |

Total 1.5 s (no flip) or 2.5 s (flip). It is multiplied by the glance's own weight `r.w`, so it is never longer than the
glance (1.7-2.8 s) and leaves with it when the glance ends early or something interrupts (`GLANCE.quit`).

**Frequency.** A slot of 150 s with p 0.8 arms a 12 s window; the first glance in it (which already needs a target in front
within 4.5 m, `GLANCE.range`) carries the tilt. About once per 2-3 minutes of standing and sitting watching. Glances without
the tilt stay as today.

**Never changes.** Everything in the shared list; the head turns about its own box's middle (`turn.js`), so its place on the
ground is unchanged; only `head.rotation.z` (and the head's compensating x/z position that `turnHeadInPlace` already
writes) and the two ears' x and z change.

**Reduced motion.** Scaled, as the glance is: `GLANCE.soft` 0.6 of the roll (about 9 degrees) and the eases that much slower;
the ears' forward share 0.6 of its size. A tilt is gentle enough to keep. **Hagrid.** None (`headLife` returns first for him).

**Tests it adds** (beyond the shared list): the head's roll at peak is 12-18 degrees and within +-1e-6 of 0 at the start and
end; with `r.w` 0 the call equals today's (the hair of tilt) exactly; sides flip in 4 of 10 events over many seeds (a
distribution test, not a single value); the ears at rest equal `earBase` afterwards (`aimEars`' own rest record).

**What the mock-up does not show.** The glance's pupil slide and head turn toward the target (the mock-up turns the head
a fixed 26 degrees); a dressed cat's hat (a tall hat rolls with the head: the same as it already does when the head turns,
but it is the one thing to look at in the build's pictures).

**Start-up cost.** About 0.2 kB, in `headlife.js` (lazy chunk).

## 2. The meerkat peek

**What the child sees.** A still cat that has something to look at (a critter that moves, a cat, a person: the glance's
own targets) *rises on her hind legs*, forepaws held up at her chest, ears forward, her head up, for about a second and
a bit, with a small balancing rock, and then lowers softly back onto four paws. It is the fight's rear-up pose at about
half weight (0.55), without the boxing.

**Where.** The fight's pose: `src/cat/posestates.js:467` `poseRearUp` (constants `REAR_UP` at `:71`: swat 1.4, headTip 0.7,
tail -1.5, ears 0.9), reached from `src/cat/animator.js:928` (`if (state === 'rearUp') { poseRearUp(P); return; }`). The
*pitch* of the rear-up is not in the pose: the fight sets the group's `rotation.x = pitch` (0.9 rad, `fightactions.js`
REAR.pitch) with `placeFrame` (`src/fightactions.js:313`), turning her about her hind heels (`hindZ` from `catPivot`,
`src/cat/model.js:826`, measured per cat). The idle table: `src/cat/idlelife.js:45-58` (`IDLE`, today: still, clock, breath,
blink, ear, glance, tail, shift, sneeze) gets no row: the timer lives in the new module (below), like `SCRATCH`. The
`busy` rule: `src/cat/headlife.js:49`.

**Can it be a blend layer after the pose, with no new brain state and no save key? Yes for everything but the pitch;
the pitch is the one thing to settle in a spike before the build.**

- *Legs, head, tail, ears.* Yes. Draw each part part-way from where today's pose put it toward where `poseRearUp` puts it,
  by weight 0.55, exactly as `sitdown.js` draws parts part-way between two poses (it keeps what it drew last frame and
  writes nothing at weight 0). Because the rear-up pose is a plain function of `PoseCtx`, the layer runs it into a scratch
  record or reads the same constants (`REAR_UP` is module-private today: export it, one line, no behaviour change).
  Two changes from the fight's version: the front legs hold at a fixed lift (no `swatAmp` oscillation, which would look
  like boxing), and the tail goes up less (`tailRotX` at weight 0.55 is already -0.8, a raised hook, not the fight's -1.5).
- *The pitch.* The fight pitches the cat **group**. The layer must not (shared list: the group's rotation and position are
  the player's and the people's). So the pitch has to be drawn on something inside the group. Two ways, in order of
  preference: **(a)** if `buildCat` has (or can cheaply get) one wrapper node that holds body, legs, head and tail (the
  parts the pose writes), pitch that wrapper about the heels with the fight's `placeFrame` formulas, `userData.drawnShift`
  carrying the head's drawn place so soft bumps read the pose's own; **(b)** if not, a smaller peek with no pitch: the
  neck and head lift, the chest rises, the forelegs fold up, the body pitches only by the legs' own rotation (hind legs
  longer-looking, forelegs off the ground) and the group stays level: about 60 percent of the mock-up's height. The mock-up
  uses the group-pitch form (a) because that is the picture the owner needs to judge. **Build step 0 is that spike**, one
  hour, answering (a) or (b); if (a) needs more than a one-file change to `model.js`, take (b).
- *No new state.* The trigger is the glance's own record: `headLife` already knows `r.on` (a glance is on), `r.target` and
  whether it is `free` (not `busy`). The peek reads `userData.headLife` after `headLife` has run this frame (it sits right
  after it in `bodyLook`) and arms when a glance starts on a *moving critter or a cat* in front (`|yaw| < 0.5`) at 1.5-4.5 m
  (nearer is a look down, not up). It adds `userData.peekMove` (a per-cat record) and nothing else.

| Time into the peek (s) | What happens |
|---|---|
| 0 - 0.50 | rises (smoothstep): the forelegs fold up, the head tips back to look, the pitch eases to 0.55 of the rear-up's 0.9 rad (about 28 degrees); ears forward |
| 0.50 - 1.70 | held about 1.2 s; a small balance rock: pitch +-0.025 rad at 1.1 Hz, the tail tip counter-swings, the forepaws never box |
| 1.70 - 2.40 | lowers softly (slower than the rise, 0.7 s), forepaws reach down first, the head level again |

Total 2.4 s. If the target goes (the critter hides, the cat walks off) the peek lowers from where it is, in the lowering's
own time; if she is made to move or anything `busy` begins it drops in that frame.

**Frequency.** A slot of 150 s with p 0.7 arms a 20 s window; the first glance in it at a suitable target carries the peek.
At most one per 2-3 minutes per cat; many windows pass without a target and the cat peeks less than that.

**Never changes.** Shared list, and: the cat group's transform (see the pitch above; with (a) the wrapper is inside it);
the feet stay where they were (the pitch is about the hind heels, as the fight's; the heels' world place is a test).

**Reduced motion.** **None** (a big body motion; the glance and tilt still happen). **Hagrid.** None.

**Tests it adds** (beyond the shared list): the hind heels' world position is within 1 cm of the standing pose's at every
frame (no skating); the head's top at the peak is under the fight's rear-up top (so no camera or ceiling surprise: sitting
under a roof, the Old House, a cave mouth, a tunnel: **not while the head would pass a ceiling**: the build reads the
same ceiling the jump reads, or simply does not peek indoors, which is the cheap choice); the forelegs at the hold
differ from the pose by the stated lift and show no oscillation.

**What the mock-up does not show.** The tail's counter-swing; the wobble is drawn (frames 3-5 differ by +-0.025 rad pitch)
but is subtle in stills.

**Start-up cost.** About 1.4 kB minified (new `peek.js`, in the cat-life chunk) plus one `export` in `posestates.js`.

## 3. The sunny roll

**What the child sees.** On a clear, sunny day, a cat that has been standing or sitting still for a good while *tips onto
her side* and half-rolls, about 40 degrees, paws loose and a little in the air, as a cat does in the sun; stays there for
about a second and a half, then rights herself. A sunny-day treat, never in rain, at sunset or dusk, indoors or
near people and other cats.

**Where.** The fight's pose: `src/cat/posestates.js:526` `poseRoll` (table `ROLL` at `:95`: tuck 1.25, bodyScale
[1.05, 1.05, 0.9], head [0, -0.1, 0.04], headTip 0.4, earPin 0.9, tailWrap 0.5), reached from `src/cat/animator.js:932`
(`if (state === 'roll') { poseRoll(P); return; }`). The fight's roll angle is the *group's* `rotation.z` about the torso
centre, `pivotY` from `catPivot` (`src/cat/model.js:817`, the note "pivotY, the torso centre's height in the 'roll'
pose (the roll turns about it)"; the same `placeFrame` offsets as above).

**Daylight input.** Nothing in the cat code knows it today (`idlelife.js` has no light input; `grep` of `src/cat` finds only
colour words). What exists is on the walk side: the weather record, `weather.condition` (`'clear'`, `'rain'`, `'sunset'`,
`src/weather.js` `rollWeather`), the evening look (`eveningLook`, dusk walks) and `room` (the Den and the Old House:
indoors), all in `src/game/walkstart.js` and `walksession.js`. **The build adds one render-only flag, `userData.sunny`
(boolean, set where `walkOf` is set, `game/avatar.js`, from `weather.condition === 'clear' && !eveningLook && !room`), never
saved, never in the session's saved shape.** If the flag is absent (a test, a pinned pose) there is no roll.

**Can it be a blend layer? Mostly yes; the legs are the catch** (found while drawing the mock-up). `poseRoll` tucks the
legs *by folding their geometry* (cats with folds: `legs[i].userData.folds`), a hard state, not a rotation: it cannot be
blended at weight 0.5; it is on or off. And the pose's `body.scale` is not undone by drawing `'follow'` again (the walk
resets it elsewhere). So the layer must **not** use the fight's tuck: it blends only body scale, head, ears and tail to
weight 0.5 of `poseRoll`'s, tips the cat 40 degrees, and *hangs the legs loose* with plain rotations (forelegs -0.3 rad,
hind +0.25 rad: the mock-up's values). The body scale it writes is its own and is put back to the exact rest value at
the end (test (3)).

The roll itself, like the pitch of the peek, turns something that must not be the group (shared list). Same two forms:
**(a)** one wrapper inside the group, rolled about the torso centre and lowered so the *low side rests on the ground*
(the build's job: the mock-up leaves her hovering at the peak, which is wrong; the wrapper drops by roughly
`pivotY * (1 - cos 0.7)` less the half body width, measured per breed, so no paw or flank is ever under the ground); or
**(b)** none, and the roll becomes the nap's cousin: a stretch onto the side by the body's own scale and the legs only.
Take (a) if the peek's spike found a wrapper, else (b), a smaller picture.

| Time into the roll (s) | What happens |
|---|---|
| 0 - 0.80 | tips over (smoothstep) to 40 degrees (0.70 rad), the body gentles into the roll pose at weight 0.5; the head lowers and turns, ears go half back, the tail curls; the legs go loose |
| 0.80 - 2.30 | held 1.5 s: a slow breath, a slow blink (the idle life's, still running); one paw may twitch |
| 2.30 - 3.00 | rights herself (smoothstep), slower than she went down, legs set back down first |

Total 3.0 s.

**Frequency.** A slot of 180 s with p 0.6 arms a 30 s window; fires only once she has been still 8 s (a long idle: so the
sun's roll is a rest, not a reflex), `userData.sunny`, on open ground (not on a perch, a boat, a ride, a ledge: the same
`busy` list plus "no traversal"), with no person or cat within 3 m (not on someone's foot), and no glance in progress.
At most once per 3 minutes per cat; in a short walk, often never.

**Never changes.** Shared list; her place on the ground (the wrapper turns about the torso centre; the footprint is
unchanged, which is a test); collision and the cached body box (the build must not change the box the soft bumps read:
`drawnShift` again).

**Reduced motion.** **None** (a big motion). **Hagrid.** None (no folds, and a hen on its side is a different picture).

**Tests it adds** (beyond the shared list): `userData.sunny` false or absent, a `'rain'` or `'sunset'` walk, `room`: no
roll over 10 simulated minutes; the lowest point of any part never goes below the standing cat's ground (no clipping),
for every breed and a dressed cat (cape, backpack, hat); the body scale at the end is the rest value to 1e-6.

**What the mock-up does not show.** The ground contact (above), accessories (a cape swings with the roll, a backpack would
be under her: **no roll while a backpack is worn**, or a note in the build brief to lift it), the tail curl and the one
paw twitch.

**Start-up cost.** About 1.3 kB minified (new `sunnyroll.js`, in the cat-life chunk) plus about 0.1 kB for the flag in
`avatar.js` (which is in the walk chunk, not start-up).

## The riskiest: the sunny roll

Three things can go wrong and the roll has all of them. It needs **new plumbing** (the daylight flag), the only motion that
touches game code outside `src/cat/`. It is the only one that cannot use the fight's pose as it is: the **folded-leg
geometry cannot be blended** (found in the mock-up), so the legs are drawn by hand and must be checked on every breed and
every kit. And it puts a **body on the ground sideways**, where a rolled body can sink into the ground or a cape, backpack
or hat can clip; the peek only raises things. The peek is second: its one open question is the pitch wrapper (step 0),
which decides whether it is a clean layer or a smaller picture. The tilt is the safest: one line in one function, a
bounded head roll the glance already applies at 3 degrees.

## Recommended build order and weights

| # | Build | Weight | Why this place |
|---|---|---|---|
| 1 | Curious head tilt | **full** (roll 0.26 rad = 15 degrees, 12-18 per event; reduced motion 0.6) | Smallest and safest, immediately visible in the glance every player already sees, no new plumbing, about 0.2 kB; proves the "armed window" timer the other two reuse. |
| 2 | Meerkat peek | **0.55** of the fight's rear-up (pitch 0.9 x 0.55 = 0.5 rad, about 28 degrees), swat off, tail 0.55 | Step 0 is the wrapper spike (a) or (b). Reuses the glance's targets, no daylight needed. Sits on top of #1's timer. |
| 3 | Sunny roll | **0.5** of the fight's roll pose for body, head, ears and tail; the tip itself 40 degrees; legs loose by hand | Last, because it adds the daylight flag and has the ground-contact and kit risks; build it only if #2's wrapper exists (form (a)); it may be cut, or become a smaller (b), by the owner after seeing #2. |

Each build is one pull request of its own, a few hundred lines with tests, a before/after strip of the real motion (not a
mock-up) from `tools/verify/` as the picture for the owner, and `features/editions.json` needs no line (no new feature,
place, setting or switch). The owner's approval from the three strips above is all that is needed to queue them.

## Not decided here

- Whether the tilt should also happen when a *person* speaks to her (a "listening" tilt): the glance's friend targets are
  in; a separate trigger would be a next round.
- Whether sitting cats get a smaller peek (a sit-up): the sit states are `SITS` in `idlelife.js`; left out on purpose, one
  motion at a time.
- Whether the other player sees these in a co-walk: all three are her own cat's (`userData.walkOf`), so a co-walk
  partner's cat does not do them; not checked further here.
