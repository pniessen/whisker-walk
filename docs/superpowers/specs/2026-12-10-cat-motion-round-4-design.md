# Cat motion, round 4 (design): turning round before lying down, a loaf paw-tuck, a tail wrapped round the paws (2026-12-10)

Status: DESIGN ONLY. No code, no test, no save change here. The owner approves from the three strips below; each motion is one build job, in the order at the end.
Rounds 1 to 3 are separate documents and are not repeated (round 1: head tilt, meerkat peek, sunny roll; round 2: tail chase, trot-skip, swimmer's head bob; round 3: nose-touch hello, look over the edge, ear swivel in sleep). The form is that of `2026-12-07-cat-gait-design.md` and `2026-12-07-cat-jump-design.md`.

Every motion is **look only** (the promise of `src/cat/idlelife.js`): her place, her heading, her collision box, the people's touch, the save and the saved cat never change; each is a pure function of the cat's seed and the animation time `t` (the integer hash of `slotEvent`, no `Math.random`, no clock); no allocation per frame (one record per cat on `userData`, made once); Hagrid (no folds) and a bare group get nothing; the frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) are not touched by any of them.

## OWNER READ BEFORE ANY BUILD

1. **The three pictures** (below) are the whole decision. Nothing is built until you say which of the three you want.
2. **Motion 1 (turning round) is the only one that is not a pure pose change**: it needs a late visual yaw of the cat group (added after the pose, taken out before anything reads her heading), the same seam as round 2's tail chase, and it changes what is *drawn* during the first 2 to 3 seconds of a nap (not what the game thinks: the wire pose stays `nap` at once). It is the one to weigh. If you want no heading plumbing at all, build 2 and 3 only.
3. **Today's loaf is not tucked.** The nap brief for the kneading job says "the paws in the loaf are tucked under the chest". The picture of today's loaf says otherwise: the fore paws lie *forward under the chin* (a sphinx), not under the chest. Motion 2 is therefore a real change of look (a cat that draws her paws in is the "loaf" the children know from pictures), not a nicety.
4. **Today's sitting tail lies round the haunch, not round the paws.** the code comment (`posestates.js:339`) and the briefs say "the tail lies round the paws"; the picture shows it ends beside the left hind foot, behind the front paws. Motion 3 lays it across the front paws on some of the sit's seconds, for 20 to 40 s at a time.
5. **Nothing here changes a save, a setting, a number the game reads or a test fixture.** No new `?switch`, no `features/editions.json` line is needed (look only inside existing poses; to be checked when a build starts, per CLAUDE.md).
6. **What is not decided:** the pictures; for motion 1 whether the circle may also play when she comes from a sit (recommended; see the seam) or only from a stand; whether the circle is one turn or sometimes two (recommended: both).

## Pictures (mock-ups)

Rendered with the laptop's headless shell through `tools/verify/cat-motion-round-4-shot.mjs` (page `tools/verify/cat-motion-round-4.html`, committed; the pictures under `tools/verify/cat-motion-round-4-pics/` are gitignored, the copies below are in git). They are **the real `buildCat()` posed by the real `animateCat()`**, with the cat's own life installed (the nap's ease and the sit-down move play for real, stepped at 1/30 s), and the proposed motion laid on by hand in the page. Tabby, six key frames each; the top rows of each pair are today's pose at the same times, the others are the mock-up.

| Strip | File | What to judge |
|---|---|---|
| 1 turning round | `docs/superpowers/specs/img/2026-12-10-cat-motion-round-4-circle.png` | Rows 1 and 3 are today (she lies in 0.9 s from the instant the nap starts), rows 2 and 4 the mock-up. Does one slow circle with the head low, then the same lowering as today, read as "a cat getting comfy" and not as "she lost her way"? The orange line is her heading: frame 4 is back on it, and frame 6 is exactly today's loaf. |
| 2 loaf paw-tuck | `docs/superpowers/specs/img/2026-12-10-cat-motion-round-4-tuck.png` | Rows 1 and 3 (left view and front) are the loaf as it is, rows 2 and 4 after the tuck (frames 4 to 6): do the fore paws going under the chest, the chin settling after them, read as a cat folding up, or as paws that vanished? The mock-up moves the whole fore leg back 13 cm; a build uses a proper fold so the elbow shows. |
| 3 tail wrapped round the paws | `docs/superpowers/specs/img/2026-12-10-cat-motion-round-4-wrap.png` | Rows 3 and 4 (3/4 from her left) and rows 1 and 2 (from above and in front): does the tail leaving the haunch, running forward along the flank and laying across the front paws (frames 4 to 6) look like the Warrior-Cats sit the children draw? The mock-up's curve is by eye and a little angular where it turns in; the build smooths it. |

## What exists today (grepped 2026-12-10; lines move)

- **The nap.** Chosen in `src/game/avatar.js:230` (`else if (s.idleTime > napAt) pose = 'nap'`; the idle clocks are groom 6 s, sit 10 s, nap 16 s, `:488-490`, and a napper's are 3, 5, 8). **A nap normally follows a sit** (`requestPet`), or a rest spot (`s.rest.kind === 'nap'`, `src/rests.js:76`). The wire pose is `s.pose = wirePose(pose)` (`:512`) and the pose *drawn* here is `drawn` (`:526`, from `waterPose`), passed to `animateCat` at `:529`. The loaf's values are written in `poseNap` (`src/cat/posestates.js:195`), the fold in `src/cat/limbs.js:257` (`FOLDS.loaf`), `NAP` and `NAP_TAIL` in `src/cat/torso.js:324`. The 0.9 s ease in and 0.5 s ease out is `napEase` (`src/cat/napease.js:100`, `NAP_EASE` `:18`, one record `userData.napRec`, `rec.p`), run through the animator's one ease hook (`src/cat/catlife.js:29`) before the `bodyLook` layers (`:17`).
- **The sit.** `poseSit` (the `requestPet` and `perch` pose, `src/cat/posestates.js:295`): the tail is written outright from `sitTail(cat)` (`SIT_TAIL`, `torso.js:272`, `posestates.js:344`), each pivot from `pivotX` and `pivotY` (turned to the cat's left, `TAIL_HOOK_SIDE = -1`, `:134`), only the tip flicking. `sitMove` (`src/cat/sitdown.js`, `SIT_MOVE`) already eases *into* and *out of* the sit (`:6` "the tail comes round the paws last") from what was drawn last frame, and drops its move when the state is a nap. `swish` (`src/cat/taillife.js:129`, `TAIL_LIFE.swish.sit`) gives a sitting tail a slow lazy swish of the outer links. `askPet` (`src/cat/askpet.js`) lifts a fore paw and tilts the head of a sitting cat.
- **Nothing circles.** `grep -n "circl\|turn around" src/cat/napease.js src/cat/sitdown.js` has no hit. `src/cat/turn.js` turns the body only to `TURN.bodyMax` 0.26 rad (round 2's finding), so it is no help.
- **The loaf's paws.** `FOLDS.loaf.front` (`limbs.js:262`): the elbow back by the chest, "a short forearm forward, the paws just showing under the chin". `wearClothes(…, 'loaf')` (`src/cat/animator.js:163`) lays a boot or sock back along the forearm (`lie: 'front'`).
- **Queued or merged cat jobs I checked** (`~/tripq-laptop/briefs`, 29 `cat-*.md` files): `cat-nap-settle` (the lowering; merged as #615, it is `napEase`; no circling, no paws), `cat-knead-paws` (alternate paw presses in the first 3 to 4 s after the lowering, then the still loaf), `cat-nap-dream` (twitches in the sleeping loaf), `cat-purr-flutter`, `cat-stretch-wake`, `cat-request-pet-lean` (that is `askPet`: head tilt and a fore-paw lift; the tail is *not* in it), `cat-sit-scratch`, `cat-sit-chest-no-restore`, plus the three round designs (nine motions). **No brief or round designs a circle before lying, a paw tuck, or a tail laid across the paws.** `cat-persian-ears` and the others are unrelated.

**Clash check, as the job asked:** the three ideas stand as proposed. The nearest neighbours, and why each is not the same thing: the kneading job (knead) is the paws *pressing* just after the lowering, and the tuck is the paws *drawing in* a few seconds after the knead ends (they follow one another; see the order); `cat-nap-settle` is the lowering the circle comes *before*; round 2's tail chase is a standing event with the same visual yaw (the circle shares its seam, it does not repeat its look).

## 1. Turning round before she lies down

**What the real cat does.** A cat about to lie down on a spot she has chosen walks a slow circle on it, once or twice, head low, paws stepping close together as if treading the ground flat, and only then folds down facing the way she started. It is the settle-in the children know from their own cats.

**What the child sees.** When she is about to nap (the 16-second idle, or at a rest spot), instead of dropping at once she gets up from the sit if she was sitting, lowers her head, and goes once round on the spot in about a second and a half, tail low, then folds into the loaf exactly as today and faces her old way.

**Hook.** Three places, all small:

| Where | What |
|---|---|
| `src/game/avatar.js:526` (`drawn`) | for the circle's first part (the lead-in and spin) the *drawn* pose is `follow` and not `nap`; `s.pose`, the wire pose and every game state stay `nap` (as `drawn` already differs from `pose` for the water). From a sit this makes `sitMove` do its own 0.45 s get-up for free (the drawn pose goes `requestPet` then `follow`). About 5 lines. |
| `src/cat/napease.js:100` (`napEase`) | holds `rec.p` at 0 until the circle is over, so the 0.9 s ease starts then; the record gets `circle: { t0, turns, dir }` made at the first frame of a nap. |
| the late yaw (`src/game/avatar.js` where `sm.swimGroup` is called, about `:545`) | adds the drawn spin to `cat.rotation.y` after `animateCat` and the name tag and takes it out right after the frame is drawn, with the exact-equality guard, as designed for the tail chase (`2026-12-10-cat-motion-round-2-design.md`, "The question: can a turn on the spot be a visual yaw…"). **Build the circle after that seam exists** (the tail chase's spike), or do the spike first for this one: if no clean seam is found, leave this motion out. |
| `walkGait(legs, t, 0.55)` (`posestates.js:106`) | the paw steps during the spin: the mock-up drew them by calling the pose with a 0.55 m/s speed. |

**Numbers** (seconds from the instant the nap is chosen; one circle, and two circles in the last column):

| Phase | Starts | One circle | Two circles | What moves |
|---|---|---|---|---|
| lead-in | 0 | 0.35 | 0.35 | head dips 0.42 rad and 5 cm, body 1.5 cm lower, each tail link 0.18 rad lower; from a sit, `sitMove`'s 0.45 s get-up runs first and the lead-in follows it |
| spin | 0.35 (+ get-up) | 1.40 | 2.20 | drawn yaw 0 to 2 pi (or 4 pi) on a smooth in-and-out ease; walk gait at 0.55 m/s (small quick steps, 2 pairs of paws); the head and tail carry on low |
| the lie | end of the spin | 0.90 | 0.90 | the existing `napEase` (`NAP_EASE.inn`), untouched; the yaw has already returned to exactly 0 |
| total | | 2.65 s | 3.45 s | (+ about 0.45 s when she starts from a sit) against 0.9 s today |

Which way she turns, and one or two circles, come from `hash(idleSeed, nth nap)`; a cat turns round before about 7 in 10 naps (`hash < 0.7`), more often when she is a kitten (`roleScale < 1`). **It is a pure function of (seed, nth nap, time since the nap began)**; a remote cat, a den loaf, and a cat whose first frame is already a nap (`makeRec(cat, nap, bt)` knows) skip it.

**Never touch.** Her group position; her heading before and after (equal to 1e-6; the stored end value of the yaw is exactly 0, as in round 2); her collision box and bump circle (the yaw is gone before `playermove.js` reads the group); the people's touch (gated: no person within 2.5 m, no hand on her head or `askPet` on); the cached body box; the wire pose and the saved cat; `s.idleTime`, `napAt`, the rests, the nap's purr and its haptics (they start at the nap's start, 1.4 to 2.4 s before she is down: judged fine, since cats purr as they knead, and it is one line to delay them if the owner prefers); the footstep sounds (they run on `avatar.js`'s own clock, not on the drawn steps). A wall: the drawn cat sweeps a 0.9 m disc round her origin, so **the circle is skipped when the world's own blocker test finds a wall or prop within 0.45 m of her** (to be named in step 0; no blocker query, no circle).

**Cancel.** Anything that ends the nap (she is petted, moves, is called) or any gate closing eases the yaw out to the nearest whole turn in 0.15 s (the yaw is `2 pi n` times an ease, so the end is exactly today's heading) and drops the drawn override.

**Reduced motion.** None: no circle, today's lowering exactly (`napEase` already switches at once for reduced motion). A spin is the strongest vestibular motion of this round.

**Hagrid.** None: `napEase` returns for him (`legs[0].userData.folds`) and so does the new layer.

**Test rows to add** (`test/catnap.test.js`, in "the nap is settled into and got up from", `:240`; the seed's rows in `test/idlelife.test.js`; no new file): the circle is a pure function of (seed, nth nap, time), no `Math.random` and no clock (a `readSource` pin, `docs/pin-tests.md`); at the end of the circle and after, every channel equals today's loaf within 1e-6 and the yaw stored is exactly 0; at its start, the pose equals the standing (or the sit's) pose; for 200 simulated naps between 55 and 85 in 100 start a circle and both senses and both counts occur; after any frame `cat.rotation.y` equals its value before the nap, and the group's position, scale and `userData.base` are untouched; `turnCat`'s record (`ud.turn`) is the same with the event on as off; gates: no circle with a person within 2.5 m, with a blocker within 0.45 m, with reduced motion, for Hagrid, for a remote cat or a first-frame nap, and a cancel mid-spin ends at heading with the yaw 0 within 0.2 s; the wire pose is `nap` during the circle (`s.pose`); the frozen flat traces stay byte-identical.

**Start-up cost.** The circle lives in the lazy cat-life chunk (`napease.js` is installed lazily); the `drawn` override and the late yaw seam are about 0.15 kB in `avatar.js`. Under the 0.5 kB rule; a build proves it with `npm run headroom`.

**Risk.** The yaw seam (see round 2's) and the sit-to-nap path: the get-up is the existing `sitMove` and the lead-in must start after it, a timing the build checks by the picture from a sit. If the get-up cannot be chained, v1 circles only cats that come from a stand (the rest spot, the box), and the sit case waits.

**Recommendation: build second, after the paw-tuck and the tail wrap, and only with the yaw seam from the tail-chase spike.** It is the sweetest of the three and the only one that touches something outside the cat.

## 2. The loaf's paw-tuck

**What the real cat does.** A cat lying in the loaf first has her fore paws out in front (the sphinx), and a little later, as she settles into the nap, draws them in under her chest until you cannot see them, and her chin follows them down. The "loaf" is the cat with no feet.

**What the child sees.** A few seconds after she has lain down (after the kneading, if that job is built), the two fore paws slowly slide back under the chest in 1.6 s, the chin and nose settle 1 cm lower and 1 cm back with them, and she stays so until she wakes; when she wakes the paws come out first. Today the paws never move.

**Hook.** A layer in the cat-life hook list (`src/cat/catlife.js:17`, `bodyLook`), **after** `napEase` (so it never changes what the ease reads), new file `src/cat/loaftuck.js`, lazy: one record per cat (`userData.loafTuck`: amount `u` 0 to 1, `since`); it writes `legs[0]` and `legs[1]` position (back and up), the head's offset and the toes' splay (`placePaw`, `limbs.js`), and **nothing else**. The pose, `poseNap` (`posestates.js:195`) and `FOLDS.loaf` (`limbs.js:257`) stay as they are, so the wake-up (`napEase`, `p < 1`) still reads today's untucked loaf, and the layer fades `u` to 0 in the first 0.2 s of any leave (`rec.p < 1`) so the paws slide out first. A boot or sock (`wearClothes(…, 'loaf')`, `animator.js:163`) is carried by the leg and goes with it; a build checks that with a boot on.

**Numbers** (time from the loaf being fully settled, `rec.p >= 1`):

| Phase | Starts | Length | What moves |
|---|---|---|---|
| wait | 0 | 4 to 9 s (seeded; the kneading job's 3 to 4 s window runs first if it exists) | nothing |
| tuck | after the wait | 1.6 s | both fore legs slide back 0.13 m (`position.z`), up 1.2 cm, the elbow's fold unchanged, on a smooth ease; the head eases down 1.2 cm and back 1.2 cm over the same time (it follows the paws, a 0.3 s lag) |
| hold | | until she wakes | nothing else; the nap's breath and the tail's sway as today |
| out | wake | 0.2 s | `u` to 0; then `napEase` out as today |

Once per nap, only when the nap lasts long enough; the seed (`hash(idleSeed, nth nap)`) decides the wait and whether she tucks at all (8 in 10).

**Never touch.** Body, hind legs, tail, breath, the chest (`underside`), her place and heading, the cached body box (the paws are inside it), the save. The elbow and the paw never pass through the body surface or through the ground: a build uses a real tucked fold (a new `FOLDS.loafTuck` beside `FOLDS.loaf`, mixed the way `napease.js` `blendLeg` mixes two named folds) instead of the mock-up's whole-leg slide, and its test is the folds test's one-body check (`test/folds.test.js:524`, written for the stalk) extended to the loaf at `u = 1`.

**Reduced motion.** The tuck is a still pose and not a movement, so it is kept but without the slide: at the wait's end the paws are in (`u = 1` in one 0.18 s blend, the `SIT_MOVE.soft` form). (The alternative is none; the owner may choose.)

**Hagrid.** None: no folds (`napEase` returns at `legs[0].userData.folds`), and a hen has no paws to tuck.

**Test rows to add** (`test/catnap.test.js`, in "the nap is settled into and got up from"; no new file): pure in (seed, nth nap, time); at the settled loaf `u = 0` and every channel equals today's within 1e-6; at `u = 1` the fore legs are 0.13 m back and 1.2 cm up (within 1e-6), the head 1.2 cm down and back, and no other part differs from today's; both fore paws always move together; a boot is carried with the leg (its distance to the leg unchanged); on a wake the paws are at today's loaf by `p = 0.9` (they come out before the chest); the one-body check passes for the loaf at `u = 1`; the knead's rows (if built) pass unchanged; Hagrid and reduced-motion behave as stated; the flat traces stay byte-identical.

**Start-up cost.** About 0.25 kB gzip, all in the lazy chunk; start-up growth 0.

**Risk.** Low. The paws pushed back must not poke out of the far side of the chest; the mock-up shows it clean from the left and the front, and the build checks it from behind and below. The knead job leaves the loaf's fore paws in today's place, so the tuck starts from there.

**Recommendation: build first** (the smallest, lazy, no heading, no game state; the knead and the tuck then make one nap-time sequence).

## 3. The tail wrapped round the paws

**What the real cat does.** A sitting cat settles her tail round her feet: it comes forward along her side and lies over the front paws, the tip across the toes. After a while she lets it go and puts it back, or lifts it and flicks it.

**What the child sees.** Today the sitting tail lies on the ground beside the left haunch and flicks (the picture shows the tip beside the left hind foot, behind the front paws). Now and then, once she has been sitting a few seconds, the tail slowly runs forward along her left flank and lies across both front paws, the tip over the right one, for 20 to 40 s; then it slides back to today's place.

**Hook.** A layer after `sitMove` and `askPet` in `bodyLook` (`src/cat/catlife.js:17`), new file `src/cat/tailwrap.js`, lazy, **cats with folds only**: it writes the tail's pivots only (`rotation.x` and `rotation.y` of the five links, and `stretchTail(tail, pivots, k)`, `src/cat/taillay.js`), as a blend `w` (0 to 1) between today's `sitTail(cat)` curve (`posestates.js:131`) and a new `SIT_WRAP` curve in `torso.js` beside `SIT_TAIL`, by the same hook-side rule (`TAIL_HOOK_SIDE`, `posestates.js:134`). The curve lies on the ground (the sit tail's `pivotX` kept, so the lowest vertex stays on the floor) and is lengthened the way `NAP_TAIL.stretch` is (1.6, torso.js `:382`, the nap's tail already reaches the nose that way). The root (`SIT_TAIL.ROOT`) is unchanged. `swish` (`taillife.js:129`) keeps running on top and is scaled to 0.3 while she is wrapped, so it does not lift the tip off the paws.

**Numbers.** The mock-up's curve (by eye; the build re-fits it so no link goes through the body, a leg or the ground):

| | link 1 | link 2 | link 3 | link 4 | link 5 |
|---|---|---|---|---|---|
| pivotX (today's `SIT_TAIL`) | -0.30 | 0.28 | 0.24 | 0.22 | 0.12 |
| pivotX (`SIT_WRAP`) | -0.30 | 0.20 | 0.20 | 0.20 | 0.10 |
| pivotY (today's, times the hook side) | 1.30 | 0.73 | 0.67 | 0.50 | 0.16 |
| pivotY (`SIT_WRAP`, times the hook side) | 1.30 | 0.55 | 0.65 | 0.75 | 0.80 |
| stretch | 1 | | | | 1.6 |

| Phase | Starts | Length | What moves |
|---|---|---|---|
| wait | the sit has settled (`sitMove` done) | seeded | nothing |
| wrap | | 2.2 s | `w` 0 to 1 on a smooth ease, the links in order from the root (each its own window of the 2.2 s, as `SIT_MOVE.downAt` does), the tip last |
| hold | | 20 to 40 s (seeded) | the tip flicks a little (today's flick at 0.3) |
| unwrap | | 1.6 s | `w` 1 to 0, tip first |

**Seeded frequency.** `slotEvent` on a new channel salt (170; the table `CH` at `idlelife.js:62` has up to 150, and rounds 1 to 3 take 157, 160 to 162) with `every: 75, p: 0.7`, the event as the window's first 25 to 40 s: a sitting cat wraps about every minute and a half, never two within 75 s, every cat at its own offset (`slotEvent` adds the cat's own).

**What never changes.** Her place, the sit's pose and its tail's root, the sit's own tail ease (`sitMove` blends *from what was drawn*, so getting up from a wrapped tail eases for free: the layer runs before the move, and leaving the sit sets `w` to 0 and the move carries the tail on), the head and the paws, the save. It never starts during the sit-down or get-up move, the `askPet` paw lift (a paw lifted over a tail is a clash: while that lift runs the wrap holds still and does not start), or the sit-scratch's event (the tail eases back first, 0.4 s); it never plays on a `perch` sit (a cat on a bench has no paws on the ground to wrap) or on Hagrid.

**Reduced motion.** The wrap is a still pose: kept, with no movement in it, `w` in one 0.18 s blend. (The alternative is none.)

**Hagrid.** None: his tail is a fan that rides his body.

**Test rows to add** (`test/catsitdown.test.js`, in "sitting down and getting up", `:113`, plus the seed's rows in `test/idlelife.test.js`; `test/cattail.test.js`'s lying-tail check at `w = 1`; no new file): the wrap is a pure function of (seed, t); at `w = 0` every tail channel equals today's sit within 1e-6; at `w = 1` the links equal `SIT_WRAP`, the tail's lowest vertex stays within 3 mm of the ground and no link's vertex lies inside the torso or a leg (the lying-tail test's own check); the root never moves; the tip crosses the front paws' line within the stated distance; for a sit held 1000 s at least 8 wraps and none within 75 s of each other; none during the sit-down, the get-up, the paw lift or the scratch, none on `perch`, none for Hagrid; getting up mid-wrap hands the tail to `sitMove` without a jump greater than one frame's blend; `swish`'s own tests pass unchanged; the flat traces stay byte-identical.

**Start-up cost.** About 0.3 kB gzip (the curve and the layer), all lazy except the `SIT_WRAP` constants in `torso.js` (about 0.05 kB, start-up). Under 0.5 kB.

**Risk.** The tail sweeping across the front paws can pass through the paw or the plumed tail of a long-haired cat (`base.sitTail` for a plume, `torso.js SIT_TAIL_PLUME`): the curve is fitted per plume (`lyingTail(SIT_WRAP, …)`, as `SIT_TAIL` is) and the test above covers a plumed cat. A boot, a sock or a ring on the tail is a worn item the existing lying-tail items already follow.

**Recommendation: build third; or first if you want the safest.** It is as small as the tuck but has the most to fit, so it needs the picture from three coats (tabby, a long-haired one, a plumed one) before it is called done.

## Recommended build order, with weights

| # | Motion | Weight | Why here |
|---|---|---|---|
| 1 | The loaf paw-tuck | 1 | lazy layer, no heading, no state, no gate; follows the knead job in the same nap |
| 2 | The tail wrapped round the paws | 1 | lazy layer, tail only; needs the three-coat picture |
| 3 | Turning round before she lies down | 2 | the late yaw seam and the `drawn` override; after round 2's tail-chase spike has shown the seam is clean |

All three are independent of each other (the circle runs before the lie, the tuck after it, the wrap in the sit), of rounds 1 to 3 and of the queued cat jobs, **except the shared places**, which a builder checks first: the knead (`cat-knead-paws`) and the tuck both write the loaf's fore legs (the tuck starts after the knead's window and reads today's loaf as its start); the circle and round 2's tail chase share the yaw seam (one of them builds it); the wrap and `askPet`/`cat-sit-scratch` share the sit (the gates above). None touches `src/world/`, the save or a setting. Not yet decided by the owner: the three pictures, and for motion 1 the yaw seam.

## What this pull request changes

Only this document, the three strips under `docs/superpowers/specs/img/` and the page and shot script under `tools/verify/` that make them. No code under `src/`, no test, no baseline, no fixture, no save. The mock-up page imports the real cat code and changes nothing in it.
