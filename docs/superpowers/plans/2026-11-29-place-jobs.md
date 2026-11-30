# Place Jobs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every walk at the Docks, the Reef and the Woods deals one longer, harder job that the world and the cat guide without any step text, shown as a job box of numbered blanks that fill with picture stamps.

**Architecture:** A pure job core (recipes, validation, picking, a step runner, the help-ladder clock, saved state) under `src/jobs/`, unit-tested headless. A live layer in one lazy `jobs` chunk wires the core to new machinery (positional cue sounds, the cat noticing, watchers, movers, a job sparkle, the glimpse, the finish) and to the walk (job box, extras on the pause card, sniff, co-walk wire, resume). Each pilot place contributes a recipe file with its actors and endings.

**Tech Stack:** JavaScript ES modules, three.js 0.185, WebAudio, Vite 8, Vitest 4. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-29-place-jobs-design.md` (approved by the owner 2026-11-29). Every implementer reads the spec's §3 (anti-goals), §7 (job model), §8 (step kinds and machinery) and the section for their place before starting.

## Global Constraints

- **No step text, ever.** Between a job's start and its finish, job code may not call `hud.toast`, `hud.setHint`, `hud.setObjective`, any guide line/chip, or emit a `'discovery'` with a label. The only job words are the premise (glimpse caption, Ready card, job-box heading) and the finish line. Steps have no text field. (Spec anti-goal 1, owner verbatim: "If we wind up adding a bunch of cue cards / toasts to show what the next step is, we've failed.")
- **Sight always carries a step.** Every `handoff` and `beacon` has a sight part; sound is extra. Muted play must work.
- **Determinism:** `createGoals` keeps exactly three `walkRng` draws. Job picking and watcher rhythms use pure hashes of `roomSeed` / visit counts, never `walkRng`. Any scent trail the job lays passes its own `rand`.
- **No failure loss, no timers, no speed contests.** Failing a step returns the cat to that step's `retry` spot; carried items are kept.
- **Flag:** everything is behind `?jobs=1` (`jobsOn()`), default off, until the owner switches it on. `?jobs=0` must give exactly today's game (Reef errand included).
- **Pilot places:** `JOB_PLACES = ['docks', 'reef', 'woods']`. Reef jobs only when `progression.state.reef.step >= 7` (Marlo's story done). No jobs during the guided first walk, in the den, or in a room where any member lacks the `jobs` capability.
- **Budgets:** start-up gzip grows by at most 1.0 kB (`test/fixtures/startup-kb.json` re-recorded once, in Task 6). New lazy chunk `jobs` ≤ 45 kB gzip (`JOBS_GZIP_CEILING_KB = 45` in `scripts/buildjson.mjs`). Reef and Woods area rows in `test/lifebudget.test.js` / `test/budget.test.js` unchanged. A running job adds at most 2 cat-sized actors and 3 critter-sized actors in view, **0 shadow casters**, ≤ 10 draw calls, ≤ 9,000 triangles at once (Docks ≤ 12,000 including its props).
- **Words:** every player-facing line in `src/jobs/jobwords.js` via `addPhrases(LINES)`, literal ids, ≤ 90 characters, no series word (the build's `scripts/bundlewords.mjs` must stay green). Clan terms in Woods lines come from the word-set API at call time (`rankWord(...)`, `words()`), never as literals.
- **Devices:** keyboard, touch, pad, TV, couch split screen, reduced motion (still glimpse, no bob, still pulse), graphics rungs down to `bare`, muted.
- **Process:** each task names its model. Run at most two builders at a time. Never `pkill` by pattern. Never bare `git stash`. Never touch the live database. The main checkout stays on clean `main`; all work is in `.worktrees/place-jobs` on branch `place-jobs`.
- **Tests:** `npx vitest run <file>` for focused runs; the full suite under `TZ=UTC npx vitest run --testTimeout=180000` before any merge.

## Review Focus

1. **A partner on an older build in a room.** Expect: no job for anyone in that room (capability check), goals exactly as today. Test in Task 11.
2. **Closing the game mid-carry or mid-sneak, then resuming.** Expect: same job, same step; the carried item back at its pickup spot; the ladder clock at 0. Test in Task 12.
3. **Sound muted, reduced motion on.** Expect: every step still has a visible hand-off and beacon; the glimpse is a still frame; nothing bobs. Tests in Tasks 2 and 9.
4. **Leaving mid-job** (Head home, a gate, a border crossing). Expect: the job ends silently, nothing paid, no actor/sparkle/audio node left behind. Test in Task 10.
5. **A touch walk (no Ready card).** Expect: the premise still shows, as the glimpse caption and the job-box heading. Test in Task 9.

---

## Milestones and order

| Milestone | Tasks | Model | Can run beside |
|---|---|---|---|
| M0 Setup | 0 | Haiku | — |
| M1 Job core (pure) | 1–5 | Sonnet (tests by Haiku) | — |
| M2 Walk integration | 6–12 | Sonnet | M3 |
| M3 New machinery | 13–18 | Sonnet | M2 |
| M4 Step kinds live + no-text test | 19 | Sonnet | — |
| M5 Docks jobs | 20 | Sonnet | M6 |
| M6 Reef jobs | 21 | Sonnet | M5 |
| M7 Woods jobs | 22 | Sonnet | — |
| M8 Blind test, log, playtest, budgets, review | 23–26 | Haiku/Sonnet, final review Opus | — |

After each milestone: a Sonnet reviewer checks the milestone's diff against this plan and the spec (anti-goals first). After M8: one Opus whole-branch review. Nothing merges to `main` until the owner has seen M8's pictures and film.

---

### Task 0: Worktree ready [Haiku]

- [ ] **Step 1:** `cd .worktrees/place-jobs && npm ci` — expect exit 0.
- [ ] **Step 2:** `npx vitest run test/goals.test.js test/reeferrand.test.js` — expect all pass (baseline).
- [ ] **Step 3:** `npm run build` — expect success; note the start-up figure printed by `scripts/buildjson.mjs` in the task report.

---

## M1 — Job core (pure; no THREE, no DOM)

### Task 1: Recipe schema and validation [Sonnet]

**Files:**
- Create: `src/jobs/recipe.js`
- Test: `test/jobsrecipe.test.js`

**Interfaces:**
- Produces:
  - `STEP_KINDS = ['listen','reach','sneak','follow','lead','carry','search','repeat','hunt','wade']`
  - `RETRY_KINDS = ['reach','sneak','follow','hunt']` (kinds that can fail and must name `retry`)
  - `SIGHT_RANGE = 30`, `HEAR_RANGE = 45` (metres)
  - `BANNED_STEP_KEYS = ['text','line','hint','label','say','toast','title','words','caption']`
  - `validateJob(job) → string[]` (empty array = valid)

A job: `{ id, place, icon, premise, finish, glimpse: [{x,y,z,lookX,lookY,lookZ}], steps: Step[], ending, needs?: string[] }`.
A step: `{ kind, where: {x,z,y?,r}, handoff: Cue, beacon: Cue, notice: {x,y,z}, state: string, stamp: string, kidSays: string, retry?: {x,z,y?}, ...kindOptions }`.
A Cue: `{ sight: string, at: {x,y?,z}, sound?: string, actor?: {who: string, act: 'look'|'call'|'stand'|'pace'|'walkTo'|'peek'|'flee'|'show', to?: {x,z}} }`.

- [ ] **Step 1: Write the failing tests**

```js
import { validateJob, STEP_KINDS, BANNED_STEP_KEYS } from '../src/jobs/recipe.js';
const step = (o = {}) => ({ kind: 'listen', where: { x: 0, z: 0, r: 2 },
  handoff: { sight: 'puff', at: { x: 0, z: 0 } }, beacon: { sight: 'sparkle', at: { x: 0, z: 0 } },
  notice: { x: 0, y: 0.5, z: 0 }, state: 'arrived', stamp: '🐾', kidSays: 'I hear something!', ...o });
const job = (o = {}) => ({ id: 'docks-test', place: 'docks', icon: 'x', premise: 'p.id', finish: 'f.id',
  glimpse: [{ x: 0, y: 3, z: 0, lookX: 1, lookY: 0, lookZ: 1 }], ending: 'e', steps: [step(), step(), step()], ...o });

it('accepts a well-formed job', () => expect(validateJob(job())).toEqual([]));
it('needs 3 to 5 steps', () => {
  expect(validateJob(job({ steps: [step(), step()] })).length).toBeGreaterThan(0);
  expect(validateJob(job({ steps: Array(6).fill(0).map(() => step()) })).length).toBeGreaterThan(0);
});
it('refuses any text-like key on a step', () => {
  for (const k of BANNED_STEP_KEYS) expect(validateJob(job({ steps: [step({ [k]: 'go here' }), step(), step()] })).join()).toMatch(k);
});
it('needs a sight part on every handoff and beacon', () => {
  expect(validateJob(job({ steps: [step(), step({ handoff: { sound: 'mew', at: { x: 0, z: 0 } } }), step()] })).join()).toMatch(/sight/);
});
it('needs retry on reach, sneak, follow and hunt', () => {
  expect(validateJob(job({ steps: [step({ kind: 'sneak' }), step(), step()] })).join()).toMatch(/retry/);
});
it('needs kidSays and a one-picture stamp', () => {
  expect(validateJob(job({ steps: [step({ kidSays: '' }), step(), step()] })).join()).toMatch(/kidSays/);
  expect(validateJob(job({ steps: [step({ stamp: 'paw' }), step(), step()] })).join()).toMatch(/stamp/);
});
it('checks each handoff is perceivable from where the last step ended', () => {
  const far = step({ handoff: { sight: 'puff', at: { x: 31, z: 0 } } });
  expect(validateJob(job({ steps: [step(), far, step()] })).join()).toMatch(/handoff/);
  const heard = step({ handoff: { sight: 'puff', sound: 'mew', at: { x: 40, z: 0 } } });
  expect(validateJob(job({ steps: [step(), heard, step()] }))).toEqual([]);
});
it('job ids are lower-case place-prefixed and at most 24 chars', () => {
  expect(validateJob(job({ id: 'Docks Test' })).length).toBeGreaterThan(0);
  expect(validateJob(job({ id: 'reef-x' })).join()).toMatch(/place/);
});
```

- [ ] **Step 2:** `npx vitest run test/jobsrecipe.test.js` — expect FAIL (module missing).
- [ ] **Step 3:** Implement `validateJob(job)` in `src/jobs/recipe.js`. Rules: id matches `/^[a-z]+-[a-z0-9-]{1,20}$/` and starts with `${place}-`; 3–5 steps; `kind` in `STEP_KINDS`; `where` has finite x, z, r > 0; `handoff`, `beacon` each have a non-empty `sight` and an `at`; `notice` has finite x,y,z; `state` non-empty; `stamp` is exactly one grapheme (`[...new Intl.Segmenter().segment(s)].length === 1`); `kidSays` non-empty; `retry` present for `RETRY_KINDS`; no own key from `BANNED_STEP_KEYS`; for step i ≥ 1 the distance from `steps[i-1].where` to `steps[i].handoff.at` is ≤ `SIGHT_RANGE`, or ≤ `HEAR_RANGE` when `handoff.sound` is set; `premise`/`finish` are non-empty strings; `glimpse` has 1–3 stops. Return one human-readable problem string per failure, each naming the field.
- [ ] **Step 4:** Re-run — expect PASS.
- [ ] **Step 5:** Commit `place jobs: recipe schema and validation`.

### Task 2: Job picking [Sonnet]

**Files:** Create `src/jobs/pick.js`; Test `test/jobspick.test.js`.

**Interfaces:**
- Produces: `pickJob(recipes, { roomSeed, visits, last, can }) → recipe | null`
  - `recipes`: array of jobs for one place. `can(job) → bool` filters by `job.needs` (e.g. `'grow'` for W1). `last`: the id done on this device's previous walk in the place.

- [ ] **Step 1: Tests**
  - `pick is pure`: same args → same id, 50 trials.
  - `solo never repeats last`: for visits 0..200 with `last` = the previous pick, no two consecutive equal ids when ≥ 2 recipes are allowed.
  - `room ignores last`: `pickJob(r, {roomSeed: 12345, visits: 3, last: 'a'})` equals `pickJob(r, {roomSeed: 12345, visits: 9, last: 'b'})`.
  - `room spreads`: over roomSeeds 1..300 every recipe is picked at least 60 times (3 recipes).
  - `can filters`: with `can = (j) => !j.needs?.includes('grow')`, a `needs:['grow']` job is never returned.
  - `none allowed → null`.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement with the same sin-hash style as `src/world/reeferrand.js` (`hash01`, `keyOf`) and its own salt `JOB_SALT = 0x6a0b5`. Solo: index by `visits`, then if it equals `last`, take the next allowed recipe (wrap). Room: index by `roomSeed` only.
- [ ] **Step 4:** Run — PASS. **Step 5:** Commit.

### Task 3: Step machines (pure) [Sonnet]

**Files:** Create `src/jobs/kinds.js`; Test `test/jobskinds.test.js`.

**Interfaces:**
- Consumes: Step shape from Task 1.
- Produces: `KINDS[kind] = { init(step) → state, tick(state, facts, step) → { state, done: bool, failed: bool } }` for all ten kinds, and `NEAR = 1.6`, `RUN_SPEED = 4.2` (use the player's run threshold if one exists in `src/player.js`; put the real value here and note the source).
- `facts`: `{ dt, cat: {x,y,z,speed,stalking,running,high,water,carrying}, interacted, pounced, seen, mover: {x,z,done,caught,hiding} | null, items: {found: number[]}, repeat: {pressed: number|null} }`

Kind rules (each a test):
- `listen`: done when `dist(cat, where) ≤ where.r`.
- `reach`: done when within `where.r` horizontally and `cat.y ≥ (where.y ?? 0) - 0.3`.
- `wade`: done when within `where.r` and `cat.water !== 'dry'`.
- `sneak`: `failed` when `facts.seen`; done when within `where.r` and not seen.
- `carry`: needs `step.item`; done when `cat.carrying === step.item` and within `where.r` of the target and `interacted` (drop) — or `step.autoDrop: true` makes arrival enough.
- `follow`, `lead`: done when `facts.mover.done`; `follow` fails only if `step.failOnLose` (default false).
- `hunt`: done when `facts.mover.caught`; never fails (a miss just moves the critter).
- `search`: `step.items` (array of {x,z}); state holds found indices; done when all found.
- `repeat`: `step.order` (array of indices); state `{shown:false, at:0}`; a wrong `pressed` resets `at` to 0 and sets `shown:false` (replay); done when `at === order.length`.
- Every kind: `tick` never mutates its input state (returns a new object).

- [ ] Steps 1–5 as usual (tests above, run fail, implement, run pass, commit).

### Task 4: Runner and help-ladder clock [Sonnet]

**Files:** Create `src/jobs/runner.js`, `src/jobs/ladder.js`; Test `test/jobsrunner.test.js`, `test/jobsladder.test.js`.

**Interfaces:**
- Consumes: `KINDS` (Task 3).
- Produces:
  - `createJobRun(recipe, saved = null) → { recipe, index, done, stamps(): (string|null)[], current(): Step|null, tick(facts) → { stepDone?: number, jobDone?: true, failed?: {retry} }, credit(stepIndex): bool, snapshot(): {id, index, state} }`
  - `createLadder({ rung1: 40, rung2: 90 } = {}) → { tick(dt, {progressed, paused, playerMoving}) → 0|1|2, ask() → 3, reset(), rung }`
  - `LADDER = { rung1: 40, rung2: 90, closer: 3 }` (seconds, seconds, metres)

Tests:
- runner advances one step at a time; `stamps()` fills step i's stamp when step i is done, `null` otherwise; `jobDone` exactly once.
- `failed` returns `{retry: step.retry}` and keeps `index`.
- `credit(i)` with `i === index` advances and returns true; any other i returns false (no skipping ahead, no double count).
- `snapshot()` → `createJobRun(recipe, snap)` resumes at the same index and state; a snapshot with an unknown id or an index out of range starts at 0.
- ladder: 39.9 s of no progress → 0; 40 s → 1; 90 s with `playerMoving: true` stays 1; 90 s with `playerMoving: false` → 2; `paused: true` time does not count; `progressed: true` resets to 0; `ask()` returns 3 at any time and `reset()` clears it.
- [ ] Steps 1–5.

### Task 5: Saved state, awards, device log [Sonnet]

**Files:**
- Create: `src/jobs/jobsave.js`, `src/jobs/joblog.js`
- Modify: `src/progression.js` (default state `jobs`, `sanitizeJobs`, wire into the sanitiser near `reef: sanitizeReef(parsed.reef)` at ~line 1372), `src/catmerge.js` (merge rule beside `reef:` at ~line 212; add `jobs: 1` to `BASE_WANTED` at ~line 316), `src/discoveries.js` (`AWARDS.placejob = 60`, `AWARDS.placejobfirst = 20`)
- Test: `test/jobssave.test.js`, `test/joblog.test.js`

**Interfaces:**
- Produces:
  - state shape `jobs: { last: { docks: '', reef: '', woods: '' }, done: { [jobId]: count }, album: { docks: 0, woods: 0 } }`
  - `sanitizeJobs(v) → that shape` (ids filtered by `/^[a-z]+-[a-z0-9-]{1,20}$/`, at most 64 entries, counts clamped 0..999, album 0..4095, unknown places dropped)
  - merge: `last` from local; `done` max per id; `album` bitwise OR
  - `recordJobDone(progression, jobId, place) → { first: bool }` (bumps `done`, sets `last`, sets the lowest unset album bit for docks/woods; Reef uses its existing `state.reef.album`)
  - `createJobLog(storage = localStorage) → { stepEnd({job, step, secs, rung, retries}), jobEnd({job, outcome: 'done'|'left'}), entries(), clear() }` — key `whisker-walk-job-log`, at most 200 entries (oldest dropped), never uploaded.

Tests: sanitiser round-trips a good value and repairs junk (`null`, arrays, `__proto__` keys, 1e9 counts); merge of two saves keeps max/OR/local-last; `recordJobDone` returns `first: true` then `false`; save version unchanged (`SAVE_VERSION` stays 4 unless the existing sanitiser pattern forces a bump — if it does, stop and report); job log caps at 200 and survives a corrupt stored string.
- [ ] Steps 1–5.

**M1 gate:** Sonnet reviewer reads Tasks 1–5 diff against spec §7, §12, §14 items 9–10 and Global Constraints. Haiku runs `npx vitest run test/jobs*.test.js test/joblog.test.js test/reeferrand.test.js test/catmerge*.test.js`.

---

## M2 — Walk integration (Sonnet; runs beside M3)

### Task 6: Flag, lazy chunk, loading [Sonnet]

**Files:**
- Create: `src/jobs/jobflag.js` (start-up), `src/jobs/index.js` (lazy entry)
- Modify: `scripts/buildjson.mjs` (add `JOBS_ENTRY_MODULES = { jobs: ['src/jobs/index.js'] }`, `JOBS_GZIP_CEILING_KB = 45`, following the `COOP_ENTRY_MODULES` pattern), `test/lazybuild.test.js` (jobs chunk is lazy, out of start-up, under its ceiling), `src/game/walk.js` (load the chunk beside the place chunk in `startWalkWhenReady` when `jobsApply(...)` is true), `test/fixtures/startup-kb.json` (re-record with `node scripts/recordstartup.mjs`)

**Interfaces:**
- Produces (start-up, tiny): `jobsOn() → bool` (`?jobs=1` on, `?jobs=0` off, default `false`; a `setJobsForced(v)` for tests), `JOB_PLACES`, `jobsApply({ areaId, isDen, lesson, roomCaps, reefStep, roomSeed }) → bool` implementing the pilot rules in Global Constraints.
- Produces (lazy): `index.js` exports `startJob(ctx) → JobLive | null` (filled by Task 10), `RECIPES_BY_PLACE` (filled by Tasks 20–22).

Tests: `jobsApply` truth table (den false; lesson unfinished false; reef with step 6 false, step 7 true; room with a member lacking the cap false; non-pilot place false; flag off false). Build test: start-up grew ≤ 1.0 kB; `jobs` chunk exists and is lazy.
- [ ] Steps 1–5. Run `npm run build` then `npx vitest run test/lazybuild.test.js`.

### Task 7: Job box in the HUD and extras on the pause card [Sonnet]

**Files:** Modify `src/ui/hud.js` (new `setJobBox(view|null)` beside `setGoals` at ~line 390), `src/style.css` (`.hud-job`, `#hud.job-on #hud-goals {display:none}`, phone/TV/narrow rules), `src/game/walk.js` (`pauseCardHtml` gains `extras` and `premise` params; `pauseCardFor` passes `extras: s.job && !s.job.done ? goalRows(s.goals) : null`, `premise: s.job ? phrase(s.job.recipe.premise) : null`); Test `test/hudjobbox.test.js`, extend `test/pausecard*.test.js` (find with `ls test | grep -i pause`).

**Interfaces:**
- Produces: `hud.setJobBox({ heading: string, stamps: (string|null)[], current: number, finish?: string } | null)`. Renders `<div class="hud-job"><div class="job-head">heading</div><ol>` with one `<li>` per stamp: done → the stamp picture, current → `○` with class `now`, later → `○`; when `finish` is set, the list is replaced by the finish line. All text via `textContent` (no HTML injection). Toggles `#hud.job-on`.

A filled item gets a small CSS pop (none under reduced motion).

Tests: no `<li>` contains any letter (`/[A-Za-z]/` fails) unless `finish` is set; current item has class `now`; `null` removes `job-on` and the goals box shows again; reduced motion adds no animation class; pause card lists the extras under a "Today's extras" heading (phrase id `job.extras`) only when `extras` is non-null; Ready card shows the premise line under the title when `premise` is set.
- [ ] Steps 1–5.

### Task 8: Awarding, finish, and sniff routing [Sonnet]

**Files:** Modify `src/main.js` (E-key sniff at ~line 1119: when `session.job?.active`, call `session.job.ask()` and **no toast**; the touch/pad sniff paths likewise — find them with `grep -n "scent.sniff" src`), `src/game/autosniff.js` (no `'tip'` emit and no trail during an active job step unless `job.ask` was called), `src/hints.js`/`src/game/tips.js` (block hints while `session.job?.active`); Test `test/jobsniff.test.js`.

**Interfaces:**
- Consumes: `JobLive.ask()`, `JobLive.active` (Task 10).
- Produces: finish flow in `src/jobs/finish.js`: `finishJob({ log, progression, hud, recipe, place }) → { paid: number, first: bool }` — the **only** module allowed to show job words mid-walk: `log.awardOnce('placejob', 'place-job', phrase(recipe.finish))`, then `recordJobDone`, then `log.awardOnce('placejobfirst', ...)` when first, then `hud.setJobBox({... finish})` for 6 s, then `hud.setJobBox(null)`.

Tests: sniff during an active job never toasts and calls `ask()` once; outside a job sniff behaves exactly as today (existing tests stay green); `finishJob` pays 60, +20 the first time ever only.
- [ ] Steps 1–5.

### Task 9: Glimpse and premise caption [Sonnet]

**Files:** Create `src/jobs/glimpse.js` (pure path) and `src/jobs/glimpselive.js`; Test `test/jobsglimpse.test.js`.

**Interfaces:**
- Produces: `createGlimpse(stops, { reduced, total = 3.0 }) → { tick(dt) → { pos:{x,y,z}, look:{x,y,z}, done } , skip() }`; reduced → one still frame of the last stop for 2.0 s.
- `createGlimpseLive({ camera, hud, premise, stops, reduced, onDone }) → { update(dt), skip(), active }` — takes the camera the way `src/fightcam.js` does (read it first and follow its pattern), shows the premise as a single caption element (`#hud-job-caption`, textContent, fades with the glimpse), returns the camera to the follow rig. Any input calls `skip()`. Not played on a resumed walk. In couch split screen it plays once, in the shared view.

Tests: path reaches the last stop at `total`; `skip()` makes the next tick `done`; reduced path never moves; caption shown on touch walks (where there is no Ready card).
- [ ] Steps 1–5.

### Task 10: Job live core and walk wiring [Sonnet]

**Files:** Create `src/jobs/live.js`; Modify `src/game/walk.js` (after goals are created at ~line 1884: compute `jobPick` before `areaData.life(...)` at ~line 1922, pass `jobActive: !!jobPick` into the life ctx, create `session.job = startJob(...)` after the area life; dispose in endWalk near ~line 3050), `src/main.js` (call `session.job?.update(dt, t, session.cat.position, camera, session)` right after `session.areaLife.update` at ~line 1499); Test `test/jobslive.test.js`.

**Interfaces:**
- Consumes: Tasks 1–9, and the machinery interfaces of Tasks 13–18 (code against those names; tests use stubs).
- Produces: `startJob(ctx) → JobLive` with `{ active, done, recipe, run, ask(), update(dt,t,catPos,camera,session), credit(ev), snapshot(), dispose() }`. `ctx` = the area-life ctx plus `{ session, hud, camera, recipe, saved, roomSeed, net }`.
- Per frame: build `facts` from the session (cat position/height/speed/stalk/run/water/mouth, interact/pounce events this frame, watcher `seen`, mover state), tick the runner, tick the ladder (`progressed` = step event or best distance improved by `LADDER.closer`), drive hand-offs and beacons (Tasks 13–18), log step ends (Task 5), and on `jobDone` play the place's `ENDINGS[recipe.ending](ctx)` scene (2–4 s; a still pose under reduced motion), then call `finishJob`.

Tests (with stub machinery and a test recipe): a scripted series of facts completes the job; `hud.toast`, `hud.setHint`, `hud.setObjective` spies are **never** called before finish and the toast spy exactly once after; `dispose()` mid-job pays nothing and leaves no scene children, timers or audio handles (Review Focus 4); `ask()` returns rung 3 and calls the stub trail once.
- [ ] Steps 1–5.

### Task 11: Co-walk [Sonnet]

**Files:** Modify `src/game/netevents.js` (new event `'job-step'` → `session.job?.credit(ev)`, sanitised: `job` id string, `step` int 0..4), the room profile capability list (find how found outfits advertise theirs: `grep -rn "caps\|capab" src/game src/net.js | head`; add `jobs: 1`), `src/jobs/live.js` (send `{v:1, id, type:'job-step', job, step}` on each own step completion); Test `test/jobscowalk.test.js`.

Tests: both devices with the same roomSeed pick the same job; a credited step advances the partner once and is idempotent; a malformed event is ignored; a room member without `jobs` capability → `jobsApply` false for everyone (Review Focus 1); in a room, goals are exactly today's (duo goal in slot 0). Movers (follow, lead, flee) key on the nearest cat, local or partner (`session.remoteCats` positions); a watcher spotting one cat sends only that cat back; only one cat can hold the job item.
- [ ] Steps 1–5.

### Task 12: Resume [Sonnet]

**Files:** Modify `src/game/walkresume.js` (`snapshotWalk` adds `job: session.job?.snapshot()`; the reader sanitises it: id string ≤ 24, index 0..4, state a plain object of finite numbers/short strings/arrays ≤ 8), `src/game/walk.js` (pass `resume.job` into `startJob`, no glimpse when resuming); Test extend `test/walkresume.test.js`.

Tests: snapshot → read → startJob resumes at the same step; a carried job item is back at its pickup spot (Review Focus 2); ladder clock 0; junk `job` field → no job state, walk resumes normally.
- [ ] Steps 1–5.

**M2 gate:** Sonnet reviewer; Haiku runs `npx vitest run test/jobs*.test.js test/hud*.test.js test/walkresume.test.js test/lazybuild.test.js` after `npm run build`.

---

## M3 — New machinery (Sonnet; runs beside M2; new files except Task 14)

### Task 13: Positional cue sounds [Sonnet]

**Files:** Create `src/jobs/cuesound.js`; Test `test/jobscuesound.test.js`.

**Interfaces:**
- Produces: `panFor(listener:{x,z}, yaw, at:{x,z}) → -1..1`, `gainFor(dist, near = 3, far = 45) → 0..1`, `CUE_VOICES = ['mew','rattle','gull','bubble','squeak','call','chime']`, `createCueSounds(audio) → { play(voice, at, { loop = false, every = 2.5, volume = 1 }) → { stop(), setLoud(k) } , update(listenerPos, yaw), dispose() }`.
- Built on `audio.getContext()` and `audio.getMaster()` with a `StereoPannerNode` and a `GainNode` per cue; voices synthesized in the style of `src/audio.js` (no files). Muted or no context → every call is a no-op object. `dispose()` disconnects every node.

Tests (with a fake AudioContext): pan is −1 hard left / +1 hard right / 0 ahead; gain 1 inside `near`, 0 beyond `far`, monotone between; a looped cue repeats every `every` s; dispose leaves no connected nodes; muted → no nodes created.
- [ ] Steps 1–5.

### Task 14: The cat notices (head and ears) [Sonnet]

**Files:** Modify `src/cat/headaim.js` (add `aimNotice`), Create `src/cat/earaim.js`, Modify `src/cat/animator.js` (blend ear aim after the ear pose write at ~line 1024) and `src/game/avatar.js` (~line 302: call order `animateCat → aimHead → aimNotice → aimEars`), Test `test/headnotice.test.js`, `test/earaim.test.js`.

**Interfaces:**
- Produces: `aimNotice(cat, target|null, dt, moveSpeed) → weight` — works while `moveSpeed ≤ NOTICE_MAX_SPEED` (= the walk speed, not run; read the real constant from `src/player.js`), yaw limit 1.0 rad, may look down to −0.35 rad, eases in 0.15 s; `aimEars(cat, target|null, weight)` rotates `earL`/`earR` toward the target (skip if the parts are missing, e.g. Hagrid). Session field `session.notice = { at, until, kind: 'perk'|'look' }` read by avatar.js.
- `existing aimHead behaviour unchanged`: its current test file passes untouched.

Tests: head turns toward a target on the left/right within limits; looking down works; at run speed weight → 0; ears rotate for every breed in `PERSONALITIES` that has ears, no throw for Hagrid; `test/headaim.test.js` unchanged and green.
- [ ] Steps 1–5. Then a picture page `verify-notice.html` (copy the pattern of `verify-questtrail.html`) with shots `notice-left`, `notice-up`, `notice-down` via `node scripts/record-page.mjs --url http://localhost:5174/verify-notice.html --out tools/verify/jobs-notice --shots notice-left,notice-up,notice-down`.

### Task 15: Job sparkle [Sonnet]

**Files:** Create `src/jobs/sparkle.js`, `verify-jobsparkle.html`; Test `test/jobssparkle.test.js`.

**Interfaces:** `JOB_SPARKLE_COLOR` (hex), `createSparkle(scene, { reduced }) → { show(id, at), hide(id), pulse(id, k /*0..1*/), update(dt), dispose() }` — one `THREE.Points` pool of ≤ 48 points, four-point twinkle sprite on a `CanvasTexture`, `userData.noMerge = true`, no shadow, normal blending.

Colour: make a picture sheet of three candidates (mint `0x7cf2c8`, warm white `0xfff2c8`, sky cyan `0x8ee6ff`) at the Docks (grey quay), Reef (blue water) and Woods (green floor), beside the violet quest trail `0xa64dff`, the yellow nose trail `0xf2e04e`, the pink orb `0xf25c8a` and a golden mouse. Pick the one that stays distinct in all three; write the reason in a comment. Send the sheet with the task report.

Tests: pool never exceeds 48; `hide` frees points; reduced → no drift; `dispose` removes the object and frees geometry/material/texture.
- [ ] Steps 1–5.

### Task 16: Watchers (sneak) [Sonnet]

**Files:** Create `src/jobs/watcher.js` (pure), `src/jobs/watcherlive.js`; Test `test/jobswatcher.test.js`.

**Interfaces:**
- `createWatcher({ at, yaws, hold = [3, 5], tell = 0.8, depth = 7, half = 0.7 /*rad*/, stalkShare = 0.6, hides = [] , seed }) → { tick(dt) → { yaw, telling }, sees(cat:{x,z,high,stalking}) → bool, reset() }` — rhythm is deterministic from `seed` (no Math.random); `telling` is true for the last `tell` seconds before each turn; a cat is unseen when `high`, inside any hide circle, or when a hide circle blocks the line from the watcher.
- `createWatcherLive({ scene, watcher, actor, reduced }) → { update(dt, catPos), cone, dispose() }` — drives the actor's head yaw and the chin-lift tell; draws a flat fan on the ground (opacity 0.18 when the cat is within 8 m and not hidden, else 0); `spotted()` plays the actor's reaction (stamp + shoo / bark / squawk via cue sound).

Tests: same seed → same rhythm; `telling` precedes every turn by 0.8 s; inside the cone and in view → seen; stalking shrinks depth to 4.2; high → unseen; behind a hide → unseen; outside the cone → unseen.
- [ ] Steps 1–5.

### Task 17: Movers and actors [Sonnet]

**Files:** Create `src/jobs/movers.js` (pure), `src/jobs/actors.js`; Test `test/jobsmovers.test.js`, `test/jobsactors.test.js`.

**Interfaces:**
- `followMover({ path:[{x,z}], wake = 4.5, lag = 9, speed = 1.6, hides = [] }) → { step(state, cat, dt) → state }` with `state = { x, z, i, mode: 'go'|'wait'|'hide', hideLeft, done }`: moves along `path` only while the cat is within `wake` (or `lag` once started); cat `running` within `wake` → `hide` for 3 s at the nearest hide; done at the path end.
- `leadMover({ start, home, near = 2.5, far = 6, call = 10, speed = 1.8 })`: follows the cat between `near` and `far` while the cat isn't running; stops when it runs; `mode: 'call'` beyond `call`; done within 1.5 m of `home` with the cat within `far`.
- `fleeMover({ spots:[{x,z}], spook = 3 })`: bolts to the next spot when a non-stalking cat comes within `spook`; `caught` when the cat pounces within 1.2 m, or stalks to within 0.8 m and interacts.
- Actors: `createCatActor(ctx, { breed, coat, scale, at, yaw, name })`, `createPersonActor(ctx, { kind, at, yaw })` (uses `ctx.people`), `createCritterActor(ctx, { type, at })` (reuse the critter model builders behind `createCritters` in `src/critters.js`; read it first). Each returns `{ group, lookAt(p), walkTo(p, speed), sit(), call(), act(name), update(dt), dispose() }`, no shadow casting, `userData.noMerge`.

Tests: all mover rules above; actors dispose cleanly; triangle count of a cat actor recorded in the report.
- [ ] Steps 1–5.

### Task 18: Help ladder live, auto-trot, and opt-in trail [Sonnet]

**Files:** Create `src/jobs/ladderlive.js`; Modify the movement code that reads input (find with `grep -n "stalking\|speedFactor" src/game/avatar.js src/player.js`) to honour `session.autoTrot = { to:{x,z}, left }`; Test `test/jobsladderlive.test.js`.

**Interfaces:** `createLadderLive({ session, sparkle, cues, scent }) → { apply(rung, step), clear() }`.
- rung 1: `session.notice = { at: step.notice, until: now + 1.5, kind: 'perk' }`, sparkle `pulse(…,1)`, cue `setLoud(1.6)` if the beacon has a sound.
- rung 2 (only if no input): `session.autoTrot = { to: step.where, left: 3.5 }`; at the end the cat sits facing the camera with one tail flick; any input clears `autoTrot` at once.
- rung 3: `scent.trailTo(catPos, step.where, { color: JOB_SPARKLE_COLOR, rand: <own mulberry32 off the job hash> })`; never touches `walkRng`.

Tests: auto-trot moves ≤ 3.5 m and stops on any input; rung 3 passes a `rand`; nothing in this module calls the HUD.
- [ ] Steps 1–5.

**M3 gate:** Sonnet reviewer; Haiku runs the M3 tests plus `test/headaim.test.js test/catgolden*.test.js`; picture sheets for Tasks 14–15 sent to the owner.

---

## M4 — Step kinds live and the no-text test

### Task 19: Wire every kind to the machinery [Sonnet]

**Files:** Create `src/jobs/kindslive.js`; Modify `src/jobs/live.js`; Create `src/jobs/testrecipes.js` (one test job per kind, place `'test'`, not shipped: excluded from `RECIPES_BY_PLACE`); Test `test/jobskindslive.test.js`, `test/jobsnotext.test.js`.

**Interfaces:** `KINDS_LIVE[kind] = { enter(ctx, step) → handle, update(handle, dt, catPos) → partialFacts, exit(handle) }`. On `enter`: run the step's `handoff` once (sight via sparkle/actor act, sound via cues, `session.notice` perk toward `step.notice`); then hold the `beacon` until `exit`. `carry` uses `carryables.addHidden({id, kind, x, z})` with `job: true`; `search` reveals each item only within 5 m (rustle cue + glint); `repeat` plays the order with the actors/sparkle, then reads touches (interact within 1.8 m of each index point).

Tests:
- each kind's test recipe completes with scripted facts;
- **`jobsnotext.test.js`**: (a) static — no file under `src/jobs/` except `finish.js` and `glimpselive.js` contains `hud.toast`, `setHint`, `setObjective`, `guide(` or `'discovery'`; (b) runtime — every real recipe in `RECIPES_BY_PLACE` (added later; the test iterates whatever is there) runs to completion with scripted facts and the HUD spies see no call before finish except `setJobBox`;
- muted (`audio.getContext()` null) still completes every test recipe (Review Focus 3).
- [ ] Steps 1–5.

**M4 gate:** Sonnet reviewer focused on the anti-goals; Haiku runs `npx vitest run test/jobs*.test.js`.

---

## M5–M7 — The pilot jobs

Each place task follows the same steps. The recipes, coordinates and actors are in the spec §10 (and §14 for decisions). Exact spots, radii and rhythms are the builder's to tune; every recipe must pass `validateJob` and the no-text test.

Per place:
- [ ] **Step 1:** Write `test/jobs<place>.test.js`: every recipe passes `validateJob`; every `where`/`retry` point is inside the place bounds and reachable on foot from the spawn (reuse the place's own reachability helpers: see `test/docks.test.js`, `test/woodssouth.test.js`, `test/reeferrand.test.js` for the existing checks); premise/finish phrase ids exist and are ≤ 90 chars with no series word; the place's job actors/props stay inside the budgets in Global Constraints; the place's area budget rows are unchanged.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Create `src/jobs/places/<place>.js` exporting `RECIPES`, `buildActors(ctx)`, `ENDINGS`; add lines to `src/jobs/jobwords.js`; register in `RECIPES_BY_PLACE`.
- [ ] **Step 4:** Run the place test, `test/jobsnotext.test.js`, the place's existing tests, and `npm run build` — PASS, sizes inside ceilings.
- [ ] **Step 5:** Picture page shots of every hand-off (`hand-<job>-<step>`) via `record-page.mjs`, plus one short film per job (`--tour <job>`), to `tools/verify/jobs-<place>/`.
- [ ] **Step 6:** Commit.

### Task 20: Docks — D1 Old Salty's sardine, D2 The rat with the key, D3 The kitten on the roof [Sonnet]
- New props allowed (sardine crate, key, barge cabin door with a tiny interior); fishmonger = people-kit actor with the watcher; Old Salty = cat actor (big scruffy tom, nicked ear), on the crane cab only on D1 walks; the D2 surprise is a box to sit in plus 10 extra 🐾 (builder may propose better, in the report).
- Do not touch `src/legendary.js`; Lord Lantern keeps his odds.

### Task 21: Reef — R1 Sela's lost hatchling, R2 The divers' camera, R3 The dark lanterns [Sonnet]
- Modify the Reef's story life where the errand is created (find with `grep -n "createErrandLive" src/world/*.js`): create it only when `!ctx.jobActive`. With `?jobs=0` the Reef is exactly today's (`test/reeferrand.test.js` green).
- No new static geometry. The hatchling = Sela's model scaled 0.35; the octopus, the glowing school (recolour the errand's school mover), the divers and the parade (`world/reefparade.js` `paradeAt(k)`, shortened to 8 s) are reused. The R2 sea-glass is a job carryable at one sea-glass spot; the collectible stays collectible. The R2 photo goes into the album the way photo mode saves one (`src/game/photo.js`).
- Album: R jobs set the Reef's existing `state.reef.album` bit as the errand did.
- The Reef's written guide (`src/world/reefguide.js` `rest` case) must show nothing about an errand on a job walk (there is no errand); test it.

### Task 22: Woods — W1 The lost kitten, W2 Border trouble, W3 Hungry elders [Sonnet]
- W1 has `needs: ['grow']`; `can()` checks `growOn()` from `src/grow.js`.
- No new static geometry. Mother/kitten = cat actors (kitten at the Ribbonkit kitten scale); elders = the camp's existing elder slots (look up `src/clancast.js`; drive them, don't duplicate); the Moor cat = a cat actor in the Moor clan's coat; the W2 rival scent uses the rival clan's existing colour; border-post marking uses the existing mark interaction if one fits (`src/marks.js`), else a reach + interact.
- Words: all clan terms through the word-set API at call time; run the build and check `scripts/bundlewords.mjs` passes. Family-only flavour lines are out of scope (the owner seals those separately).

**M5–M7 gate (per place):** Sonnet reviewer reads the place's recipes against spec §10 with the anti-goals; Haiku runs the tests; pictures sent to the owner.

---

## M8 — Blind test, playtest, budgets, final review

### Task 23: Agent blind test [Haiku runs, Sonnet fixes]
- [ ] **Step 1:** For each pilot job, each step: the hand-off picture from M5–M7 plus one plain sentence describing any sound (from the step's `handoff.sound`, e.g. "a kitten's mew from the upper left"). Never show the recipe, kidSays, or the job's other steps.
- [ ] **Step 2:** Dispatch one fresh Haiku agent per job (model `haiku`) with only: "You are a cat in a game. Here is what you see and hear. The job is: <premise>. What would you do next, and where?" and that step's picture + sentence, one step at a time.
- [ ] **Step 3:** Record each answer in `docs/jobs-blindtest.md` (job, step, answer, pass/fail against `kidSays` and `where`).
- [ ] **Step 4:** For each fail, a Sonnet fix: stronger hand-off, clearer beacon, better actor act — **never text**. Re-shoot and re-ask until every step passes or two rounds fail; report any step that fails twice to the Opus reviewer.
- [ ] **Step 5:** Commit.

### Task 24: Device log view and playtest section [Haiku]
- [ ] Show the job log (Task 5) in Game settings' "What gets used" area (find it with `grep -rn "What gets used" src`): one row per job: times finished, median seconds per step, highest rung reached per step. Test: renders from a stored log; empty log shows nothing.
- [ ] Append a "Place jobs" section to `docs/PLAYTEST-SCRIPT.md`: each child plays one job per pilot place with `?jobs=1`; note every pause over ~20 s, what they said, and the help rung reached (from the log).
- [ ] Commit.

### Task 25: Full suite, budgets, sizes [Haiku]
- [ ] `npm run build` — start-up within +1.0 kB of Task 0's figure; `jobs` chunk ≤ 45 kB; all area chunks under ceilings.
- [ ] `npm run test:pins` — green, Reef and Woods rows unchanged.
- [ ] `TZ=UTC npx vitest run --testTimeout=180000` — green (known load flakes listed in `docs/flaky-tests.md` pass alone).
- [ ] Report the numbers.

### Task 26: Final review [Opus]
- [ ] Whole-branch review against the spec: anti-goals 1–7 first, then §6–§12, the Review Focus list, determinism, budgets, word sets, devices.
- [ ] Send the owner: the job-box picture, hand-off contact sheets per place, one film per job, the blind-test table, and the open items (album viewing UI for Docks/Woods postcards is recorded in the save but not shown yet; Old Salty is a placeholder name).
- [ ] Wait for the owner's go before merging to `main` (behind `?jobs=1`), and for his word before switching the flag on by default.
