// =============================================================================
// PLACE JOBS: THE STEP MACHINES (pure core, task 3). No THREE, no DOM, no game imports.
// KINDS[kind] = { init(step) -> state, tick(state, facts, step) -> { state, done, failed } }.
// The runner (task 4) calls tick every frame with a `facts` object the live layer builds. tick never mutates the state it is given.
// Distances are horizontal (x, z) unless a kind says height. Missing or garbage facts mean "not done, not failed", never a throw.
// =============================================================================
/** @typedef {import('../types/jobs.js').JobFacts} JobFacts */
/** @typedef {import('../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../types/jobs.js').JobCat} JobCat */
/** @typedef {import('../types/jobs.js').JobStep} JobStep */

// Metres: how close counts as "right by it" for the live layer's nudges and hand-offs.
export const NEAR = 1.6;
// Running speed in m/s: the player's base pace (src/player.js line 543, `let pace = 3.5`) times the 0.85 run ratio (zoomState, src/player.js line 242).
// Kinds use facts.cat.running (the game's own rule), not this number; it is exported for the live layer and tests.
export const RUN_SPEED = 3.5 * 0.85;

// Metres above or below where.y that a carry delivery still counts as at that height.
export const DELIVER_HEIGHT = 0.6;
// Metres past where.r an item she PUT DOWN still counts as delivered (nothing happened when the glasses were dropped beside the keeper's house).
export const DROP_SLACK = 2.5;
// A put-down delivery is generous (the owner, 2026-12-10): at least this wide, though never so wide that the pickup spot itself is inside it.
export const DELIVER_MIN_R = 3.5;
export function dropR(/** @type {JobStep} */ step) {
  const w = /** @type {JobPoint & { r?: number }} */ (step.where), at = step.itemAt, r = w?.r ?? 0;
  const room = at && w ? Math.hypot(at.x - w.x, at.z - w.z) - 1 : Infinity;
  return Math.max(r, Math.min(Math.max(r + DROP_SLACK, DELIVER_MIN_R), room));
}

/** @typedef {{ found?: number[], [kept: string]: unknown }} State */
/** @typedef {(f: JobFacts, step: JobStep, cat: JobCat) => { done?: boolean, failed?: boolean }} Verdict */
const isNum = /** @type {(n: unknown) => n is number} */ ((n) => typeof n === 'number' && Number.isFinite(n));
const fin = (/** @type {State} */ state, done = false, failed = false) => ({ state, done: !!done, failed: !!failed });

function within(/** @type {JobCat} */ cat, /** @type {JobPoint & { r?: number }} */ where) {
  if (!cat || !where || !isNum(cat.x) || !isNum(cat.z) || !isNum(where.x) || !isNum(where.z) || !isNum(where.r)) return false;
  return Math.hypot(cat.x - where.x, cat.z - where.z) <= where.r;
}

// Kinds with no memory: state is an empty object, the verdict comes from this frame's facts.
const simple = (/** @type {Verdict} */ verdict) => ({
  init: () => ({}),
  tick: (/** @type {State} */ state, /** @type {JobFacts} */ facts, /** @type {JobStep} */ step) => {
    const f = facts || {};
    const v = verdict(f, step || {}, /** @type {JobCat} */ (f.cat));
    return fin({ ...state }, v.done, v.failed);
  },
});

export const KINDS = {
  // `hold`: seconds the step stays up before it can be done, for one she may already be standing in when it begins (house-cheese: noticed beside Mochi).
  listen: simple((f, /** @type {JobStep} */ step, /** @type {JobCat} */ cat) => ({ done: within(cat, step.where) && (!step.hold || /** @type {number} */ (f.secs) >= step.hold) })),

  // `holding: itemId` makes it a reach with the item in her mouth: done only while she holds it.
  reach: simple((f, /** @type {JobStep} */ step, /** @type {JobCat} */ cat) => {
    const y = step.where && isNum(step.where.y) ? step.where.y : 0;
    if (step.holding && (!cat || cat.carrying !== step.holding)) return {};
    return { done: within(cat, step.where) && !!cat && isNum(cat.y) && /** @type {number} */ (cat.y) >= y - (step.below ?? 0.3) }; // (below: a go-here light she can stand in from lower down counts)
  }),

  wade: simple((f, /** @type {JobStep} */ step, /** @type {JobCat} */ cat) => ({ done: within(cat, step.where) && !!cat && typeof cat.water === 'string' && cat.water !== 'dry' })),

  sneak: simple((f, /** @type {JobStep} */ step, /** @type {JobCat} */ cat) => {
    if (f.seen) return { failed: true };
    return { done: within(cat, step.where) };
  }),

  // `grab: true`: picking the item up is the whole step (done the moment it is in her mouth, wherever she is).
  // Otherwise she delivers it: by the spot (and, when where.y is set, at that height, within DELIVER_HEIGHT either way) and put down.
  // Once she has had it, one lying within dropR of the spot (facts.dropped, kindslive.js) counts too.
  carry: simple((f, /** @type {JobStep} */ step, /** @type {JobCat} */ cat) => {
    const put = f.dropped;
    if (put && !step.grab && within(/** @type {JobCat} */ (put), { ...step.where, r: dropR(step) }) && (!isNum(step.where.y) || Math.abs(/** @type {number} */ (put.y) - /** @type {number} */ (step.where.y)) <= DELIVER_HEIGHT)) return { done: true };
    if (!step.item || !cat || cat.carrying !== step.item) return {};
    if (step.grab === true) return { done: true };
    if (!within(cat, step.where)) return {};
    if (isNum(step.where.y) && !(isNum(cat.y) && Math.abs(cat.y - /** @type {number} */ (step.where.y)) <= DELIVER_HEIGHT)) return {};
    return { done: step.autoDrop === true || f.interacted === true };
  }),

  follow: simple((f, /** @type {JobStep} */ step) => {
    const m = f.mover;
    if (!m || typeof m !== 'object') return {};
    if (m.done === true) return { done: true };
    return { failed: step.failOnLose === true && m.lost === true };
  }),

  lead: simple((f) => ({ done: !!f.mover && f.mover.done === true })),

  hunt: simple((f) => ({ done: !!f.mover && f.mover.caught === true })),

  search: {
    init: () => ({ found: [] }),
    tick: (/** @type {State} */ state, /** @type {JobFacts} */ facts, /** @type {JobStep} */ step) => {
      const n = step && Array.isArray(step.items) ? step.items.length : 0;
      const fresh = facts && facts.items && Array.isArray(facts.items.found) ? facts.items.found : [];
      const all = [...(state.found || []), ...fresh].filter((i) => Number.isInteger(i) && i >= 0 && i < n);
      const found = [...new Set(all)].sort((a, b) => a - b);
      return fin({ ...state, found }, n > 0 && found.length === n);
    },
  },

  repeat: {
    init: () => ({ shown: false, at: 0 }),
    tick: (/** @type {State} */ state, /** @type {JobFacts} */ facts, /** @type {JobStep} */ step) => {
      const order = step && Array.isArray(step.order) ? step.order : [];
      const r = facts && facts.repeat ? facts.repeat : {};
      const shown = r.shown === true;
      let at = /** @type {number} */ (state.at) || 0;
      let outShown = shown;
      // Presses only count once the pattern has been shown; a wrong one starts the show over.
      if (shown && r.pressed !== null && r.pressed !== undefined) {
        if (r.pressed === order[at]) at += 1;
        else { at = 0; outShown = false; }
      }
      return fin({ ...state, shown: outShown, at }, order.length > 0 && at === order.length);
    },
  },
};
