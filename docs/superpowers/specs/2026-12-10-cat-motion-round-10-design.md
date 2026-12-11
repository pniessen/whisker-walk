# Cat motion, round 10: a paw wipe after the sneeze, a chin-up air sniff, a lip-lick after eating (design, 2026-12-10)

Lane L3 (cat motion), the evergreen goal "more lifelike cats". **Design only**, like rounds 1 to 9: the merge queue is full, so no
look build is queued. This document and its three picture strips let the owner approve (or cut) each motion from pictures; a build
for each is then ready to queue. Nothing under `src/` or `test/` changes here.

All three are **idle motions of her own cat**, look only, the same family as the yawn, the sneeze and the sit-scratch
(`src/cat/idlelife.js`, `src/cat/sitscratch.js`). Format and shared rules are round 1's
(`2026-12-09-cat-motion-round-design.md`); this round adds what the review of rounds 1 to 8 found
(`docs/reviews/2026-12-10-cat-motion-set.md`, on branch `review-cat-motion-set-1210`) and checks every motion against it.

## The pictures (mock-ups)

Rendered with the real `buildCat()` posed by the real `animateCat()` (`'follow'`, reduced-motion pose so nothing else moves), then
the motion drawn by hand at its key frames (`tools/verify/cat-motion-round-10.html`, shot by `tools/verify/cat-motion-round-10-shot.mjs`;
the PNGs under `tools/verify/` are gitignored, the copies below are in git). Tabby, bare, 3/4 view over side view, six frames each.
**They are mock-ups, not the build**; each motion's "what the mock-up does not show" says where the build will differ.

| Motion | Picture | What to look for |
|---|---|---|
| Paw wipe after a sneeze | `docs/superpowers/specs/img/cat-motion-round-10/strip-wipe.png` | Frame 1 standing; frame 2 the left fore paw comes up and the head dips to meet it; frames 3-5 the paw is at the muzzle and sweeps across it (twice: out and back); frame 6 down again, exactly frame 1. Is the paw at the nose, does the straight leg read as a cat's arm, does the head dip look like "sneezed, now wiping"? |
| Chin-up air sniff | `docs/superpowers/specs/img/cat-motion-round-10/strip-sniff.png` | Frame 2 the chin is up about 26 degrees and the nose is tilted to the air; frames 3-4 the head turns a few degrees one way, then the other, the nose swelling and relaxing (the twitch); frame 6 level. Side view: is the chin lift visible and cat-like, not a stiff look at the sky? |
| Lip-lick after eating | `docs/superpowers/specs/img/cat-motion-round-10/strip-lick.png` | Frame 2 a pink tongue tip comes out of the mouth line; frames 3-4 it sweeps to one side and across; frame 5 it is going in; frame 6 gone. Does the tongue read as a lick (not a snake's tongue)? The swallow is in frame 5 and is too small to see in a still: see motion 3. |

## What all three share

Round 1's list holds in full (a layer after the pose, no brain state, no save key, no setting, seeded, rare, never her place,
heading, speed, group transform, `drawnShift`, scale, collision, the save or the world; her own cat only; gives way at once;
the seven tests; cost in the lazy cat-life chunk). Three things are different here, all taken from the review:

- **They live inside `idleLife`, after the `if (reducedMotion) return;` and after `ears()`, like the sneeze and the scratch,
  and not in the `bodyLook` hook list.** The review found that a write to the ears' `rotation.x`/`.y` from `bodyLook` is erased by
  `ears()` (it assigns them outright), and in reduced motion piles up (F1); and that a lid write from `bodyLook` is overwritten the
  same frame by `lids()`, which runs later (F2). `idleLife` runs after both, and `sneeze()` already uses exactly these two writes
  (`parts.earL.rotation.x += ...`, `lidsTo(...)`). So ears and lids are safe here, reduced motion drops all three for free
  (round 1's rule: reduced motion keeps only the breathing and the slow blink), and Hagrid and every non-folded cat get nothing
  (`idleLife` returns first).
- **One guard, shared with the sneeze: `!(ud.headLife?.w > 0.01)`** (her head is not looking at something), plus the
  `moveSpeed <= IDLE.still` gate `idleLife` already applies. A glance that begins while a motion runs drops it in that frame, the
  weight easing out over 0.2 s. This is the answer to the review's F9 to F11 (many motions, one glance, no mutex): all three
  are mutually exclusive with every glance-driven motion (tilt, peek, listening paw, bunt, look-up, chatter, tail tip), and with
  each other through `ud.idleEvent` (one number: the end time of the idle event now running; each starts only when `t` is past it).
  Round 2's chase and round 1's roll are asked to use the same field (a one-line note for their builds).
- **No armed windows, so no latch problem (F15).** Where a motion needs a timer it takes the sneeze's own form: a window of `win`
  seconds in each slot, the event being the window's first `dur` seconds, so two are never nearer than `every - (win - dur)`
  apart and one cannot fire twice. The `[win, win]` arrays are made once at module level (F16 e).

**Channel salts (checked 2026-12-10 against `CH` in `idlelife.js:62` and every earlier round's doc).** In use: 11, 23, 37, 41, 53,
67, 71, 83, 97, 101, 109 (sneeze), 150 (scratch) in `CH`; 131, 137 (`askpet.js`); 211, 212 (`taillife.js`); 227, 228 (`headlife.js`);
and the rounds' own: 157 (round 2), 160-162 (round 1), 170 (round 4), 180, 181 (round 7 rub), 190, 191 (round 7 wriggle; 190 is also
round 8's knead, 191 its paw-bat: the review's F3), 192 (round 8 sploot), 200, 201 (round 7 approach), 240 (round 6 chatter), 250
(round 9 tail tap), 260 (round 9 double-take). **This round takes 271 (the air sniff) and 272 (the lip-lick's coin); the paw wipe
takes none**: it rides the sneeze's own slot (109) and reads the event's second random value (`eventValues()[1]`, which the sneeze
does not use; it uses `[0]` for its side). Each build re-greps `CH` and `git grep -nE "(slotEvent|rnd)\(.*, 27[0-9]"` before it
takes its number; the queued yawn (`~/tripq-laptop/briefs/cat-yawn.md`) has not named its salt and its build may take one of
these first.

## Checked against rounds 1 to 9, the built code and the queued jobs

| Motion | Closest things | Why this is a different picture |
|---|---|---|
| Paw wipe | round 5 *listening paw* (a fore paw lifts a few cm, to listen); `askpet.js` paw (4 cm in `requestPet`); round 8 *paw-bat* (a paw swats a dangler); round 1 *meerkat peek* (both forepaws up); the `'groom'` pose (`avatar.js` `groomAt`: a long sit-down lick of a paw, `limbs.js` `FOLD_LEG`); the sneeze itself | Those lift a paw *away from* her face or *out* toward a thing, with a glance; this brings the paw *to* her face, only right after the sneeze, with the head dipping to meet it, 1.5 s, on three legs. The groom is a pose she settles into after a long rest; the wipe is a two-stroke reflex. It cannot happen with a glance on (the shared guard), so it cannot meet the listening paw or the peek. |
| Chin-up air sniff | the ground sniff (`'sniff'` pose, head down); round 1 *tilt* (a head roll); round 6 *look-up* (a head pitch of up to 0.75 rad **toward an overhead target**, with a glance); round 9 / queued `cat-yawn` (chin up, eyes squeezed shut, ears back, 1.4 s); round 5 *sleepy nod*; round 3 *nose-touch* | The ground sniff is head-down; the look-up needs a target and a glance (this one has none: the shared guard excludes a glance); the yawn shuts the eyes and opens the mouth, this one keeps the eyes open (half-lidded at most), the mouth shut, holds about 3 s, turns slowly and twitches the nose. Not the same picture, but the **chin-up of the yawn and this are close**: the two share `ud.idleEvent` so they never overlap, and the yawn's build should pick its chin lift (0.5 rad on the brief) to be visibly bigger than this one's (0.45 standing, 0.3 sitting) or the owner cuts one. |
| Lip-lick | the drink/eat look (`src/cat/restlook.js`, merged: laps and small eating dips while `restKind` is set); round 9 *yawn's mouth* (a hidden mouth piece on the head); round 5 *sleepy nod*; the groom lick | `restlook.js` is *during* the meal and ends when she stands up; the lick is *after* it, standing, once, about 1.6 s. The yawn's mouth is a wide dark opening; the lick is a small pink tongue piece. If both land, they share one lazily-made `userData.mouthBits` group (tongue and yawn mouth are two children of it), so the head gets one extra node, not two. |

Ears, lids and tail: none of the three writes the tail, so round 6's tip and the idle twitch are unaffected (the review's F9
tip stacking); the sniff and the wipe write the ears' `rotation.x` only through the `ears()`-then-`+=` path above.

## 1. The paw wipe after a sneeze

**What a real cat does.** After a sneeze (or after anything on her nose) a cat lifts one fore paw, draws it down over her nose and
muzzle once or twice, and puts it down: the quick tidy-up of a cat that is not going to admit it sneezed.

**What the child sees.** Right after her sneeze (about 6 in 10 of them), she keeps her feet where they are, dips her head to meet
the paw, lifts one fore paw to her nose, wipes across it twice and sets it down. About 1.5 seconds, with the sneeze's own second
before it: 2.5 s in all.

**Where.** The sneeze, `idlelife.js:248` `sneeze(cat, parts, seed, t, w)`, whose slot is `CH.sneeze` 109 with
`every 50, win 26, dur 1`: the event is the window's first second, `q = u * win`, and the function returns at `q >= S.dur`. The
build changes that one line: past the sneeze (`q >= S.dur`) it calls `pawWipe(cat, parts, q - S.dur, eventValues()[1], w)` and
returns; before that call nothing about the sneeze changes (test: the sneeze's own frames `q < 1` are byte-identical). The wipe
is a new small module `src/cat/pawwipe.js` (about 0.5 kB), imported like `sitscratch.js`. It needs `standing` (state `'follow'`:
`idleLife` already has it; pass it down). A sneeze while sitting gets no wipe (the sit's fore paws are planted; left out on purpose).

| Time into the wipe (s) | What happens |
|---|---|
| 0 - 0.35 | the head dips 0.38 rad (smoothstep; `turnHeadInPlace`, so the head stays where it is on the ground), the fore paw swings up from the shoulder to the muzzle (the mock-up's 2.6 rad swing, plus 0.38 rad inward so it crosses the nose line), the far ear drops back 0.25 |
| 0.35 - 1.05 | two strokes (one sine period): the paw sweeps out and back across the muzzle, the head follows by +-0.08 rad of yaw |
| 1.05 - 1.50 | the paw lowers (smoothstep, slower than it rose), the head comes back, the ears level |

**Coin and side.** The wipe happens when `eventValues()[1] < 0.6`; the paw is the left one when that value is `< 0.3`, else the
right (so 6 in 10 sneezes wipe, half each side). No new salt.

**Never touches.** Everything in round 1's list; and only: the chosen fore leg's `rotation.x` and `rotation.z`, the head through one
`turnHeadInPlace` call (and nothing else on the head: the review's F10 counted 3 us per call; this is one), the far ear's `x` after
`ears()`. The standing pose rewrites the legs every frame, so `+=` does not pile up (`askpet.js` does the same with `-=`).
The cat is on three legs for 1.5 s: the build adds no body sway (see "what the mock-up does not show").

**Reduced motion: none** (the sneeze itself is off then). **Hagrid: none.**

**Tests it adds** (beyond the shared list): at the start (`q = 1.0`) and end (`q = 2.5`) every leg, the head and the ears equal
the pose within 1e-6; the paw at the stroke's peak is within 6 cm of the muzzle's mid-point in the cat's frame (a measured
distance, not a look); over many seeds 5 to 7 in 10 sneezes carry a wipe and both sides occur; no wipe while sitting, while a glance
is on (`headLife.w > 0.01`) or while she moves; every breed and a hatted, caped and collared cat: the paw never ends below the
ground and does not pass through the hat brim by more than a few mm (a note: the brim may need the wipe skipped, see below).

**What the mock-up does not show.** The *straight* leg: the mock swings the whole leg from the shoulder like a rod (the cat's
legs have no elbow in the standing pose; the groom's bent-leg `FOLD_LEG` geometry is a hard state and cannot be blended in for
1.5 s without a pop). **Build step 0 is to look at the swing on all breeds and a short-legged one (Robbie) and decide:** straight
leg as drawn (recommended: it is in the strip and reads as a cat's arm), or a smaller lift that stops at the chest if a breed's
leg looks like a stick. Also not shown: the weight shift onto the other three legs (a 0.02 rad lean of the body away from the
paw is the first thing to try), the sneeze before it, and kit (a hat's brim, a scarf, a collar charm in the paw's path: the
build's pictures check them, and a worn hat brim or a tall hat means **no wipe while a hat is worn** if the paw goes through it).

**Start-up cost.** About 0.5 kB, in a new `pawwipe.js` plus a few lines in `idlelife.js` (the cat-life chunk).

## 2. The chin-up air sniff

**What a real cat does.** Standing or sitting, she lifts her chin and tilts her nose up and sniffs the air, the nostrils working,
the head turning slowly a little each way: tasting a breeze, a smell from a window or a kitchen. It is not the head-down ground
sniff, and it has nothing to look at.

**What the child sees.** A still cat, now and then, lifts her chin about 26 degrees, the nose twitching, turns her head a few
degrees (7) to one side, then the other, holds a moment and lowers it. About 3.4 seconds.

**Where.** `idleLife`, `idlelife.js:163`, beside `sneeze` and `scratch`: a new `airSniff(cat, parts, seed, t, w, sit)` in a new
module `src/cat/airsniff.js` (about 0.6 kB), called right after `sneeze(...)` under the same `!(headLife.w > 0.01)` guard, for
`standing` and the sits `SITS` (`perch`, `requestPet`). One new `IDLE.airSniff` row: `{ every: 150, win: 24, dur: 3.4, p: 0.7,
up: 0.45, upSit: 0.3, yaw: 0.12, nose: 0.35 }`; one salt, **271**. The head is the idle sneeze's: `turnHeadInPlace(cat, head, -up * e,
side * yaw * turn, 0)`, the same call and the same box-middle rule, so the chin lifts about the head's own middle and the head stays
where it was on the ground. The nose twitch scales the nose mesh by up to 0.35 at about 3 Hz (`parts.head.children`: the nose is
a child of the head; the build finds it once and keeps it on `userData`; the mock-up scales it, the `nose` mesh being what the
twitch moves). Ears 0.1 rad forward: `ear.rotation.x -= 0.1 * e` after `ears()` (safe: see above). Lids half-open (`lidsTo(set,
0.8)`) is optional: the build's pictures decide.

| Time into the sniff (s) | What happens |
|---|---|
| 0 - 0.70 | the chin lifts (smoothstep) to 0.45 rad (standing; 0.30 sitting: the sit already pitches the torso nose-up, `limbs.js:220`); ears forward 0.1; the nose starts to twitch |
| 0.70 - 2.80 | held 2.1 s; the head turns slowly one way and back (a slow sine of +-0.12 rad = 7 degrees, one period), the twitch runs (about 3 Hz) |
| 2.80 - 3.40 | the chin lowers (smoothstep), the twitch eases out |

The side is `eventValues()[0]`. A sneeze can land inside a sniff (dust in the air; the two head calls add, the net dip is bounded:
-0.45 + 0.2): allowed, tested.

**Frequency.** A window of 24 s in each 150 s slot, p 0.7; the sniff is the window's first 3.4 s and fires only if she is still and
free then (a cat that never stands still never does it), so at least 126 s apart and about one per 3 to 4 minutes of standing about.
It adds no daylight flag, no weather input and no place list: a plain idle habit. (Tying it to a smell, such as a food prop or a
breeze, is a later round and is listed below.)

**Never touches.** Round 1's list; only the head (one `turnHeadInPlace`), the two ears' `x`, the nose mesh's scale (put back to
its exact rest value at the end: test), and optionally the lids.

**Reduced motion: none.** A slow chin lift would be gentle enough to keep, but round 1's rule (and the owner's reading of reduced
motion) keeps only the breathing and the slow blink; it falls out of the gate for free. **Hagrid: none.**

**Tests it adds** (beyond the shared list): the head's pitch at the hold is -0.45 +- 1e-6 (standing) and -0.30 (sitting); its yaw
excursion is at most 0.12 rad; the nose scale at the start and end equals the rest value; a sneeze may
land inside it, so the test is that the *sum* of head rotations stays within 0.65 rad; no overlap with a yawn, a scratch or another `idleEvent`; with `headLife.w > 0.01` it never starts and drops within 0.2 s if a glance
begins; dressed cats: a hat's brim does not pass the cat's back by more than the walking head bob already does.

**What the mock-up does not show.** The sitting version (the picture is a standing cat; the sit's torso pitch means the chin lifts
from an already raised head: **look at the sitting build's picture before it merges**, 0.3 rad is a guess); the speed of the twitch
(drawn as a 22 rad/s scale wobble, 3.5 Hz); the half-lidded eyes; and a collar or a hat when the head rolls back (a tall hat
tips back with the head: the one thing to look at in the build's pictures, as the tilt's).

**Start-up cost.** About 0.6 kB (lazy chunk).

## 3. The lip-lick after eating

**What a real cat does.** After a meal a cat licks her lips: the tongue tip comes out, sweeps round the muzzle and nose once,
goes back, and she swallows.

**What the child sees.** When she finishes eating (the dish's "head down to eat" ends and she stands up), about 3 times in 4 she
stays a moment and licks: a small pink tongue tip comes out, sweeps once across her muzzle and the front of her nose and goes
back in, and her throat gives one small swell. About 1.6 seconds, starting the moment her head is up.

**Where.** The meal is already visible to the cat code: `restlook.js` `markRest` (merged, `avatar.js:542`) sets
`cat.userData.restKind` (`'eat'` or any non-`'drink'` kind, `null` when she is not resting at food or water) and `restT`
(seconds into the rest) **every frame**. So the lick needs no change to the game: a new `src/cat/liplick.js` (about 0.9 kB)
keeps one record per cat (`ud.lipLick = { n, ate, at, last, mesh }`), and
*notes the meal's end before `idleLife`'s state gate* (while she eats the state is `'sniff'`, which `idleLife` returns on): one
call, `lickNote(ud, t)`, right after `rests(ud, parts)`: if `restKind` is set and not `'drink'` it remembers `ate = restT`; the
first frame it is `null` after that, the meal is over: if `ate >= 1.5` s (a real meal, not a tap on the dish) it bumps `n` and, if
`rnd(seed, 272, n) < 0.75`, sets `at = t`. The lick then runs from `idleLife`, after `sneeze`, for `q = t - at` in 0..1.6, with
the usual `standing`, still and `headLife` guards and the shared reduced-motion return. A drink gets no lick (the drink look is the
lap job's; a cat does not lick after water as after food: left out on purpose). **A cool-down of 60 s** from the last lick (a
player pressing the dish again and again must not see a lick every time; this replaces round 1's "once per 2-3 minutes" for this
event-driven motion, so test (2) is per meal: at most one lick per meal, and at least 60 s apart).

**The tongue.** The mouth is a vertex-colour line on the muzzle (`face.js` `NOSE_SHAPE.mouth`), nothing opens, so the tongue is
one small piece: a flattened pink ellipsoid (the mock-up's: 0.016 x 0.007 x 0.045 m, 12 x 8 segments; the build uses 8 x 6, about
80 triangles) made lazily on the first lick, a child of the head, `visible = false` at weight 0 (so at the start and end the
cat is exactly today's cat, and the cat triangle caps, which are full, count it only while it shows: **the build's first test is
that the cap tests pass and says so if they do not**, in which case the tongue becomes a 24-triangle wedge). Its place in the
head frame: the mouth line at about (0, -0.09, -0.235), moving 2 cm forward as it comes out, swinging +-0.035 m across and
yawing about 0.9 rad at the sweep, and rising 5 cm toward the nose for the last third.

| Time into the lick (s) | What happens |
|---|---|
| 0 - 0.15 | the head lowers 0.12 rad to meet it (the head is already up from the dish: it comes back down a hair, as cats do); eyes soften half way |
| 0.15 - 0.35 | the tongue tip comes out of the mouth line (shows, 2 cm) |
| 0.35 - 1.00 | one sweep across the muzzle and up to the nose and back (one sine period of +-0.035 m), the head following by 0.03 rad |
| 1.00 - 1.15 | the tongue goes in; the head lifts back |
| 1.15 - 1.45 | the swallow: the throat swells once (`breathe()`'s underside scale takes one extra +7 percent, a bell) |
| 1.45 - 1.60 | eyes open; the idle's slow blink may follow (it is already running) |

**Never touches.** Round 1's list; the head (one `turnHeadInPlace`), the tongue piece, the underside's scale through `breathe`'s
own write, the lids through `lidsTo`. If she moves (any speed above `IDLE.still`) or a glance begins, the lick drops in that
frame and **is not resumed** if she stops again (`last` is the last frame it ran; a gap over 0.1 s marks it dead for that meal).
Never longer than 1.0 s after the meal's end before it starts: past that, no lick (no late lick after she has wandered off).

**Reduced motion: none. Hagrid: none** (no tongue piece on a hen).

**Tests it adds** (beyond the shared list): a rest with `restKind 'eat'` for 3 s then `null` gives a lick starting within 0.05 s of
`null` in 7 to 8 of 10 seeds (a distribution test), none after `'drink'`, none after a 1 s rest, none if she moves in the first
second; the tongue is hidden and the cat equals today's cat at `q = 0` and `q = 1.6`; the tongue never leaves a 6 cm box in front
of the head's mouth; the 60 s cool-down; the cat triangle caps for every breed pass with the tongue hidden; no allocation after the
first lick (the mesh and the record are made once).

**What the mock-up does not show.** **The swallow**: a 7 percent swell of the chest/throat group is a hair, and in a still it is
invisible (frame 5); the build may find it needs its own small throat bump to be seen, or it is **cut** (the owner can drop it from
the strip: the lick reads without it). The tongue's shape (a real cat's tongue curls; the mock-up's is a flat tab); the head's
first dip from the dish (the strip starts from a standing head, the build's lick starts from the head coming up from the sniff pose,
eased by `restlook.js`'s own ending: check that the two joins show no jump); the hat and collar in a front view.

**Start-up cost.** About 0.9 kB (new `liplick.js`, the cat-life chunk, plus the tongue piece's code) and nothing else in the
start-up bundle.

## The riskiest: the lip-lick

It is the only one that **adds a mesh** (against full triangle caps and round 9's yawn mouth, which also wants one), the only one
that **reads game state** (the meal, through `restKind`/`restT`, which another job's file `restlook.js` writes), and the only
one whose start is **event-driven rather than clock-driven**, so it needs its own "ended" and "dead" bookkeeping. The wipe is second:
a straight leg swung 150 degrees can look like a stick on some breeds, and kit may be in its way (step 0 settles that). The air
sniff is the safest: one head call, two ear writes and a nose scale, on the sneeze's own call site, and the only open point is the
sitting amplitude.

## Recommended build order and weights

| # | Build | Weight | Why this place |
|---|---|---|---|
| 1 | Chin-up air sniff | standing 0.45 rad, sitting 0.30 rad, yaw +-0.12 rad, nose twitch 0.35 | Smallest and safest; proves the `idleLife`-site pattern (guard, window, `ud.idleEvent`, ears after `ears()`) the other two reuse; no mesh, no game state. About 0.6 kB. |
| 2 | Paw wipe after a sneeze | leg swing 2.6 rad, head dip 0.38 rad, two strokes, 6 in 10 sneezes | Rides the sneeze, no new salt. Step 0: the leg on every breed (straight or a smaller lift) and the hat rule. About 0.5 kB. |
| 3 | Lip-lick after eating | tongue 4.5 cm long, 1.6 s, 3 in 4 meals, 60 s cool-down; the swallow may be cut | Last: it adds a mesh and reads `restKind`; it may be cut, or become the lick without a swallow, by the owner after seeing #1 and #2. |

Each build is one pull request, a few hundred lines with tests (added to `test/idlelife.test.js` and the existing cat-pose files:
no new test file where one exists), a before/after strip of the real motion from `tools/verify/` for the owner, and
`features/editions.json` needs no line (no new feature, place, setting or switch). The three together stay well under the 0.5 kB
start-up rule because they live in the lazy cat-life chunk; `npm run headroom` is the judge. The frozen flat-trace fixtures are not
touched by any of them (they record gameplay, not poses).

## Not decided here

- Whether the sniff should be tied to a smell: a food prop in range, or a breeze (the weather record's wind). A plain idle habit
  comes first; a trigger is a later round.
- Whether a *sitting* cat should wipe (the strip is standing; the sit's fore paws are planted and a lifted paw changes the sit).
- Whether a drink should end in a lick as well (left out: the lap job's picture is the end of it).
- Whether a cat that was *startled* (round 9's double-take) should lick her nose after it, a "moment of embarrassment" family:
  a nice pair with the wipe, a separate round.
- Whether the other player sees these in a co-walk: all three are her own cat's, so a partner's cat does not do them.
