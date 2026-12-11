# Cat motion, the elder (design): a stiffer walk, a long settle, a gentle stretch

Status: DESIGN ONLY, 2026-12-10. No code under `src/`, no test, no save change in this pull request. The owner approves from the three sheets below. Rounds 1 to 10 and the kitten design cover young and adult cats; nothing covers the old end. Today the camp's elder is body scale 0.85 (`src/clancast.js:31`), the same as a warrior, and moves exactly like one.

All three are **look only** (the promise of `src/cat/idlelife.js`): place, heading, speed, collision, the people's touch and the save never change. Everything is a pure function of the cat's seed and the animation time, nothing is allocated per frame, and a cat with no folds (Hagrid) gets nothing. **No new draws, geometry, triangles, textures or animator states.**

## OWNER READ BEFORE ANY BUILD

1. **Which cats are elders?** Recommended: the clan camps' two elders (`CAST_RANKS` slots 1 and 10). **Open question: a child's own cat with the elder role** (`src/catrole.js`). `catrole.js` records that you dropped the elder slow-down, so this design never changes any speed. But a child who chose "elder" as an honour may not like their cat looking stiff. Options: (a) camp elders only (recommended to start), (b) own cat gets the settle and stretch but not the walk, (c) all three.
2. **Where you will actually see it.** Camp elders nap on their seats and get up when greeted, so the **settle and the lying stretch are seen often**. They **almost never walk** (only the Woods "hungry elders" job walks them), and only your own cat does the wake-up bow. So with option (a) the walk is a rare sight.
3. **"Slower" walk.** The mock-up keeps the ground speed and the paw timing (planted paws stay planted); the age reads as stiffness. A really slower walk is possible only for the job's elders (`woodsacts.js` walks them at 2.2 m/s; 1.4 is suggested). That changes job timing, so it is not part of this design unless you ask.
4. **The careful hop down is not in this set** (you asked for two or three). The arc and landing time belong to the game, camp elders never jump, so only an elder-role player cat would ever show it. If wanted later: forelegs reach down earlier and the landing give is held a little (`src/cat/jumppose.js`), with no change to the arc.

## Pictures (mock-ups)

The real `buildCat('tabby')` at 0.85, posed by the real `animateCat`, `sitMove`, `napEase` and `stretchEase`. The "today" rows are the code as it is; the "elder" rows are the same code on a slowed clock, or with the numbers below written over the pose. Page `tools/verify/cat-motion-elder.html`, shot by `tools/verify/cat-motion-elder-shot.mjs` into `tools/verify/cat-motion-elder-pics/` (gitignored); the copies below are in git.

| Sheet | File | What to judge |
|---|---|---|
| 1 stiff walk | `docs/superpowers/specs/img/cat-motion-elder/strip-walk.png` | Side and 3/4. Does the elder read as older, not ill or sad? The tail is the clearest change; the lower paw lift is subtle in stills. |
| 2 long settle | `docs/superpowers/specs/img/cat-motion-elder/strip-settle.png` | Sit down and lie down at the same moments. At 0.6 to 0.9 s today's cat is down and the elder is still gathering herself. |
| 3 gentle stretch | `docs/superpowers/specs/img/cat-motion-elder/strip-stretch.png` | Lying: the forepaws slide out and the chin lifts. Wake-up: a half bow instead of the full one. |

## What marks an elder, and the switch

- One boolean, `userData.elder = true`, set where the cat is built: `buildClanCat` in `src/clancats.js` (`member.rank === K.elder`), line-neutral. The same shape as the kitten design's `userData.kitten`. `userData` is never saved and nothing goes on the wire.
- **`?oldcat`**: `?oldcat=1` turns the motions on while they are being judged; once approved they are on by default and `?oldcat=0` turns them off. The `features/editions.json` line is added by the first build, with that switch.
- One table, `OLD` (in a new `src/cat/oldcat.js`, in the lazy `catlife` chunk), holds all the numbers.

## 1. The stiffer walk

**What the child sees.** The paws skim the ground instead of picking up, the back stays level, the head and tail are carried a little lower, and the walk never turns into a bouncy trot.

| Part | Today | Elder |
|---|---|---|
| Knee and elbow bend in the swing (share of `strideLift`) | 1 | fore 0.3, hind 0.2 |
| Walking bob (`GAIT.walkBob`, 8 mm) | on | off |
| Diagonal trot (`trotShare`) | from 1.8 m/s | never: keeps the four-beat walk |
| Head | level | tipped nose down 0.13 rad, in place |
| Tail root | 0 | lowered 0.35 rad |

The mock-up also lowers the head 2 cm. The build does **not** move the head's place (the bumping and people's touch read it): it tips it about its own box (`turnHeadInPlace`).

**Where and which channel.** The bend is worked out in `strideLegs` (`src/cat/stride.js:140`). An elder's legs get one multiplier, `leg.userData.bendK`, read on that line, so the planted-paw swing (`rotation.x`) is untouched. (Not a smaller `gaitAmp`: `src/cat/stairclimb.js:44` reads that to find the swing's share.) The bob and trot are `gaitBob` and `trotShare` in `src/cat/gait.js`. The head and tail are written after the pose, in `bodyLook` after `tailLife`.

**Why it clashes with none.** Legs, body height, head and tail are all rewritten by the pose every frame, so nothing accumulates. It applies only to a moving `follow`; the idle life runs only when still (`idlelife.js:169`), the glance only when idle (`headlife.js`). The head tip is dropped while `ud.headAim` or `ud.noticeAim` has weight. The tail offset adds to the tail's mood and does not replace it. The kitten design edits the same `gait.js`: build one after the other.

**Reduced motion.** The same (a posture, not an effect).

**Cost.** About 0.1 kB at start-up (two reads in `gait.js`), about 0.15 kB lazy. **Risk:** subtle from the walk camera, and rarely seen (see above). **Weight 1.**

## 2. The long settle

**What the child sees.** Sitting down, lying down and getting up take more than twice as long, and part way down she **stops for a moment**, then lets herself the rest of the way.

| Move | Today | Elder |
|---|---|---|
| Sit down (`SIT_MOVE.down`) | 0.6 s | 1.4 s |
| Get up from a sit (`SIT_MOVE.up`) | 0.45 s | 1.0 s |
| Into the nap (`NAP_EASE.inn`) | 0.9 s | 2.2 s |
| Out of the nap (`NAP_EASE.out`) | 0.5 s | 1.2 s |
| Held pause | none | 22% of the move, at 45% of the way |

**Where and which channel.** No new channel and no new writer: `sitMove` (`src/cat/sitdown.js:382`) and `napEase` (`src/cat/napease.js`) already own these changes. An elder gets a longer duration in each, and one pure warp of the progress for the pause (no extra state; run backwards it is a pause on the way up). Both ends stay exactly today's poses.

**Why it clashes with none.** It is the same two layers, slower. `sitMove` still drops the move the frame the cat walks off (`SIT_MOVE.moving`), so a player cat is never held. `napEase` has no such drop, so the **1.2 s rise applies only when the next pose is a sit** (`perch`, `requestPet`); into a walk or the wake-up stretch it keeps today's 0.5 s, or the legs would still be unfolding as she walks, and the 1 s bow would be hidden. A greeted camp elder is held 3 s (`GREET_HOLD`), longer than the 1.2 s rise; a boop holds 1.5 s, also enough. A queued round-4 turn before lying down would come before this and is not changed by it.

**Reduced motion.** Today's: `sitMove` keeps its 0.18 s blend and `napEase` its one-frame switch.

**Cost.** About 0.15 kB lazy, 0 at start-up. **Risk:** low; the nap blend is longer on screen, so any rough in-between shape shows longer (check coats and capes in the real strip). **Weight 1. Recommended first.**

## 3. The gentle stretch

Two parts.

**(a) Lying stretch (new).** Now and then while napping, both forepaws slide slowly forward, the chin lifts, and everything goes back. 3.5 s.

| t (s) | Forelegs | Head |
|---|---|---|
| 0 to 1.4 | forward 0 to 9 cm, swing 0 to 0.2 rad | chin up 0 to 0.28 rad |
| 1.4 to 2.3 | held | held, eyes stay shut |
| 2.3 to 3.5 | back to the loaf | back |

The mock-up also lifts the head 2.5 cm; the build tips it in place only.

**(b) A half wake-up bow.** In `stretchEase` (`src/cat/stretchease.js`) an elder's `stretchShare` is multiplied by 0.55, with no quiver and no shoulder shake. Same duration (the game's `stretchTime`), so nothing waits on it.

**Where and which channel.** (a) is one event on `slotEvent(seed, 195, 24, 0.7, [3.5, 3.5], t)` (`idlelife.js:84`); salt 195 is free beside `CH` (up to 150), `headlife` (227) and the kitten's 190 to 192. **The build re-checks the table.** It runs in `bodyLook` and only when `state === 'nap'` and the settle has finished (`napRec.p >= 1`).

**Why it clashes with none.** The idle life does not run in `nap` (`idlelife.js:58`, `:169`), so no blink, ear, sneeze or scratch overlaps; the breathing and purr flutter move the chest, not the forelegs or head. The pose rewrites legs and head each frame, so leaving the nap drops it at once. The round-3 ear swivel in sleep uses the ears only. (b) changes only a multiplier on an existing envelope.

**Reduced motion.** No lying stretch; the half bow stays (smaller than today's). **Cost.** About 0.25 kB lazy, 0 at start-up. No draws. **Risk:** (a) is small seen from above; the lids must stay shut. **Weight 1.**

## Tests to add (with the builds; rows in existing files, no new test file)

No `*.contract.test.js` covers cat motion (they are per area), so the rows go beside the code each motion changes. `test/camp.contract.test.js` takes the one area row.

- `test/camp.contract.test.js`: the camp's elders carry `userData.elder`, no other camp cat does.
- `test/catgait.test.js`: an elder's paws still do not slide; leg `rotation.x` equals the adult's at the same time and speed; a cat without the flag is identical to today.
- `test/catsitdown.test.js` and `test/catnap.test.js`: the elder's end poses equal today's within 1e-6; progress never goes backwards on the way down; walking off drops the move in that frame; reduced motion identical to today.
- `test/idlelife.test.js`: the lying stretch is a pure function of (seed, t), never outside a settled nap, zero offset at both ends, never moves the group or the head's place.
- All: `?oldcat=0` is identical to today; `test/fixtures/flat-trace.*.json` unchanged (`git diff --stat test/fixtures` empty); Hagrid unchanged.

## Build order

1. Long settle (seen every time a camp elder is greeted). 2. Gentle stretch. 3. Stiff walk (worth most if you choose option (b) or (c) above). All together are under 0.2 kB at start-up and about 0.55 kB lazy (estimates; `npm run headroom` judges).

## Not decided here

- A greyer muzzle or coat for elders (a look, not a motion).
- Other old cats outside the camps (a named "grandma" cat in a place or a job): none gets the flag here.
- A co-walker's elder-role cat: it would move like an adult unless the role already reaches the other screen (not checked). No wire change is proposed.
