// The world map's HTML: a place's flag over the picture, the bar and the list (the picture card is card.js). Pure strings (no DOM), every word
// through the phrase table and every name and number through escapeHtml, so a test can read what a child would be offered.
import { escapeHtml } from '../escapehtml.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { LINES } from './words.js';
import { landsOn } from '../landsflag.js';
import { LAND_LINES } from '../maplandwords.js';
import { landscapeOn } from '../landscapeflag.js';
import { listRowHtml, lastPlaceHtml } from './listrow.js';

addPhrases(LINES);
addPhrases(LAND_LINES);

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
  return `<button type="button" class="wwm-stop${shut ? ' shut' : ''}${s.selected ? ' here' : ''}${s.next ? ' next' : ''}" data-wwm-stop="${escapeHtml(s.id)}" aria-label="${escapeHtml(flagLabel(s))}">`
    + `<span class="wwm-pin" aria-hidden="true" style="--wwm-flag:${escapeHtml(s.color)}">${escapeHtml(flagIcon(s))}</span><span class="wwm-name" aria-hidden="true">${escapeHtml(seen)}</span></button>`;
}

/** The bar under the map: the list and the whole map (close up when zoomed out). "Back to my cat" is on the map (controls.js). */
export function barHtml(/** @type {{ listOpen?: boolean, whole?: boolean, hasScene?: boolean, listFirst?: boolean }} */ { listOpen, whole, hasScene, listFirst = false }) {
  const mapWord = listFirst && listOpen && hasScene; // the list-first trial: while the list is up, the same button is the way to the map
  return `<button type="button" class="wwm-btn" data-wwm-list aria-expanded="${!!listOpen}">${mapWord ? '🗺️' : '🗒️'} ${escapeHtml(phrase(mapWord ? 'wwm.map' : 'wwm.list'))}</button>`
    + (landsOn() && !landscapeOn() ? `<button type="button" class="wwm-btn" data-wwm-lands>🗺️ ${escapeHtml(phrase('wwm.lands'))}</button>` : '')
    + (hasScene ? `<button type="button" class="wwm-btn" data-wwm-whole>${whole ? '🐾' : '🔭'} ${escapeHtml(phrase(whole ? 'wwm.near' : 'wwm.whole'))}</button>` : '');
}

/**
 * Every place, to tap straight in: a place she can walk starts it (Go), a shut one shows its card. List-first (?maplist=first): the
 * place she stands at is the first row and a big button above the rows goes straight back to it (the same data-dr-place button).
 */
/** @type {null | ((model: import('./model.js').WalkModel, o: { first: boolean }) => string)} */
let grouped = null;
/** The grouped list (?landscape=1) loads lazily: whoever loads it hands it in here. */
export function useGroupedList(/** @type {typeof grouped} */ fn) { grouped = fn; }
export function listHtml(/** @type {import('./model.js').WalkModel} */ model, { first = false } = {}) {
  if (landscapeOn() && grouped) return grouped(model, { first });
  const hereStop = first ? model.stops.find((s) => s.selected && s.open) : undefined;
  const stops = hereStop ? [hereStop, ...model.stops.filter((s) => s !== hereStop)] : model.stops;
  const last = lastPlaceHtml(hereStop);
  return `<div class="wwm-list" role="dialog" aria-labelledby="wwm-list-title"><div class="wwm-list-head"><h3 id="wwm-list-title">${escapeHtml(phrase('wwm.list.title'))}</h3>`
    + `<button type="button" class="wwm-x" data-wwm-list-close aria-label="${escapeHtml(phrase('wwm.list.back'))}">✕</button></div>${last}<ul>${stops.map(listRowHtml).join('')}</ul></div>`;
}
