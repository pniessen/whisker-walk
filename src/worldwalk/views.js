// The world map's HTML: a place's flag over the picture, the bar and the list (the picture card is card.js). Pure strings (no DOM), every word
// through the phrase table and every name and number through escapeHtml, so a test can read what a child would be offered.
import { escapeHtml } from '../escapehtml.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { LINES } from './words.js';

addPhrases(LINES);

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

/** A place's flag and name, over the picture (positioned by the controller): a pennant in the place's colour. `seen`: the name drawn. */
export function stopHtml(/** @type {Stop} */ s, seen = s.name) {
  const shut = !s.open;
  return `<button type="button" class="wwm-stop${shut ? ' shut' : ''}${shut && s.canOpen ? ' can' : ''}${s.selected ? ' here' : ''}${s.next ? ' next' : ''}" data-wwm-stop="${escapeHtml(s.id)}" aria-label="${escapeHtml(flagLabel(s))}">`
    + `<span class="wwm-pin" aria-hidden="true" style="--wwm-flag:${escapeHtml(s.color)}">${escapeHtml(flagIcon(s))}</span><span class="wwm-name" aria-hidden="true">${escapeHtml(seen)}</span></button>`;
}

/** The bar under the map: the list, the whole map (close up when zoomed out), and "back to cat" while the view is moved off her. */
export function barHtml(/** @type {{ listOpen?: boolean, whole?: boolean, hasScene?: boolean, back?: boolean, listFirst?: boolean }} */ { listOpen, whole, hasScene, back = false, listFirst = false }) {
  const mapWord = listFirst && listOpen && hasScene; // the list-first trial: while the list is up, the same button is the way to the map
  return `<button type="button" class="wwm-btn" data-wwm-list aria-expanded="${!!listOpen}">${mapWord ? '🗺️' : '🗒️'} ${escapeHtml(phrase(mapWord ? 'wwm.map' : 'wwm.list'))}</button>`
    + (hasScene ? `<button type="button" class="wwm-btn" data-wwm-whole aria-pressed="${!!whole}">${whole ? '🐾' : '🔭'} ${escapeHtml(phrase(whole ? 'wwm.near' : 'wwm.whole'))}</button>` : '')
    + (hasScene && back ? `<button type="button" class="wwm-btn" data-wwm-back>🐈 ${escapeHtml(phrase('wwm.back'))}</button>` : '');
}

/**
 * Every place, to tap straight in: a place she can walk starts it (Go), a shut one shows its card. List-first (?maplist=first): the
 * place she stands at is the first row and a big button above the rows goes straight back to it (the same data-dr-place button).
 */
export function listHtml(/** @type {import('./model.js').WalkModel} */ model, { first = false } = {}) {
  const hereStop = first ? model.stops.find((s) => s.selected && s.open) : undefined;
  const stops = hereStop ? [hereStop, ...model.stops.filter((s) => s !== hereStop)] : model.stops;
  const rows = stops.map((s) => {
    const sid = escapeHtml(s.id);
    const here = s.selected && s.open;
    const line = s.open ? (here ? phrase('wwm.today') : '') : (s.mapLine || s.line || phrase('wwm.locked'));
    return `<li><button type="button" class="wwm-row${s.open ? '' : s.canOpen ? ' shut can' : ' shut'}${here ? ' here' : ''}" ${s.open ? 'data-dr-place' : 'data-wwm-show'}="${sid}"><span class="wwm-row-pin" aria-hidden="true">${s.open ? (here ? '🐾' : '▸') : '🔒'}</span>`
      + `<span class="wwm-row-name">${escapeHtml(s.name)}</span>${line ? `<small>${escapeHtml(line)}</small>` : ''}</button></li>`;
  });
  const last = hereStop ? `<button type="button" class="wwm-lastplace" data-dr-place="${escapeHtml(hereStop.id)}">🐾 ${escapeHtml(phrase('wwm.lastplace'))}: ${escapeHtml(hereStop.name)}</button>` : '';
  return `<div class="wwm-list" role="dialog" aria-labelledby="wwm-list-title"><div class="wwm-list-head"><h3 id="wwm-list-title">${escapeHtml(phrase('wwm.list.title'))}</h3>`
    + `<button type="button" class="wwm-x" data-wwm-list-close aria-label="${escapeHtml(phrase('wwm.list.back'))}">✕</button></div>${last}<ul>${rows.join('')}</ul></div>`;
}
