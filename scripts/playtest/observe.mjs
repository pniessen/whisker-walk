// Turns what the seam reports into the judge's one shape ({ job, index, steps, done }) for every kind of item (pure).
// A recipe job already has that shape. Everything else counts "units of progress": 0 is not started; the judge sees unit p as
// step p of the item, and done when the item says so.

/** @typedef {import('./items.mjs').Item} Item */

export const bitCount = (/** @type {number} */ n) => { let c = 0; for (let b = n >>> 0; b; b &= b - 1) c++; return c; };
const at = (/** @type {any} */ obj, /** @type {string[]} */ path) => path.reduce((o, k) => o?.[k], obj);

/** -> { p, done } for one watch of the raw state. */
export function progressOf(/** @type {import('./items.mjs').Watch} */ watch, /** @type {any} */ raw) {
  if (watch.type === 'save') {
    const v = at(raw.save, watch.path);
    if (watch.unit === 'bits') return { p: bitCount(v | 0), done: (v | 0) === watch.done };
    if (watch.unit === 'step') return { p: v | 0, done: (v | 0) >= watch.done };
    // a place story's record: steps and marks both count; done by its own bit, a part's flag, or a day's step
    const rec = v ?? {};
    const w = /** @type {{ flag?: number, step?: number }} */ (watch);
    const done = w.flag ? ((rec.flags | 0) & w.flag) === w.flag : w.step ? (rec.step | 0) >= w.step : rec.done === 1;
    return { p: (rec.step | 0) + bitCount(rec.flags | 0), done };
  }
  const awards = /** @type {{ type: string, key: string }[]} */ (raw.awards ?? []);
  if (watch.type === 'award') {
    const done = awards.some((a) => (watch.key ? a.key === watch.key : a.type === watch.kind));
    // a job or errand that takes the one-job gate has been started
    const started = !!watch.claim && !!raw.gate?.includes(watch.claim);
    return { p: done ? (watch.claim ? 2 : 1) : started ? 1 : 0, done };
  }
  if (watch.type === 'errand') {
    const done = awards.some((a) => a.key === `errand-${watch.kind}`) || raw.errands?.[watch.kind] === 'done';
    const s = raw.errands?.[watch.kind];
    return { p: done ? 2 : s && s !== 'idle' ? 1 : 0, done };
  }
  if (watch.type === 'quest') return { p: raw.quest?.state === 'complete' ? 2 : raw.quest?.state === 'active' ? 1 : 0, done: raw.quest?.state === 'complete' };
  if (watch.type === 'scent') { const f = Object.values(raw.scent?.found ?? {}).filter(Boolean).length; return { p: f + (raw.scent?.gathered ? 1 : 0), done: !!raw.scent?.gathered }; }
  if (watch.type === 'goals') { const done = (raw.goals ?? []).some((/** @type {{ done?: boolean }} */ g) => g.done); return { p: done ? 1 : 0, done }; }
  return { p: 0, done: false };
}

const LABEL = { save: 'story', award: 'quick', errand: 'errand', quest: 'quest', goals: 'tally', scent: 'trail' };

/**
 * A new world's story, by the steps its own cue names (src/placestory/cuestory.js: a new key is a new step). Each key met is a step;
 * `keys` is the session's memory of them, in order. Told: the story says so (a walk-scoped one), or its saved record is done.
 */
export function storyView(/** @type {Item} */ item, /** @type {any} */ raw, /** @type {string[]} */ keys) {
  const s = raw.story;
  if (s?.key && !keys.includes(s.key)) keys.push(s.key);
  // (Kettle, Hollow, Lakefen end by dropping their cue: no cue for 4 looks in a row after 3 steps were met reads as told)
  const bare = /** @type {any} */ (keys); bare.none = s?.key ? 0 : (bare.none ?? 0) + 1;
  const done = !!s?.told || raw.save?.placeStories?.[item.place]?.done === 1 || (keys.length >= 3 && bare.none >= 4);
  return { job: item.id, index: keys.length ? keys.length - 1 : -1, steps: keys.slice(), done };
}

/** The judge's view of the item now. `from`: the units already done in the planted save (a part of a longer story). `keys`: a story's steps met so far. */
export function observe(/** @type {Item} */ item, /** @type {any} */ raw, from = 0, /** @type {string[]} */ keys = []) {
  const { watch } = item;
  if (watch.type === 'job') return raw;
  if (watch.type === 'story') return storyView(item, raw, keys);
  const now = progressOf(watch, raw);
  const { done } = now;
  const p = Math.max(0, now.p - from);
  const total = done ? Math.max(1, p) : p + 1; // (always one more to do until it is done)
  const steps = Array.from({ length: total }, () => LABEL[watch.type]);
  return { job: p > 0 || done ? item.id : null, index: Math.max(0, (done ? total : p) - 1), steps: p > 0 || done ? steps : null, done };
}
