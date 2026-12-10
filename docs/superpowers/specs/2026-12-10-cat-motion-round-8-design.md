# Cat motion, round 8: kneading, a paw-bat at a dangling thing, a belly-flat sploot (design, 2026-12-10)

Lane L3 (cat motion), the evergreen goal "more lifelike cats". **Design only**, no build PR is queued by this one. Same
rules and shape as round 1 (`2026-12-09-cat-motion-round-design.md`, merged): three idle motions of her own cat, look only,
each approvable from a picture strip. Nothing under `src/` or `test/` changes here.

**One change from the brief: motion 1 (the rump wiggle) is replaced by kneading.** The brief said no wiggle code exists;
it does. `src/cat/stalkcreep.js` (merged, "Lifelike cat motion: stalking") already makes a stalking cat that has stopped
just before a pounce shake her hindquarters: `CREEP.wiggle` (`:17`: after 0.25 s still, last 1.8 s, 24 rad/s, hind legs
+-0.12 rad, rump 0.03 rad) applied at `:59-67` (not in reduced motion). (The brief's grep of `src/cat` missed it.) A second wiggle would be the same picture, and the brief says to replace a motion
that is already covered. **Kneading** ("making biscuits") is new (no `knead` in `src/cat`), is not in rounds 1-7, and sits
well with round 4's "turn before lying down" (cats circle, knead, then settle) and round 4's loaf paw-tuck (the paws go
under after the kneading). If the owner would rather have a bigger, slower sway, that is a **constants retune** of
`CREEP.wiggle` (freq about 8, swing about 0.2, last about 1.2), one line, not a motion; see "Not decided here".

## The pictures (mock-ups)

Rendered with the real `buildCat()` posed by the real `animateCat()`, then each motion drawn by hand at its key frames
(`tools/verify/cat-motion-round-8.html`, shot by `tools/verify/cat-motion-round-8-shot.mjs`, copied from round 1's; the PNGs
under `tools/verify/` are gitignored, the copies below are in git). Tabby, bare, reduced-motion pose so nothing else moves.
**They are mock-ups, not the build.**

| Motion | Picture | What to look for |
|---|---|---|
| Kneading | `docs/superpowers/specs/img/cat-motion-round-8/strip-knead.png` | Rows side and 3/4. She lies in today's loaf; frames 2-6: the forepaws take turns, one reaching forward and pressing down while the other rests, head a little low, body and hind end untouched. Judge: is it readable as kneading, or too small in a still (a still is the weakest way to see a repeating press)? |
| Paw-bat | `docs/superpowers/specs/img/cat-motion-round-8/strip-bat.png` | Rows side and 3/4. A toy hangs on a cord in front of her; she sits; frames 2 and 4: the right forepaw lifts and reaches out to the ball (two bats), frames 1, 3, 5, 6: paw down again. Judge: does the reach look like a bat and not a wave? (The mock-up's head turn and ear lean are small; the ball does not swing in the stills.) |
| Sploot | `docs/superpowers/specs/img/cat-motion-round-8/strip-sploot.png` | Rows side and 3/4. Frame 1 standing; frames 3-5: flat on the belly, both hind legs stretched back, forelegs forward, head low, tail loose; frame 6 standing again. Judge: is it a sploot, and is it different enough from the loaf (round 1's roll and round 7's back wriggle are on the side and the back)? |

## What all three share

Exactly round 1's list, restated short; the build briefs carry the full text.

- **A layer after the pose, no brain state.** A function of (the cat's seed, `t`, what the walk session already says), written
  over the pose through the hook list in `src/cat/catlife.js` `bodyLook` (`:18`: `headLife`, `tailLife`, `askPet`,
  `whiskerLife`, `sitMove` today), or the `setStretchEase` hook for the nap (`napEase`). No walk-session state, no state name in
  `animateCat`, no save key, no setting. The only memory is a per-cat record on `userData`, made once, never saved.
- **Seeded and replayable.** `slotEvent(seed, channel, every, p, dur, t)` (`idlelife.js:82`) with a new salt each. **Salts:
  190 (knead), 191 (bat), 192 (sploot).** Checked against `CH` in `idlelife.js` (11 breath, 23 blink, 37/41 ears, 53 glance, 67
  curl, 71 root, 83 twitch, 97 shift, 101 rate, 109 sneeze, 150 scratch) and the earlier rounds' written salts (157 round 2;
  160-162 round 1's builds; 170 round 4). **Rounds 3 and 5-7 name no number in their docs** (round 7 has no doc in git yet), so
  each build re-greps `CH` and `git grep -nE "slotEvent\(.*, 19[0-2]"` before taking its salt; 190-192 were chosen as a block
  well above everything written down.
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

Checked against rounds 1-7 (names as the brief lists them): kneading is not the head-bunt, flank rub, nose-touch, loaf
paw-tuck, tail wrapped round the paws or sleepy nod (it is the forepaws pressing in turn). The paw-bat is not the fight's
rear-up swat, the meerkat peek (hold the paws up, no target), the listening paw (round 5, a lifted paw held still while she
listens) or the bird chatter (jaw, no paw). The sploot is not the loaf (hind legs tucked), the sunny roll (on the side), the
back wriggle (on the back) or the turn before lying down. Each differs in the body part that moves.

## 1. Kneading

**What the child sees.** A cat lying in the loaf that has been settled for a while starts to *knead*: one forepaw reaches
forward and presses down, then the other, slowly (about one press a second), the head a little low and the tail drifting,
for about five seconds, then she is a loaf again. Never a nap's wake-up: she stays settled.

**Where.** Today's loaf is `poseNap` (`src/cat/posestates.js:577`, the loaf branch near `:195`: body dropped by `NAP.drop`, head
laid forward). The forelegs there are folded geometry (`legs[i].userData.folds`), which is exactly why the mock-up
could only draw a small press: the paws are mostly hidden under the chest. The settle that runs after the pose is
`napEase` (`src/cat/napease.js:100`, one of the animator's shared ease hooks, installed in `catlife.js`); the new layer runs
after it in the same hook, as `purrFlutter` does over the settled chest.

**What changes in the code.** New `src/cat/knead.js`: for the active press, the pressing foreleg gets `rotation.x += 0.75 w`
and `position.y += 0.03 w` (the mock-up's values; `w` is a half-sine, the other leg rests), the head `rotation.x += 0.10`,
`position.y -= 0.01`, the tail root a slow `rotation.z` sway of 0.12 rad. The folded forelegs must be checked per breed, as
round 3's ear swivel checks them: the paw may need to *unfold* a little to show, which is the spike.

| Time into the knead (s) | What happens |
|---|---|
| 0 - 0.5 | eases in: head dips a little, tail starts to drift |
| 0.4 - 4.3 | about 4 presses of 1.1 s: left, right, left, right; each is reach (0.35 s), press (0.25 s), draw back (0.5 s) |
| 4.3 - 5.0 | eases out; paws settle under the chest as they were |

**Frequency.** A slot of 150 s, p 0.6, a 30 s armed window; fires when the nap state has held for 6 s (she has settled). Once
per 2-3 minutes at most, and a short nap often never. The nap already rests the chest and the eyes: nothing changes there.

**Never changes.** Shared list; the hind end, the body's pose (the loaf stays the loaf; `body.position`/`scale` untouched), the
eyes (the idle blink keeps running, the half-closed look is the nap's own).

**Reduced motion.** Kept at 0.5 of the reach and half the speed (gentle, rhythmic, not a startle). **Hagrid.** None.

**Tests it adds** (beyond the shared list): alternate legs never press together; at rest after the event every foreleg
transform equals the loaf's to 1e-6; the paw's lowest point never goes below the ground the loaf's does (no clipping), every
breed with folds; the press count in a full event is 4 (+-1).

**What the mock-up does not show.** The pressing is the weakest of the three in a still: a repeating motion needs a film, so
before the build is queued the owner may want a short clip (the build's own strip is real frames of a real press). The
mock-up also does not unfold the folded paw, so the real reach may look larger; a dressed cat's cape is not drawn.

**Start-up cost.** About 0.7 kB minified in the cat-life chunk.

## 2. A paw-bat at a dangling thing

**What the child sees.** She sits beside something that hangs and could swing (a toy on a cord, a bell cord, a hanging
fern), her head and ears follow it, and she lifts one forepaw and **bats it once, sometimes twice**, then puts the paw down
and settles. Cats do it to anything that dangles; it makes the world feel touched.

**Where.** There is no paw-bat today. The only swat is the fight's rear-up one (`REAR_UP.swat`, `posestates.js:76`, used at
`:469`), which is a boxing swing on two legs and must not be reused: this one is a sitting reach with one paw. The head and
ears: the glance's `turnHeadInPlace` (`src/cat/turn.js:144`, as round 1's tilt) and `aimEars` (`src/cat/earaim.js`). The sit is
`perch` (`SITS` in `idlelife.js`). The mock-up writes only `legs[0].rotation.x += 0.3 -> 1.25` on top of the sit (+x is
forward: the pounce uses +0.8 forward), the head 0.30 rad toward it and the ears forward by 0.14.

**The one real question: where do the hanging things come from?** Nothing in the world exposes a list of dangling things.
What exists is a shader's sway (the treehouse lanterns and chimes, `src/world/treehousereact.js`, `sky.fx.sway`) and fixed props.
The cheap, honest answer: **a small hand-placed data list**, `danglers: [{ x, z, hangY, kind }]`, per place, read by the layer
from the walk session the way the found-outfit spots are (a render-only list, never saved), starting with **three
places** (the Den's hanging toy, the Farm barn's bell cord, the Greenhouse's hanging fern); a place without the list
gets no paw-bat. This is plumbing outside `src/cat/` and the bat's only cost beyond the layer; **build step 0 is to settle
the list's home** (a one-hour look at how found-outfit spots reach the session). A first build may even cut it to the Den only.

| Time into the bat (s) | What happens |
|---|---|
| 0 - 0.35 | head turns to the thing, ears forward; paw begins to lift |
| 0.35 - 0.85 | reach and bat (paw forward 1.25 rad, back to 0.3 in 0.3 s) |
| 0.85 - 1.1 | head follows the swing, paw held low |
| 1.1 - 1.6 | (6 in 10) a second, smaller bat |
| 1.6 - 2.5 | paw down, head back, ears back |

**Frequency.** A slot of 150 s, p 0.7, a 20 s window; fires the first time she is *still within 1.2 m of a dangler, with it in
front (|yaw| < 0.8)*. At most once per 2-3 minutes; most places never.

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

## 3. The sploot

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

**Frequency.** A slot of 180 s, p 0.5, a 30 s window; fires after she has been still 10 s, `follow` state, no person or other
cat within 3 m, no glance in progress, and not on a perch, boat, ride, ledge or any traversal (the same `busy` list plus
no-traversal). At most once per 3 minutes; short walks often never.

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
things, which are mostly shader sway today. The sploot's risk is a look one (feet, ground contact on every breed and kit); the
kneading's is the folded forepaws (the press may be too small to read). If the owner cuts one, cut the bat first.

## Recommended build order and weights

| # | Build | Weight | Why this place |
|---|---|---|---|
| 1 | Kneading | **full** (reach 0.75 rad, 4 presses; reduced motion 0.5) | Smallest, nap-only, no plumbing; the spike is the folded paw. About 0.7 kB. |
| 2 | Sploot | **full** (drop 0.13, hind legs -1.35 rad back and +-0.55 out; reduced motion slower) | No plumbing; a bigger body motion, so after the knead proves the nap-side layer; needs the soles-up foot and the ground-contact test on every breed and kit. |
| 3 | Paw-bat | **full** (reach 1.25 rad, one or two bats; reduced motion 0.6 and one bat) | Last: it needs step 0, the hanging-thing list in three places (Den, Farm, Greenhouse). May be cut or shrunk to the Den only. |

Each build is one pull request, a few hundred lines with tests, a before/after strip of the real motion (and a short clip for
the knead) as the owner's picture, and `features/editions.json` needs no line (no new feature, place, setting or switch).

## Not decided here

- Whether to also retune the stalk's rump wiggle to a slower, larger sway (the brief's original motion 1): a constants change in
  `CREEP.wiggle`, owner's call from a before/after strip.
- Whether the kneading should also happen on a sitting cat (`perch`) or on soft things only (a rug, the Den bed): left to the nap
  alone; soft places need a surface flag the game does not have.
- Whether a co-walk partner sees these (her own cat's only, `userData.walkOf`); not checked further.
