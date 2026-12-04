# Skill trials (Long Leap pilot) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Long Leap is earned by practice and then a hazard trial, which can be run on the Rooftops or at Lighthouse Point. Earning it opens the lantern roof and Gull Rock, each with a reward.

**Architecture:**
- **The rule and the save:** a pure rule change in `src/skills.js` (a trial skill is earned only through `state.skills`), plus a one-time grandfathering migration in `src/progression.js`.
- **Start-up hook:** a tiny check, `src/game/trialhook.js`, decides when to offer.
- **Lazy trial chunk:** everything else is one lazy chunk under `src/trials/`: the pure attempt machine, the course data, the live runner (pop-up, hoops, clock, fail card), the hazards and props for each place, and the tumble. It loads only when a trial is offered or its start marker is near.

**Tech Stack:** three.js, plain JavaScript checked by TypeScript (`checkJs`), Vite, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-skill-trials-design.md` (approved by the owner, 2026-12-03). Read it first; this plan argues from it.

## Global Constraints

- No new inputs. Accept, retry and stop use the existing interact/confirm buttons on touch, keyboard and controller.
- Hazards, falls and the trial runner exist **only while a trial runs**. Ordinary walks are byte-for-byte the same behaviour.
- Trials and offers run on **solo walks only**: never in an online room (`roomSeed !== undefined`) or in couch co-op.
- Long Leap's practice need stays **15** (`feats.leap`).
- Failure means the cat's feet touch the ground below the course, or the clock runs out. Failing costs nothing.
- All player-facing words go through `phrase()` / `addPhrases` (`src/clanphrases.js`), in both word sets. HTML goes through `escapeHtml`; no inline handlers (`docs/csp.md`).
- **Line-neutral in baselined files.** `src/game/walk.js` (2884), `src/progression.js` (3366) and `src/main.js` (1636) are at their `scripts/filesize-baseline.json` length. Any lines added there must be offset by lifting an existing block into a new module (`docs/file-splitting.md`). No new file over 800 lines, and no function over 300 lines.
- Start-up size must not grow beyond noise (`npm run headroom`). The trial chunk is a lazy entry with its own ceiling.
- Saved-game change: only `state.trialRule`. **The owner approves it before merge** (`CLAUDE.md`).
- Annotate on one line (`/** @type {X} */`) in files read by source-reading tests (`readSource`).
- Never weaken a test. Tests that asserted the old union rule for Long Leap are updated to assert the new rule, and the commit says so.

## Review Focus

1. **An offer at a bad moment:** mid-hop, on a crossing, over the story card, the pause card, a fight or a job box. Expected: it waits for the next quiet moment on the ground or a roof. *Test in Task 5.*
2. **Leaving mid-trial** by the pause card's "Head home", changing place, a crossing to another area, or the walk ending. Expected: hoops, props, hazards and the clock are all disposed, and the offer stays ready. *Test in Task 6.*
3. **An old-client save syncing in** with Long Leap held only by the predicate and no `trialRule`. Expected: the skill is granted, never taken away. *Test in Task 2.*
4. **Reduced motion on.** Expected: every hazard still shows its tell and still triggers; motions are shortened, not removed. *Test in Task 7.*
5. **A controller-only player.** Expected: she can accept, retry and stop with the pad's A and B buttons alone. *Test in Task 6.*

---

## File structure

| File | Responsibility |
|---|---|
| `src/skills.js` (modify) | `trial: true` on `long-leap`; `hasSkill` trial rule; `trialReady`; `grandfatheredTrialSkills`; `TRIAL_SKILL_IDS` |
| `src/progression.js` (modify, line-neutral) | `trialRule` in `defaultState`, sanitiser, one-time migration in `adopt` |
| `src/catmerge.js` (modify) | `trialRule` merge rule (max) |
| `src/game/trialhook.js` (new, start-up) | `trialOfferDue(...)`, `COURSE_AREAS`, lazy import of the chunk |
| `src/game/walk.js` (modify, line-neutral) | two calls into `trialhook.js` and an `onTrialPass` route through the existing celebration |
| `src/trials/core.js` (new, pure) | attempt state machine and hazard rhythm |
| `src/trials/courses.js`, `longleap-roofs.js`, `longleap-lighthouse.js` (new, data) | courses |
| `src/trials/index.js` (new, lazy entry) | `createTrialRunner(...)`: offer pop-up, start marker, hoops, clock ring, fail card, reset, pass |
| `src/trials/hazards.js` (new) | turns a course's hazard list into live hazards with `phaseAt(t)` and `hits(cat, hop)` |
| `src/trials/roofsprops.js`, `lighthouseprops.js` (new) | trial-only props and the existing life they borrow |
| `src/trials/tumble.js` (new) | the scripted soft fall to the ground below |
| `src/trials/words.js` (new) | the chunk's phrases, both sets |
| `src/trials/keys.js` (new) | the 🏹 badges on locked gaps, and the want moments (pigeon drop, gull's nest) |
| `scripts/buildjson.mjs` (modify) | `TRIAL_ENTRY_MODULES`, `TRIAL_GZIP_CEILING_KB = 25` |
| tests | `test/skills.trials.test.js`, `test/trials.core.test.js`, `test/trials.courses.test.js`, `test/trialhook.test.js`, `test/trials.runner.test.js`, `test/trials.hazards.test.js`, `test/trials.keys.test.js`, plus updates to `test/catmerge.test.js`, `test/traversal.test.js`, `test/buildsize.test.js` |

---

### Task 1: The trial-skill rule

**Files:**
- Modify: `src/skills.js` (the `long-leap` entry; `hasSkill`; new exports after `skillProgress`)
- Test: `test/skills.trials.test.js` (new); update `test/traversal.test.js` where it relies on the predicate granting Long Leap

**Interfaces:**
- Produces:
  - `TRIAL_SKILL_IDS: readonly string[]` (`['long-leap']`)
  - `isTrialSkill(id: string): boolean`
  - `trialReady(state: unknown, id: string): boolean`: true when the id is a trial skill, its counter is met, and it is not in `state.skills`
  - `grandfatheredTrialSkills(state: unknown): string[]`: trial-skill ids whose counter is met and which are not in `state.skills`, in catalogue order
  - `hasSkill`: unchanged signature, new rule for trial skills

- [ ] **Step 1: Write the failing tests**

```js
import { hasSkill, trialReady, grandfatheredTrialSkills, isTrialSkill, unlockedSkills, TRIAL_SKILL_IDS } from '../src/skills.js';
describe('trial skills', () => {
  it('Long Leap is the only trial skill', () => { expect(TRIAL_SKILL_IDS).toEqual(['long-leap']); expect(isTrialSkill('spring-paws')).toBe(false); });
  it('a full counter makes the trial ready, not the skill held', () => {
    const s = { feats: { leap: 15 }, skills: [] };
    expect(hasSkill(s, 'long-leap')).toBe(false);
    expect(trialReady(s, 'long-leap')).toBe(true);
    expect(unlockedSkills(s)).not.toContain('long-leap');
  });
  it('14 leaps: neither ready nor held', () => { const s = { feats: { leap: 14 }, skills: [] }; expect(trialReady(s, 'long-leap')).toBe(false); });
  it('in state.skills: held, and no longer ready', () => { const s = { feats: { leap: 15 }, skills: ['long-leap'] }; expect(hasSkill(s, 'long-leap')).toBe(true); expect(trialReady(s, 'long-leap')).toBe(false); });
  it('non-trial skills keep the union rule', () => { expect(hasSkill({ feats: { perch: 10 }, skills: [] }, 'spring-paws')).toBe(true); });
  it('grandfathered lists only met, unheld trial skills', () => {
    expect(grandfatheredTrialSkills({ feats: { leap: 20 }, skills: [] })).toEqual(['long-leap']);
    expect(grandfatheredTrialSkills({ feats: { leap: 20 }, skills: ['long-leap'] })).toEqual([]);
    expect(grandfatheredTrialSkills('junk')).toEqual([]);
  });
});
```

- [ ] **Step 2: Run** `npx vitest run test/skills.trials.test.js`. Expected: FAIL (exports missing).
- [ ] **Step 3: Implement.** Add `trial: true` to the `long-leap` entry. In `hasSkill`, after the persisted check, `if (skill.trial) return false;` before the predicate. Add the four exports, keeping the module's zero-import rule and the hostile-state coercion style.
- [ ] **Step 4: Run** `npx vitest run test/skills.trials.test.js test/traversal.test.js test/skills*.test.js test/hometabs*.test.js`. Fix any test that asserted "15 leaps ⇒ Long Leap" so it asserts the new rule (ready, not held). Expected: PASS.
- [ ] **Step 5: Commit** `feat(skills): Long Leap becomes a trial skill (ready by counter, held by state.skills)`. The message names every test updated to the new rule.

### Task 2: Grandfathering and `trialRule`

**Files:**
- Modify: `src/progression.js` (`defaultState`: `trialRule: 1`; the sanitiser: `trialRule: parsed.trialRule === 1 ? 1 : 0`; `adopt`: the migration), line-neutral
- Modify: `src/catmerge.js` (`MERGE_RULES.trialRule: (r) => Math.max(num(r.L.trialRule), num(r.C.trialRule))`)
- Test: `test/skills.trials.test.js` (add), `test/catmerge.test.js` (add a case)

**Interfaces:**
- Consumes: `grandfatheredTrialSkills` (Task 1); the existing `recordSkillUnlocks(ids)`.
- Produces: `state.trialRule` (`0 | 1`). After any load, `state.trialRule === 1`.

- [ ] **Step 1: Write the failing tests**

```js
it('an old save with 15 leaps keeps Long Leap on first load, once', () => {
  const p = createProgression(memStorage({ ...oldSave, feats: { leap: 15 }, skills: [] })); // oldSave: no trialRule
  expect(p.state.skills).toContain('long-leap');
  expect(p.state.trialRule).toBe(1);
});
it('a fresh save is already migrated: filling the bar later only makes the trial ready', () => {
  const p = createProgression(memStorage(null));
  expect(p.state.trialRule).toBe(1);
  for (let i = 0; i < 15; i++) p.recordFeat('leap');
  expect(p.state.skills).not.toContain('long-leap');
});
it('sanitiser keeps only the number 1', () => { /* 'x', 2, -1, null -> 0 */ });
// catmerge: an old-client cloud save (trialRule absent) merged with a migrated local keeps 1 and keeps long-leap
```

Use the progression test helpers the existing `test/progression*.test.js` files use for storage and old saves.

- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.** In `adopt(loaded)`:

```js
if (state.trialRule !== 1) { recordSkillUnlocks-equivalent(grandfatheredTrialSkills(state)); state.trialRule = 1; save(); }
```

Call the same code path that `recordSkillUnlocks` uses (it is a method on the returned object, so lift its body into a module-level helper both call). Make room in `progression.js` by lifting one block into a new module, for example the long `recordSkillUnlocks` comment and body into `src/progression/skillwrites.js`. Net change ≤ 0 lines.
- [ ] **Step 4: Run** `npx vitest run test/skills.trials.test.js test/catmerge.test.js test/progression*.test.js` and `npm run filesize`. Expected: PASS; filesize OK.
- [ ] **Step 5: Commit** `feat(save): trialRule marker; grandfather trial skills once on load (SAVE CHANGE: owner approval before merge)`.

### Task 3: The pure attempt machine and hazard rhythm

**Files:**
- Create: `src/trials/core.js`
- Test: `test/trials.core.test.js`

**Interfaces:**
- Produces:
  - `createAttempt(course: Course): Attempt`, where `Attempt.step(dt: number, input: { pos: {x,y,z}, grounded: boolean, belowCourse: boolean, hazardHit: string | null }): AttemptStatus`
  - `AttemptStatus = { status: 'running' | 'failed' | 'passed', reason: 'ground' | 'time' | 'hazard' | null, hazard: string | null, nextHoop: number, timeLeft: number, total: number }`
  - `hazardPhase(h: { period: number, tell: number, active: number, offset: number }, t: number): 'idle' | 'tell' | 'active'`: a pure function of time, with no randomness
  - `hoopPassed(hoop: {x,y,z,r}, pos: {x,y,z}): boolean`: a 3D sphere test
  - JSDoc types `Course`, `Hoop`, `HazardSpec` in `src/types/trials.d.ts`, or one-line typedefs.

- [ ] **Step 1: Write the failing tests.** They assert that:
  - hoops must be passed in order (passing hoop 2 first does nothing);
  - `belowCourse: true` → `failed` with reason `'ground'`;
  - the clock reaching 0 → `failed` with reason `'time'`;
  - `hazardHit: 'washing'` → `failed` with reason `'hazard'` and hazard `'washing'`;
  - the last hoop in time → `passed`, and further steps stay `passed`;
  - `hazardPhase({ period: 6, tell: 1, active: 1.5, offset: 0 }, …)` is `'idle'` at t=0.5, `'tell'` at 4.0, `'active'` at 5.2 and `'idle'` at 6.6 (the cycle is idle, then tell, then active, ending at the period);
  - the same t always gives the same phase.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** to the signatures. **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(trials): pure attempt machine and hazard rhythm`.

### Task 4: The two Long Leap courses (data, provably doable)

**Files:**
- Create: `src/trials/courses.js` (`COURSES: readonly Course[]`, `coursesFor(areaId): Course[]`, `COURSE_AREAS_FOR(skillId): string[]`), `src/trials/longleap-roofs.js`, `src/trials/longleap-lighthouse.js`
- Test: `test/trials.courses.test.js`

**Interfaces:**
- Produces: `Course = { id, skill: 'long-leap', area: 'roofs' | 'lighthouse', start: {x,y,z}, hoops: Hoop[], seconds: number, hazards: HazardSpec[], finale: { gap: string }, key: { gaps: string[], spot: {x,y,z} } }`.
  - **Amendment (owner, 2026-12-03): the trial is the story's way through.** The last hoop sits at the take-off of the course's long gap. `finale.gap` is that gap: `'long-gull-out'` at the Lighthouse, and `'long-lantern'` on the Rooftops. On a pass, the runner (Task 6) grants the skill and then makes the cat take that Long Leap at once, as the climax. The story that frames each course comes in a redesigned Task 8 (Pebble on Gull Rock at the Lighthouse; the magpie's stash on the Rooftops), designed separately. **Hold Task 8 until that design lands.**
  - `HazardSpec = { kind: 'washing' | 'sleeper' | 'flock' | 'wave' | 'wind' | 'gulls', id, at: {x,y,z}, radius: number, rhythm: { period, tell, active, offset }, gap?: string, crossing?: string }`.

Course content (from the spec):
- **Rooftops:** its start on a roof along the `return-k-*` gaps (z ≈ 18). Five to seven hoops, using only base leaps, crossings and climbs. Hazards:
  - one `washing` over a `return-k-*` gap, with that `gap` id;
  - one `sleeper` on a sill beside the route;
  - one `flock` on a landing.
- **Lighthouse:** up the stair, round the railing walk (the Tightrope crossing, with `wind` on that `crossing`), down a drop, then the `leap-pinnacle-out`/`-back` gaps with a `wave` over the Pinnacle. `gulls` on the Pinnacle's landing.
- `seconds` starts at about twice a careful adult's route time. Record the estimate in a comment.

- [ ] **Step 1: Write the failing tests.** For each course they assert that:
  - every hoop lies on a move that `floodTraversal` reaches from `start` with `BASE_ABILITIES` (the helper `test/roofs.test.js` and the Lighthouse suites use);
  - no hoop needs a gap with `requires`;
  - every hazard's `gap` or `crossing` id exists in that area's traversal data;
  - `seconds` is between 30 and 180;
  - `coursesFor('roofs')` has length 1, and `COURSE_AREAS_FOR('long-leap')` is `['roofs', 'lighthouse']`.
- [ ] **Steps 2–4:** run → FAIL, write the data, run → PASS.
- [ ] **Step 5: Commit** `feat(trials): Long Leap courses for the Rooftops and Lighthouse Point`.

### Task 5: Start-up hook and when to offer

**Files:**
- Create: `src/game/trialhook.js`
- Modify: `src/game/walk.js` (line-neutral: one call at walk start beside the story-card block near line 2008; one inside `celebrateNewSkills`'s tally path via `traversalTally`'s callback), `scripts/buildjson.mjs`, `test/buildsize.test.js`
- Test: `test/trialhook.test.js`

**Interfaces:**
- Consumes: `trialReady`, `hasSkill` (Task 1); `COURSE_AREAS_FOR` (only as a tiny constant copy, `COURSE_AREAS = { 'long-leap': ['roofs', 'lighthouse'] }`, so start-up doesn't import the chunk). A test asserts the copy matches `courses.js`.
- Produces:
  - `trialOfferDue(state, areaId: string, ctx: { solo: boolean }): string | null`: the skill id to offer, or null;
  - `wantsTrialChunk(state, areaId, ctx): boolean`: offer due, **or** the skill is held and this area has a course (so the replay marker can show);
  - `loadTrials(): Promise<typeof import('../trials/index.js')>`.
- Build: `TRIAL_ENTRY_MODULES = { trials: ['src/trials/index.js'] }`, `TRIAL_GZIP_CEILING_KB = 25`, checked by `lazyProblems` like `FRESH_ENTRY_MODULES`.

- [ ] **Step 1: Write the failing tests.** They assert that:
  - `trialOfferDue` returns `'long-leap'` on the Rooftops with 15 leaps and solo; null at the park; null when `solo: false`; null once held;
  - `wantsTrialChunk` is true for the held skill on the Rooftops (replay) and false at the park;
  - `COURSE_AREAS` equals the chunk's `COURSE_AREAS_FOR`;
  - `test/buildsize.test.js` gets a case that `src/trials/index.js` imported from start-up is a lazy problem.
- [ ] **Steps 2–4:** run → FAIL, implement, run → PASS. In `walk.js`, gate the lazy import on `wantsTrialChunk(progression.state, areaId, { solo: roomSeed === undefined && !coopOn })`, following the story card's `sessionStore.isCurrent(mine)` pattern. Make room by lifting the story-card import block into `trialhook.js`'s sibling helper, or another block, so the net is ≤ 0.
- [ ] **Step 5:** `npm run filesize && npm run build && npm run headroom`. Expected: OK; start-up unchanged beyond noise.
- [ ] **Step 6: Commit** `feat(trials): start-up offer check and lazy trial chunk`.

### Task 6: The live runner (offer, marker, hoops, clock, fail card, pass)

**Files:**
- Create: `src/trials/index.js`, `src/trials/words.js`
- Modify: `src/game/walk.js` (line-neutral: pass `onPass(id)` that calls `progression.recordSkillUnlocks([id])`, then the existing celebration display for each added id, which is the body of `celebrateNewSkills` after its first line)
- Test: `test/trials.runner.test.js` (headless with stand-ins, like `test/race*.test.js`)

**Interfaces:**
- Consumes: `createAttempt`, `hazardPhase` (Task 3); `coursesFor` (Task 4); `createHazards` (Task 7); `createTumble` (Task 7).
- Produces: `createTrialRunner({ scene, hud, cat, traversal, areaId, state, ground, reducedMotion, input, onPass, offerDue, now }): { update(dt), busy: boolean, dispose() }`.
  - `offerDue` is the skill id or null.
  - `busy` is true while an attempt runs, so the walk can pause goals, prompts and the help ladder.

Behaviour (from spec §3.3–3.5, §6.3):
- **The pop-up** "🏹 Level up Long Leap now?" with Yes!/Not now. It shows only when `traversal.busy === false`, the cat is grounded, and no card is open (`hud.cardOpen?.()`). Otherwise it waits.
- **The start marker** is always shown in a course area while ready, and dimmer when held (replay). Walking within 1.2 m of it re-offers.
- **The hoops** reuse `src/race.js`'s hoop look (import its geometry helpers; don't fork them).
- **The clock** is a shrinking ring in the HUD, not digits.
- **On fail:** `createTumble` plays, then the card "Whoops! Try again?" with Again (default focus) and Stop. Again resets to `start`.
- **On pass:** `onPass('long-leap')`, then the cat takes the course's `finale.gap` Long Leap at once (a normal traversal hop, allowed now the skill is held), then the replay marker. A replay pass plays a small cheer and calls nothing.
- **Pause, "Head home", leaving the area or `dispose()`** remove everything.

- [ ] **Step 1: Write the failing tests.** Each of these is a test:
  - the offer waits while `traversal.busy`, and shows after landing;
  - the offer waits while a card is open;
  - Not now → no offer on the next frames, but re-offered when the cat enters the marker radius;
  - Yes → hoops and ring exist, and `busy` is true;
  - fail by ground → card shown, and Again resets the position to `start`;
  - pass → `onPass` called once with `'long-leap'`, then the finale hop on `finale.gap` starts;
  - a replay pass → `onPass` not called;
  - `dispose()` mid-attempt removes every object the runner added to `scene` and `hud` (count before and after);
  - input: the confirm button selects Yes and Again, the back button selects Not now and Stop (the pad A/B mapping in the existing `input` stand-in).
- [ ] **Steps 2–4:** run → FAIL, implement, run → PASS.
- [ ] **Step 5:** `npm run lint && npx vitest run test/htmlsink.scan.test.js`. Expected: PASS (all HTML through `escapeHtml`).
- [ ] **Step 6: Commit** `feat(trials): live runner with in-play offer, hoops, clock ring, fail card and pass`.

### Task 7: Hazards, props and the tumble

**Files:**
- Create: `src/trials/hazards.js`, `src/trials/roofsprops.js`, `src/trials/lighthouseprops.js`, `src/trials/tumble.js`
- Test: `test/trials.hazards.test.js`

**Interfaces:**
- Produces:
  - `createHazards(course, { scene, area, life, reducedMotion, seed }): { update(t), hits(cat: {x,y,z}, hop: { kind, from, to, s } | null, crossing: string | null): string | null, dispose() }`
  - `createTumble(cat, ground, { reducedMotion }): { start(from), update(dt): boolean /* done */ }`
  - `life` is the area's existing life object, used read-only: for the flock flush on the Rooftops (`createRoofsBirds`'s returned API) and for the gulls at the Lighthouse (`createLighthouseLife`). A hazard **borrows** those; it never changes their code.

Hit rules (from spec §3.4 and §6.6; the starting numbers are tuned later):
- **`washing`:** active, and the current hop's `gap` equals the hazard's `gap` while `s` is in 0.2–0.8.
- **`sleeper`:** active (awake), and the cat is within `radius` (2 m).
- **`flock`:** the cat lands within `radius` (1.5 m) → burst; a burst during a hop → hit.
- **`wave`:** active while the cat is on the Pinnacle's top or mid-hop to it.
- **`wind`:** active while the cat is on the named crossing and moving (her speed > 0.2 m/s).
- **`gulls`:** like `flock`.

Every hazard shows its **tell** during `'tell'`: a sound plus a visible motion. Props are new meshes in the trial chunk, disposed with the runner: a washing line strung over the gap, a dozing cat on a sill, a gust streak. Nothing is added to `src/world/roofs.js` or any Lighthouse world file.

- [ ] **Step 1: Write the failing tests.** They assert that:
  - each hazard kind's `hits` returns its id only in its window (the phases from `hazardPhase`) and only under its condition;
  - with `reducedMotion: true`, every hazard still has a tell phase and still hits;
  - `dispose()` removes every mesh it added;
  - the tumble ends grounded at the ground height below its start, within 1.2 s, or 0.6 s with reduced motion.
- [ ] **Steps 2–4:** run → FAIL, implement, run → PASS.
- [ ] **Step 5: Commit** `feat(trials): hazards (washing, sleeper, flock, wave, wind, gulls) and the soft tumble`.

### Task 8: Keys, want moments and rewards

> **SUPERSEDED (owner approved, 2026-12-03):** Task 8 is replaced by Tasks 8a–8c in `docs/superpowers/specs/2026-12-03-long-leap-stories-design.md`: 8a is Pebble on Gull Rock, 8b is the magpie's stash, and 8c is the badges, ready line, look prompt, preview-card lines and reachability exceptions. Plan those from that design. The text below is kept only for its file pointers (golden mice, finds, outfits, hometabs, reachability tests).

**Files:**
- Create: `src/trials/keys.js` (badges, the pigeon-drop moment, the gull's nest glint)
- Modify:
  - `src/goldmice.js`: a new `gm-roofs-4` on the lantern roof;
  - `src/world/roofsplan.js`: a scenic on the lantern roof (`ROOFS_SCENICS`), line-neutral if baselined;
  - the Rooftops' and Lighthouse's find lists (`src/world/roofsfinds.js`, `src/world/lighthousefinds.js`): the "shiny thing" and the "nest" finds;
  - `src/foundwear/`: one find-only outfit placed on the lantern roof;
  - the `look` prompt words: "Needs 🏹 Long Leap", through the word sets;
  - `src/ui/hometabs.js`: a ready card reads "Trial ready: look for 🏹 on the Rooftops or at the Lighthouse".
- Test: `test/trials.keys.test.js`; update the collectible and scenic reachability tests with a **named** skill-keyed exception list (`SKILL_KEYED = ['gm-roofs-4', …]`, each with its skill), following `test/water.test.js`'s pattern

**Interfaces:**
- Consumes: `hasSkill` (Task 1); `ROOFS_TRAVERSAL` / `LIGHTHOUSE_TRAVERSAL` gap ids; the skill icon from `src/ui/skillbadgewords.js`.
- Produces: `createKeys({ scene, areaId, state, ground }): { update(dt, cat), dispose() }`. It shows 🏹 badges over the long gaps' take-offs and over the keyed spot while the skill is not held. On the first Rooftops walk where the cat stands on the warehouse roof, it plays the pigeon carrying the shiny thing to the lantern roof (once per save, using the find's "seen" journal flag; no new save key). The keys module loads with the trial chunk whenever `areaId` is a course area.

- [ ] **Step 1: Write the failing tests.** They assert that:
  - every new id is in its allowlist, so the sanitisers keep it;
  - the keyed reachability exception lists exactly the new lantern-roof and Gull Rock items, each reachable with `{ ...BASE_ABILITIES, longLeap: true }` and not without it;
  - all other collectibles stay reachable with `BASE_ABILITIES`;
  - the badges are hidden once the skill is held;
  - the hometabs ready line appears only when `trialReady`.
- [ ] **Steps 2–4:** run → FAIL, implement, run → PASS.
- [ ] **Step 5: Commit** `feat(trials): Long Leap keys: lantern roof and Gull Rock rewards, 🏹 badges, the pigeon's drop`.

### Task 9: Pin ordinary walks, the gates, and the PR

**Files:**
- Test: `test/trials.ordinary.test.js`

- [ ] **Step 1: Write the test.** With no trial running, a Rooftops leap over every `return-k-*` gap lands exactly (`hopAt` end = the hop's `to`). With 15 leaps and Not now chosen, no hazard object exists. On a co-walk (`solo: false`), `wantsTrialChunk` is false and no trial module is imported.
- [ ] **Step 2: Run the full gates:**

```bash
npm run typecheck && npm run anycheck && npm run filesize && npm run cycles && npm run fnlength && npm run lint && npx vitest run && npm run build && npm run headroom
```

Expected: all pass. If a heavy suite (Reef, Fair, Gorge) times out, rerun it alone before calling it broken.
- [ ] **Step 3: Play it in a browser** (dev server via `.claude/launch.json`). Walk the Rooftops with a save at 15 leaps, take the trial, fail once by each hazard, and pass. Then do the same at the Lighthouse. Take screenshots for the PR.
- [ ] **Step 4:** fetch and merge `origin/main` (expect conflicts in `src/world/`), rerun the gates, push, and open a PR. Its body states the **save change (`state.trialRule`) needs the owner's yes before merge**, and that "the look is unchecked on a real device".

---

## Self-review notes (done)

- **Coverage of the spec:** §3.1 want → Task 8; §3.2 practice → unchanged counter (Task 1); §3.3 offer, marker, Skills tab → Tasks 5, 6, 8; §3.4 courses and hazards → Tasks 4 and 7; §3.5 fail and pass → Tasks 3 and 6; §3.6 keys → Task 8; §6.1–6.2 → Tasks 1 and 2; §6.8 solo only → Tasks 5 and 9; §7 saved state → Task 2; done-looks-like → Task 9.
- **Names match across tasks:** `trialReady`, `grandfatheredTrialSkills`, `createAttempt`, `hazardPhase`, `coursesFor`, `COURSE_AREAS_FOR`, `createHazards`, `createTumble`, `createTrialRunner`, `createKeys`, `trialOfferDue`, `wantsTrialChunk`.
