# Cat motion, round 8: a paw-bat at a dangling thing, a belly-flat sploot (design, 2026-12-10; reconciled the same day)

Lane L3 (cat motion), the evergreen goal "more lifelike cats". **Design only**, no build PR is queued by this one. Nothing
under `src/` or `test/` changes here.

**Reconciled** (review `docs/reviews/2026-12-10-cat-motion-set.md`, findings F3, F4, F5, F11; job `cat-motion-r8-reconcile`).
This round was first written as kneading, a paw-bat and a sploot. Three things changed, all in this text only:

1. **Kneading is dropped as a design item.** It is already built as `cat-knead-paws` (open PR #734), with its own timing and
   rules; two kneads would both write the loaf's forelegs (F4). Its known fault, that lid writes from the body-look hook are
   overwritten the same frame by `lids()`, is the review's **F2** and is fixed there, not here. The rump wiggle stays what it
   was: the stalk's `CREEP.wiggle` (`src/cat/stalkcreep.js:17`), a constants retune if wanted, see "Not decided here".
2. **The paw-bat is re-aimed at `requestPet`**, the sit the game really produces (section 1).
3. **The sploot gets its own salt (300) and fires from the one shared rest-event slot** ("What all three share" and section 2).

So the round is now **two motions**, the paw-bat and the sploot (the section "What all three share" keeps its old title; read
it as "both"). Same rules and shape as round 1 (`2026-12-09-cat-motion-round-design.md`, merged): idle motions of
her own cat, look only, each approvable from a picture strip.

## The pictures (mock-ups)

Rendered with the real `buildCat()` posed by the real `animateCat()`, then each motion drawn by hand at its key frames
(`tools/verify/cat-motion-round-8.html`, shot by `tools/verify/cat-motion-round-8-shot.mjs`, copied from round 1's; the PNGs
under `tools/verify/` are gitignored, the copies below are in git). Tabby, bare, reduced-motion pose so nothing else moves.
**They are mock-ups, not the build.**

| Motion | Picture | What to look for |
|---|---|---|
| Kneading (dropped, #734 builds it) | `docs/superpowers/specs/img/cat-motion-round-8/strip-knead.png` | **No longer matches the text; left as it is, not redrawn.** Judge the knead from #734's own strip. |
| Paw-bat | `docs/superpowers/specs/img/cat-motion-round-8/strip-bat.png` | **Drawn on a generic sit, not the `requestPet` pose** (left as it is, not redrawn; the build's real strip shows the real sit, where `askpet`'s foreleg may already be up). Rows side and 3/4. A toy hangs on a cord in front of her; she sits; frames 2 and 4: the right forepaw lifts and reaches out to the ball (two bats), frames 1, 3, 5, 6: paw down again. Judge: does the reach look like a bat and not a wave? (The mock-up's head turn and ear lean are small; the ball does not swing in the stills.) |
| Sploot | `docs/superpowers/specs/img/cat-motion-round-8/strip-sploot.png` | Still matches the text. Rows side and 3/4. Frame 1 standing; frames 3-5: flat on the belly, both hind legs stretched back, forelegs forward, head low, tail loose; frame 6 standing again. Judge: is it a sploot, and is it different enough from the loaf (round 1's roll and round 7's back wriggle are on the side and the back)? |

## What all three share

Exactly round 1's list, restated short; the build briefs carry the full text.

- **A layer after the pose, no brain state.** A function of (the cat's seed, `t`, what the walk session already says), written
  over the pose through the hook list in `src/cat/catlife.js` `bodyLook` (`:18`: `headLife`, `tailLife`, `askPet`,
  `whiskerLife`, `sitMove` today), or the `setStretchEase` hook for the nap (`napEase`). No walk-session state, no state name in
  `animateCat`, no save key, no setting. The only memory is a per-cat record on `userData`, made once, never saved.
- **Seeded and replayable.** `slotEvent(seed, channel, every, p, dur, t)` (`idlelife.js:82`) with a new salt each. **The old
  190-192 are withdrawn** (F3): 190 is round 7's shared rest-event slot (back wriggle and sunny roll, round-7 design lines
  56-57) and 191 is the wriggle's drift channel, so round 8 takes neither. **Paw-bat: 310 (its slot), 311 (its drift
  channel). Sploot: 300 (its own seeded variation), 301 (drift).** Both come from a new free block starting at 300:
  `grep -rn "slotEvent(" src/cat` (2026-12-10) finds only `CH.*` salts (11-150), 211/212 and 227/228, and no motion doc names
  a number from 300 up. The build re-greps before taking them.
- **The sploot shares the one rest-event slot** (F11). It opens no window of its own: it is a third outcome of round 7's
  single "rest" event (salt 190, `every: 200`, `p: 0.6`, 30 s armed window), whose seeded value picks roll, wriggle or
  sploot (suggested 3 : 2 : 3 of 8; the weights are retuned in whichever build lands second). The three can never fire
  together, and a cat rests on open ground about once per 3 minutes. Salt 300 is the sploot's *own* hash inside that event
  (how far the hind legs go out, how long it holds), so its look does not move when the weights change. If round 7's slot is
  not built when the sploot is, the sploot builds the slot as round 7 writes it; it never gets a private timer.
- **Rare**: at most once per 2-3 minutes per cat, an armed window that fires on the first moment its condition holds.
- **Never**: her place, heading or speed, the group's position/rotation/scale, `userData.drawnShift`'s inputs, collision, the
  save, the world. Her own cat only (`userData.walkOf`). Not Hagrid (no folds). Not while `busy` (`headlife.js`, the
  function `busy`: a fight, a chase, a freeze, a job, a card, a ride, a swim, a climb, a head scratch...).
- **Gives way at once**: any change of pose, her moving faster than `IDLE.still` (0.1 m/s), a clock jump or `busy` drops the
  motion in that frame; the weight eases out, never snaps.
- **Tests (every build)**: round 1's seven (pure in (seed, t); at most once per 120 s and at least once in some 6 minutes over a
  simulated 10; start and end equal today's pose to 1e-6; the peak differs by the stated amounts; group transform and
  `drawnShift` inputs unchanged; reduced motion and Hagrid as stated; **fight poses byte-identical**, `animateCat` in
  `'rearUp'`, `'roll'`, `'cross'`, `'flinch'`, `'pinned'` with the layer installed equals not installed, compared with `===`),
  plus the existing `idlelife`, `headlife`, `catpose`, `catgait` and animator tests unchanged and the flat-trace fixtures
  byte-identical (none of the three touches the walk). New rows go in existing test files.
- **Cost**: lazy cat-life chunk only; start-up growth under 0.5 kB; `npm run headroom` is the judge.

Checked against rounds 1-7 (names as the brief lists them): the paw-bat is not the fight's
rear-up swat, the meerkat peek (hold the paws up, no target), the listening paw (round 5, a lifted paw held still while she
listens) or the bird chatter (jaw, no paw). The sploot is not the loaf (hind legs tucked), the sunny roll (on the side), the
back wriggle (on the back) or the turn before lying down. Each differs in the body part that moves.

## Kneading (dropped)

Built as `cat-knead-paws` (open PR #734); nothing here is to be built. Do not write a second knead over the loaf's
forelegs (F4). The folded-forepaw and per-breed concerns the first version raised belong to #734's review, and its lid fault is
F2 in `docs/reviews/2026-12-10-cat-motion-set.md`. Round 4's loaf paw-tuck waits for #734 to merge.

## 1. A paw-bat at a dangling thing (re-aimed at `requestPet`)

**What the child sees.** She sits beside something that hangs and could swing (a toy on a cord, a bell cord, a hanging
fern), her head and ears follow it, and she lifts one forepaw and **bats it once, sometimes twice**, then puts the paw down
and settles. Cats do it to anything that dangles; it makes the world feel touched.

**Where.** There is no paw-bat today. The only swat is the fight's rear-up one (`REAR_UP.swat`, `posestates.js:76`, used at
`:469`), which is a boxing swing on two legs and must not be reused: this one is a sitting reach with one paw. The head and
ears: the glance's `turnHeadInPlace` (`src/cat/turn.js:144`, as round 1's tilt) and `aimEars` (`src/cat/earaim.js`). The sit is
**`requestPet`** (F5). The first version said `perch`, but `perch` is only a cat on a perch object or a cow (`s.perched`); the idle
sit, and a cat sitting by a toy, is `requestPet` (`pickPose`, `avatar.js:223-246`; `SITS` in `idlelife.js:58` holds both). The mock-up writes only `legs[0].rotation.x += 0.3 -> 1.25` on top of the sit (+x is
forward: the pounce uses +0.8 forward), the head 0.30 rad toward it and the ears forward by 0.14.

**Choice: re-aim at `requestPet`, do not cut. Why:** it is the sit the player actually sees, and cutting would leave the
round with only the sploot for no gain in risk (the one cost, the list below, is the same either way). What re-aiming
costs: a `requestPet` sit lasts only **6 s (3 s for a napper)**, then she naps, so the bat (2.5 s, 3.6 s with the second bat)
must start within the first 2 s of the sit or not at all, and **nappers get no bat**. And `askpet.js:35` already lifts the
same foreleg in that sit (the ask-for-a-pat paw, `CH.paw`): the bat takes the leg when a dangler is in range and `askpet`'s
paw yields for that sit (one writer per leg, a test). If the build finds the 2 s window makes the bat too rare to be seen,
**cut it** rather than lengthen the sit (the sit's length is the walk's, not ours).

**The one real question: where do the hanging things come from?** Nothing in the world exposes a list of dangling things.
What exists is a shader's sway (the treehouse lanterns and chimes, `src/world/treehousereact.js`, `sky.fx.sway`) and fixed props.
The cheap, honest answer: **a small hand-placed data list**, `danglers: [{ x, z, hangY, kind }]`, per place, read by the layer
from the walk session the way the found-outfit spots are (a render-only list, never saved), starting with **three
places** (the Den's hanging toy, the Farm barn's bell cord, the Greenhouse's hanging fern); a place without the list
gets no paw-bat. This is plumbing outside `src/cat/` and the bat's only cost beyond the layer; **a toy-dangler list outside `src/cat/` would need**: a home (a per-place data module in the place's lazy stage, read by the walk
session next to the found-outfit spots), a shape (`{ x, z, hangY, kind }`, render-only, never saved, no save key), an owner (the
place's own file, so a beauty pass that moves a prop moves the point), and a row in that place's `*.contract.test.js` that the
point sits on a real prop. **Build step 0 is to settle the list's home** (a one-hour look at how found-outfit spots reach the session). A first build may even cut it to the Den only.

| Time into the bat (s) | What happens |
|---|---|
| 0 - 0.35 | head turns to the thing, ears forward; paw begins to lift |
| 0.35 - 0.85 | reach and bat (paw forward 1.25 rad, back to 0.3 in 0.3 s) |
| 0.85 - 1.1 | head follows the swing, paw held low |
| 1.1 - 1.6 | (6 in 10) a second, smaller bat |
| 1.6 - 2.5 | paw down, head back, ears back |

**Frequency.** Salt 310: a slot of 150 s, p 0.7, a 20 s window; fires when she **starts a `requestPet` sit (not a napper's)** *within 1.2 m of a dangler, with it in
front (|yaw| < 0.8)*, and only in the sit's first 2 s. At most once per 2-3 minutes; most places never.

**The swing.** If the place's own thing already swings (a shader sway), the bat hands it a kick through the place's existing
sway variable; if not, the thing stays still and the bat is a look-and-reach only. Either is fine; the first build takes the
second (no world change beyond the list).

**Never changes.** Shared list; the paw never needs to reach the thing's real position (it is a look, not a collision); the
dangler is never moved, taken or counted.

**Reduced motion.** Kept, at 0.6 of the reach and without the second bat. **Hagrid.** None.

**Tests it adds** (beyond the shared list): none while the dangler is farther than 1.2 m or behind her; only the one
foreleg writes (the other three and the body equal today's); the paw's reach never passes the head's own reach (no
exaggerated swing); the place list is optional (absent: no event).

**What the mock-up does not show.** The thing swinging (the mock-up's ball hangs near still), the head turn (small), a sit
that rears slightly (the brief's "or rears slightly": left out on purpose, one thing at a time; sit only), and the real
hanging things' shapes.

**Start-up cost.** About 0.6 kB in the cat-life chunk, plus the per-place list (data, in the place's lazy stage, not start-up).

## 2. The sploot

**What the child sees.** On a warm, clear day (or any day she has been still on open ground for a good while) she lowers her
whole body flat onto her belly, **both hind legs stretched back and out behind her**, forelegs forward, chin down on the ground,
the tail loose. A frog-like flat cat. Holds for a few seconds, then rises. A cat that is flat and comfortable.

**Where.** The loaf (`poseNap`) tucks the hind legs and rounds the back; the sunny roll is on the side; the sploot is a
distinct body: belly on the ground, back flat, legs *out*. It is a layer on `'follow'` (standing still) like the
sit-down's blend (`src/cat/sitdown.js`, `sitMove`), drawn between standing and the flat pose. The mock-up: `body.position.y -= 0.13`,
`body.scale.y *= 0.82`, forelegs +0.9 rad forward, hind legs -1.35 rad back with a `rotation.z` splay of +-0.55 so they go
out, head `y -= 0.07` and `rotation.x += 0.22`, the tail `rotation.x += 0.7`.

**The risk the picture shows and a build must fix.** In the mock-up the hind legs hang as stiff sticks and the feet stand near
the ground line; a real sploot lays the hind *feet* flat with the soles up. The build adds: the hind paws turn soles-up
(`rotation.z` and the paw's own `rotation.x` about the ankle), the folded geometry of the legs is used (`folds`), and the body's
low point is measured so no part is under the ground (round 1's roll rule). On cats with folds only; Hagrid none.

**Daylight.** Optional: the sunny flag round 1's roll needs (`userData.sunny`) is **not** needed; the sploot fires on any
long idle on open ground, with the flag a possible later bonus (more likely when sunny). So **no plumbing outside
`src/cat/`**, unlike the roll. That is the reason it is third in the order only for its look risk, not for plumbing.

| Time into the sploot (s) | What happens |
|---|---|
| 0 - 1.0 | lowers (smoothstep): belly down, forelegs forward, hind legs slide back and out, head down |
| 1.0 - 4.2 | held; a slow breath, the idle blink, the tail loose with the idle's own curl |
| 4.2 - 5.0 | rises: hind legs draw in first, then the front |

**Frequency.** No slot of its own: one outcome of the shared rest event (salt 190, above), which fires after she has been still 10 s, `follow` state, no person or other
cat within 3 m, no glance in progress, and not on a perch, boat, ride, ledge or any traversal (the same `busy` list plus
no-traversal). At most once per 3 minutes across roll, wriggle and sploot together; short walks often never.

**Never changes.** Shared list; her footprint on the ground (the body drops, the feet keep their x and z) and the cached body
box the soft bumps read (`drawnShift` again): a test.

**Reduced motion.** Kept at the pose, with a slower lowering (1.6 s): it is a slow, quiet motion. **Hagrid.** None.

**Tests it adds**: the lowest point of any part never goes below the standing cat's ground for every breed with a dressed cat
(cape, backpack, hat; **no sploot while a backpack is worn** unless it is checked); the body at the end equals the standing
pose to 1e-6; the loaf (`nap`) is byte-identical with the layer installed.

**What the mock-up does not show.** The soles-up feet (above), the hind legs going *out* as well as back (the picture shows
mostly back), a belly that actually touches the ground, accessories, and the breed differences (a Siamese's longer legs).

**Start-up cost.** About 0.9 kB in the cat-life chunk.

## The riskiest: the paw-bat

It is the only one that needs **data from outside the cat**: the list of dangling things. It also depends on the place's hanging
things, which are mostly shader sway today. The sploot's risk is a look one (feet, ground contact on every breed and kit). If the owner cuts one, cut the bat first.

## Recommended build order and weights

| # | Build | Weight | Why this place |
|---|---|---|---|
| 1 | Sploot | **full** (drop 0.13, hind legs -1.35 rad back and +-0.55 out; reduced motion slower) | No plumbing; a bigger body motion, and it needs round 7's shared rest-event slot (or builds it); needs the soles-up foot and the ground-contact test on every breed and kit. |
| 2 | Paw-bat | **full** (reach 1.25 rad, one or two bats; reduced motion 0.6 and one bat) | Last: it needs step 0, the hanging-thing list in three places (Den, Farm, Greenhouse) and the 2 s `requestPet` window. May be cut or shrunk to the Den only. |

Each build is one pull request, a few hundred lines with tests, a before/after strip of the real motion
as the owner's picture, and `features/editions.json` needs no line (no new feature, place, setting or switch).

## Not decided here

- Whether to also retune the stalk's rump wiggle to a slower, larger sway (the brief's original motion 1; its replacement, kneading, is now #734): a constants change in
  `CREEP.wiggle`, owner's call from a before/after strip.
- Whether a co-walk partner sees these (her own cat's only, `userData.walkOf`); not checked further.
