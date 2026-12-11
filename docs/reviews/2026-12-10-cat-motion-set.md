# The cat-motion design rounds read as one set (review, 2026-12-10)

Job review-cat-motion-set-1210 (lane L3). Read-only: nothing under `src/`, `test/`, `supabase/` or `features/` changes.
Code read: `origin/main` at `3a4436aab` (the worktree base; `origin/main` has moved to `2369a1d43` since, no cat file in between was checked). Designs read: round 1
(merged, #726), round 2 (merged, #789), rounds 3 to 8 from their open PRs #803, #833, #885, #906, #903, #913, plus the built-but-open
`cat-knead-paws` (#734, `src/cat/knead.js`).
**There is no round 9.** `git ls-remote origin` and `gh pr list --state all` show branches and PRs for rounds 2 to 8 only, so the set is
**24 motions in 8 rounds**, and one of them (round 8's kneading) is already built as #734.

Two small throwaway probes (a test file, run once, deleted, `git status` clean) back findings F1, F2 and F10 with numbers.

## Summary

| # | Severity | Finding |
|---|---|---|
| F1 | **high** | Four designs write the ears' `rotation.x`/`.y` from the body-look hook. Those two axes are **not** rewritten by the pose; the idle life rewrites them *after*, and in reduced motion nothing does. Built as written, the ear change is wiped (normal) or **piles up every frame** (reduced motion; probe: 120 frames of -0.01 became -1.4 rad). |
| F2 | **high** | Lid writes from the body-look hook (round 5's bunt and nod, and the open #734 knead) are overwritten the same frame by `lids()`, which runs later. Probe: the lid stays at 1.0 after a hook wrote 0.2. #734's lid raise does nothing today. |
| F3 | medium | Salt collisions: 190 is round 7's back wriggle and round 8's knead; 191 is the wriggle's drift channel and round 8's paw-bat. Four designs name no salt at all. |
| F4 | medium | Round 8's kneading is #734 (already built, different timing and rules). Two kneads would both write the loaf's fore legs. |
| F5 | medium | Two designs rest on a sit that the game does not produce: the tail wrap (a `requestPet` sit lasts 6 s, then she naps) and the paw-bat (it needs `perch`, a cat sitting by a toy is `requestPet`). |
| F6 | medium | Round 3's look-over-edge is drawn as `'stalk'`, which switches on the stalk's rump wiggle after 0.25 s still: the "level, no crouch" pause becomes a pounce wiggle. |
| F7 | medium | Round 5's listening paw is hooked "after `aimEars`", a call that only runs while a job's notice is on: its glance trigger can never reach it. |
| F8 | medium | Five motions (nose-touch, head-bunt, flank rub, trot-skip, tail-up approach) are one moment ("a friend is close") with five coins and no shared cool-down. Nose-touch, bunt and rub are the same gesture family. |
| F9 | medium | Seven motions hang on one glance at a critter; two of them (meerkat peek, listening paw) lift the same fore legs, and the watching tail tip stacks on the idle life's own tip twitch (0.68 rad on one joint). |
| F10 | medium | Head roll and tip stack from up to five writers in one glance (tilt 0.26 + bunt 0.25 rad on one friend); each separate `turnHeadInPlace` costs about 3 us, the dearest thing any of them does. |
| F11 | medium | Five "still on open ground" motions (roll, wriggle, sploot, tail chase, peek) each have their own timer and no mutex. |
| F12 | info | Two unbuilt seams gate five motions: the wrapper node (peek, roll, wriggle) and the late yaw (tail chase, circle). Spike once. |
| F13 | low | The turn-round's drawn `follow` pose opens every follow-gated motion during the spin. |
| F14 | low | Round 3's sleeping ear swivel has no restore if she wakes mid-event. |
| F15 | low | "Armed window" designs never say how the one shot is latched; a 12-30 s window holds several glances. |
| F16 | low | Hot-path details to keep out of the builds (an array per call in `around()`, the flock getter, a scratch pose record, a ground-fit scan, `[x, x]` literals). |
| F17 | low | Line numbers in the designs (and in this job's brief) are stale. |

Cost if all were on at once: small, see "Per-frame cost". Best six to build: see "Recommended build order".

## 1. All 24 motions

Channel = the state it needs and the parts it writes. Salt = what the doc names (`-` = none named). Hook = where the design says it goes, re-checked on 2026-12-10.

| Round | Motion | Channel or state it uses | Salt | Hook (file:line today) |
|---|---|---|---|---|
| 1 | Curious head tilt | glance on (`follow`/`perch`/`requestPet`); head roll via `turnHeadInPlace`, ears x and z | 160 (window), drift 228 shared with the glance | `src/cat/headlife.js:158` |
| 1 | Meerkat peek | `follow` still, glance on a moving critter or cat 1.5-4.5 m; fore legs, head, tail, ears, pitch of a wrapper | 161 | new `peek.js` in `bodyLook` (`src/cat/catlife.js:18`), `poseRearUp` `src/cat/posestates.js:467`, `REAR_UP` `:71`; wrapper: none exists (`src/cat/model.js:826` `catPivot` only measures) |
| 1 | Sunny roll | `follow` still 8 s, flag `userData.sunny`; body, head, ears, tail, legs, roll of a wrapper | 162 | flag written beside `walkOf` (`src/game/avatar.js:542`); `poseRoll` `posestates.js:526`, `ROLL` `:95` |
| 2 | Tail chase | `follow` still; whole drawn cat yaw, head, tail, legs, ears | 157 | late yaw after `animateCat` (`avatar.js:561`, where `swimGroup` is called); event after the reduced-motion return in `idleLife` (`src/cat/idlelife.js:174`) |
| 2 | Happy trot-skip | `follow` walking, set-off after a friend latch; body y and pitch, head, ears, tail | - (hash of seed and `startAt`) | new `trotskip.js` in `bodyLook`; trigger `src/cat/startstop.js` `startAt`, `headlife.js:159` `greeting` |
| 2 | Swimmer's head bob | `swim`/`wade`; head height and pitch | - (`rnd(seed, ch, 1)`, `ch` unnamed) | `src/cat/swimpose.js` `paddle` (`v[3]`, `v[5]`), run from `swimLook` |
| 3 | Nose-touch hello | `follow` still, two friend cats within 0.5 m facing; head slide and dip, tails | - (pair hash) | new `nosetouch.js`, called from every cat's animation call site (partner, clan, strays, den) |
| 3 | Look over the edge | traversal drop, 0.35 s pause; head, fore leg, tail; **timing change** | - (hash of seed and drop count) | `src/traversal.js:75` `HOP.drop`, drawn pose `'stalk'` at `src/traversallive.js:155`, `jumppose.js` `DROP` |
| 3 | Ear swivel in sleep | `nap`; ear yaw, tip, droop | - (a new `CH` salt, number not given) | new nap branch in `idlelife.js` (`idleLife` returns for `nap` today, `:169`) |
| 4 | Turn before lying down | nap start; drawn pose forced to `follow`, late yaw, paw steps, head, tail | - (hash of seed and nap number) | `avatar.js:542` (`drawn`), `src/cat/napease.js:100` `napEase`, late yaw as round 2 |
| 4 | Loaf paw-tuck | `nap` settled (`napRec.p >= 1`); both fore legs' place, head | - (hash of seed and nap number) | new `loaftuck.js` after `napEase` (animator ease hook, `animator.js:119`) |
| 4 | Tail wrapped round the paws | `requestPet` sit; all five tail links, stretch | 170 | new `tailwrap.js` after `sitMove`/`askPet` in `bodyLook`; curve beside `SIT_TAIL` (`torso.js:272`) |
| 5 | Head-bunt hello | `follow` still, `greeting`, friend within 0.9 m; head slide, tip, roll, lids | - (hash of seed and glance number) | new `headbunt.js` after `headLife` in `bodyLook` (`catlife.js:21`) |
| 5 | Listening paw | `follow` still, notice or glance at a non-friend; one fore leg y and x | - (hash of seed and notice number) | `avatar.js:552`, "after `aimEars`" |
| 5 | Sleepy head-nod | `requestPet` from idle time, `napIn` seconds to the nap; head, lids, ears | - (hash of seed and nap number) | new `sleepnod.js` after `askPet` (`catlife.js:23`); `napIn` written near `avatar.js:542` |
| 6 | Watching tail tip | `follow`/`perch`/`requestPet`, `ud.watching`; tail links 3 and 4 `rotation.y` | - (`r.count` hash) | `src/cat/taillife.js:103` (beside the greeting branch), `:167` (`greetTo`) |
| 6 | Look up | glance with an overhead target; head pitch to 0.75 rad, ears x | - (glance slot 227, 20 s cool-down) | `headlife.js` `weigh` (the 2 m rule), `aim` (`GLANCE.maxUp`), `:158` |
| 6 | Chatter | glance held 1 s at a bird-like critter; head tremor 9 Hz, whiskers | - (a 240 s slot, number not given) | `headlife.js:113` (`look`), `:158`; `src/cat/whiskerlife.js:15,17` |
| 7 | Flank rub | `follow`/`perch`, friend beside her 0.25-0.6 m; head, body, legs, tail | 180 (+181) | new `flankrub.js` after `headLife`; curl through `taillife.js` `mood` |
| 7 | Back wriggle | `follow` still 10 s, `userData.sunny`; wrapper roll to 146 degrees, legs, head, tail | 190 (+191), "one timer with the sunny roll" | needs round 1's wrapper and flag |
| 7 | Tail-up approach | `follow` walking 0.1-1.6 m/s toward a friend; tail greet carriage and quiver | 200 (+201) | a 4 Hz `around()` scan in `headlife.js:61`; `taillife.js:167` |
| 8 | Kneading | `nap` settled; fore legs, head, tail root | 190 | **built as #734** (`src/cat/knead.js`), not seeded by a slot |
| 8 | Paw-bat at a dangling thing | "`perch`" sit near a hand-placed dangler; `legs[0].rotation.x`, head, ears | 191 | new module; per-place `danglers` list outside `src/cat/` |
| 8 | Belly-flat sploot | `follow` still 10 s; body y and scale, all legs, head, tail | 192 | new module in `bodyLook`, like `sitMove` (`src/cat/sitdown.js:382`) |

## 2. Clashes and repeats

Severity: **high** = built as written it ships a bug or a no-op; **medium** = two motions fight or one is redundant; **low** = a detail a builder trips on.

| # | Motions | Where | What goes wrong | Severity |
|---|---|---|---|---|
| F1 | round 1 tilt (ears x, z), round 2 chase (ears x -0.12) and trot-skip (ears forward 0.12), round 6 look-up (`earL.rotation.x -=`) | `src/cat/animator.js:182` (`bodyLook`) runs before `src/cat/idlelife.js:290-301` (`ears()` assigns `rotation.x`/`.y` outright from `ud.earBase`, `:163` `idleLife`, `putBack` `:147`); the pose rewrites only `rotation.z` (`posestates.js:185`, `animator.js:906`); `earaim.js:23` says so | While she is still, the idle life resets and re-assigns the ears' x and y after the hook, so the designs' ear change is **erased** each frame. In reduced motion (`idleLife` returns before `ears()`) or while she walks (trot-skip), nothing restores x and y, so a `-=` **accumulates**. Probe (a hook doing `earL.rotation.x -= 0.01` for 120 frames): normal mode ends at the rest value, reduced motion ends at -1.4 rad. Only z (rewritten every frame) is safe to `+=`. | **high** |
| F2 | round 5 head-bunt (lids 0.85 to 0.4) and sleepy nod (lids 0.25 to 0.95); the open #734 knead (`setLids`) | `bodyLook` (`animator.js:182`) and the ease hook (`:119`) both run before `lids(cat, ...)` (`:190`), which assigns every eye and pupil scale outright (`animator.js` `lids`, the `e.scale.set(b.x, b.y * lid, b.z)` line); only `idleLife` (`:191`, after `lids()`) can change lids and only ever *closes* them (`idlelife.js` `lidsTo`) | A lid write made in the hook is overwritten the same frame. Probe: a hook wrote `scale.y = 0.2 x base`; after `animateCat` the ratio was **1.0**. #734's "lids come half up" never shows (its comment says `lids()` "has just written them shut"; it runs *after*). Round 5 would ship the head motion without the half-shut eyes it is judged on. | **high** (F2 is live in #734) |
| F3 | round 7 wriggle (190, 191) vs round 8 knead (190), paw-bat (191); round 7 says round 8 "should start at 240" | round 8 doc, "Salts: 190 (knead), 191 (bat), 192 (sploot)", written without round 7's doc; round 7 "Channel salts" table | Two motions on one channel get the same slot starts and the same `EV` values, so they fire on the same seconds and look scripted. Unnamed salts (round 3 swivel, round 6 chatter's 240 s slot, round 2 swim bob's `ch`) will each be picked by a builder who greps only `CH`. Existing salts that must be avoided: 11-150 (`idlelife.js:62`), 131, 137 (`askpet.js:15`), 211, 212 (`taillife.js:52,109`), 227, 228 (`headlife.js:30,158`). None of 157-201 or 240 hits one today. Also round 1's roll (162, its own slot) and round 7's "one sunny-rest timer on 190" disagree. | medium |
| F4 | round 8 kneading vs #734 `src/cat/knead.js`; round 4's tuck | #734 plays on every settled nap, 3-4 presses of 0.9 s, absolute paw placement from the fold; round 8: a 150 s slot, p 0.6, a 30 s window, 4 presses of 1.1 s, `rotation.x += 0.75` on a *folded* leg | The same fore legs would get two kneads with different timing and different write rules. Round 8 says no `knead` exists in `src/cat`; true on `main`, false on #734. Round 4's tuck "starts after the knead's window", which is #734's. | medium |
| F5 | round 4 tail wrap; round 8 paw-bat | `avatar.js:504-506` (`sitAt` 10 s, `napAt` 16 s, napper 5/8), `pickPose` `:223-246` (`requestPet` from `idleTime`; `perch` only on `s.perched`) | The wrap is specified for a sit that "holds 1000 s", waits, then holds 20-40 s, but the idle sit is `requestPet` for **6 s** (3 s for a napper) and then she naps. The wrap can only play there (or in a box, `boxTime > 1`, which is also `requestPet`); on `perch` it is excluded by its own rule. The paw-bat is written for "the sit is `perch`" (`SITS`), but a cat sitting by a toy is `requestPet`, and `perch` is a cat on a perch object or a cow; `askpet.js:35` already lifts the same fore leg there (`leg.rotation.x -=`). | medium |
| F6 | round 3 look-over-edge; stalk wiggle (`stalkcreep.js`), stalk tail flick, whisker fan | `traversallive.js:155` returns `'stalk'` for a hop's crouch with `speed` 0; `animator.js:914` calls `creepPose`; `stalkcreep.js:17,69-72` `wiggle.after 0.25 s, ramp 0.25 s`; `whiskerlife.js:17` `WANT.stalk`; `taillife.js:109` stalk flick | The doc offers "carries it as a flag on `'stalk'`". Drawn as `'stalk'` she is still, so `c.still` counts up and the **rump wiggle starts at 0.25 s and is 35 % by the end of a 0.35 s pause (100 % in option B's 0.5 s)**, the whiskers fan and the tail flicks. The pause is meant to be level, tail low, one paw testing the air. Needs its own draw state (the doc's other choice, `'edge'`). | medium |
| F7 | round 5 listening paw | `avatar.js:548-553`: `aimEars(...)` is inside `if (s.notice \|\| cat.userData.noticeAim?.w > 0) { ... }` | The doc calls `listenPaw` "immediately after `aimEars` (inside the same notice block)" and gives two sources, a notice and a glance at a critter. The block runs only while a job's notice is on, so the glance source (the common one) never runs it. The call must sit outside the block. | medium |
| F8 | round 3 nose-touch, round 5 head-bunt, round 7 flank rub (the same gesture), round 2 trot-skip and round 7 tail-up approach (the same walk to a friend) | `headlife.js:159` (`greeting`), `taillife.js:167`; ranges: nose-touch within 0.5 m facing; bunt 0.3-0.9 m any angle (round 5 says nose-touch keeps "face to face within 0.5"); rub 0.25-0.6 m, 60-120 degrees | **Repeat:** nose-touch and head-bunt are both "head slides forward 6-7.5 cm, dips, lifts, tails up" on a friend; the rub is the same hello a hand's width further round. **Clash:** at 0.3-0.5 m face to face both bunt and nose-touch qualify; at the same 0.25-0.6 m beside her the rub qualifies and a bunt can too. Round 7 suggests a shared 60 s cool-down "decided when the second is built"; no one owns it. Trot-skip scales the greet carriage to 0.6 on the set-off; the approach sets `r.greet` to 1 on the same walk (coins 0.6 and 0.7, independent): two writers of one carriage in one second. | medium |
| F9 | round 1 peek, round 5 listening paw, round 6 tip, look-up and chatter; idle tail twitch; round 4 wrap | `headlife.js:158`; `idlelife.js:311-325` (`tail()`: `pivots[n-1].rotation.y += twitch`, `[n-2]` half, slot 3.7 s p 0.6); `taillife.js:129` swish | All of peek, listening paw, tip, look-up and chatter fire on "a glance at a critter" (peek wants it to be a *moving critter or cat*; listening paw a non-friend). **Peek and listening paw both write the fore legs** (rise on the hind legs with forepaws up, or one forepaw up): a bird glance can fire both. The tip swing 0.42 rad lands on the same two links as the idle twitch 0.26 / 0.13 rad: **0.68 rad (39 degrees) on the tip**; round 6 mutes the sitting *swish* but not the twitch, and the wrap (round 4) mutes swish but not the twitch either, so the twitch swings a wrapped tip off the paws. Tip, look-up and chatter together is intended (round 6 says so); peek is not. | medium |
| F10 | tilt (r1), bunt (r5), nose-touch (r3), sleepy nod (r5), chatter and look-up (r6), `askpet.js:28`, sneeze | `src/cat/turn.js:144` `turnHeadInPlace` **adds** (`+=`) rx, ry, rz and measures the head's middle twice; today one call in `headlife.js:158`, one in `askpet.js:28`, one in `idlelife.js` sneeze | Head roll stacks: the tilt's 0.26 rad and the bunt's 0.25 rad are both on a *friend* glance within 0.9 m = 0.51 rad (29 degrees) plus the 0.05 hair. (The 1209 review F4 already found 0.555 rad from scratch + ask-pet.) Measured: one `turnHeadInPlace` call costs about 3 us, 7 to 10 times a `slotEvent`; each new module with its own call adds it. | medium |
| F11 | round 1 roll and peek, round 2 chase, round 7 wriggle, round 8 sploot (and round 4's circle) | each gate says "still 8-10 s, open ground, nobody within 3 m, no glance"; round 2 alone proposes `ud.idleEvent` (the others never read it); `idleLife`'s sneeze (50 s) and scratch (150 s) fire in `idlelife.js:163`, after `bodyLook` | Five independent windows (150-240 s, p 0.5-0.8) all open on "the first still moment". Two can start in the same second, or one starts while another's 3 s are running (a sneeze in the middle of a roll, a chase spin starting as the peek lowers). Round 7 merges roll and wriggle into one timer; nothing merges the rest. | medium |
| F12 | peek, roll, wriggle; chase, circle | `model.js:826` `catPivot` only measures; no wrapper node; late yaw has no seam (`avatar.js:561` area) | Each doc says "spike first, cut if no seam" (round 1 step 0, round 2 step 0, round 7 "shares round 1's spike", round 4 "after the tail chase's spike"). Five motions wait on two unbuilt seams; if each builder spikes alone it is done five times and decided differently. | info |
| F13 | round 4 circle with every `follow`-gated motion | `avatar.js:542` (`drawn`) | The circle draws `follow` while the wire pose is `nap` and she is still, so `headLife`'s `IDLE_STATES`, the idle life, the tip, tilt, sneeze and a peek all see an ordinary standing cat for 2.7-3.5 s. A sneeze or a tilt mid-spin, or a peek rising into it, is not excluded by any gate. Needs `circle.on` in the busy list. | low |
| F14 | round 3 ear swivel | `idlelife.js:167` (`if (ud.idleMoved) putBack(...)`); nap does not set `idleMoved` | The swivel writes ear yaw (persistent). If she wakes inside its 0.75 s the yaw stays until she next stands still and non-reduced (`ears()` reassigns), i.e. one ear stays turned through the walk. Set `ud.idleMoved` or keep its own restore. | low |
| F15 | rounds 1, 2, 6, 7, 8 ("armed window") | `slotEvent` returns one event per slot; the windows are 12-30 s | "Fires on the first moment inside the window that the condition holds" does not say the one shot is latched per slot. A glance comes about every 8.5 s, so a 12 s window holds one or two and a tilt could fire twice, breaking the "at most once per 120 s" test every design lists. Each build needs a `firedSlot` on its record. | low |
| F16 | rounds 1, 3, 6, 7, 8 | `headlife.js:61-65` (`around`: `for (const cats of [ ...four lists ])` builds an array per call); `idlelife.js` (`[SCRATCH.dur, SCRATCH.dur]` per frame, 1209 review F3); `posestates.js` (`pose()` builds a 27-field object per call) | New code must not copy these: (a) round 7's approach scans `around()` every 0.25 s *while walking* (4 arrays a second; hoist the list); (b) round 6's `skyLife.flock()` must hand back one persistent array; (c) round 1's peek "runs `poseRearUp` into a scratch record": use the constants, not a `PoseCtx`; (d) rounds 1, 7, 8 "measure the lowest vertex" for ground contact: cache per breed and kit, never per frame; (e) every new `slotEvent(..., [a, a], t)` precomputes its `[a, a]`; (f) round 3's nose-touch needs "the cat I am nearest to" at every cat's call site, O(N squared) in a clan scene unless cached. | low |
| F17 | all | this job's brief: busy test `headlife.js:51` (now `:49`), channel table `:49-61` (the `IDLE` table; `CH` is `:62`). Designs cite `avatar.js:534`, `:544`, `:545`, `:498`, `:526`, `:230` (today `:542`, `:552`, `:561`, `:506`, `:542`, `:244`) | Every design says "re-grep first"; no harm. Round 1 cites `idlelife.js:60` for `CH` (`:62`). | low |

### Repeats, the short version

- **Same gesture:** head-bunt (r5), nose-touch (r3), flank rub (r7). Keep one.
- **Same moment:** trot-skip (r2) and tail-up approach (r7): "walking toward a friend, tail up". Keep the approach; fold the skip's hop into the same coin if the owner wants it.
- **Same limb, same thing:** listening paw (r5), paw-bat (r8), the existing ask-pet paw (`askpet.js:35`). Paw-bat is the weakest (needs a per-place list, wrong state).
- **Same body state:** sunny roll (r1), back wriggle (r7), sploot (r8): one "lying out in the open" family, one timer (round 7 already merges roll and wriggle).
- **Same file as something built:** kneading (r8) is #734; round 4's tuck follows it.
- **Not repeats** (checked): round 3 ear swivel (asleep) vs idle ears (awake); look-up vs look-over-edge (up vs down, different trigger); chatter vs whisker fan (an event vs a state, they share `whiskerlife.js` cleanly); tail-up approach vs watching tail tip (walking vs standing).

### What never-touches lines are wrong against the real files (item 3)

- Round 1 tilt, "No other file": the ear change is erased or accumulates (F1), so it needs `idlelife.js` or `earaim.js` (the record) as well.
- Round 2 trot-skip and tail chase, "ears forward 0.12 / -0.12": same (F1). Trot-skip also claims to write "only the body's height and pitch, head, ears, tail" before the neck fit: true for hook order (`animator.js:182` before `:186`).
- Round 5 bunt and nod, lids (F2). Listening paw hook (F7).
- Round 6 look-up, "one extra line... `earL.rotation.x -=`" (F1). Round 6 tip, "runs only in `follow`... where the greeting cannot also be on": the sit states are also in its gate, but its `mood()` branch is `state === 'follow'` (`taillife.js:92-103`), so the sit-state branch is new work, and the idle twitch is not muted (F9).
- Round 3 look-over-edge, "no crouch anywhere, pause drawn as `'stalk'` or a flag on it": drawn as `'stalk'` it wiggles (F6). It is also the only design that changes timing (`traversal.js:75`); it says so, and says the flat traces are checked.
- Round 4 tail wrap, "the layer runs *after* `sitMove`" and later "the layer runs *before* the move": the doc contradicts itself (`bodyLook` has `sitMove` last, `catlife.js:25`); and the idle twitch is not mentioned (F9).
- Round 8 paw-bat, "the sit is `perch`" (F5).
- Round 8 kneading, "no `knead` in `src/cat`" (F4).

## 3. Per-frame cost if all were on at once

Only her own cat runs the layers (`ud.walkOf`), except round 3's nose-touch (both cats). Many cannot overlap (water, nap, stand, sit, walk are different states), so "all on" is an upper bound: the worst real stack is the standing glance (tilt, tip, chatter, look-up, bunt, listening paw) plus one still-rest event.

Measured in a throwaway vitest probe on this laptop (a JIT run through vitest, so absolute figures are pessimistic next to the 1209 review's node scripts; trust the ratios): `slotEvent` 0.4 us (0.05 us for `drift`), one `turnHeadInPlace` 3.0 us, `animateCat` with the cat life on a still cat 91 us, 55 us without the body-look layers.

| Item | Count if all on | Cost |
|---|---|---|
| new `slotEvent` / `drift` calls (one per motion, per frame, even idle) | about 14 | about 5 us together |
| extra `turnHeadInPlace` calls (nose-touch, bunt, nod, chatter, look-up, edge, if each makes its own) | 4 to 6 | **12-18 us**: the one avoidable cost; fold all head offsets into one accumulator and one call (F10) |
| tail link writes (tip, wrap, rub, approach, chase) | 5 links x 3 | about 3 us |
| lid, ear, leg, paw writes | a dozen | about 2 us |
| ground-fit measurements (roll, wriggle, sploot) | cache per breed and kit | **0 if cached; ruinous if a box or vertex scan per frame** (F16d) |
| allocation | none, if the rules hold | F16 lists what to keep out |

So about +25 us on a 91 us `animateCat`, for one cat: roughly +0.15 % of a 16.7 ms frame, well inside the 1209 review's 0.06-0.21 ms for twelve cats. The 24 motions are affordable; the only cost that would matter on the old iPad is the repeated head turn (about 3x the rest put together) and an uncached ground fit. No design adds per-frame allocation if its own rules are followed, and none touches start-up bytes beyond the 0.05-0.15 kB seams they name (each adds to the 0.5 kB rule: 24 motions x 0.25-1.4 kB lazy, about 12 kB in the cat-life chunk, none in start-up).

## 4. Recommended build order (best six)

Rule used: most seen by the player per unit of risk; no unbuilt seam; fixes F1/F2 on the way instead of copying them; no two in the list fight.

1. **Curious head tilt (round 1), head roll only, weight 1.** Seen in every glance, one line in `headlife.js:158`, about 0.2 kB, and it proves the "armed window" with its latch (F15). Leave the ears out of it (F1) until the ear seam job lands; do not add the ear lines the design lists.
2. **Watching tail tip (round 6), weight 1.** Smallest, most often seen (every critter glance), adds `ud.watching` and the held counter that the rest of the glance family reads. Build with the idle twitch muted while it plays (F9). It needs the sit-state branch written, not just `follow`.
3. **Sleepy head-nod (round 5), weight 2.** Every child who stops for 10 s sees it, once per nap, one number from `avatar.js` (`napIn`). Do the lid part from the idle-life time (after `lids()`), not from `bodyLook` (F2).
4. **Tail-up approach (round 7), weight 1.** Reuses the greeting carriage and blend, no new module, seen every time she walks to a friend. **Take the trot-skip's hop into this build's coin** or drop the skip (F8); do not build both as separate coins. Hoist the `around()` list first (F16a).
5. **Listening paw (round 5), weight 1.** Cheapest paw motion, but call it from outside the notice block (F7) and keep it exclusive of the peek, which should wait (F9). Reuses round 6's `ud.watching`.
6. **Swimmer's head bob (round 2), weight 1.** A pure function in a state nothing else touches (water), no clash found with any other motion; quiet (1.6 cm), so it comes last of the six.

First reserves, in order: the **tail wrapped round the paws** (round 4, after F5 is settled: it only plays in the 6 s sit or a box), the **ear swivel in sleep** (round 3, with the F14 restore), the **loaf paw-tuck** (round 4, after #734 merges).

**Not yet, and why:** the meerkat peek, sunny roll, back wriggle, tail chase and turn-round wait for the one shared spike (F12) and the one rest-event scheduler (F11); the look-over-edge needs the owner's A/B/C choice and its own draw state (F6); the head-bunt, nose-touch and rub are one "affection" job (F8) and the gate (how often a friend is within 0.9 m) is unmeasured; the chatter touches three files and the glance's timing; the paw-bat needs a list outside `src/cat/`; the sploot has the ground-contact risk on every breed and kit; kneading is #734 (fix its lids first, F2).

## 5. Fix jobs (one per real finding)

- fix job: cat-motion-ear-seam | Give the ears one writer: tilt, look-up, chase and trot-skip publish an ear share on `userData` and `idleLife`'s `ears()` (or an `earaim`-style absolute write from `ud.earBase`) applies it, with `putBack` covering reduced motion and walking; add a test that 120 frames of reduced motion leave the ears at rest.
- fix job: cat-lids-after-lids | Move lid changes (round 5 bunt and nod, and #734's `setLids`) to run after `lids()` (the idle-life hook, as the sneeze does, closing only), and add the test that the lids really close in a full `animateCat` call; start with #734 where it is a live no-op.
- fix job: cat-motion-salt-ledger | Put every channel salt (11-150 in `idlelife.js:62`, 131/137, 211/212, 227/228, and rounds 1-8's 157-201 and 240) in one named table with a pin test that no two are equal, and give the unnamed ones (swivel, chatter slot, swim bob) numbers; move round 8 off 190-192.
- fix job: cat-motion-r8-reconcile | A doc-only change to round 8: drop the kneading (it is #734), move the paw-bat to `requestPet` or cut it, and give the sploot a salt.
- fix job: cat-motion-wrap-and-bat-states | Re-aim round 4's tail wrap at the sits she really has (a `requestPet` that lasts 6 s, or a box) and drop its 1000 s test, with the idle twitch muted while it holds; one paragraph per design.
- fix job: cat-edge-look-own-state | Give round 3's pause its own draw state (`'edge'`) so `creepPose`, the whisker fan and the stalk tail flick stay off, and add a test that a 0.5 s pause shows no hind-leg wiggle.
- fix job: cat-listen-paw-hook | Move round 5's listening-paw call outside the `if (s.notice ...)` block at `avatar.js:548` so a glance can reach it, or read `headLife` from `bodyLook` instead.
- fix job: cat-affection-one-module | Write one design for nose-touch, head-bunt, flank rub, trot-skip and the approach: one friend gate, one coin and one 60-90 s cool-down on `userData`, choosing the gesture by distance and angle; then build only what the measured gate supports.
- fix job: cat-watching-family | Define `ud.watching` once (kind, held seconds) and a table of which of tip, look-up, chatter, listening paw and peek may run together; mute the idle twitch while the tip plays.
- fix job: cat-head-accumulator | One per-frame head offset record (rx, ry, rz, lids share) that every head motion adds to, applied by a single `turnHeadInPlace` call in `headlife.js`, with a cap on total roll.
- fix job: cat-rest-scheduler | One "rest event" slot (one salt) that picks among roll, wriggle, sploot, tail chase and peek from the event's own value, sets `ud.idleEvent` for the sneeze and scratch to respect, and latches the one shot per slot (F15).
- fix job: cat-motion-spike-wrapper-yaw | One spike: a wrapper node inside the group (peek, roll, wriggle) and a late-yaw seam with the exact-equality restore (chase, circle); report go or cut for each before any of the five is queued.
- fix job: cat-circle-busy-gate | When round 4's circle is built, add `circle.on` to the gates of the glance, the idle events and the new layers so nothing follows the drawn `follow` (F13).
- fix job: cat-swivel-restore | Give round 3's sleep swivel its own restore (set `idleMoved`) so a wake mid-event cannot leave an ear turned (F14).

## 6. Checked, nothing found

- **Round 9:** none exists on origin (branches, PRs open or closed).
- **Salt numbers against the code:** 157, 160-162, 170, 180-181, 190-192, 200-201, 240 do not equal any salt in `src/cat` today (11-150, 131/137, 211/212, 227/228). The collisions are among the designs (F3), not with the code.
- **`EV` scratch array:** `slotEvent` writes the shared `EV` (`idlelife.js:82-95`); the designs read it right after their own call, as `taillife.js:111` and `askpet.js:30,35` do. No clash as long as each reads at once.
- **Hook order for head and tail:** `bodyLook` (`animator.js:182`) runs before `fitNeck` (`:186`) and `fitNeckSkin`, so head and tail layers get the neck fit (swim bob, tilt, nod); round 2's bob "pulls the neck" claim is right.
- **Round 1 tilt vs round 2 chase:** the chase's gate on `headLife.w > 0.01` is real and the existing events (sneeze `idlelife.js`, scratch) already use the same test.
- **`busy(s)`** (`headlife.js:49`) takes the walk session, reachable from a cat as `ud.walkOf?.()` (`avatar.js:542`); every design's "not busy" gate can use it. It does not exist for the partner's cat, which is why round 3's nose-touch has no `busy`.
- **Hagrid and no-folds guard:** every design copies the guard `headLife`/`idleLife` use; no gap found.
- **Group transform:** only rounds 2 and 4 (the late yaw) write `cat.rotation.y`, with an exact-equality removal; `turnCat` reads it earlier in the frame (`animator.js:119`), so as designed it is not fooled. Nothing else touches the group.
- **Save, settings, `features/editions.json`, network:** none of the 24 needs one; the two game-code reads (`userData.sunny`, `napIn`) are render-only.
- **Flat-trace fixtures:** only round 3's edge look changes timing (it says so and says it stops if a trace changes); the other 23 do not touch walking physics.
- **Round 7's walking-tail "question mark" claim** and the greeting blend (`taillife.js:167`, `mood` `:103`) match the code.
- **Whiskers (round 6 chatter):** `whiskerlife.js:15-17` and the quiver form match; no conflict with the merged fan.
- **Allocation in the designs' own formulas:** none per frame beyond F16.
