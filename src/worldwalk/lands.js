// The walkable map's Lands list (lands on, src/landsflag.js): every land of the bigger map besides the one she walks, with its name and
// whether it has a place yet, so an empty land opens to a calm card instead of nothing. A lazy chunk of its own (index.js asks for it
// when the Lands button is pressed). Pure strings: every word through the phrase table, every name through escapeHtml.
import { escapeHtml } from '../escapehtml.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { LAND_LINES } from '../maplandwords.js';
import { MAPLANDS } from '../maplands.js';
import { CARD_LINES } from './cardwords.js';

addPhrases(LAND_LINES);
addPhrases(CARD_LINES);

/** The lands to list: all but the virtual atlas (the balloon's) and the Home Land (the map itself). */
export const landKeys = () => Object.keys(MAPLANDS).filter((k) => k !== 'atlas' && k !== 'homeLand');

const lineOf = (/** @type {string} */ key) => {
  const n = /** @type {Record<string, { ids: readonly string[] }>} */ (MAPLANDS)[key]?.ids.length ?? 0;
  return n ? phrase('land.some', n) : phrase('land.empty');
};

/** The list: one row for each land; a row opens that land's card. */
export function landsListHtml() {
  const rows = landKeys().map((k) => `<li><button type="button" class="wwm-row" data-wwm-land="${escapeHtml(k)}"><span class="wwm-row-pin" aria-hidden="true">🗺️</span>`
    + `<span class="wwm-row-name">${escapeHtml(phrase(`land.name.${k}`))}</span><small>${escapeHtml(lineOf(k))}</small></button></li>`);
  return `<div class="wwm-list wwm-lands" role="dialog" aria-labelledby="wwm-lands-title"><div class="wwm-list-head"><h3 id="wwm-lands-title">${escapeHtml(phrase('wwm.lands.title'))}</h3>`
    + `<button type="button" class="wwm-x" data-wwm-lands-close aria-label="${escapeHtml(phrase('wwm.close'))}">✕</button></div><ul>${rows.join('')}</ul></div>`;
}

/** A land's card: its name and a calm line. */
export function landCardHtml(/** @type {string} */ key) {
  if (!landKeys().includes(key)) return '';
  return `<div class="wwm-card wwm-landcard" role="dialog" aria-labelledby="wwm-card-name" data-wwm-land-card="${escapeHtml(key)}"><div class="wwm-pic wwm-land-pic" style="--wwm-flag:#8fb7cf"></div>`
    + `<div class="wwm-card-body"><h3 id="wwm-card-name">${escapeHtml(phrase(`land.name.${key}`))}</h3><p class="wwm-card-line">${escapeHtml(lineOf(key))}</p></div>`
    + `<button type="button" class="wwm-x" data-wwm-land-close aria-label="${escapeHtml(phrase('wwm.close'))}">✕</button></div>`;
}
