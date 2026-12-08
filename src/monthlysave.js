// The monthly errand's save key (format 6): `monthly` = { month, found }. `month` is a real month id from src/monthly.js MONTHLY_EVENTS ('' = no
// hunt kept), `found` the ids of that month's hidden things already picked up (`mf-<month>-<n>`, n below the event's count), in order, once each.
// A hunt from another month is not carried: the first find of a new month starts it afresh. Pure and DOM-free (imports monthly.js only).
import { MONTHLY_EVENTS } from './monthly.js';

/** @typedef {{ month: string, found: string[] }} MonthlyHunt */
/** @returns {MonthlyHunt} */
export const emptyMonthly = () => ({ month: '', found: [] });

export const monthlyFindId = (/** @type {string} */ month, /** @type {number} */ n) => `mf-${month}-${n}`;

/** A hunt with a real month and only that month's real find ids, once each, in order. Anything else is the empty hunt.
 * @param {unknown} raw @returns {MonthlyHunt} */
export function sanitizeMonthly(raw) {
  const o = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? /** @type {Record<string, unknown>} */ (raw) : null;
  const e = o && typeof o.month === 'string' ? MONTHLY_EVENTS.find((x) => x.month === o.month) : undefined;
  if (!o || !e || !Array.isArray(o.found)) return emptyMonthly();
  const have = new Set(o.found);
  const found = [];
  for (let n = 0; n < e.count; n++) if (have.has(monthlyFindId(e.month, n))) found.push(monthlyFindId(e.month, n));
  return found.length ? { month: e.month, found } : emptyMonthly();
}

/** Two devices' hunts: the same month is the union of finds, otherwise the later month stands (an older hunt is dropped).
 * @param {MonthlyHunt} l @param {MonthlyHunt} c @returns {MonthlyHunt} */
export function mergeMonthly(l, c) {
  if (!l.month) return sanitizeMonthly(c);
  if (!c.month) return sanitizeMonthly(l);
  if (l.month !== c.month) return sanitizeMonthly(l.month > c.month ? l : c);
  return sanitizeMonthly({ month: l.month, found: [...l.found, ...c.found] });
}
