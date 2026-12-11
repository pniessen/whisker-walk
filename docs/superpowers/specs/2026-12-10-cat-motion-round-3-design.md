# Cat motion, round 3 (design): a nose-touch hello, a look over the edge, an ear swivel in sleep

Status: DESIGN ONLY, 2026-12-10. No code, no test, no save change in this pull request (backpressure: more than 20 open PRs, so no new look builds are queued). The owner approves from the three strips below; builds are queued when the merge queue has room. Rounds 1 and 2 are separate queued jobs and are not repeated here (round 1: head tilt, meerkat peek, sunny roll; round 2: tail chase, trot-skip, swimmer's head bob). Vocabulary and numbers come from `docs/superpowers/specs/2026-12-07-cat-gait-design.md` and `2026-12-07-cat-jump-design.md`; the shape of a build brief from the finished `cat-yawn`, `cat-sit-scratch`, `cat-stretch-wake` briefs.

Every motion is **look only** (the promise of `src/cat/idlelife.js`): her place, heading, collision box, the people's touch, the save and the saved cat never change; it is a pure function of the cat's seed and the animation time `t` (the same integer hash as `slotEvent`, no `Math.random`, no clock); a cat with no folds and Hagrid get nothing.

## Pictures (mock-ups: the real `buildCat()` posed by the real `animateCat()`, the proposed motion laid on by hand in the page)

Rendered with the laptop's headless shell through `tools/verify/cat-motion-round-3-shot.mjs` (page: `tools/verify/cat-motion-round-3.html`, committed; the pictures under `tools/verify/cat-motion-round-3-pics/` are gitignored). Six key frames each; the top row of each pair is today's pose at the same times, the bottom row is the mock-up.

| Strip | File | What to judge |
|---|---|---|
| 1 nose-touch hello | `docs/superpowers/specs/img/2026-12-10-cat-motion-round-3-nose-touch.png` | Do the two heads reading as "nose to nose, dip, lift, part" feel like a friendly hello, with both tails up and neither body moving? (Frames 3 to 4 are the touch.) |
| 2 look over the edge | `docs/superpowers/specs/img/2026-12-10-cat-motion-round-3-edge-look.png` | Is a half-second stop with one paw reaching out over the edge, tail low, then the real drop jump (frame 6), cute rather than laggy? No crouch anywhere. The head lowering reads small in this mock-up; a build would tune it. |
| 3 ear swivel in sleep | `docs/superpowers/specs/img/2026-12-10-cat-motion-round-3-ear-swivel.png` | Is one ear turning, then the other, on a sleeping cat that otherwise does not move, sweet or does it look like waking? The mock-up turns the ears about twice as far as the proposal (0.45 rad) so the strip is readable. |

The mock-up lays the head dip and lean with `turnHeadInPlace` (`src/cat/turn.js:144`) and plain offsets on `parts.head`, `parts.legs[0]`, `parts.tailPivots`, `parts.earL/earR`, so a build uses the same calls.

## What exists today (grep'd 2026-12-10; lines move)

- Greeting: `src/cat/headlife.js:159` `ud.greeting = !!want && r.friend && state === 'follow'`, set only for **her own cat** (`headLife` (`:136`) returns early unless `ud.walkOf?.()` is there (`:138`), and for Hagrid and folds-less rigs); the glance reaches 4.5 m (`GLANCE.range`, `:17` table), so today a greeting happens at a distance. `src/cat/taillife.js:167` `greetTo` turns it into the `greet` carriage (`TAIL_LIFE.greet`, `:31`; hook `greetHook`, `:37`; ease `TAIL_LIFE.ease` 0.22 s). `src/cat/headaim.js` aims her head for place jobs and is not involved.
- Idle events: `src/cat/idlelife.js` `IDLE` table (`:45` onward; `ear` `:50`), channel salts `CH` (`:60`), `slotEvent` (`:82`), `idleLife` (`:161`, returns early unless the state is `follow`, `perch` or `requestPet` and she is still, `:167`). **It does not run in `nap`.** It is installed lazily by `installCatLife` (`src/cat/catlife.js:26`, imported from `src/main.js:159`), so everything below lands outside start-up.
- Ears: `src/cat/earaim.js:11` `aimEars(cat, target, weight)` blends the ears toward a target for place jobs and returns early for Hagrid (`:14`); it is weight- and target-driven, runs after `animateCat`, and is not seeded.
- Nap: `poseNap` is called from `src/cat/animator.js:917`; the nap neck fit is `NECK_FIT.nap` (`animator.js:105`); the nap's tail is `napTail` (`src/cat/posestates.js:132`).
- Jump: `src/cat/jumppose.js` key curves (`DROP` `:120`, `at` `:159`, `poseJump` `:187`), `src/cat/landgive.js` (the landing's give, 69 lines). A traversal drop is `drop: { crouch: 0.12, crouchRM: 0.08, air: 0.4, land: 0.22 }` (`src/traversal.js:75`; a leap's crouch is 0.5, `:73`); the crouch phase is drawn as `'stalk'` (`src/traversallive.js:155`).
- Hagrid's rig is left alone, as `src/cat/stairclimb.js:36` does.

## 1. The nose-touch hello

**What the child sees.** Two cats that are friends meet (her partner, a clan cat): they stand nose to nose for a second, each lowering and lifting the head a very little as if sniffing, tails straight up, then part. Today a greeting is only the tail going up.

**The question: what makes the second cat hold still?** Nothing has to hold her still, because her body never moves: the touch is a **look-only pose on the head and tail, laid on top of whatever pose she is in** (a standing `follow`), with a distance gate so it only plays when two friends are already nose to nose by their own walking. It is a head slide of about 7 cm forward, a 0.2 rad dip, no place change (`turnHeadInPlace` keeps the head box's middle where it was, `turn.js:144`). The second cat is not her own cat, so `headLife` never runs for her (`headlife.js:138` area); both cats therefore compute the **same event from an order-independent pair seed**, `hash(min(seedA, seedB), max(seedA, seedB))`, and the second cat's copy starts 0.08 s later. No cat tells the other anything, nothing is stored on the wire, and a remote partner's cat plays it from its own local copy of the two seeds.

**Timing (seconds from the event's start; cat B 0.08 s later):**

| t | cat A | tails |
|---|---|---|
| 0 to 0.35 | head eases forward 2 cm | both rise to the greet carriage (`TAIL_LIFE.greet`) |
| 0.35 to 0.70 | head slides forward to 7.5 cm: noses meet | held |
| 0.70 to 1.00 | dip: head tips down 0.2 rad (nose down) | held |
| 1.00 to 1.30 | lift: head comes back up 0.07 rad | held |
| 1.30 to 1.70 | head slides back to rest | ease down (0.22 s) |

**Seeded frequency.** Per **pair**, not per cat: a window of 30 s inside each 150 s slot (the form of `IDLE.sneeze`, so two hellos of one pair are never nearer than about 122 s), probability 0.6, so a pair averages one hello per 3 to 4 minutes and every pair differs. The gate: both cats `follow`, speed under `IDLE.still`, the two heads within 0.5 m and each within 40 degrees of facing the other; otherwise the event does not start (and one that has started finishes). No gate, no hello: friends often will not be nose to nose, so this one is rare by nature.

**What never changes.** Her place, heading, scale, collision box, the cached body box, the save, and either cat's walking; the head only turns about its own middle.

**Reduced motion.** Scaled: the lean and dip at 0.5, no tail rise change (the greet carriage is today's), 1.2 s long. (The alternative is none; the owner may choose.)

**Hagrid.** No hello: `headlife.js` and `idlelife.js` already return for him, and the build does the same.

**Tests a build would add** (rows in `test/idlelife.test.js`, the style of the yawn's): the event is a pure function of the two seeds and `t` (same inputs pose alike; swapping A and B gives the same event; two pairs differ); at least one hello per about 4 minutes for a pair held in the gate, none outside it; at the event's start and end the head position, rotation and tail pose equal today's within 1e-6; at the peak the head offset and dip equal the stated amounts; the body's position, rotation and scale never change; reduced motion halves the amounts; Hagrid and a bare group get nothing; the existing `idlelife`, `catpose` and `earaim` tests pass unchanged.

**Start-up cost.** About 0.3 kB gzip, all in the lazy `catlife` chunk; start-up growth 0.

**Build brief outline.** New small module `src/cat/nosetouch.js` (pair seed, gate, `noseTouch(cat, other, t, reducedMotion)`), called from the same lazy install as `idleLife`; the partner's and clan cats' animation call sites hand over "the cat I am nearest to"; a `NOSE` row in `IDLE`; strips by this page. Weight 1.

**Risk.** The gate is the whole risk: the cat's own `follow` path and the clan cats' idle spots rarely put two heads 0.5 m apart, so the child may never see it. The build should first count, from a walk with the partner, how often the gate is open; if rarely, widen the lean (to 12 cm) and the gate (0.7 m) before giving up.

## 2. The look over the edge

**What the child sees.** Before she jumps down from a roof or a ledge she stops at the edge for about half a second, head lowered and pushed out, one fore paw reaching out over the drop as if testing the air, tail low, and then jumps. **This is a pause, not a crouch**: the owner decided on 2026-12-07 that there is no jump crouch (`docs/superpowers/specs/2026-12-07-cat-jump-design.md`, "no crouch, no push" for the drop; the hindquarters do not lower, the weight does not go back, the body does not squash), and this keeps to it. The body stays standing and level; only the head, one fore leg and the tail move.

**Where the half second comes from (the finding of this design).** A traversal drop's pre-launch phase is `crouch: 0.12 s` (`src/traversal.js:75`, `reducedMotion` 0.08), drawn today as the walking stalk (`src/traversallive.js:155`); a leap's is 0.5 s (`:73`). A look over the edge is visible only from about 0.35 s. So there are three honest options, and the owner picks one from the strip:

| Option | Look | Cost |
|---|---|---|
| A. Look only, inside today's 0.12 s | head dips and the paw lifts, no stop; reads as a flinch | none: no timing, no physics change |
| B. The crouch phase lengthened to 0.5 s for a seeded drop | the strip above | `traversal.js` `HOP.drop.crouch` for those hops; touches `test/traversal.test.js` and the frozen gameplay trace if one passes a drop; a half-second beat after pressing jump |
| C. B at 0.35 s | the same, tighter | as B |

**Recommendation: C**, only for a drop of at least 0.6 m (a roof, not a curb; `fallOf`, `jumppose.js:303`), the look gated as below, **a second jump press skips the pause** (so a child who is hurrying never waits), and the pause is always scaled to 0 under reduced motion (`crouchRM` stays 0.08). B or C is a **timing change to the traversal**, so a build is not look-only the way the other two are; if any `test/fixtures/flat-trace.*.json` fixture would change, the build stops and reports. The perch hop-off starts at the press with no crouch phase at all (the arc leaves at full speed, `2026-12-07-cat-jump-design.md`, "Still for the owner"), so it is **left out of v1**.

**Timing (seconds from the press; option C, a 0.35 s pause then the real jump):**

| t | head | fore paw (leg 0) | tail | body |
|---|---|---|---|---|
| 0 to 0.12 | lowers 0.3 rad, slides out 4 cm | begins to lift | lowers a little | level (nose-down 0.05 rad) |
| 0.12 to 0.25 | held | reaches forward 0.6 rad, one small test wave (about 0.05 rad, 2 beats) | low | level |
| 0.25 to 0.35 | held | draws back to rest | low | level |
| 0.35 | the `DROP.air` curve takes over at u = 0 (`jumppose.js:120`), from this pose; the pose's last values equal that curve's first keys within the existing ease | | | |

The pause adds 0.23 s to a drop's 0.12 s crouch (0.35 s total; option B 0.5 s); the air and landing (`landgive.js` give) are untouched.

**Seeded frequency.** Drops are the child's own, so the seed only decides whether this one gets a look: `hash(idleSeed, dropCount) < 0.5` and at least 150 s of animation time since the last look (the animation `t`, as `idleLife` uses it, no wall clock), so at most one per about 2.5 minutes per cat, and two cats' counts differ.

**What never changes.** The hop's plan: `air`, `land`, the arc, `hopOffset`, her landing spot and yaw; the controls; the save. Under option B or C only the crouch's length changes (that is the one non-look change, named above).

**Reduced motion.** None: no look, no pause; a drop is today's.

**Hagrid.** His rig is left alone (`stairclimb.js:36`): no look, no longer crouch.

**Tests a build would add** (`test/catjump2.test.js` and `test/traversal.test.js`): the look is a pure function of (seed, drop count, t); at the pause's start and end the pose equals the stalk / `DROP.air` u = 0 pose within 1e-6; the head's box middle never moves (`turnHeadInPlace`); no hindquarter lowering (the body's y, scale and pitch stay within the stated 0.05 rad: the no-crouch rule as a test); a second press skips it; drops under 0.6 m and reduced motion get today's crouch; the plan's total changes only by the stated 0.23 s and only for looked-at drops; the flat-trace fixtures stay byte-identical.

**Start-up cost.** The pose lives in the lazy `jumppose.js`; the 0.23 s constant is the only core change (about 0.05 kB). Under 0.5 kB.

**Build brief outline.** `EDGE` curves (head tip, head out, paw swing, tail) in `jumppose.js` using `at`; `HOP.drop` gets a `look` field read by `planHop` (`traversal.js:412`); `traversallive.js:155` returns a new draw state for the look (`'edge'`), or carries it as a flag on `'stalk'`; the strip comes from `cat-motion-round-3.html?m=edge`. Weight 2 (it touches the traversal's timing).

**Risk.** The one the owner should weigh: a pause after the jump button feels like lag to a fast child. That is why it is seeded (half the time), skippable and only for roof-sized drops. If the owner does not want any timing change, ship option A or drop this motion.

## 3. The ear swivel in sleep

**What the child sees.** A napping cat's ears turn now and then toward a sound (a bird, a step) without waking her: one ear turns about 0.4 s, then the other, then both are back. Nothing else moves: she keeps breathing and sleeping.

**Where.** A new nap branch in `src/cat/idlelife.js` (`idleLife` ignores `nap` today, `:167`), writing only `earL`/`earR` yaw, a small tip back and the ear's outward droop, from the rest values the file already keeps (`ud.earBase`, the record `aimEars` also uses, `earaim.js:11`, so a later notice turns from the true rest). It does **not** use `aimEars`: that is target- and weight-driven for place jobs and unseeded. The sleeping state's ears are otherwise still (the nap pose is `poseNap`, `animator.js:917`), so there is nothing to fight. In v1 there is no real sound source (a seeded side and amount only; the child cannot tell); a later round could bias the side toward the nearest moving critter.

**Timing (seconds from the event's start):**

| t | left ear | right ear |
|---|---|---|
| 0 to 0.20 | yaw out to 0.45 rad, tipped back 0.1 rad | rest |
| 0.20 to 0.40 | back to rest | rest |
| 0.35 to 0.55 | rest | yaw out 0.45 rad (mirrored), tipped back 0.1 rad |
| 0.55 to 0.75 | rest | back to rest |

Each ear's twitch is 0.4 s; the second starts 0.05 s before the first ends, so it reads as "one ear, then the other". Which ear goes first, and how far (0.35 to 0.5 rad), come from the event's two values (`EV[0]`, `EV[1]`, `slotEvent`, `idlelife.js:82`).

**Seeded frequency.** `slotEvent` on a new channel salt in `CH` (`idlelife.js:60`) with `every: 150, p: 0.8, dur: [0.7, 0.8]`: at most one per 150 s slot per cat, so per cat at most once per about 2 to 3 minutes; each cat's slots start at its own time (`slotEvent` adds the cat's offset), so a den full of napping cats is never in step.

**What never changes.** Body, head, legs, tail, breathing, her place and heading, the save; the closed eyes stay closed (the nap's own lids); only ear yaw, tip and droop.

**Reduced motion.** Scaled: the turn at 0.5 (0.22 rad) and 0.6 s; the nap's breathing is unchanged. (The alternative is none.)

**Hagrid.** No swivel: his "ears" are his comb (`earaim.js:14`), and the build returns for him as `idleLife` does.

**Tests a build would add** (`test/idlelife.test.js`): the swivel is a pure function of (seed, t); at least one in 3 minutes of nap and none in any other state; at the event's start and end both ears equal today's nap pose within 1e-6; at the peak the yaw, tip and droop equal the stated amounts; the order and size are the event's values; two seeds differ; reduced motion halves the turn; Hagrid, a no-folds cat and `aimEars` (its test `test/earaim.test.js` passes unchanged) are unaffected; the body's position, rotation and scale never change.

**Start-up cost.** About 0.25 kB gzip in the lazy idle-life chunk; start-up growth 0.

**Build brief outline.** `napEars(ud, parts, seed, t, reducedMotion)` beside `ears` in `idlelife.js` (`:285`), one `IDLE.napEar` row, one salt, a nap branch ahead of the early return at `:167`; strip by `?m=ear`. Weight 1.

**Risk.** Low: the ear parts exist in every folds cat, and the nap is the quietest pose. The one thing to check on the picture: the near ear's turn reads as a twitch and not as a wake (keep the eyes closed and the breath running).

## Recommended build order and weights

1. **Ear swivel in sleep** (weight 1): one file, no timing, no gate, the safest and the sweetest on the den's napping cats.
2. **Nose-touch hello** (weight 1): look only, but first measure how often the gate opens.
3. **Look over the edge** (weight 2): last, because the half second is a traversal timing change and needs the owner's choice between A, B and C first.

All three are independent of rounds 1 and 2 and of each other; none touches `src/world/` or the save. Not yet decided by the owner: the three pictures, and for motion 2 the option (A, B or C).
