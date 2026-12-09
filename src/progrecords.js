// What a walk records: walks, greets, scores, the journal, finds, feats and the daily course (src/progression.js spreads them in).
/** @typedef {import('./types/save.js').State} State */
/** @typedef {import('./types/save.js').WalkOpts} WalkOpts */
/** @typedef {import('./types/save.js').FriendLevel} FriendLevel */
/** @typedef {import('./types/save.js').FairWinResult} FairWinResult */
/** @typedef {import('./types/save.js').ProgCtx} ProgCtx */
import { JOURNAL_TYPES, CRITTER_TYPES, GOLD_ID_PATTERN, FEAT_TYPES, FEAT_COUNT_MAX, DUSK_WALKS_MAX, CATALOG } from './progcatalogue.js';
import { asFiniteNonNegInt, ymdToUTCms } from './progsanitize.js';
import { crumb } from './diagnostics.js';
import { friendRungs, hasSkill } from './skills.js';
import { growSeam } from './catstats/seam.js';
import { writeSkills } from './skillwrites.js';
import { fadeScars } from './scars.js';
import { FAIR_GAME_IDS, FAIR_PRIZES, gameJournalId } from './fairprizes.js';

/** @param {ProgCtx} ctx @param {ReturnType<typeof import('./gardenseeds.js').createGardenApi>} garden */
export function recordsApi(ctx, garden) {
  const { save } = ctx;
  return {
    // completeWalk(areaId = state.area) — defaults to the persisted area so
    // every existing call site (which never passed an area) keeps counting
    // whatever area is currently equipped, same as before. main.js's endWalk
    // now passes session.areaId explicitly (Task 7.2 fix): a den walk never
    // persists state.area (areaOverride semantics), so without this the
    // default would silently credit whatever OTHER area was last set via
    // setArea instead of 'den' — inflating that area's walk count (and thus
    // its walks-gated unlocks, e.g. park's "2 walks in neighborhood") every
    // time the freely-repeatable den is visited.
    // v18 Task 1.4: the optional second argument carries per-walk facts worth
    // a lifetime tally. `dusk` is the walk's own duskActive — NOT the raw
    // duskMode the player ticked — because a solo walk only actually turns
    // dusk when the glow collar is equipped, and Night Eyes ("Complete 5 dusk
    // walks") must count walks that were really dark, not walks that were
    // merely requested dark. Defaulted so every pre-v18 call site
    // (completeWalk() / completeWalk(areaId)) keeps behaving exactly as
    // before, incrementing nothing new.
    // `countArea` false (her birthday visit to a place she has not opened,
    // src/birthday.js) leaves that place's walk count as it was.
    /** @param {string} [areaId] @param {WalkOpts} [opts] @returns {void} */
    completeWalk(areaId = ctx.state.area, { dusk = false, countArea = true } = /** @type {WalkOpts} */ ({})) {
      if (countArea !== false && ctx.state.walks[areaId] >= 0) ctx.state.walks[areaId] += 1; // (a place with no count of its own, the Secret Garden, adds nothing)
      // A walk on her home land: the first camp walk has happened.
      if (areaId === ctx.state.clanPick.mine) ctx.state.tutorial.camp = true;
      if (dusk && ctx.state.duskWalks < DUSK_WALKS_MAX) ctx.state.duskWalks += 1;
      // R1: every scar fades one step on any completed walk, den too.
      for (const key of Object.keys(ctx.state.scars)) {
        const left = fadeScars(ctx.state.scars[key]);
        if (left.length > 0) ctx.state.scars[key] = left; else delete ctx.state.scars[key];
      }
      if (countArea !== false) garden.found(areaId, ctx.state.walks[areaId] ?? 0); // a seed packet found on this walk, about one in three outdoors
      ctx.state.scarredIntruders = ctx.state.scarredIntruders.map((e) => ({ id: e.id, scars: fadeScars(e.scars) })).filter((e) => e.scars.length > 0);
      save();
    },
    // recordGreet(name, breed, walkStamp) — the ONLY place a greet count ever
    // moves. The lastWalk guard below is once-per-cat-per-walk and it is
    // load-bearing: this path persists to a backend whose record_friend_greet
    // validates the caller's identity and nothing else, so the client-side
    // cap is what stops greet farming. v18's Charmer moves the RUNGS a count
    // lands on and has no reach in here — the accrual lines are untouched.
    /** @param {string} name @param {string} breed @param {string} walkStamp @returns {'met' | 'friend' | 'best' | null} */
    recordGreet(name, breed, walkStamp) {
      const f = ctx.state.friends[name] ?? (ctx.state.friends[name] = { breed, greets: 0, lastWalk: null });
      if (f.lastWalk === walkStamp) return null;
      f.lastWalk = walkStamp;
      f.greets += 1;
      save();
      // Named off the shared rung table rather than the literals 1/3/6 this
      // used to carry, so it can never disagree with friendLevel below. Still
      // exact equality, i.e. still "this greet landed exactly on a rung";
      // the in-walk toast does not read this return, it uses straycats.js's
      // friendRungCrossed(before, after), which reports the highest rung a
      // step crossed and so also copes with a mid-ladder Charmer unlock.
      const rungs = friendRungs(hasSkill(ctx.state, 'charmer'));
      if (f.greets === rungs.met) return 'met';
      if (f.greets === rungs.friend) return 'friend';
      if (f.greets === rungs.best) return 'best';
      return null;
    },
    // friendLevel(name) → 'none' | 'met' | 'friend' | 'best'. v18 CF-4: this
    // hardcoded the base 1/3/6, so a Charmer player got the "BEST friend 💕"
    // toast at four greets while this — and therefore the home-base roster
    // icon (ui/homebase.js) and the best-friend gift roll (game/walk.js) —
    // still said ♥ for the same cat. It now reads the same rung table the
    // toast does.
    /** @param {string} name @returns {FriendLevel} */
    friendLevel(name) {
      const g = ctx.state.friends[name]?.greets ?? 0;
      const rungs = friendRungs(hasSkill(ctx.state, 'charmer'));
      return g >= rungs.best ? 'best' : g >= rungs.friend ? 'friend' : g >= rungs.met ? 'met' : 'none';
    },
    /** @param {number} points @returns {boolean} */
    recordWalkScore(points) {
      if (points > ctx.state.bestWalk) {
        const hadBest = ctx.state.bestWalk > 0; ctx.state.bestWalk = points; // the first walk has nothing to beat: recorded, not announced
        save();
        return hadBest;
      }
      return false;
    },
    // recordSighting(type) — increments the journal count for a known
    // critter type; unrecognized types (typos, future-removed types, or a
    // hostile caller) are silently ignored rather than polluting
    // state.journal with keys sanitizeState would strip on next load.
    /** @param {string} type @returns {void} */
    recordSighting(type) {
      if (!JOURNAL_TYPES.includes(type)) return;
      // A crash breadcrumb for the pages that are missions, rides and finds (the animals come first in the list and would crowd the trail out).
      if (!CRITTER_TYPES.includes(type)) crumb(`see:${type}`);
      ctx.state.journal[type] = (ctx.state.journal[type] ?? 0) + 1;
      save();
    },
    // A new place story's one write, saved when `apply` says it changed something (the lazy host hands in src/placestory/change.js).
    savePlaceStory(/** @type {(s: State) => boolean} */ apply) { const changed = apply(ctx.state); if (changed) save(); return changed; },
    // winFairGame(game) — one of the Fairground's three games won (src/fairgames.js).
    // Its journal page counts one more; the FIRST win ever gives its prize:
    // owned from now on (rebuilt from the page on every load), and put on if
    // she wears nothing in that slot. Returns { first, prize, worn }: `prize`
    // is the accessory id on a first win, else null.
    /** @param {string} game @returns {FairWinResult} */
    winFairGame(game) {
      if (!FAIR_GAME_IDS.includes(game)) return { first: false, prize: null, worn: false };
      const page = gameJournalId(game);
      const before = ctx.state.journal[page];
      const first = !(Number.isFinite(before) && before > 0);
      ctx.state.journal[page] = (first ? 0 : before) + 1;
      const id = /** @type {Record<string, string>} */ (FAIR_PRIZES)[game];
      let worn = false;
      if (!ctx.state.unlocked.accessories.includes(id)) ctx.state.unlocked.accessories.push(id);
      if (first) {
        const { slot } = CATALOG.accessories[id];
        const worns = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (ctx.state.equipped));
        if (worns[slot] == null) { worns[slot] = id; worn = true; }
      }
      save();
      return { first, prize: first ? id : null, worn };
    },
    // recordFoundWear(id) — a found outfit picked up on a walk (src/foundwear/).
    // Owned from now on: kept in foundWear (rebuilt into owned on every load)
    // and in unlocked.accessories, in one save(). Never put on. True when she
    // did not own it before; a shop or prize id, or junk, is false and writes
    // nothing.
    /** @param {unknown} id @returns {boolean} */
    recordFoundWear(id) {
      if (typeof id !== 'string' || !Object.hasOwn(CATALOG.accessories, id) || !CATALOG.accessories[id].find) return false;
      const isNew = !ctx.state.unlocked.accessories.includes(id);
      const inRecord = ctx.state.foundWear.includes(id);
      if (!isNew && inRecord) return false;
      if (!inRecord) ctx.state.foundWear.push(id);
      if (isNew) ctx.state.unlocked.accessories.push(id);
      save();
      return isNew;
    },
    // recordFeat(type) — v18. Bumps the lifetime tally for one discovery
    // type by one. Its PRIMARY caller is pay() in discoveries.js, the single
    // funnel every award() / awardOnce() in the game already passes through.
    // Deliberately not scattered across the ~45 award call sites — one hook
    // point means a new award type becomes a lifetime counter for free and
    // no call site can forget to tally.
    //
    // Awards routed through pay() inherit the discovery log's per-walk
    // repeat caps (awardOnce is once per key per walk, recordGreet's
    // lastWalk guard is once per cat per walk), so those feats cannot be
    // farmed by holding one key down.
    //
    // Four tallies are NOT inside pay(): the feats.perch tally in
    // game/interactions.js and the feats.race tally in main.js, both of
    // which count something no award type means on its own. Neither gets the
    // cap for free — each must gate itself on its neighbouring awardOnce()
    // returning non-zero, which is exactly the same per-walk dedup. An
    // ungated call here IS farmable: the first version of the perch tally
    // fired on every landing, so re-climbing one perch 100 times bought two
    // traversal abilities (fixed at the v18 final review; test/
    // interactions.test.js' "the perch tally is not farmable" drives the real
    // doPounceOrClimb 100 times to hold that shut). If you add another
    // out-of-band tally that buys something cheap to repeat, gate it the
    // same way.
    //
    // The other two, feats.cross and feats.leap (Rooftops step 5, ruling
    // R11, via traversallive.js traversalTally), are deliberately NOT gated:
    // practice is the point (Tightrope Tail and Long Leap are earned by
    // walking 20 crossings and landing 15 leaps, the same plank twenty times
    // if she likes), nothing is paid for them, and a crossing or a leap takes
    // seconds of the child's own play, so there is nothing to farm.
    //
    // Unknown types are ignored rather than stored: state.feats' key
    // vocabulary is exactly AWARDS' keys, so anything else would just be
    // dropped again by sanitizeFeats on the next load.
    /** @param {unknown} type @param {boolean} [again] @param {string} [key] @returns {void} */
    recordFeat(type, again, key) {
      if (typeof type !== 'string' || !FEAT_TYPES.has(type)) { if (type === 'errand') { growSeam.feat?.(ctx.state, type, again, key); save(); } return; } // an errand grows stats, saved tally or not
      const cur = asFiniteNonNegInt(ctx.state.feats[type], 0);
      if (cur >= FEAT_COUNT_MAX) return;
      ctx.state.feats[type] = cur + 1; growSeam.feat?.(ctx.state, type, again, key); // cat stats grow from the same stream (src/catstats/grow.js)
      save();
    },
    // recordSkillUnlocks(ids) → the ids NEWLY added to state.skills, in catalog
    // order (v18 Task 1.4). The one writer is writeSkills (src/skillwrites.js).
    /** @param {unknown} ids @returns {string[]} */
    recordSkillUnlocks(ids) {
      const added = writeSkills(ctx.state, ids);
      if (added.length > 0) save();
      return added;
    },
    // recordGolden(id) → bool — records a newly found golden mouse. Returns
    // false (no-op) for an id that doesn't match GOLD_ID_PATTERN or one
    // already recorded, so callers can gate a "new find" toast on the
    // return value.
    /** @param {unknown} id @returns {boolean} */
    recordGolden(id) {
      if (typeof id !== 'string' || !GOLD_ID_PATTERN.test(id) || ctx.state.golden.includes(id)) return false;
      ctx.state.golden.push(id);
      save();
      return true;
    },
    // recordStreakWalk(todayStr) → { count, bonus } — todayStr is a
    // YYYY-MM-DD string from the caller's local walk-completion clock.
    // Same day as last recorded walk: streak count unchanged, bonus 0 (no
    // double-dipping same-day walks). Exactly one UTC calendar day after
    // the last recorded date: streak continues, count+1. Anything else
    // (first ever walk, or a gap): streak resets to 1. bonus is
    // min(5*count, 25), awarded only when the day actually changed — the
    // caller is responsible for adding bonus to points so it can show the
    // toast itself rather than this module reaching into addPoints.
    /** @param {string} todayStr @returns {{ count: number, bonus: number }} */
    recordStreakWalk(todayStr) {
      const { last, count } = ctx.state.streak;
      if (last === todayStr) {
        return { count, bonus: 0 };
      }
      const consecutive = last != null && (ymdToUTCms(todayStr) - ymdToUTCms(last) === 86400000);
      const newCount = consecutive ? count + 1 : 1;
      const bonus = Math.min(5 * newCount, 25);
      ctx.state.streak = { last: todayStr, count: newCount };
      save();
      return { count: newCount, bonus };
    },
    // setKittenStage(n) — clamps to 0..3 and is monotonic: a lower/equal
    // stage than the current one is ignored, so a stale or out-of-order
    // call (e.g. two quest branches racing) can never regress growth.
    /** @param {unknown} n @returns {void} */
    setKittenStage(n) {
      const v = asFiniteNonNegInt(n, undefined);
      if (v === undefined) return;
      const bounded = Math.min(3, v);
      if (bounded > ctx.state.kitten.stage) {
        ctx.state.kitten.stage = bounded;
        save();
      }
    },
    // recordRace(dateStr, areaId, ms) → { isBest } — dateStr/areaId identify
    // TODAY's course (race.js's raceCourse derives the actual 5 waypoints
    // from exactly this date+area pair), so a new date OR a new area means a
    // genuinely different course, not a comparison against an old one — the
    // stored best resets outright. Same date+area: keep whichever ms is
    // smaller (faster), same "is this actually better" logic as
    // recordWalkScore's > check, just inverted (lower is better for a timer).
    /** @param {string} dateStr @param {string} areaId @param {number} ms @returns {{ isBest: boolean }} */
    recordRace(dateStr, areaId, ms) {
      const r = ctx.state.race;
      if (r.date === dateStr && r.area === areaId && r.bestMs != null && r.bestMs <= ms) {
        return { isBest: false };
      }
      ctx.state.race = { date: dateStr, area: areaId, bestMs: ms };
      save();
      return { isBest: true };
    },
  };
}
