# The Long Leap job on the Rooftops: design

Status: DRAFT for the owner, 2026-12-09. Design only; no code or test is changed by this page.
Source: `docs/guidance.md` ("Skills serve stories" and "Worked example: the Long Leap job on the Rooftops (planned)"; today on
branch `guidance-audit-2026-12`, not yet on `main`). Owner's decision 2026-12-03: skills serve stories, and this is the first
job built on the shared guidance kit.

**Save answer: no new save key is needed.** Every field the job reads or writes is already saved (section 6). One optional extra
(paying the thimble as a find) would need a new id in an existing allowlist; it is left out, so the owner's save-format approval is not needed.

## 0. What the code already has (this changes the sketch, so read it first)

The guidance sketch was written before three things landed. Each one changes the plan, and each is cited:

1. **Long Leap's trial is built.** Long Leap is a trial skill (`src/skills.js:336-350`, `trial: true`). A course exists for the
   Rooftops (`src/trials/longleap-roofs.js`: six hoops, a 130 s ring, three hazards: washing, a dozing cat, pigeons; the finale is
   the `long-lantern` leap), and an offer card ("Level up Long Leap now?") appears when `trialReady` is true (`src/skills.js:606`,
   `src/game/trialhook.js:27-28`). **The job must not build a second trial.** Its "trial step" is this course, with the three hazards it
   already has (section 4).
2. **The gate is the star, not the leap counter, on a converted save.** `trialReady` reads Agility ★3 (`src/catstats/milestones.js:8`)
   once the save is converted, and the 15-leap bar (`src/skills.js:340`) only on an old save (`src/skills.js:606-609`). Leaps still
   count into `feats.leap`, but growth from a leap is once a walk (`src/catstats/grow.js:18`). So pigeon practice cannot be what
   *opens* the trial. The job is therefore offered only while the trial is ready (section 1) and the practice route is a guided rehearsal, not a gate.
3. **The Rooftops already has a story on the lantern roof.** "The Magpie's Stash" (`src/placestory/roofs/index.js`) starts once she
   has Long Leap or its trial is ready (`src/placestory/roofs/rules.js`, `storyDue`), has its nest on the lantern roof, and holds the
   course's offer until the theft has played (`src/placestory/roofs/index.js:113-114`, `session.trialStory.holdOffer`). The job and the
   story share the same gap and the same offer; section 8 lists what the owner must decide about that.

Also true today: the Long Leap **lock is not drawn anywhere**. `LONG_LEAP_ROOFS` has no `want` (compare `src/trials/courses/farm.js:36`),
and `src/game/trialhook.js:19` (`WANTED`) leaves `long-leap` out, so no 🏹 badge shows before the trial is ready. The job needs the lock; it is the first build item.

## 1. The job and when it is offered

- **Id and place:** `roofs-long-leap` (it fits `JOB_ID_RE`, `src/jobs/recipe.js:18`). A fourth recipe in `RECIPES` in `src/jobs/places/roofs.js` (after the three there), plus one row in `src/jobs/jobset.js` next to the other Rooftops rows (stats `['agility', 'courage']`).
- **Offered when** the trial is ready and the skill is not held: `needs: ['longleap']`, answered in `src/game/walkjobs.js:55` (the `can` function, which today answers only `'grow'`) with `trialReady(state, 'long-leap')`. A cat that already holds Long Leap never sees it; one whose stars are short sees only the lock (section 2), not a job she could not finish.
- **Premise and finish line only** (every other word is a picture): add `roofs.job.longleap.premise` and `.finish` to `registerJobText` in `roofs.js` and to `src/jobs/jobwords.js` (beside `roofs.job.kite.premise`, line 196), in both word sets. Draft: premise "A pigeon dropped something shiny on a far roof."; finish "The pigeon has its thimble back."

## 2. How the lock is shown and named without a word

Three marks, all existing, all drawn only while she lacks the skill:

1. **The take-off glow.** The `long-lantern` take-off on the tank's rim (`src/world/roofsplan.js:399`) gets the Rooftops' amber take-off glow, `MARK_GLOW`, colour `0xff8a2c` (`src/world/roofsparts.js:331`) like every open take-off. Today a gated gap looks exactly like an open one.
2. **The badge.** A floating 🏹 (`ICONS['long-leap']`, `src/ui/skillbadgewords.js:14`) over that glow, drawn by `badgeSprite` (`src/trials/hoops.js:55`) and bobbing, through the existing want kit: add a `want` to `LONG_LEAP_ROOFS` (`{ at: tank rim, radius, badge, motion: 'crouch' }`, the shape in `src/types/trials.d.ts:31`) and add `'long-leap'` to `WANTED` in `src/game/trialhook.js:19` so the trial chunk loads on every solo Rooftops walk. `src/trials/wants.js` already crouches the cat at the edge ("can't") and hides the badge once `hasSkill` is true.
3. **The look.** If she presses jump at the rim, `spotFor` returns a `look` for a gap needing Long Leap she lacks (`src/traversal.js:377`, `look` set at `:384`), and `src/traversallive.js:34-36` makes the cat stop, prick her ears and face across. The badge **pulses once** on that look. `createTraversalLive` already emits a `look` event with the hop's id (`long-lantern`) through its `onEvent`; the want needs a small listener for it (S, inside the want kit). No new event type.

**Gone for good:** the badge and the amber ring are drawn only while `!hasSkill(state, 'long-leap')`, so they vanish the walk after the trial pass writes the skill (`wants.js` checks `held` every frame, so the same walk). The gap then looks like every other gap, as the guidance asks. Nothing is saved to remember this.

## 3. The practice route (pigeons at landings the flock already links)

The flock links only moves that need no skill (`src/world/roofsflock.js:434`, `if (!g.requires)`), so a pigeon can wait on every landing below, and none of them is on the long gap.

The route is the course's own side returns, walked **west** (back toward the course start) so the job needs no backtracking: the lock is seen at the tank, the route leads her down and west to where the trial starts. The side-return gaps exist in both directions (`src/world/roofsplan.js`, "Level leaps over the side returns, both ways", `return-k-east` and `return-k-west`) and are 2.3 m wide, under the 3.5 m limit. Extension `ext-k` spans x `-30+5(k-1)` to `-26.5+5(k-1)` (`roofsplan.js:129-130`), so the three leaps are:

| Leap | From (x, z 18, y 3.6) | To |
|---|---|---|
| `return-9-west` | ext-10 at 15.4 | ext-9 at 13.1 |
| `return-8-west` | ext-9 at 10.4 | ext-8 at 8.1 |
| `return-7-west` | ext-8 at 5.4 | ext-7 at 3.1 |

(The east ends, 5.4, 10.4 and 15.4, are the course's own hoop and landing numbers, `src/trials/longleap-roofs.js`.)

- **Path of the guide pigeon:** from the tank rim, down the warehouse to ext-10 by the reverse of the course's climbs (most climbs have a `-down` drop, `upDown` in `src/world/roofsplan.js:309-312`; the builder confirms each one, and lists the perches the way `TOWER_PATH` does in `src/jobs/places/roofsdata.js`; every hop must be a link of `flightGraph`, which `test/jobsroofs.test.js` already floods), then the three leaps above, ending on ext-7 at the course start (1.75, 3.6, 18).
- **Counted leaps:** each leap she lands is a `land` event of kind `leap` and is counted once by `traversalTally` into `feats.leap` (`src/traversallive.js:102`; the counter is read by `src/skills.js:340`). The route gives three per run, a ready cat needs none of them to open the trial, and on an old unconverted save each one still moves the Long Leap bar. No new counter, and no new hook.
- Why this is still worth walking: it is the child's rehearsal of exactly the moves the trial opens with, with a bird showing the way.

## 4. The trial with one hazard

**Recommendation: no new hazard and no new course.** The existing trial already runs on the Rooftops with washing, a dozing cat and pigeons (`src/trials/longleap-roofs.js`, hazards list), built in `src/trials/hazards.js`; it is offered by the same card as the job's step 3. A job-only short course would need a new `Course`, a second entry in `src/trials/courses.js` and its own test pins.

The brief asked for one hazard. Hazards belong to the course, not the job, so the job cannot drop two of them. If the owner wants literally one, the cheapest is a copy of the course with only the `flock` hazard (pigeons burst up at a landing: prop, rhythm and hit rule already exist in `src/trials/props.js` and `hazards.js`). That is **S** to write, but it leaves two Long Leap courses on one place for the offer to choose between. Not recommended.

**The offer must be allowed to appear during the job.** Today a running job closes it (`jobBoxOpen`, `src/trials/hookup.js:30`, and `quietMoment` at `:14`), and the Magpie story can hold it (`:113`). Add one flag on the job (say `offerOk: true` on the recipe's step 3) that `walkQuietFacts` reads, so `jobBoxOpen` is false while the job waits on the trial. This is the only change in the trial code.

## 5. The job's steps, in the job system's own kinds

Form copied from `roofs-pigeon` in `src/jobs/places/roofs.js`: each step has `kind`, `where`, `handoff` (a `sight` line, `at`, `sound`, `actor`), `beacon`, `notice`, `state`, `stamp`, `kidSays`, `fx`. A `reach` step needs `retry` (`RETRY_KINDS`, `src/jobs/recipe.js:10`). The next handoff must be within 30 m by sight or 45 m by sound of where the last step ended (`SIGHT_RANGE`, `HEAR_RANGE`, `recipe.js:12-13`; `validateJob` checks it), which decides where each handoff sits. Notice point for the job box: on the warehouse roof by the tank, so she meets it after climbing (`noticeAt` about (-28, -34), `noticeY` 12.6, as the kite job does).

Cast: the white guide pigeon (`type: 'roofs-pigeon'`, `who: 'guide'`) and the thimble (a small prop made in `roofsprops.js`, registered like the kite). **Help ladder for every step:** the shared ladder (`src/jobs/ladder.js:7`): rung 1 at 40 s with no progress (the cat's ears and head toward the clue, the beacon pulses and the cue sound gets louder); rung 2 at 90 s with the stick idle (the cat trots 3.5 m toward the target); rung 3 when she asks (a scent trail); the cue-language ladder replaces these timings under `?cues=1` (45 s for a Pillar).

| # | Kind | Where she must get to | Beacon (what she sees and hears) | Cue sound | Ladder rung 1 aim, rung 2 target |
|---|---|---|---|---|---|
| 1 | `listen` | the tank's rim, the take-off (-25, 12.6, -34), r 1.4 | The guide pigeon flaps past from the east with something shiny and drops it on the lantern roof (new step fx, like `roofs-gust`); a warm-white sparkle (`0xfff2c8`, `src/jobs/sparkle.js:22`) stays on the thimble at (-19, 12.6, -34). The lock (section 2) is on the rim. | `call` from the pigeon, panned toward the tank | the cat looks at the thimble; trots to the rim |
| 2 | `follow` | ext-7 at the course start (1.75, 3.6, 18), r 3, `retry` the warehouse by the tank (`HOME_RETRY`, `roofsdata.js:62`) | The guide hops ahead and waits at each landing (`mover: { type: 'follow', path, stop, wake, lag, speed }`, as `roofs-pigeon` step 2 does), down the warehouse and west over the three leaps | `call`, `callring` fx at each stop | the cat looks at the pigeon; trots to its next perch |
| 3 | `reach` | the lantern roof (-19, 12.6, -34), r 1.8, `retry` `HOME_RETRY` | The course's own start marker glows at ext-7 with a soft 🏹 (`src/trials/` already draws it, trial spec 3.3), the pigeon waits on it and coos; far away the thimble sparkles. The offer card appears at a quiet moment (section 4). On a pass the cat leaps the gap as the finale and lands on the lantern roof. | `call` from the pigeon at the marker | the cat looks at the marker; trots to it; rung 3's trail runs to it |

Step 3's handoff sits at the marker (ext-7), 0 m from step 2's end, so `validateJob`'s distance rule holds; its beacon is the thimble, which is allowed to be far. The ending is `roofs-long-leap-coo` (a new entry beside `roofs-coo`, `src/jobs/places/roofsacts.js:251`): she steps on the thimble, picks it up (a one-line prop, no `carry` step, so no new `ITEM_KINDS` entry), and the pigeon flutters down to take it. The 🏹 badge and the glow disappear for good as section 2 says. The job pays like every place job (`src/jobs/finish.js:17-19`), with the Agility growth the `placejob` tag already gives.

If she declines the offer ("Not now"), step 3 stays open; the marker stays; the job saves nothing different from any job she walks away from.

## 6. The save question

Every field the job touches, and whether it fits what is saved today:

| Field | Read or written | Fits today's save? |
|---|---|---|
| `state.jobs.done['roofs-long-leap']` | written on finish by `recordJobDone` (`src/jobs/jobsave.js:47`) | **Yes**, an existing map; the id passes `JOB_ID_RE`. One caution: `MAX_DONE = 64` (`jobsave.js:9`) drops a *new* id for a child who has done 64 other jobs; she would then see the first-time award again, harmlessly. Not a blocker. |
| `state.jobs.last.roofs` | written by `recordJobDone` | **Yes** (`ALL_PLACES` includes `roofs`, `src/jobs/jobflag.js:17`) |
| `feats.leap` | written by the existing leap tally, **read only** by the job's route and the skill's bar (`src/skills.js:340`) | **Yes**, the skill's existing counter |
| `state.skills` or the cat's own record | written by the **existing** trial pass (`onPass` in `src/trials/hookup.js`, which ends in the single writer of `state.skills`), read by `hasSkill`, `trialReady` | **Yes**; the job writes nothing here |
| Agility growth, awards `place-job:roofs-long-leap:...` and `place-job-first:roofs-long-leap` | by `log.awardOnce` in `finish.js` | **Yes**, the same award keys every job uses |
| Which step the job is on, if she leaves | the existing walk-resume (`resume?.job`, `src/game/walkjobs.js:55-66`) | **Yes**, as for every job |
| `state.placeStories.roofs` | **read only**, if the owner wants the job to wait for the Magpie's story (section 8) | Yes |

Not used, deliberately: nothing new in `state.trials`, no new `feats` type, no new `jobs` field. **Optional and left out:** paying the thimble as a find would need a new id in `ROOFS_COLLECTIBLES` (`src/world/roofsplan.js:484`), which the save sanitiser allowlists; that is an allowlist edit the owner approves first. (`roofs-5`, "a tin thimble", already exists at the clock tower (23.5, -15); give the job's prop another look and do not reuse the name.)

## 7. What the child sees and hears

1. **The drop.** She climbs the warehouse and a pigeon swoops past with something that glints and lets it fall on the roof across the gap; it lands with a small sparkle and a clink. She can see the thimble from the tank. A coo from the pigeon, panned across the gap.
2. **The lock.** At the tank's rim the amber glow carries a floating 🏹. If she jumps, her cat stops, pricks her ears, looks across, and the 🏹 flashes once. Nothing is said.
3. **The practice.** The pigeon flaps down ahead of her from roof to roof and waits at each landing, cooing, until she catches up. The three little leaps over the back yards are easy, and each landing gets a soft coo and a little burst.
4. **The trial.** At the far end, the amber marker glows with the 🏹, the pigeon waits on it, and the card asks "Level up Long Leap now?". Hoops show the route, a ring shrinks, washing swings, a cat dozes, pigeons bob. A fall is a soft tumble and "Again?".
5. **The payoff.** The cat crouches at the tank rim and sails over the gap to the lantern roof. She steps on the thimble, the pigeon flutters down, takes it with a happy coo and wheels off. The 🏹 and the glow are gone, and the rim looks like every other.

Guidance's story-card words (on request only): "A pigeon dropped something shiny on a far roof. Can you learn to leap that far?" (the story card, `src/ui/storycard.js`; the builder adds the line in both word sets).

## 8. Decisions for the owner

1. **The job and the Magpie's Stash overlap.** Both start when the trial is ready, share the lantern roof and the offer. Recommended: the job is the *front door* and the story the *sequel*: while `roofs-long-leap` is not done, the story's `storyDue` waits (one read of `jobs.done`, no new key), so the theft happens after she lands. The alternative (both live) puts the thimble and the magpie's nest on one roof on the same walk.
2. **Backtracking.** The lock is at the tank and the trial starts far south; the route walks down to it. If that is too long, the other order (see the thimble from the course's far end) is not possible: the lantern roof cannot be seen from the extensions (about 56 m, past `HEAR_RANGE`).
3. **The thimble as a find** (needs the owner's approval, section 6).

## 9. Cue language (`?cues=1`) and what exists

`src/cues.js` (palette, `cuesOn` at the end) and `src/cuemarks.js` (`twinkle`, `pillar`, `callRings`, `pawTrail`, `burst`). `src/jobs/cuejob.js` reads each step's live state by one rule for every job, so **no recipe carries marks**:

| Step | Marks |
|---|---|
| 1 listen | Twinkle on the thimble (what the step leads to); Call rings from the pigeon; Pillar at the rim only after 45 s or on ask |
| 2 follow | Call rings from the pigeon at each stop; Pillar on the next perch when asked; paw trail on ask |
| 3 reach | Twinkle on the thimble; Call rings from the pigeon at the marker; Pillar on the marker after 45 s or on ask; a burst when she lands |

The lock itself is **not** a cue-language mark: "needs a skill" is the take-off glow plus the skill's badge, the guidance table's own row. In the Rooftops today: the `long-lantern` gap (`roofsplan.js:399`), the lantern roof block (`:196`), `ROOFS_PLACES.lantern` (`:435`), three jobs (`roofs.js`), the course (`longleap-roofs.js`) and the story's spots (`src/placestory/roofs/spots.js`). New: the want, the pigeon's drop effect, the thimble prop, the job.

## 10. What the blind test must check (`docs/jobs-blindtest.md`)

A fresh player, told only the job's goal line, then shown each step's hand-off picture and a description of what can be heard, says what to do next. Grade each as pass, partial or fail. Check:

- **Step 1:** does she say "the shiny thing on the far roof is what the pigeon wants", from the picture of the drop alone? The earlier rounds failed where the goal was out of sight.
- **The lock:** shown the rim with the glow and badge, does she say it needs something she does not have yet, and not "jump here"? Show it once with the badge and once without, to know the badge is what carries it.
- **Step 2:** does she follow the pigeon rather than head straight for the tank? The jobs' follow steps passed in the earlier rounds when the bird waited.
- **Step 3:** does she understand the glowing 🏹 marker is the next place, and that the card's question is a yes? The blind test has so far never covered a card.
- **No words anywhere** except the premise and finish line (`BANNED_STEP_KEYS`, `recipe.js:15`).

Also run `test/jobsroofs.test.js` extended, and `test/trials.courses.test.js` (the course must still pass its own flood).

## 11. Build estimate, by file

| File | Change | Size |
|---|---|---|
| `src/trials/longleap-roofs.js` | add the `want` | S |
| `src/game/trialhook.js` | `'long-leap'` into `WANTED` (start-up code; its pin test `test/trialhook.test.js` follows) | S |
| `src/trials/hookup.js` | `offerOk` read in `walkQuietFacts` | S |
| `src/jobs/places/roofs.js` | the fourth recipe, premise and finish | M |
| `src/jobs/places/roofsdata.js` | the thimble, the guide's path down and west, the marker | M |
| `src/jobs/places/roofsprops.js` and `roofsacts.js` | the thimble prop, the drop effect, the ending | M |
| `src/jobs/jobwords.js`, `src/jobs/jobset.js`, `src/game/walkjobs.js` | words, the row, the `longleap` need | S |
| `features/editions.json` | one line (a new job needs its edition status; `test/editions.test.js`) | S |
| `test/jobsroofs.test.js` and the Rooftops area's `*.contract.test.js` | rows for the new job (no new test file) | M |
| `src/placestory/roofs/rules.js` | optional: wait for the job (section 8) | S |

Total: about **M-L**, one builder in one pass; no new module over 800 lines (`roofs.js` has 183), no migration. Gates as in CLAUDE.md: `npm run lint`, `npm run test:quick`, `npm run typecheck`, `npm run build` then `npm run headroom` (the `trialhook.js` edit is start-up code).

## 12. Which skills could take the same pattern next

Trials for the other movement skills are designed (`docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md`, section 2.1); the *job* is the layer on top, the same five beats (drop, lock, route, trial, payoff):

- **Spring Paws** (Neighborhood): a bird's nest glints on the shed roof one hop too high; birds hop up bins and fences as the practice route; the garden-hop trial with the sprinkler.
- **Tightrope Tail** (Rooftops): a kitten's toy is pegged at the end of a high washing line from the roof terrace (the want exists, `src/trials/wants/roofs.js`); pigeons walk the planks and ridges as practice; the washing-line trial.
- **Sure Claws** (Park): squirrels race up the big tree to a drey with a glint; they climb the benches and the wall as practice; the park-climb trial with scolding squirrels.
- **Sea Legs** (Seaside): a glint on the seal's rock past a channel; gulls hop along the shallow rocks as practice; the rock-hop trial between waves.

(Sea Legs is pinned "a shortcut, never a key" by `test/water.test.js`; the movement-skill spec makes the seal's rock a named exception. Fence Runner and Long Zoomies follow the same pattern but are outside the four asked about.)
