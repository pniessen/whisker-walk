# Cat motion, round 5 (design): a head-bunt hello, a paw lifted to listen, a sleepy head-nod

Status: DESIGN ONLY, 2026-12-10. No code, no test, no save change in this pull request. The owner approves from the three sheets below; builds are queued one per job when the merge queue has room. Rounds 1 to 4 (head tilt, meerkat peek, sunny roll; tail chase, trot-skip, swim head-bob; nose-touch hello, look over the edge, ear swivel in sleep; turn before lying down, loaf paw-tuck, tail round the paws) are separate documents and jobs and are not repeated here; the play bow, slow blink, wiggle, sneeze, yawn, scratch and knead exist or are queued.

Every motion is **look only** (the promise of `src/cat/idlelife.js`): her place, heading, collision box, the people's touch, the save and the saved cat never change; each is a pure function of the cat's seed and the animation time `t` (the same integer hash as `slotEvent`, no `Math.random`, no clock); nothing is allocated per frame (one record per cat, made once); a cat with no folds and Hagrid get nothing (`parts.legs[0].userData.folds`, `ud.breed === 'hagrid'`, the guard `idleLife` and `headLife` already use). The frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) are gameplay traces: none of these touches anything a trace records, and each build's gate is `git diff --stat test/fixtures` empty.

## OWNER READ BEFORE ANY BUILD

1. **Pick which of the three you want.** Each is one job; none depends on another. Recommendation and order are at the end.
2. **The head-bunt overlaps round 3's nose-touch** (both are a greeting between friends). They are different gestures (a nose-to-nose dip between two cats vs one cat pressing the side of her head against a cat *or a person*), but a child will see both as "the hello". Choose: bunt only, nose-touch only, or both (then the nose-touch keeps face-to-face cats within 0.5 m and the bunt takes the rest: friend at 0.3 to 0.9 m, any angle).
3. **The sleepy nod needs one number from the game.** The cat only knows her pose, not how long until the nap (`src/game/avatar.js:498` `napAt`, 8 s for a napper else 16 s, against `s.idleTime`). The build adds one write, `cat.userData.napIn = napAt - s.idleTime`, next to the `walkOf` write (`avatar.js:534`). No save, no network, no gameplay; but it is the one place a look motion reaches into game code. The alternative (a purely seeded nod at random while she sits) is weaker: the nod is only charming if the nap follows it.
4. **The listening paw lifts a leg in the air and holds it** (up to 3 s). Real cats do, and it is cute, but if the owner finds a held paw "frozen", the fallback is a 1.2 s hold.
5. **The pictures are flat drawings**, not the real cat (the sizes are exaggerated about 1.3x): they show the order and size of the movements, not how the real cat's fold geometry will bend. Each build renders the real cat's strip before and after, as the earlier rounds did.

## Pictures (mock-ups, drawn flat in SVG; the pictures are gitignored and forwarded by HQ)

Page `tools/verify/cat-motion-round-5.html` (committed), photographed by `tools/verify/cat-motion-round-5-shot.mjs` with the laptop's headless shell into `tools/verify/cat-motion-round-5-pics/` (gitignored). Six key frames each.

| Sheet | File | What to judge |
|---|---|---|
| 1 head-bunt | `tools/verify/cat-motion-round-5-pics/strip-bunt.png` | Is a head that slides forward, presses and draws back, with half-shut eyes and the tail staying up, a warm hello rather than a headbutt? (Frame 3 to 4 is the press.) Side-on, the roll about the nose cannot be seen. |
| 2 listening paw | `tools/verify/cat-motion-round-5-pics/strip-listen.png` | Does one fore paw held up while she listens to a bird read as "listening" and not "limping"? (Frames 3 to 5; the paw is drawn about 10 cm up, the proposal is 8.) |
| 3 sleepy nod | `tools/verify/cat-motion-round-5-pics/strip-nod.png` | Do the slow sink, the one jerk back up and the settle into the nap read as sleepiness? (Frames 3 to 5.) |

## What exists today (grepped 2026-12-10; lines move)

- Greeting: `src/cat/headlife.js:159` `ud.greeting = !!want && r.friend && state === 'follow'`, set only for her own cat (`headLife`, `:136`, returns early without `ud.walkOf?.()`, for Hagrid and for folds-less rigs). `r.friend` is true for cats (partner, clan, strays, den) and villagers (`around`, `:61`); the glance reaches 4.5 m (`GLANCE.range`, `:17`) and is a slot of 1.7 to 2.8 s. The tail's greeting carriage is `src/cat/taillife.js:167` (`greetTo`) and the `greet` row (`:31`). Nothing else changes in a greeting: no head contact, no eyes.
- Idle life: `src/cat/idlelife.js:163` `idleLife` (the slow blink at `:173`, `slotEvent` `:84`, the lids helper `lidsTo`, local to the file, `:231`). It runs for `follow`, `perch` and `requestPet` while she is still, never in `nap`.
- Sit and ask: `src/cat/askpet.js` already lifts a fore paw **4 cm** in `requestPet` (`paw.lift`, `paw.swing 0.22`) as a short seeded event, and tilts the head; it writes `leg.position.y` and `leg.rotation.x` after the pose, the form the listening paw follows. The sit becomes a nap by idle time only: `src/game/avatar.js:236-238` (`idleTime > napAt` then `nap`, `> sitAt` then `requestPet`, `> groomAt` then `groom`; `sitAt` 10 s and `napAt` 16 s, a napper 5 and 8), so a sitting cat is in `requestPet` for the last 6 s (3 s for a napper) before the nap.
- Nap: `src/cat/napease.js:100` `napEase` (0.9 s into the loaf) and `:139` `napRoot`; it reads whatever is drawn at the frame the pose flips (`read(cat, cur)`), so anything laid on the sit must be back at rest before the flip.
- Ears: `src/cat/earaim.js:11` `aimEars`, called after `animateCat` for a job's cue (`avatar.js:542-544`: `aimNotice` sets `ud.noticeAim.w`, `src/cat/headaim.js:101`). Legs: `src/cat/limbs.js:301` (the play bow) and `:316` (`lick`, the raised grooming paw) are the fold forms; `FOLD_LEG` (`:341`) raises one paw per state.
- The animator's hook list is `src/cat/catlife.js:18` `bodyLook` (head life, tail life, ask-pet, whiskers, sit move), plus the one ease hook at `:29`.
- Grepped `src/cat` for "bunt", "headbutt", "doze", "nod" and "paw lift": no hit, so all three are new. Clash check (2026-12-10): queued briefs `cat-request-pet-lean` (a sitting cat leans toward a hand; the bunt is a standing greeting), `cat-nap-settle`, `cat-nap-dream`, `cat-knead-paws`, `cat-sit-scratch`, `cat-stalk-creep` and `cat-sniff-ground` do not cover any of these; round 3's ear swivel is asleep, the paw here is awake; round 6 (queued design) plans a tail tip twitching while she watches and a chatter, which share the listening paw's "watching a critter" gate but not its limb. None replaced.

## 1. The head-bunt

**What a real cat does.** After sniffing a friend she presses the side of her forehead and cheek against them, eyes half shut, tail up, once or twice, then draws back (bunting is scent-marking and a greeting). Today the greeting is the tail going up and a glance.

**Where.** A new small module `src/cat/headbunt.js`, `headBunt(cat, state, t, reducedMotion)`, called in `bodyLook` right after `headLife(...)` (`catlife.js:21`) and before `tailLife` (the greeting flag `ud.greeting` is already set). It reads `ud.headLife` (the record, `target`, `w`, `friend`) and writes the head only: `turnHeadInPlace` (`turn.js:144`) for the tip and roll, a plain `head.position` offset along her own forward for the slide, and the lids through `lidsTo` (export it from `idlelife.js`: one word, line-neutral).

**Gate.** `state === 'follow'`, still (`moveSpeed <= 0.1`), `ud.greeting`, the target within 0.9 m (a villager, a partner, a clan or den cat) and held for 0.5 s so a passer-by gets no bunt. One bunt per glance, at the middle of the glance (the build keeps the glance slot's progress `u` in the record: one number): out at `u` 0.22, back by 0.9.

| t from the press's start (s) | Head slide (forward, cm) | Tip (rad, nose down +) | Roll to the friend's side (rad) | Lids (open) |
|---|---|---|---|---|
| 0 to 0.35 (in) | 0 to 6 | 0 to 0.07 | 0 to 0.25 | 0.85 to 0.4 |
| 0.35 to 0.60 (press) | 6, with a 0.5 cm push at 4 Hz | 0.07 | 0.25 | 0.4 |
| 0.60 to 1.05 (out) | 6 to 0 | 0.07 to 0 | 0.25 to 0 | 0.4 to 0.85 |
| optional second push (seeded, 40%), 0.15 s later | 0 to 4.2 and back | 0.05 | 0.18 | 0.5 |

All eases smoothstep (`idlelife.js:78`). One push is 1.05 s, two push 2.1 s (needs a glance of at least 2.4 s: the build uses the long end of the slot for a friend this close).

**Seeded frequency.** The glance's own slot (`GLANCE.every 5.5`, `p 0.65`) says when she looks; the bunt takes the nearest friend glance with probability 0.6 from a hash of (seed, glance number), so a friend who stands by her for a minute gets a bunt every 10 to 20 s at most, and every cat differs.

**Reduced motion.** Scaled: slide 3 cm, roll 0.12, no second push, no push tremble, 1.4 s long, lids unchanged (they follow the existing reduced-motion blink rule). The alternative is none; the owner may choose.

**Must not touch.** Heading (`cat.rotation.y`), position and speed, the collision box and the people's soft bumps (the build reads her head box through the pose's own `userData.drawnShift`, as `sitdown.js` does, so a 6 cm slide never shoves anyone), the tail (it keeps the greet carriage: `taillife.js` is not edited), the partner's cat (it animates on its own client), the save, the net pose, `test/fixtures/flat-trace.*.json`. Hagrid: nothing.

**Test rows** (the existing `test/idlelife.test.js`, a new `describe` in the style of the sneeze's at `:191`; the head-glance rows live in the same file): the bunt is a pure function of (seed, glance number, t); at the start and end the head's position, rotation and the lids equal today's within 1e-6; the head's box middle moves at most 6.5 cm and only forward; no write to `cat.position`, `rotation.y`, `tailPivots` or any leg; none outside the gate (moving, target at 1.2 m, a non-friend critter, `nap`); two seeds differ; reduced motion peaks at 0.5 of full; Hagrid and folds-less cats get nothing.

**Start-up cost.** About 0.3 kB gzip in the lazy `catlife` chunk; start-up growth 0.

**Risk.** The gate. The glance fires at up to 4.5 m, so a friend within 0.9 m is a small share of glances; the build first counts how often the gate is open on a walk with the partner, widening to 1.2 m before giving up. The roll is not visible from the walk camera (behind and above), so the press must also read as a slide: the slide matters more than the roll.

**Recommendation:** build, third (after the other two), weight 2; the most affectionate of the three and the riskiest to look right.

## 2. The listening paw

**What a real cat does.** Standing still and hearing something (a bird, a step), she freezes, ears swivel toward it, and one fore paw is lifted a little and held, wrist bent, as if ready to step; she puts it down when the sound stops.

**Where.** A new module `src/cat/listenpaw.js`, `listenPaw(cat, state, t, moveSpeed, reducedMotion)`, called from `avatar.js` immediately after `aimEars` (`avatar.js:544`, inside the same notice block) so it reads the fresh weight (the legs are rewritten by `animateCat` every frame, so a write after it is the way `askpet.js` does it; not from `bodyLook`, which runs before the notice is aimed). Its two sources: a job's notice (`ud.noticeAim.w`, `headaim.js:101`) or the head glance at a **non-friend** critter or bird (`ud.headLife.target`, `friend` false, `w`, `headlife.js:159`'s record). It writes `leg.position.y` and `leg.rotation.x` of one front leg, the form of `askpet.js` (a build that wants a real bend adds a `listen` fold beside `lick`, `limbs.js:316`, as a later refinement).

**Gate.** `state === 'follow'`, still, the larger of the two weights above 0.6 for 0.5 s (so the ears and head arrive first), and a seeded 0.6 chance per notice (hash of seed and the notice's number): a cat that always lifts a paw looks like a tic.

| t from the gate opening (s) | Paw lift (cm above ground) | Swing forward (rad on `leg.rotation.x`) | Notes |
|---|---|---|---|
| 0 to 0.5 | 0 | 0 | the head and ears arrive (today's code) |
| 0.5 to 1.0 | 0 to 8 | 0 to 0.40 | smoothstep; the paw hangs bent at the wrist |
| 1.0 to 3.0 (held) | 8 | 0.40, drifting 0.02 at 0.6 Hz | never longer than 3 s |
| lowering (sound stops, or 3 s) | 8 to 0 | 0.40 to 0 | 0.45 s |

Which leg: the one on the side the sound is on (the sign of the head's yaw), else seeded. Moving away or leaving `follow` ends it at once: the gait rewrites the legs, so the paw goes down in the frame she moves (the build tests that the largest per-frame change leaving it is the lift, 8 cm, and nothing else).

**Reduced motion.** Scaled: 3.5 cm, 0.18 rad, eased over 0.8 s, no drift, held 1.5 s. (Or none; the owner may choose.)

**Must not touch.** The three other paws, the hind legs (so the weight is not shown shifting), the body's height and pitch, heading, collision, the ears and head (today's `aimEars` and `aimNotice` do those), the tail, the save, `test/fixtures/flat-trace.*.json`. Hagrid: nothing.

**Test rows** (the existing `test/earaim.test.js`, which already tests the notice's ears, plus the seed's rows in `test/idlelife.test.js`): pure in (seed, notice number, gate time); at weight 0 and after the lowering the legs equal today's within 1e-6; peak lift 8 cm to within 1e-6 on one leg only; never above 3 s held; none while moving, in `nap`, or for a friend target; the hind legs, `body` and `head` are untouched; reduced motion peaks at 0.44 of full.

**Start-up cost.** About 0.25 kB gzip, lazy (the module is imported by the same lazy `catlife` chunk; the `avatar.js` call is one line behind the same optional-chaining the `aimEars` call uses). Under 0.5 kB.

**Risk.** A straight forearm swung forward looks stiff compared with a real wrist bend (the sheet draws a bend); if it does in the real render, the `listen` fold is the fix and costs a table row in `limbs.js`. A paw held in the air on a cat with a coat or a backpack may clip the cape: the build checks the shipped capes first.

**Recommendation:** build, first; the gate already exists, no game code is edited beyond one call, and it is the cheapest to look right.

## 3. The sleepy head-nod

**What a real cat does.** A sitting cat that is nearly asleep lets her head sink slowly, jerks it up as if startled awake with eyes wide for an instant, sinks again and then lies down for the nap.

**Where.** A new module `src/cat/sleepnod.js`, `sleepNod(cat, state, reducedMotion)`, called in `bodyLook` after `askPet` (`catlife.js:23`) so it can take the head over from the ask-pet tilt. It is a pure function of `ud.napIn`, the seconds until the nap, which the build writes from `avatar.js` next to `walkOf` (`:534`): `napAt - s.idleTime` while the pose is the idle-time `requestPet` (`avatar.js:237`), else -1 (a cat sitting in a box or on a perch is not about to nap). It writes the head only: `turnHeadInPlace(cat, parts.head, rx, 0, 0)`, a `head.position.y` drop, `lidsTo` and the ears' `rotation.z` (as `earaim.js` does, from the rest values it keeps in `ud.earBase`). `napEase` (`napease.js:100`) is not touched: the nod hands over with zero offset.

| napIn (s until the nap) | Head tip (rad, nose down +) | Head drop (cm) | Lids (open) | Ears |
|---|---|---|---|---|
| 3.0 to 2.6 | 0 | 0 | 0.85 | rest |
| 2.6 to 1.0 (the sink, 1.6 s, ease-in) | 0 to 0.30 | 0 to 3 | 0.85 to 0.25 | rest, a little back (0.05) |
| 1.0 to 0.8 (the jerk, 0.2 s) | 0.30 to -0.08 | 3 to -1 | 0.25 to 0.95 | flick forward 0.1 |
| 0.8 to 0.5 (the settle, 0.3 s) | -0.08 to 0 | -1 to 0 | 0.95 to 0.4 | to rest |
| 0.5 to 0 | 0 | 0 | the idle life's own | rest |

So the nod is one sink, one jerk and a settle in 2.5 s, and the layer writes nothing for the last 0.5 s, so the nap's own ease reads a plain sit. A napper (a 3 s window) gets it from 2.6 s; a normal cat has an extra 3 s of ordinary sitting first (and, optionally, one smaller first sink, 0.12 rad, at napIn 5.5; the build may add it).

While the nod plays the ask-to-be-petted tilt and paw lift are off (`askpet.js`'s `give` factor takes the nod's weight too), and a glance at a person or critter wins (it removes the nod; `ud.headLife.w > 0.01`, as the sneeze and the scratch step aside).

**Seeded frequency.** Every nap-bound sit gets the nod with probability 0.8 (hash of seed and the nap's number), so it is not a clock; with probability 0.2 she just lowers herself.

**Reduced motion.** The sink only, slower and smaller: 0.12 rad over 2 s, no jerk, no lid snap, lids to 0.5. (Or none.)

**Must not touch.** The body, the hips, the tail and its root (`napRoot`), the sit's chest and breath, heading, position, collision, the pose `requestPet` itself, the nap's start time (the nap still starts exactly when `idleTime > napAt`; the nod never delays or starts it), the save, `test/fixtures/flat-trace.*.json`. Moving, a scare, a pet or any state change drops it in the same frame because it only runs in `requestPet` and `napIn` is recomputed each frame. Hagrid: nothing.

**Test rows** (the existing `test/catnap.test.js`, in "the nap is settled into and got up from", plus `test/catsitdown.test.js` for the sit's handover): pure in (seed, napIn); zero offset on the head at napIn above 2.6 and below 0.5 (so `napEase`'s first frame is identical to today's within 1e-6); monotone sink to 0.30 then a single sign change (one jerk, not two); the head's box middle moves under 3.2 cm; no write to the body, tail or legs; the ask-pet events are absent in the window; a cat whose pose leaves `requestPet` mid-nod is exactly today's pose that frame; reduced motion never reverses the head's direction.

**Start-up cost.** About 0.3 kB gzip lazy, plus one line in `avatar.js` (about 40 bytes). Under 0.5 kB.

**Risk.** The one game-code touch (`napIn`) must not be wrong for sits that are not about to nap: the build proves it with a test over `pickPose`'s branches (box, perch, idle sit, ride). If the owner declines that touch, the fallback is a purely seeded nod at random during any `requestPet` sit (weaker, no game code).

**Recommendation:** build, second; a lovely small beat that every idle child will see within 16 s of standing still, at the price of one number.

## What all three share

- Seeded on `ud.idleSeed` (`seedOf(cat)`), never `Math.random`; per-cat record once; no `new` in a frame; Hagrid and folds-less rigs return first.
- Called from the lazy `catlife` chunk (`catlife.js`), so the start-up bundle does not grow (budget: under 0.5 kB; these are about 0.85 kB lazy in all).
- Each build adds its rows to the existing test named above (never a new file) and makes its own before/after strip of the real cat (side and 3/4, 12 frames), as the earlier rounds do.
- None changes the save, the net pose or any physics; the three can be built in any order and in parallel except that 1 and 2 both add a line in the notice/glance area (`headlife.js` is not edited by either).

## Recommended build order and weights

1. **The listening paw**, weight 1: cheapest, no game-code change, the gate already exists.
2. **The sleepy head-nod**, weight 2: one datum from `avatar.js` and the handover test with `napEase`.
3. **The head-bunt**, weight 2: the gate (how often a friend is within 0.9 m) and the clear look from the walk camera decide it; measure the gate before polishing.

## Not decided here

- Whether the head-bunt also plays for a person at the Market and the Fair (villagers count as friends in `headlife.js`), or for cats only.
- Whether the sleepy nod should also play for a cat in a den bed (`dencats.js` `sleepyLoaf`); the den cats have their own rig and are left alone here.
- A purr during the bunt (the purr flutter job, `cat-purr-flutter`, is separate): nothing here would block it.
