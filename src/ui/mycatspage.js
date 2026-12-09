// MY CATS (a Menu sheet, owner 2026-12-08): the cats she made or bought as a grid, to see them and to switch. Nothing else:
// each tile is the cat in the outfit she has on, its name, and "Walking now" on the cat she walks as. One tap on a tile walks as
// that cat and goes home (the tiles carry the home strip's own attributes, so the dressing room's handlers do the switching);
// the last tile is "+ New cat"; "Remove my other cats" sits small at the bottom with its usual confirm card.
// A LAZY file (part of the sheet kit, ui/sheetkit.js). The pictures are snapped after the page is drawn, one throwaway WebGL for
// the missing ones, and kept in memory by cat and outfit; until then (or with no WebGL) a tile shows its coat colour and first letter.
import { escapeHtml } from '../escapehtml.js';
import { phrase } from '../clanphrases.js';
import { customThumbnails } from '../thumbnails.js';
import { lookKey } from '../customcats.js';
import { PAW } from './pawicon.js';
import './mycatspage.css';

/** @typedef {ReturnType<typeof import('./dressingroom.js').buildDressingModel>} Model */
/** @typedef {import('../types/save.js').State} State */
/** @typedef {{ tile: string, key: string, breed: string, look: object | null, wear: Record<string, string>, closeUp: boolean }} Entry */
export const MY_CATS_WORDS = Object.freeze({ title: 'My cats', walking: 'Walking now', add: '＋ New cat' });

const pics = new Map(); // picture key -> data URL (a failed one is not asked for again this session)
const failed = new Set();

/** What she has on: every worn slot but the cat itself, in the save's order. @param {State | null | undefined} state */
export function wornOf(state) {
  const wear = /** @type {Record<string, string>} */ ({});
  for (const [slot, id] of Object.entries(state?.equipped ?? {})) if (slot !== 'cat' && slot !== 'custom' && typeof id === 'string' && id) wear[slot] = id;
  return wear;
}

/** The picture entries of the page, one per tile (a cat's key says its look and the outfit). @param {Model} m the dressing model @param {State} state @returns {Entry[]} */
export function myCatsEntries(m, state) {
  const wear = wornOf(state);
  const w = JSON.stringify(wear);
  const ready = m.cats.filter((c) => c.owned).map((c) => ({ tile: `cat:${c.id}`, key: `mc|${c.id}||${w}`, breed: c.id, look: null, wear, closeUp: false }));
  const own = m.mine.map((c) => {
    const cat = (state?.customCats ?? []).find((x) => x.id === c.id);
    return { tile: `mine:${c.id}`, key: `mc|${c.key.slice(0, c.key.indexOf('|'))}|${cat ? lookKey(cat.look) : ''}|${w}`, breed: c.key.slice(0, c.key.indexOf('|')), look: cat?.look ?? null, wear, closeUp: false };
  });
  return [...ready, ...own];
}

const tilePic = (/** @type {Entry} */ e, /** @type {string} */ name, /** @type {string} */ dot, /** @type {string} */ hex) => {
  const url = pics.get(e.key);
  return url ? `<img src="${escapeHtml(url)}" alt="">` : `<span class="mc-dot" style="--sw:${escapeHtml(hex)}">${escapeHtml(dot || name.charAt(0))}</span>`;
};

/** The page. @param {Model} m the dressing model (src/ui/dressingroom.js buildDressingModel) @param {State} state */
export function renderMyCatsHtml(m, state) {
  const entries = new Map(myCatsEntries(m, state).map((e) => [e.tile, e]));
  const tile = (/** @type {{ id: string, name: string, selected?: boolean }} */ c, /** @type {string} */ kind, /** @type {string} */ hex) => {
    const e = entries.get(`${kind === 'data-dr-cat' ? 'cat' : 'mine'}:${c.id}`);
    return `<button type="button" class="mc-tile${c.selected ? ' on' : ''}" ${kind}="${escapeHtml(c.id)}" aria-pressed="${!!c.selected}">`
      + `<span class="mc-pic" data-mc-key="${escapeHtml(e?.key ?? '')}">${e ? tilePic(e, c.name, '', hex) : ''}</span>`
      + `<span class="mc-name">${escapeHtml(c.name)}</span>${c.selected ? `<span class="mc-now">${escapeHtml(MY_CATS_WORDS.walking)}</span>` : ''}</button>`;
  };
  const tiles = m.cats.filter((c) => c.owned).map((c) => tile(c, 'data-dr-cat', '#c9a66b'))
    .concat(m.mine.map((c) => tile(c, 'data-dr-mine', c.coatHex)));
  const b = m.slotBuy;
  const add = m.canMake ? `<button type="button" class="mc-tile mc-add" data-dr-make><span class="mc-plus" aria-hidden="true">＋</span><span class="mc-name">${escapeHtml(MY_CATS_WORDS.add.replace(/^＋\s*/, ''))}</span></button>`
    : b?.canBuy ? `<button type="button" class="mc-tile mc-add" data-dr-buy-slots><span class="mc-plus" aria-hidden="true">＋</span><span class="mc-name">${escapeHtml(phrase('slots.buy', b.price))} ${PAW}</span></button>`
    : '';
  return `<section class="mycats-section"><h2>${escapeHtml(MY_CATS_WORDS.title)} 🐱</h2>
    <div class="mc-grid">${tiles.join('')}${add}</div>
    ${m.removable ? `<button type="button" class="mc-remove" data-dr-remove-cats>${escapeHtml(phrase('cats.removeOthers'))}</button>` : ''}
  </section>`;
}

/** After the page is drawn: snap the pictures it has not got (once, in one batch) and put each in its tile. Never throws. @param {ParentNode} root @param {Model} m @param {State} state */
export function paintMyCats(root, m, state, snap = customThumbnails) {
  const missing = myCatsEntries(m, state).filter((e) => !pics.has(e.key) && !failed.has(e.key));
  if (missing.length) {
    let got = /** @type {Record<string, string>} */ ({});
    try { got = snap(missing.map(({ key, breed, look, wear, closeUp }) => ({ key, breed, look, wear, closeUp }))) || {}; } catch { got = {}; }
    for (const e of missing) { const url = got[e.key]; if (typeof url === 'string' && url) pics.set(e.key, url); else failed.add(e.key); }
  }
  for (const el of root.querySelectorAll?.('.mc-pic[data-mc-key]') ?? []) {
    const url = pics.get(el.getAttribute('data-mc-key') ?? '');
    if (url && !el.querySelector('img')) el.innerHTML = `<img src="${escapeHtml(url)}" alt="">`;
  }
}

/** For tests. */
export const forgetMyCatsPictures = () => { pics.clear(); failed.clear(); };
