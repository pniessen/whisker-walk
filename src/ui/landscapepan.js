// The landscape map's side of the pan (ui/mappan.js; ?landscape=1 only, lazy): fills the start-up shell from the kept model,
// moves the tap targets and today's place to their landscape spots, and gives the pan the new frame's tiers.
import { keptLandscapeModel } from './territorymap.js';
import { renderLandscapeHtml, paintGround, keepLandscapeWords } from './landscapemap.js';
import { LS_WORLD, LS_HIT_R, STAR_HIT_R, fitBoard, spotOf, regionAt, lsWorldScale, lsLandScale, lsStartView, regionView } from './landscapeframe.js';

/** @typedef {{ x: number, y: number, r: number, areaId?: string, id?: string, selected?: boolean, next?: boolean }} Target */
/** @typedef {{ w: number, h: number }} Box */

/** The shell drawn in full, once per render (a page without DOMParser, such as the test page, keeps the shell). @param {Element} svg */
export function fillLandscape(svg) {
  if (svg.hasAttribute('data-ls-filled')) return;
  const model = keptLandscapeModel();
  if (!model || typeof globalThis.DOMParser !== 'function') return;
  const html = renderLandscapeHtml(/** @type {import('./landscapemap.js').MapModel} */ (model));
  const parsed = new globalThis.DOMParser().parseFromString(html, 'image/svg+xml').documentElement;
  if (parsed.localName !== 'svg') return; // (a drawing that does not parse leaves the shell, never a broken map)
  const doc = svg.ownerDocument;
  svg.replaceChildren(...[...parsed.children].map((c) => doc.importNode(c, true)));
  for (const a of ['class', 'data-ls-filled', 'data-tier']) svg.setAttribute(a, parsed.getAttribute(a) ?? '');
  paintGround(svg);
}

/** Tap targets at their landscape spots; World Tour stops leave the land. The island's star (the one target without an id) moves with her board. @param {Target[]} targets @returns {Target[]} */
export function landscapeTargets(targets) {
  /** @type {Target[]} */
  const out = [];
  for (const t of targets) {
    if (!('id' in t)) { const [x, y] = fitBoard([t.x, t.y]); out.push({ ...t, x, y, r: STAR_HIT_R }); continue; }
    const at = spotOf(t.areaId ?? '');
    if (at) out.push({ ...t, x: at[0], y: at[1], r: LS_HIT_R });
  }
  return out;
}

/**
 * Everything the pan needs to run the landscape map, or null when the map is today's.
 * @param {Element} svg @param {Target[]} targets
 */
export function landscapePan(svg, targets) {
  if (!svg.hasAttribute?.('data-landscape')) return null;
  fillLandscape(svg);
  const moved = landscapeTargets(targets);
  const today = moved.find((t) => t.selected && t.id) ?? moved.find((t) => t.areaId === 'neighborhood');
  const focus = /** @type {[number, number]} */ (today ? [today.x, today.y] : [2270, 1520]);
  const region = today?.areaId ? regionAt(today.areaId) : 'home';
  const words = keepLandscapeWords(svg);
  return {
    world: LS_WORLD, targets: moved, focus,
    world_: (/** @type {Box} */ b) => lsWorldScale(b),
    land: (/** @type {Box} */ b, /** @type {number} */ min) => lsLandScale(b, min),
    start: (/** @type {Box} */ b, /** @type {number} */ min) => lsStartView(b, focus, region, min),
    fly: (/** @type {string} */ key, /** @type {Box} */ b, /** @type {number} */ min) => regionView(key, b, min),
    words: (/** @type {{ x: number, y: number, w: number, h: number }} */ v, /** @type {Box} */ b, /** @type {number} */ min) => words(v, b, lsLandScale(b, min)),
  };
}
