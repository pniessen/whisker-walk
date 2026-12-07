// Behind ?raceweek=1 (default off, src/raceweekhook.js): this file is a lazy chunk, fetched only with the switch on.
// "Your best this week" for the daily race (docs/fun-review-2026-12.md, change 10). Hers alone: nothing here
// is sent to a room or the cloud, and no other player's time is read.
//
// The record lives in its own storage key OUTSIDE the save, so the save's shape does not change. It is the
// cat's own (src/savekeys.js: one per player on a shared device, cleared by a fresh cat) and stays on this
// device. The week is Monday to Sunday on the device's clock. A time is kept for each place, because the
// courses of two places are not comparable. The first time in a week that she beats a time of her own,
// she gets WEEK_PRIZE paws.
export const WEEK_KEY = 'whisker-walk-race-week';
export const WEEK_PRIZE = 5;
const MAX_MS = 24 * 60 * 60 * 1000;
const AREA_RE = /^[a-z]{1,24}$/;

/** The week a moment falls in, named by its Monday on the device's local clock (YYYY-MM-DD). */
export function weekOf(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const store = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/** This week's record. Another week's, a broken one or none reads as empty. */
function readWeek(now = new Date(), storage = store()) {
  const week = weekOf(now);
  const out = { week, best: /** @type {Record<string, number>} */ ({}), paid: false };
  try {
    const v = JSON.parse(storage?.getItem(WEEK_KEY) ?? 'null');
    if (v?.week !== week) return out;
    out.paid = v.paid === true;
    for (const [area, ms] of Object.entries(v.best ?? {})) {
      if (AREA_RE.test(area) && typeof ms === 'number' && ms > 0 && ms <= MAX_MS) out.best[area] = ms;
    }
  } catch { /* unreadable: a new week's record */ }
  return out;
}

/**
 * Take a finished time. `before` is this week's best here until now (null: the first one), `best` the best
 * now, `beat` whether she beat her own, `prize` the paws this one earns. Times are kept to the tenth of a
 * second she is shown, so "beat" always shows a smaller number.
 * With storage that cannot be written, no prize: it could not be remembered as paid.
 */
export function noteWeekTime(/** @type {string} */ area, /** @type {number} */ ms, now = new Date(), storage = store()) {
  const rec = readWeek(now, storage);
  const time = Math.round(ms / 100) * 100;
  const before = rec.best[area] ?? null;
  const beat = before !== null && time < before;
  const best = before === null || beat ? time : before;
  let prize = beat && !rec.paid ? WEEK_PRIZE : 0;
  rec.best[area] = best;
  if (prize) rec.paid = true;
  try {
    if (!storage) throw new Error('no storage');
    storage.setItem(WEEK_KEY, JSON.stringify(rec));
  } catch { prize = 0; }
  return { before, best, beat, prize };
}

const secs = (/** @type {number} */ ms) => `${(ms / 1000).toFixed(1)}s`;

// The pad's line, worked out once per walk's race (it is asked for every frame the cat stands on the pad).
/** @type {WeakMap<object, string>} */ const cards = new WeakMap();

/** The race card (the start pad's prompt) with this week's best here, when she has one. */
export function cardLine(/** @type {string} */ prompt, /** @type {object} */ race, /** @type {string} */ area) {
  let tail = cards.get(race);
  if (tail === undefined) {
    const ms = readWeek().best[area];
    tail = ms ? ` · Your best this week: ${secs(ms)}` : '';
    cards.set(race, tail);
  }
  return prompt + tail;
}

/**
 * This week's line under the finish, and the week's prize when this time earns it.
 * @param {{ toast: (text: string, points?: number) => void }} hud
 * @param {{ addPoints: (n: number) => void }} progression
 */
export function weekResult(hud, progression, /** @type {string} */ area, /** @type {number} */ timeMs) {
  const w = noteWeekTime(area, timeMs);
  if (w.prize) progression.addPoints(w.prize);
  if (w.beat) hud.toast(`⭐ You beat your best this week! ${secs(w.best)}`, w.prize || undefined);
  else hud.toast(`⭐ Your best this week: ${secs(w.best)}`);
}
