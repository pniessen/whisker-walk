// One row of the "All places" list (shared by the flat list and the landscape map's grouped list). Pure strings.
import { escapeHtml } from '../escapehtml.js';
import { phrase } from '../clanphrases.js';

/** @typedef {ReturnType<typeof import('./model.js').walkMapModel>['stops'][number]} Stop */

export function listRowHtml(/** @type {Stop} */ s) {
  const sid = escapeHtml(s.id);
  const here = s.selected && s.open;
  const line = s.open ? (here ? phrase('wwm.today') : '') : (s.mapLine || s.line || phrase('wwm.locked'));
  return `<li><button type="button" class="wwm-row${s.open ? '' : ' shut'}${here ? ' here' : ''}" ${s.open ? 'data-dr-place' : 'data-wwm-show'}="${sid}"><span class="wwm-row-pin" aria-hidden="true">${s.open ? (here ? '🐾' : '▸') : '🔒'}</span>`
    + `<span class="wwm-row-name">${escapeHtml(s.name)}</span>${line ? `<small>${escapeHtml(line)}</small>` : ''}</button></li>`;
}

/** The "back to the last place" button above the rows (list-first). */
export function lastPlaceHtml(/** @type {Stop | undefined} */ hereStop) {
  return hereStop ? `<button type="button" class="wwm-lastplace" data-dr-place="${escapeHtml(hereStop.id)}">🐾 ${escapeHtml(phrase('wwm.lastplace'))}: ${escapeHtml(hereStop.name)}</button>` : '';
}
