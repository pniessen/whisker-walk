// The world map's HTML: a place's flag over the picture, the bar and the list (the picture card is card.js). Pure strings (no DOM), every word
// through the phrase table and every name and number through escapeHtml, so a test can read what a child would be offered.
import { escapeHtml } from '../escapehtml.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { LINES } from './words.js';

addPhrases(LINES);

/** ?maplocks=hidden: a shut place shows (pin and gate) only while the cat is within this many world units of it. */
export const LOCK_NEAR = 40;

/** The shut places drawn now: all of them, except with maplocks=hidden, where only those near (x, z). An open place is never in this set. */
export function shownLocks(/** @type {import('./model.js').WalkModel} */ model, locks = 'all', x = 0, z = 0) {
  const shut = model.stops.filter((s) => !s.open);
  return new Set((locks === 'hidden' ? shut.filter((s) => Math.hypot(s.x - x, s.z - z) <= LOCK_NEAR) : shut).map((s) => s.id));
}

/** A key for the shut places drawn now, so the controller redraws only when it changes. */
export const locksSig = (/** @type {import('./model.js').WalkModel} */ model, locks = 'all', x = 0, z = 0) => [...shownLocks(model, locks, x, z)].join();

/** Every place's button for the cat at (x, z): the html, the key for it, and the places whose gates are drawn (null: all of them). */
export function stopsHtml(/** @type {import('./model.js').WalkModel} */ model, locks = 'all', x = 0, z = 0) {
  const shown = shownLocks(model, locks, x, z);
  return { html: model.stops.map((s) => stopHtml(s, locks, shown)).join(''), sig: [...shown].join(), gates: locks === 'hidden' ? shown : null };
}

/** @typedef {ReturnType<typeof import('./model.js').walkMapModel>['stops'][number]} Stop */

/** The flag's sign. Colour is never the only cue. `news` is what card.js has learnt of the place ('new', 'done' or ''). */
export function flagIcon(/** @type {Stop} */ s, news = '') {
  if (s.selected && s.open) return '🐾';
  if (s.next || news === 'new') return '✨';
  if (!s.open) return '🔒';
  return news === 'done' ? '✓' : '';
}

/** What the flag's button says aloud. */
export function flagLabel(/** @type {Stop} */ s, news = '') {
  const say = [s.name];
  if (!s.open) say.push(phrase('wwm.locked'));
  else if (s.selected) say.push(phrase('wwm.today'));
  if (news) say.push(phrase(news === 'new' ? 'wwm.new' : 'wwm.alldone'));
  return say.join('. ');
}

/**
 * A place's flag and name, over the picture (positioned by the controller): a pennant in the place's colour.
 * locks (the ?maplocks= trial): 'all' is today's; 'next' names only the next shut place (the others show "Locked"; their label keeps the
 * name); 'hidden' draws a shut place not in `shown` as nothing (the list still has it).
 */
export function stopHtml(/** @type {Stop} */ s, locks = 'all', shown = /** @type {Set<string> | null} */ (null)) {
  const shut = !s.open;
  if (shut && locks === 'hidden' && shown && !shown.has(s.id)) return '';
  const seen = shut && locks === 'next' && !s.upNext ? phrase('wwm.locked') : s.name; // (the name drawn on the map)
  return `<button type="button" class="wwm-stop${shut ? ' shut' : ''}${s.selected ? ' here' : ''}${s.next ? ' next' : ''}" data-wwm-stop="${escapeHtml(s.id)}" aria-label="${escapeHtml(flagLabel(s))}">`
    + `<span class="wwm-pin" aria-hidden="true" style="--wwm-flag:${escapeHtml(s.color)}">${escapeHtml(flagIcon(s))}</span><span class="wwm-name" aria-hidden="true">${escapeHtml(seen)}</span></button>`;
}

/** The bar under the map: the list, the whole map (close up when zoomed out), and "back to cat" while the view is moved off her. */
export function barHtml(/** @type {{ listOpen?: boolean, whole?: boolean, hasScene?: boolean, back?: boolean }} */ { listOpen, whole, hasScene, back = false }) {
  return `<button type="button" class="wwm-btn" data-wwm-list aria-expanded="${!!listOpen}">🗒️ ${escapeHtml(phrase('wwm.list'))}</button>`
    + (hasScene ? `<button type="button" class="wwm-btn" data-wwm-whole aria-pressed="${!!whole}">${whole ? '🐾' : '🔭'} ${escapeHtml(phrase(whole ? 'wwm.near' : 'wwm.whole'))}</button>` : '')
    + (hasScene && back ? `<button type="button" class="wwm-btn" data-wwm-back>🐈 ${escapeHtml(phrase('wwm.back'))}</button>` : '');
}

/** Every place, to tap straight in: a place she can walk starts it (Go), a shut one shows its card. */
export function listHtml(/** @type {import('./model.js').WalkModel} */ model) {
  const rows = model.stops.map((s) => {
    const sid = escapeHtml(s.id);
    const here = s.selected && s.open;
    const line = s.open ? (here ? phrase('wwm.today') : '') : (s.mapLine || s.line || phrase('wwm.locked'));
    return `<li><button type="button" class="wwm-row${s.open ? '' : ' shut'}${here ? ' here' : ''}" ${s.open ? 'data-dr-place' : 'data-wwm-show'}="${sid}"><span class="wwm-row-pin" aria-hidden="true">${s.open ? (here ? '🐾' : '▸') : '🔒'}</span>`
      + `<span class="wwm-row-name">${escapeHtml(s.name)}</span>${line ? `<small>${escapeHtml(line)}</small>` : ''}</button></li>`;
  });
  return `<div class="wwm-list" role="dialog" aria-labelledby="wwm-list-title"><div class="wwm-list-head"><h3 id="wwm-list-title">${escapeHtml(phrase('wwm.list.title'))}</h3>`
    + `<button type="button" class="wwm-x" data-wwm-list-close aria-label="${escapeHtml(phrase('wwm.list.back'))}">✕</button></div><ul>${rows.join('')}</ul></div>`;
}
