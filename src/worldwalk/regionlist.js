// The landscape map's "All places" list (?landscape=1): the same rows, grouped by region, one labelled section each. Pure strings.
// A place with no row in PLACES goes to "More places", never lost. The World Tour group shows only while the balloon's door is installed.
import { escapeHtml } from '../escapehtml.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { REGION_LINES, regionName } from '../landscapewords.js';
import { REGION_IDS, regionOf } from '../mapregions.js';
import { tourSeam } from '../tourflag.js';
import { STOPS } from '../tour/stops.js';
import { tourWords } from '../tour/words.js';
import { listRowHtml, lastPlaceHtml } from './listrow.js';

addPhrases(REGION_LINES);

/** @typedef {import('./listrow.js').Stop} Stop */

/** Paint the list anew; the row that had the focus gets it back (a pad's ring stays on the list). */
export function repaintKeepingFocus(/** @type {Element} */ slot, /** @type {Document} */ doc, /** @type {() => void} */ paint) {
  const had = slot.contains(doc.activeElement);
  paint();
  if (had) /** @type {HTMLElement | null} */ (slot.querySelector('.wwm-row.here, .wwm-row'))?.focus?.({ preventScroll: true });
}

/** The World Tour stops on offer as rows ([] unless the door is installed; the practice stop is not a place). */
export function tourRows(search = globalThis.location?.search ?? '') {
  if (!tourSeam.open) return [];
  const names = tourWords().names;
  return STOPS.filter((s) => !s.practice && s.flag(search) && names[s.id]).map((s) => ({ id: s.id, name: names[s.id] }));
}

function sectionHtml(/** @type {string} */ id, /** @type {string} */ title, /** @type {string[]} */ rows, /** @type {string} */ count) {
  return `<section class="wwm-reglist" aria-labelledby="wwm-region-${id}"><h4 id="wwm-region-${id}">${escapeHtml(title)}</h4>`
    + `${count ? `<small class="wwm-region-count">${escapeHtml(count)}</small>` : ''}<ul>${rows.join('')}</ul></section>`;
}

export function groupedListHtml(/** @type {import('./model.js').WalkModel} */ model, { first = false, tour = tourRows() } = {}) {
  const hereStop = first ? model.stops.find((s) => s.selected && s.open) : undefined;
  /** @type {Map<string, Stop[]>} */
  const groups = new Map();
  for (const s of model.stops) {
    const r = regionOf(s.id) ?? 'other';
    groups.set(r, [...(groups.get(r) ?? []), s]);
  }
  const order = [...REGION_IDS, 'other'].filter((r) => groups.has(r));
  if (hereStop) {
    const home = regionOf(hereStop.id) ?? 'other';
    order.splice(order.indexOf(home), 1);
    order.unshift(home);
  }
  const parts = order.map((r) => {
    let stops = /** @type {Stop[]} */ (groups.get(r));
    if (hereStop && stops.includes(hereStop)) stops = [hereStop, ...stops.filter((s) => s !== hereStop)];
    return sectionHtml(r, regionName(r), stops.map(listRowHtml), phrase('region.open', stops.filter((s) => s.open).length, stops.length));
  });
  if (tour.length) {
    const rows = tour.map((t) => `<li><button type="button" class="wwm-row" data-wwm-tour="${escapeHtml(t.id)}"><span class="wwm-row-pin" aria-hidden="true">🎈</span>`
      + `<span class="wwm-row-name">${escapeHtml(t.name)}</span></button></li>`);
    parts.push(sectionHtml('tour', tourWords().atlas, rows, ''));
  }
  return `<div class="wwm-list" role="dialog" aria-labelledby="wwm-list-title"><div class="wwm-list-head"><h3 id="wwm-list-title">${escapeHtml(phrase('wwm.list.title'))}</h3>`
    + `<button type="button" class="wwm-x" data-wwm-list-close aria-label="${escapeHtml(phrase('wwm.list.back'))}">✕</button></div><div class="wwm-groups" style="flex: 1 1 auto; overflow-y: auto; padding: 4px 8px">${lastPlaceHtml(hereStop)}${parts.join('')}</div></div>`;
}
