// Usage counts: how often each part of the home screen gets opened, so the
// grown-up who maintains the game can see which features the kids use.
//
//   state.usage = { [id]: { n, last } }
//     n     how many times it was opened
//     last  the visit number (state.visits) of the latest open
//
// It lives in the save and nowhere else: these totals are never sent on their
// own (they travel with a cloud save only because the whole save does; the
// privacy page and the readout below say so, and test/usage.test.js pins it).
// The play and speed reports count sheet opens separately, per session, from
// homebase.js (docs/telemetry.md), and never read these totals. An id
// never opened has no entry. Pure helpers; progression.js owns the save and
// the one verb (noteUse).

import { phrase } from './clanphrases.js';
import { escapeHtml } from './escapehtml.js';
/** @typedef {import('./types/save.js').Usage} Usage */

// Every home sheet, plus the two parts of the dressing room that are not
// sheets. Walks are not counted here: state.walks already counts them.
export const USAGE_IDS = Object.freeze([
  'menu', 'places', 'together', 'colony', 'journal', 'album', 'skills', 'controls',
  'grownups', 'settings', 'sync', 'code', 'role', 'dressup', 'builder',
]);
// The sheets that are NOT counted: counting one would add a key to the save's usage record (My cats, 2026-12-08: no save change in that piece of work).
export const UNCOUNTED_SHEETS = Object.freeze(['mycats']);
// colony is read when asked: the Menu door's own name (My clan / My cats).
export const USAGE_NAME = Object.freeze({
  menu: 'Menu', places: 'Change place', together: 'Play together',
  get colony() { return phrase('menu.myCats'); },
  journal: 'Journal',
  album: 'Album', skills: 'Skills', controls: 'Sound & controls', grownups: 'For grown-ups', settings: 'Game settings',
  sync: 'Cloud save', code: 'Gift code', role: 'My role', dressup: 'Dress up', builder: 'Cat builder',
});
export const USAGE_MAX = 1e6;

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(USAGE_MAX, Math.floor(v)) : 0);

// A save read from disk or the cloud is outside data: known ids only, whole
// numbers within bounds, and nothing kept for an id never opened.
/** @param {unknown} raw @returns {Usage} */
export function sanitizeUsage(raw) {
  const out = {};
  if (!isObj(raw)) return out;
  for (const id of USAGE_IDS) {
    const e = Object.hasOwn(raw, id) ? raw[id] : null;
    if (!isObj(e)) continue;
    const n = whole(e.n);
    if (n > 0) out[id] = { n, last: whole(e.last) };
  }
  return out;
}

// One more open of `id` on visit `visit` → a new usage object, or the same
// one when the id is not one we count.
/** @param {Usage} usage @param {string} id @param {number} visit @returns {Usage} */
export function bumpUsage(usage, id, visit) {
  if (!USAGE_IDS.includes(id)) return usage;
  const cur = Object.hasOwn(usage, id) ? usage[id] : { n: 0, last: 0 };
  return { ...usage, [id]: { n: Math.min(USAGE_MAX, cur.n + 1), last: whole(visit) } };
}

// Loading a cloud save: counts never go down, so each id keeps the larger of
// this device's and the loaded save's.
/** @param {Usage} a @param {Usage} b @returns {Usage} */
export function mergeUsage(a, b) {
  const out = {};
  for (const id of USAGE_IDS) {
    const x = Object.hasOwn(a, id) ? a[id] : null;
    const y = Object.hasOwn(b, id) ? b[id] : null;
    if (x || y) out[id] = { n: Math.max(x?.n ?? 0, y?.n ?? 0), last: Math.max(x?.last ?? 0, y?.last ?? 0) };
  }
  return out;
}

// Every counted id, most used first (ties in USAGE_IDS order), never-opened
// ones included with n 0.
export function usageRows(usage) {
  return USAGE_IDS
    .map((id, i) => ({ id, i, name: USAGE_NAME[id], n: usage?.[id]?.n ?? 0, last: usage?.[id]?.last ?? 0 }))
    .sort((p, q) => q.n - p.n || p.i - q.i)
    .map(({ i: _i, ...row }) => row);
}

// The grown-ups' readout in Game settings. `walks` is the save's own count of
// finished walks; `visits` its count of game opens. All numbers, no free text.
/** @param {Usage} usage @param {{ visits?: number, walks?: number }} [counts] @returns {string} */
export function usageHtml(usage, { visits = 0, walks = 0 } = /** @type {{ visits?: number, walks?: number }} */ ({})) {
  const v = whole(visits);
  const rows = usageRows(usage).map((r) => `
            <tr${r.n === 0 ? ' class="never"' : ''}><th scope="row">${escapeHtml(r.name)}</th><td>${r.n}</td><td>${r.n === 0 ? 'never' : r.last > 0 ? `visit ${r.last}` : '–'}</td></tr>`).join('');
  return `
        <details class="hb-usage" id="hb-usage">
          <summary>What gets used</summary>
          <p class="settings-note">Counted on this device since this was added. ${v} ${v === 1 ? 'visit' : 'visits'} and ${whole(walks)} finished ${whole(walks) === 1 ? 'walk' : 'walks'} so far. They are part of your save: they are not sent anywhere unless you use Cloud save, which stores them with the save (numbers only, no names). Play and speed reports count screen opens separately.</p>
          <table class="hb-usage-table">
            <thead><tr><th scope="col">Screen</th><th scope="col">Opened</th><th scope="col">Last opened</th></tr></thead>
            <tbody>${rows}
            </tbody>
          </table>
          <div class="hb-joblog" id="hb-joblog"></div>
        </details>`;
}
