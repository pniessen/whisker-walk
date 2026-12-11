# Cat motion: motions that share a moment (design, 2026-12-10)

Job cat-motion-shared-slots-design (lane L3). **Design only:** nothing under `src/`, `test/`, `supabase/` or `features/` changes, and the
other round docs are not edited here (section 7 lists what each should change). It settles three findings of
`docs/reviews/2026-12-10-cat-motion-set.md` before any of the unbuilt motions is built:

- **F8** five "a friend is close" motions with five coins and no shared cool-down;
- **F11** five (six, with round 9's tail tap) "still on open ground" motions with five timers and no mutex;
- **F15** the "armed window" designs never say how the one shot is latched.

**No pictures: nothing looks different until a motion is built.** (A table shows every rule below; a mock-up of a cool-down would draw nothing.)

Code facts re-checked on `origin/main` today: `slotEvent(seed, ch, every, p, dur, t)` `src/cat/idlelife.js:84`, `CH` `:62`, `import { slotEvent, drift }`
in `src/cat/headlife.js:15`, `busy(s)` `:49`, `around()` `:61`, `ud.greeting` written at `:159`, the hook list `bodyLook` `src/cat/catlife.js:18`
(`headLife`, `tailLife`, `askPet`, `whiskerLife`, `sitMove`), and `idleLife` (sneeze, scratch) runs after `bodyLook`. Line numbers quoted in the round docs
are stale (review F17); every build re-greps.

Salts: **not redone here.** The queued job `cat-motion-salt-ledger` puts every salt in one named table with a no-two-equal test and says free numbers
start at 300 (round 8's 190 to 192 are "moved" there; round 9 says 240 to 242; the ledger wins). This doc asks for **two new names** in that table
(`restSlot`, `contactCoin`, section 3 and 4) and otherwise cites the numbers the designs already claim.

## 1. The two clashes, as the docs stand

### 1a. F8: friend close (her own cat is the one that plays, except the nose-touch)

| Motion | Doc | Trigger | Salt / coin | Distance and angle | Own spacing |
|---|---|---|---|---|---|
| Tail-up approach | round 7 | walking 0.1 to 1.6 m/s toward a friend, a 4 Hz `around()` scan, friend 1.2 to 4.5 m ahead (within 0.5 rad), closing | 200 (+201 drift); coin 0.7 per approach, hash of (seed, approach count) | 4.5 m down to arrival | none (per approach) |
| Trot-skip | round 2 | the set-off after at least 0.3 s standing, with a friend latched by `ud.greeting` | none named (hash of seed and `startAt`); coin 0.6 | friend latched, facing it | 150 s cool-down |
| Nose-touch hello | round 3 | both cats `follow`, still, heads within 0.5 m, each within 40 degrees of facing the other | none named (pair hash); slot 150 s, window 30 s, p 0.6, per **pair** | 0.5 m, face to face | about 122 s per pair |
| Head-bunt hello | round 5 | `ud.greeting` (a glance at a friend) held 0.5 s, friend 0.3 to 0.9 m, any angle, still | none named (hash of seed and glance number); coin 0.6 | 0.3 to 0.9 m | none; "a bunt every 10 to 20 s at most" |
| Flank rub | round 7 | `follow` or `perch`, still 1.5 s, friend still too, **no glance in progress** | 180 (+181 drift); slot 90 s, p 0.6, 25 s armed window | 0.25 to 0.6 m, bearing 60 to 120 degrees | "once per about 2 minutes"; round 7 suggests a shared 60 s cool-down, "decided when the second is built" |

What clashes: nose-touch, bunt and rub are **one gesture family** (head to a friend, then body, tails up); at 0.3 to 0.5 m face to face both nose-touch and
bunt qualify, and at 0.25 to 0.6 m beside her the rub and a bunt can both qualify (the rub needs *no* glance, the bunt needs one, so they cannot start in the
same frame, but one can follow the other within seconds). Approach and skip are **one walk**: both write the greet carriage on the same set-off (skip scales it
to 0.6, approach sets it to 1; two independent coins, two writers).

### 1b. F11: still on open ground

| Motion | Doc | Gate | Salt | Slot, p, window | Nobody within | Writes |
|---|---|---|---|---|---|---|
| Sunny roll | round 1 | `follow`, still 8 s, `ud.sunny`, open ground, no glance | 162 | 180 s, 0.6, 30 s | 3 m | body, legs, head, tail, wrapper roll |
| Back wriggle | round 7 | the roll's gate, still 10 s, no backpack, cape or hat | 190 (+191); "one timer with the roll" | 200 s, 0.6, 30 s; picks wriggle 4 in 10 | 3 m | the same, plus legs |
| Belly-flat sploot | round 8 | `follow`, still 10 s, open ground, no glance | 192 (moved, see ledger) | 180 s, 0.5, 30 s | 3 m | body y and scale, all legs, head, tail |
| Tail chase | round 2 | `follow`, speed under `IDLE.still`, no hand, `headLife.w` under 0.01; proposes `ud.idleEvent` | 157 | 240 s, window 150 s, p 0.8 for a kit or apprentice, 0.25 grown | 2.5 m | drawn-cat yaw, head, tail, legs, ears |
| Meerkat peek | round 1 | `follow`, still, a glance at a *moving* critter or cat 1.5 to 4.5 m | 161 | 150 s, 0.7, 20 s | none (it is a glance) | fore legs, head, tail, ears, wrapper pitch |
| Tail tap (round 9, a sixth) | round 9 | `follow`, still 6 s, no glance, not greeting | 250 | 120 s, 0.75, 25 s | none | tail only, 2.5 s |

Also on the same still cat today: the sneeze (`IDLE.sneeze`, every 50 s, win 26 s, p 0.5) and the scratch (`SCRATCH`, salt 150), both in `idleLife`,
after `bodyLook`, each skipping only "while her head looks at something". Added up, the separate slots would start a rest event about once a minute for a kit
(roll 300 s mean, sploot 360, chase 300 kit, peek 214, tail tap 160) and two could start in one second. The mean spacing the designs each promise ("once per 2 to
3 minutes") is true per motion and false for the cat.

## 2. The rule both mechanisms follow

One small record per cat on `userData` (made once, never saved, like `userData.headLife`), kept in **one tiny lazy module** `src/cat/moments.js` (inside the
cat-life chunk, imports `slotNo` from `idlelife.js`; `headlife.js` already imports that file, so no cycle). Time is the `t` seconds the hook receives. A record
whose stored time is later than `t` (a clock restart, a cat reused) counts as expired, so nothing sticks. Her own cat only (`ud.walkOf`), except the
nose-touch's second cat (3d). Hagrid and folds-less rigs: the same guard `headLife` uses; no record is made.

Why a shared record and not "each motion reads the others": the review's fix jobs (`cat-affection-one-module`, `cat-rest-scheduler`) and round 2 (`ud.idleEvent`),
round 7 ("one shared 60 s cool-down") already point here; a record is the form every build can copy in a dozen lines and one test.

## 3. F8: the shared "friend moment" record

`ud.friendMoment = { friendId, contactUntil, contactKind, skipUntil, approachAt, coinN }`

- **`friendId`**: whom the moment is about. Set by whichever sees the friend first (the glance's `ud.greeting` while standing; the approach scan while walking).
  Cleared when the friend is gone for 2 s. The skip reads it (instead of its own latch) and the bunt and rub use the same friend.
- **`contactUntil`**: the one cool-down, in seconds. **A contact gesture (nose-touch, bunt, rub) may start only when `t >= contactUntil`; starting one sets
  `contactUntil = t + 60`** (counted from its start; every gesture is at most 4 s). 60 s is round 7's own number. At most one contact gesture per cat per
  minute, whichever kind, and a friend who stays beside her gets about one a minute at the very most (the coin below makes it fewer).
- **`contactKind`**: which one ran (1 nose-touch, 2 bunt, 3 rub), for the test and the picture; nothing reads it for behaviour.
- **One coin per opportunity**, not one per motion: an *opportunity* is "a contact gesture's geometry gate has been open for 0.5 s and `t >= contactUntil`";
  `coinN` counts opportunities; the coin is a hash of (seed, `coinN`, the `contactCoin` salt), p **0.6** (the bunt's and nose-touch's own number; the rub's
  slot is dropped, see 7). A failed coin also sets `contactUntil = t + 20` so a friend standing still is not re-tossed every frame (20 s, not 60: a miss costs
  less than a gesture).
- **Which gesture, when the coin passes** (one picker, geometry only, first match wins): (1) **nose-touch** if both cats are still and face each other
  within 40 degrees at 0.5 m or less (and the pair gate, 3d); (2) **rub** if the friend is 0.25 to 0.6 m away at 60 to 120 degrees, no glance in progress;
  (3) **bunt** if `ud.greeting` has held 0.5 s and the friend is 0.3 to 0.9 m. Face to face beats beside beats glance, because the stricter the geometry the
  rarer the chance to show it.
- **`skipUntil`**: the skip keeps its 150 s cool-down (its own, because it is a walk event, not a contact). **The skip is not a separate coin**: it is the second
  value of the approach's hash (3c).

### 3a. Who blocks whom (rows block columns; "after" means it may start right behind it)

| | approach | skip | nose-touch | bunt | rub |
|---|---|---|---|---|---|
| **approach** (walking) | no (one at a time) | no, **it carries the skip** | **may follow** (she arrives and stops) | **may follow** | **may follow** |
| **skip** | no | no | may follow | may follow | may follow |
| **contact gesture** (any of the three) | may follow the next walk (a new approach is a new coin) | no, a skip needs a set-off, and 60 s since a gesture is rarely a set-off toward the same friend: **blocked for 20 s** after a gesture ends (she does not bound off from a rub) | **blocked 60 s** | **blocked 60 s** | **blocked 60 s** |

So the normal story is: approach (tail up) -> skip on the first strides (sometimes) -> arrives -> one contact gesture -> a minute of quiet between contact
gestures. Nothing is blocked that a child would read as one hello.

### 3b. The glance's other users of a friend

The tilt (round 1) and the head-bunt both add head roll on a friend glance within 0.9 m (0.26 + 0.25 rad, review F10). Rule: **while a contact gesture is playing
(4 s at most) the tilt's armed window is held, not consumed** (it neither fires nor sets `firedSlot`, so it can still fire in the rest of its
window). Two lines in the tilt build, or in whichever of tilt and bunt is built second. The head accumulator (`cat-head-accumulator`) stays a separate job.

### 3c. Approach and skip as one coin

The approach's per-approach hash (seed, approach count, salt 200) already makes a 0.7 coin. Take **a second value of the same hash** for the skip: the skip plays if
the approach coin passed, the skip's own value is under 0.6, and `t >= skipUntil` (then `skipUntil = t + 150`). One writer of the greet carriage (the approach
sets it; the skip only adds its hop of body y and pitch, head and ears; it does **not** scale the greet carriage to 0.6 any more, round 2 drops that line). The
skip's trigger (the set-off, `startAt`) is unchanged. A skip for a friend the approach did not choose is gone: that is the "fold the skip's hop into the same coin"
the review recommended.

### 3d. The nose-touch is the only two-cat one

Her cat decides (the one `ud.walkOf` marks, the only one with a record). The other cat plays its half **by reading hers**: its call site asks "is the nearest
cat's `friendMoment.contactKind` 1 and is its `friendId` me" and then runs the mirrored dip; it makes no coin and holds no cool-down. This removes round 3's "per
pair" slot (150 s, window 30 s) and its pair hash. The cost is one `userData` read per other cat per frame (about 0.05 us, review's `drift` figure), only for cats
within 1 m of her (the call site's distance test comes first).

### 3e. Latch

The coin is per opportunity and the opportunity ends when a gesture starts or the coin fails (setting `contactUntil`), so friend moments need no `firedSlot`.
The armed-window latch of section 5 is for the slot-based ones (rub's slot is dropped; the rest of this doc uses it).

## 4. F11: the shared "rest on open ground" gate

`ud.rest = { until, kind, last, firedSlot }` and one slot.

- **One scheduler slot**, one salt (`restSlot` in the ledger, from 300): `slotEvent(seed, restSlot, 150, 0.7, [30, 30], t)`, an armed window of 30 s every 150 s
  with chance 0.7. Mean spacing about 214 s per cat: **one rest event per cat in about three and a half minutes, whichever kind** (the separate slots would have
  made it about one a minute, 1b). This is the "cap per minute" in its simplest form: the slot is the cap.
- **At the first moment in the window that the common gate holds** (below) and `firedSlot !== slotNo`, the scheduler picks the kind and starts it:
  `firedSlot = slotNo` (latch, section 5), `kind = picked`, `until = t + the kind's own duration`.
- **The common gate** (one list, the same for every kind, replacing the five copies): `follow`, speed under `IDLE.still` for **8 s** (the sploot said 10 s and the
  roll 8 s; 8 s for all: they are all "she has settled"), not `busy`, open ground (no perch, boat, ride, ledge, traversal: the roll's list), no glance on
  (`ud.headLife.w` under 0.01) and no `contactUntil` gesture playing, no hand on her head, not in water, not reduced motion (reduced motion plays none, as today's
  designs say), and **nobody within 3 m** (the tail chase said 2.5 m; one number, 3 m).
- **The pick**: from the event's own second random value (`EV[0]`, which `slotEvent` fills, read at once), through a **weights table** with eligibility at the
  moment of firing:

  | Kind | Eligible when | Weight (a starting number; the build tunes it) |
  |---|---|---|
  | roll | `ud.sunny`, no cape, backpack or hat | 3 (60 percent of the sunny rest, round 7's split) |
  | wriggle | the roll's gate | 2 (the other 40 percent) |
  | sploot | always | 3 |
  | tail chase | a kit or apprentice (`roleScale < 1`), or a grown cat at weight 1 in 4 of a kit's | 2 for a kit, 0.5 grown (round 2's p 0.8 against 0.25) |

  Sunny and in the open: roll, wriggle, sploot and chase can all come; not sunny: sploot and chase only. A kind that is not yet built is simply not a row, so the
  table starts with **one row** and the other kinds are rows added by their own builds (the weights renormalise; the slot never changes).
- **The meerkat peek stays glance-driven, but takes the lock.** It cannot be one of the picks (its trigger is a moving critter in a glance, not stillness; a pick
  made on stillness could wait out the whole window for a critter). Its own armed window and `firedSlot` stay (the peek's salt stays as the ledger gives it), and
  **it must acquire the rest lock to start** and releases it when its 2.4 s end. The tail tap (round 9) the same: it keeps its slot (salt 250) and its 6 s still
  rule, takes the lock for its 2.5 s, does not count towards the cool-down below.
- **The mutex**: `until` is the time the lock is free. **Acquire = `t >= until`** and `kind` is 0; release at the event's end (or when its gate closes and it
  eases out). While held, a second acquirer **waits if it has an armed window** (it tries again next frame, the latch not yet set) **or skips if it does not**
  (a sneeze or scratch slot that lapses is no loss).
- **Who wins when two try in the same frame**: whoever the hook order puts first. The order is fixed, so it is deterministic and replayable:
  **headLife (peek) -> the rest scheduler -> idleLife (the sneeze, then the scratch)**. So a peek beats a scheduled rest event and both beat the sneeze and scratch.
  The sneeze and scratch (`idlelife.js:178` and `:186`) take the same lock for their own seconds (about two lines each: `if (!acquire(ud, kindSneeze, t, dur)) skip`),
  so no sneeze lands in a roll (review F11's own example) and no chase starts in a scratch.
- **Cool-down between events**: after any *scheduled* rest event (not the sneeze, scratch, tap) ends, **the next may not start for 45 s** (`last = end`),
  against the slot's mean of about 214 s: at most one rest event in a minute is guaranteed, and in practice about one in three and a half.
- **Gate closing mid-event** is each motion's own business (its own doc: ease out in 0.15 to 0.5 s, then release). The shared rule: **release in the same frame the
  motion finishes easing out**, never earlier, so the next acquirer finds the pose clean.

## 5. F15: the latch rule for armed windows

**The problem.** `slotEvent` is true for the whole window (12 to 30 s); a glance comes about every 8.5 s; "fires on the first moment inside the window that the
condition holds" fires on the first such moment *and again on the next*, unless something remembers.

**The rule, for every armed-window motion (tilt, peek, chatter, roll/wriggle/sploot via the scheduler, tail tap, paw-bat, rub if a slot survives):**

1. `idlelife.js` exports one pure function **`slotNo(seed, ch, every, t)`** = `Math.floor(t / every + rnd(seed, ch, 0x7ffff))`, the same `n` `slotEvent` computes. A
   builder never recomputes the formula.
2. Each motion's record has **`firedSlot`**, a number starting at -1 (the scheduler's lives on `ud.rest`, the tilt's on `ud.headLife` or its own record, and so on).
3. The check is in this order, so the hash cost is paid only when it could fire: `u = slotEvent(...)`; if `u < 0` return; if the condition does not hold return;
   `n = slotNo(...)`; if `n === firedSlot` return; **now fire and set `firedSlot = n` in the same statement**, whether or not the motion later runs to its end
   (an interrupted one is not retried in the same window: "at most once per slot" is the promise).
4. A window that closes unfired leaves `firedSlot` alone; the next slot has a new `n`. A held window (3b: the tilt during a contact gesture) neither fires nor latches.

**The test each build adds** (a row in the existing cat test file the motion's own doc names; no new test file):
*a seeded loop of 3000 s at 0.1 s steps with the condition forced true every step counts starts; it equals the number of slots in which `slotEvent` is ever
non-negative (so at most one per slot, and every window that opens is used), no two starts are in the same slot, and the same seed gives the same start times
to the frame.* A second row for the held case: *forcing the condition false until the last frame of a window still fires once there, and forcing it false the whole
window consumes nothing (next slot fires).* Cost: a recorded number per motion and, because the order of 3 puts `slotNo` after the condition, a hash only on
the 10 to 20 percent of frames the window is open and the condition holds.

## 6. Cost

Estimates from the review's measures (`slotEvent` 0.4 us, a `drift` 0.05 us, in a pessimistic vitest run); **none of this is measured here**, a build re-measures.

| Item | Cost |
|---|---|
| Start-up bytes | **0 kB**: `moments.js` is in the lazy cat-life chunk beside `headlife.js`; `slotNo` is a few bytes added to `idlelife.js`, which is already in that chunk. Far under the 0.5 kB rule. |
| `moments.js`, minified | about 0.5 to 0.8 kB (two record makers, `acquire`, `release`, `contactOpen`, the pick); each motion's use of it about 0.1 kB |
| Per frame, friend moment | one comparison of `t` and `contactUntil` while the geometry gate is closed: under 0.05 us. The geometry scan is the approach's own 4 Hz scan, hoisted (review F16a); the contact gate reuses the glance's `around()` result, no second scan. |
| Per frame, rest gate | **one** `slotEvent` (0.4 us) in place of up to five (up to 2 us), saving about 1.6 us on a still cat; `slotNo` about 0.2 us on the 10 to 20 percent of frames its window is open |
| Allocation | none per frame: two records made once on the cat, a frozen weights table, the kinds as small integers; no array per call (F16 e) |
| Other cats (3d) | one `userData` read each, only within 1 m of her |

Net: slightly **under** what the designs would cost separately, and about 0.1 percent of a 16.7 ms frame in the worst case.

## 7. Build order

0. **Already queued, not part of this:** `cat-motion-salt-ledger` (names the new salts; cite it) and `cat-motion-ear-seam` / the lid seam (independent). Round 8's
   salts move there.
1. **The first armed-window build** (review's #1, the curious head tilt) adds `slotNo` to `idlelife.js`, the `firedSlot` field and the two test rows of section 5.
   Every later armed-window build copies them. (No `moments.js` yet.)
2. **The first friend motion built, the tail-up approach with the skip folded in** (review's #4), creates `moments.js` and the `friendMoment` record with `friendId`,
   `skipUntil` and the shared coin helper, and hoists the `around()` list. The contact fields exist but nothing uses them yet.
3. **The head-bunt** (round 5; measure how often a friend is within 0.9 m first, as its doc says) is the first contact gesture: `contactUntil`, the coin and the picker
   with one row. The **tilt's hold** (3b) lands in this build.
4. **The flank rub** adds its picker row and drops its own slot (no salt 180/181 left, only the drift if it keeps one).
5. **The nose-touch last, and only if the bunt and rub have been seen** (it is the same gesture and the only two-cat one; its mirrored half is 3d). The owner may cut it.
6. **The first rest motion built** creates the `rest` record, the scheduler slot (`restSlot`), the common gate, the weights table with one row, the lock, and the
   two-line lock use in the sneeze and scratch. **It should be the sploot** (round 8): it needs neither unbuilt seam of review F12 (no wrapper, no late yaw). Roll,
   wriggle, chase and the peek wait for the spike job; each adds a row (or, for the peek and tail tap, takes the lock) when built.

## 8. What to change in each affected round doc (a list; none is edited here)

- **Round 1 (`2026-12-09-cat-motion-round-design.md`)**: tilt: add the latch (`firedSlot`, section 5) and the contact hold (3b); peek: keep its slot, add "takes the
  rest lock" (4); roll: drop salt 162 and its own 180 s slot, say "a row in the rest scheduler" and use the common 8 s gate and 3 m; update the "At most once per
  2-3 minutes" sentence for the roll to "once per cat per about 3.5 minutes across all rest events".
- **Round 2**: tail chase: drop salt 157 and its 240 s slot and its `ud.idleEvent` proposal, "a weights row in the rest scheduler, 2 for a kit, 0.5 grown", nobody
  within 3 m (was 2.5); trot-skip: no own coin, "the second value of the approach's hash", keep the 150 s `skipUntil`, drop the greet-carriage scaling; swim bob: no change.
- **Round 3**: nose-touch: no pair slot and pair hash, "the other cat mirrors hers" (3d), blocked by `contactUntil`; ear swivel: no change. Its "which friends" text is
  replaced by the picker.
- **Round 4**: no change. (The circle and the nap are not "rest on open ground" and do not take the lock; round 4's tail wrap and tuck are on a sit and a nap.)
- **Round 5**: head-bunt: its coin becomes the shared one (0.6 per opportunity, the picker's third row, `contactUntil`), the "bunt every 10 to 20 s" sentence is
  replaced by "at most one contact gesture a minute"; the listening paw: unchanged, but note the peek and it never both play (review F9) and it may take the lock if
  the peek is built; sleepy nod: no change.
- **Round 6**: look-up (20 s cool-down), tip and chatter: chatter takes the latch (5); no friend or rest change. Chatter's 240 s slot salt goes to the ledger.
- **Round 7**: tail-up approach: the carrier of the skip's second hash value (3c), `friendId` set by the scan; flank rub: drop its own salt 180 and slot (picker row
  and shared coin, "60 s cool-down" becomes the shared `contactUntil`), and settle the open question "should the rub and bunt share a slot" as **yes, section 3**;
  back wriggle: drop salt 190/191, "a row in the rest scheduler", the 3 m and 8 s rules; the "one timer for both" paragraph becomes the weights table.
- **Round 8**: sploot: drop salt 192 (and its 180 s slot), "a row in the rest scheduler, weight 3", the gate's 10 s becomes 8 s; paw-bat: latch (5), and the
  review's F5 and F4 fixes (the queued `cat-motion-r8-reconcile`) stand; kneading: not a rest event (a nap).
- **Round 9**: tail tap: takes the rest lock (4), keeps salt 250 and its latch; the double-take (60 s cool-down, salt 260): no change.
- **Round 10 and later docs in the queue**: any "still on open ground" or "near a friend" motion adds a row or takes the lock, not a slot of its own.

## 9. Uncertain, and for the owner

- **Weights and the 0.7 / 150 s numbers are starting points.** What the combined rule changes for a child: *each* rest motion appears less often than its own doc
  promised (the cat does one rest thing in about three and a half minutes, not about one a minute). That is the point of F11, but it is a choice: a faster slot
  (every 120 s) is one number. Nothing needs the owner's yes to build; the numbers are tuned from the pictures.
- **The nose-touch** may be cut: it is the same gesture as the bunt and the only one that needs the other cat's call site.
- **Reduced motion** plays none of the rest events and no friend gesture, as every design says; this doc adds no exception.
- **Nothing here is measured**; the cost table is the review's measures scaled.
