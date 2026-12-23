// The landscape map, drawn flat (Change place with ?landscape=1; slice 2 of docs/superpowers/plans/2026-12-21-landscape-map.md,
// its own plan 2026-12-22-landscape-2d.md). One continent from src/mapregions.js: sea and shallows, the ground picture
// (ui/landscapeland.js) under the coast, ranges, rivers, the lake, her board's lake and island moved with her places, roads,
// boats and paths, a name on every place that is on (ui/landscapelabels.js), region badges and the World Tour's balloon badge.
// Lazy: ui/mappan.js (the sheet kit) fills the start-up shell from ui/territorymap.js with this. A place the model does not
// have (not on in this game, or a secret not found yet) is not drawn, nor any road to it: never an open door.
import './landscapemap.css';
import { COAST, ISLES, RANGES, RIVERS, LAKE, ROADS, FRAME } from '../mapregions.js';
import { escapeHtml } from '../escapehtml.js';
import { ICON, STREET_ICON, CAMP_MARK } from './territorymap.js';
import { LS_HIT_R, STAR_HIT_R, fitBoard, spotOf, regionAt, LAND_REGIONS } from './landscapeframe.js';
import { layoutLabels, textWidth, pickNames, labelRect, NAME_FONT, HOME_FONT, DOT_R } from './landscapelabels.js';
import { paintLand } from './landscapeland.js';
import { peaksHtml } from './landscapepeaks.js';
import { glyphsHtml } from './landscapeglyphs.js';
import { tourOn } from '../tourflag.js';

const n = (/** @type {number} */ v) => Math.round(v * 10) / 10;
/** @param {readonly number[]} p */
const pt = (p) => `${n(p[0])} ${n(p[1])}`;
const BEYOND = 6000;

// Region names and badges (the words move to both word sets in slice 5); `at` is where the badge and the caption sit.
/** @type {Record<string, { name: string, short: string, icon: string, at: [number, number] }>} */
export const REGION_LOOK = {
  home: { name: 'Home Land', short: 'Home', icon: '🏡', at: [2560, 1000] },
  farm: { name: 'Farm and flower country', short: 'Farms', icon: '🌻', at: [3240, 800] },
  snow: { name: 'Snow and ice', short: 'Snow', icon: '❄️', at: [2240, 140] },
  mountains: { name: 'Mountains and big forests', short: 'Mountains', icon: '🌲', at: [560, 1180] },
  drylands: { name: 'Drylands', short: 'Drylands', icon: '🏜️', at: [1640, 2900] },
  jungle: { name: 'Jungle and warm rivers', short: 'Jungle', icon: '🌴', at: [3420, 3120] },
  coast: { name: 'Coast and islands', short: 'Coast', icon: '⚓', at: [4250, 1980] },
  sky: { name: 'The Sky', short: 'Sky', icon: '☁️', at: [4240, 240] },
};
export const TOUR_AT = Object.freeze([4480, 2980]);

// ---- shapes ----

/** A smooth line through points (closed: all the way round). @param {readonly (readonly number[])[]} p @param {boolean} closed */
export function smooth(p, closed) {
  const mid = (/** @type {readonly number[]} */ a, /** @type {readonly number[]} */ b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (p.length < 3) return `M${p.map(pt).join(' L')}`;
  if (closed) {
    let d = `M${pt(mid(p[p.length - 1], p[0]))}`;
    for (let i = 0; i < p.length; i++) d += ` Q${pt(p[i])} ${pt(mid(p[i], p[(i + 1) % p.length]))}`;
    return `${d} Z`;
  }
  let d = `M${pt(p[0])}`;
  for (let i = 1; i < p.length - 1; i++) d += ` Q${pt(p[i])} ${pt(mid(p[i], p[i + 1]))}`;
  return `${d} L${pt(p[p.length - 1])}`;
}
/** @param {...number} k */
function hash(...k) {
  let h = 2166136261;
  for (const v of k) { h ^= Math.round(v) + 0x8000; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return (h >>> 0) / 4294967296;
}
// An island: an ellipse with a hand-drawn wobble.
/** @param {readonly number[]} isle */
function islePath([x, y, rx, ry]) {
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, s = hash(x, y) * 6;
    const k = 1 + 0.08 * Math.sin(3 * a + s) + 0.05 * Math.sin(5 * a + 2 * s);
    pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  return smooth(pts, true);
}
// The coast, a little rougher than its points: each stretch gets a gentle bend of its own.
function coastPath() {
  const p = [];
  for (let i = 0; i < COAST.length; i++) {
    const a = COAST[i], b = COAST[(i + 1) % COAST.length];
    p.push(a);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), w = (hash(a[0], a[1]) - 0.5) * Math.min(60, len * 0.14);
    p.push([(a[0] + b[0]) / 2 - ((b[1] - a[1]) / len) * w, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / len) * w]);
  }
  return smooth(p, true);
}
export const LAND_D = `${coastPath()} ${ISLES.map(islePath).join(' ')}`;

const PEAKS = peaksHtml();

// ---- what this game has ----

/** @typedef {{ id: string, areaId: string, name: string, x: number, y: number, kind?: string, status?: string, locked?: boolean, far?: boolean, selected?: boolean, canOpen?: boolean, line?: string, mapLine?: string, camp?: { color: string, mine?: boolean, ally?: boolean } | null, mochi?: boolean, story?: boolean }} Region */
/** @typedef {{ regions: Region[], island?: { areaId: string, name: string, line?: string, outline: number[][], locked?: boolean, selected?: boolean, status?: string }, star?: { x: number, y: number }, lake?: number[][], pond?: { x: number, y: number, r: number }, river?: number[][], bridge?: number[][] }} MapModel */
/** @typedef {Region & { mx: number, my: number, region: string }} Placed */

/** The model's places that stand on the landscape map, each at its spot; World Tour stops leave the land (spec section 7). @param {MapModel} model @returns {Placed[]} */
export function landscapePlaces(model) {
  /** @type {Placed[]} */
  const out = [];
  for (const r of model.regions ?? []) {
    const at = spotOf(r.areaId);
    const region = regionAt(r.areaId);
    if (at && region) out.push({ ...r, mx: at[0], my: at[1], region });
  }
  return out;
}

/** The ways drawn for these places: both ends on the map; a beam needs only its sky end (it rises from its host). @param {Set<string>} shown */
export function roadsFor(shown) {
  return ROADS.filter((r) => shown.has(r.from) && shown.has(r.to));
}

/** @param {import('../mapregions.js').Road} r */
function roadPoints(r) {
  const a = /** @type {[number, number]} */ (spotOf(r.from)), b = /** @type {[number, number]} */ (spotOf(r.to));
  if (r.via) return [a, ...r.via, b];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), w = (hash(a[0], b[0], a[1]) - 0.5) * len * 0.16;
  return [a, [(a[0] + b[0]) / 2 - ((b[1] - a[1]) / len) * w, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / len) * w], b];
}
/** @param {Set<string>} shown */
function roadsHtml(shown) {
  const by = /** @type {Record<string, string[]>} */ ({ road: [], boat: [], path: [], secret: [], beam: [] });
  for (const r of roadsFor(shown)) {
    if (r.kind === 'beam') {
      const [x, y] = /** @type {[number, number]} */ (spotOf(r.from));
      by.beam.push(`M${n(x)} ${n(y - 30)} L${n(x)} ${n(y - 330)}`);
    } else by[r.kind].push(smooth(roadPoints(r), false));
  }
  const g = (/** @type {string} */ cls, /** @type {string[]} */ ds) => (ds.length ? `<path class="${cls}" d="${escapeHtml(ds.join(' '))}"/>` : '');
  return `<g class="wm-roads ls-roads">${g('ls-boat', by.boat)}${g('ls-road-edge', by.road)}${g('ls-road', by.road)}${g('ls-path', by.path)}${g('ls-secret', by.secret)}`
    + `${g('ls-beam-glow', by.beam)}${g('ls-beam', by.beam)}</g>`;
}

// ---- names ----

const MARK = 50; // a camp's, Mochi's, a story's or an open padlock's badge beside a name
/** @param {Placed} p */
const marksOf = (p) => (p.canOpen ? 1 : 0) + (p.camp ? 1 : 0) + (p.mochi ? 1 : 0) + (p.story ? 1 : 0);
/** @param {Placed} p */
const nameOf = (p) => `${/** @type {Record<string, string>} */ (ICON)[p.id] ?? /** @type {Record<string, string>} */ (STREET_ICON)[p.id] ?? ''} ${p.locked && !p.far ? '🔒 ' : ''}${p.name}`.trim();
/** @param {Placed[]} places @param {{ x: number, y: number, name: string } | null} isle */
export function labelsFor(places, isle) {
  return layoutLabels([
    ...places.map((p) => ({ id: p.areaId, x: p.mx, y: p.my, lines: [nameOf(p)], font: p.areaId === 'neighborhood' ? HOME_FONT : NAME_FONT, extra: marksOf(p) * MARK, home: p.areaId === 'neighborhood' })),
    ...(isle ? [{ id: 'island', x: isle.x, y: isle.y, lines: [isle.name], font: 38 }] : []),
  ]);
}

/** @param {Placed} p @param {number} x @param {number} y */
function marksHtml(p, x, y) {
  const out = [];
  let at = x;
  const badge = (/** @type {string} */ inner, /** @type {string} */ cls) => { const s = `<g class="${cls}"><circle class="tm-camp-badge" cx="${n(at)}" cy="${n(y)}" r="21" fill="${CAMP_MARK.badge}" stroke="${CAMP_MARK.edge}"/>${inner}</g>`; at += MARK; return s; };
  if (p.canOpen) out.push(badge(`<text x="${n(at)}" y="${n(y + 9)}" text-anchor="middle" font-size="26">🔓</text>`, 'wm-open-badge'));
  if (p.camp) {
    const c = p.camp, ring = c.mine ? CAMP_MARK.mine : CAMP_MARK.ally;
    out.push(badge(`${c.mine || c.ally ? `<circle cx="${n(at)}" cy="${n(y)}" r="24" fill="none" stroke="${ring}" stroke-width="5"/>` : ''}<path class="tm-camp-dome" fill="${escapeHtml(c.color)}" d="M${n(at - 14)} ${n(y + 8)} A14 14 0 0 1 ${n(at + 14)} ${n(y + 8)} Z"/>`, `tm-camp${c.mine ? ' mine' : ''}`));
  }
  if (p.mochi) out.push(badge(`<circle cx="${n(at)}" cy="${n(y + 1)}" r="12" fill="#8d8a86"/>`, 'tm-mochi'));
  if (p.story) out.push(badge(`<text x="${n(at)}" y="${n(y + 9)}" text-anchor="middle" font-size="26">📖</text>`, 'tm-story'));
  return out.join('');
}
/** @param {import('./landscapelabels.js').LabelOut} l @param {string} inner @param {number} ax @param {number} ay */
function wordsHtml(l, inner, ax, ay, extra = 0) {
  const lh = l.font * 1.18, top = l.cy - (l.lines.length * lh) / 2, tx = l.cx - extra / 2; // (the words left of the marks)
  const text = l.lines.map((t, i) => `<tspan x="${n(tx)}" y="${n(top + lh * i + l.font * 0.92)}">${escapeHtml(t)}</tspan>`).join('');
  return `<g class="wm-words" data-ax="${n(ax)}" data-ay="${n(ay)}" data-box="${n(l.cx - l.w / 2)} ${n(l.cy - l.h / 2)} ${n(l.cx + l.w / 2)} ${n(l.cy + l.h / 2)}"><rect class="ls-plate" x="${n(l.cx - l.w / 2)}" y="${n(l.cy - l.h / 2)}" width="${n(l.w)}" height="${n(l.h)}" rx="${n(l.h / 2.4)}"/>`
    + `<text class="tm-label tm-name" text-anchor="middle" font-size="${n(l.font)}">${text}</text>${inner}</g>`;
}

/** A line broken at spaces into pieces of at most 22 letters. @param {string} text */
function shortLines(text) {
  const out = [];
  let cur = '';
  for (const w of String(text).split(' ')) { if (cur && cur.length + 1 + w.length > 22) { out.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w; }
  return cur ? [...out, cur] : out;
}
const stateOf = (/** @type {Region} */ r) => `${r.status ?? 'built'}${r.locked ? ' locked' : ''}${r.selected ? ' sel' : ''}`;
const cueOf = (/** @type {Region} */ r) => (r.far ? ' data-far=""' : r.canOpen ? ' data-open=""' : '');

/** @param {Placed} p @param {import('./landscapelabels.js').LabelOut | undefined} l */
function placeHtml(p, l) {
  const { mx: x, my: y } = p, home = p.areaId === 'neighborhood';
  const dot = home
    ? `<circle class="ls-home" cx="${n(x)}" cy="${n(y)}" r="${DOT_R * 1.5}"/><path class="ls-home-roof" d="M${n(x - 20)} ${n(y + 4)} L${n(x)} ${n(y - 18)} L${n(x + 20)} ${n(y + 4)} Z M${n(x - 12)} ${n(y + 2)} h24 v15 h-24 Z"/>`
    : `<circle class="ls-dot" cx="${n(x)}" cy="${n(y)}" r="${DOT_R}"/>`;
  const glow = p.canOpen ? `<circle class="ls-open" cx="${n(x)}" cy="${n(y)}" r="58"/>` : '';
  const line = p.mapLine ?? p.line;
  // the lock line, under the name (shown only well zoomed in, ui/landscapemap.css), in short lines that shrink with the name
  const lineHtml = l && line && p.locked && !p.far ? `<text class="tm-label tm-line ls-line" text-anchor="middle" font-size="30">${shortLines(line).map((t, i) => `<tspan x="${n(l.cx)}" y="${n(l.cy + l.h / 2 + 34 + 34 * i)}">${escapeHtml(t)}</tspan>`).join('')}</text>` : '';
  const words = l ? wordsHtml(l, marksHtml(p, l.cx + l.w / 2 - marksOf(p) * MARK + MARK / 2 - 10, l.cy) + lineHtml, x, y, marksOf(p) * MARK) : '';
  return `<g class="tm-region ls-place ${escapeHtml(stateOf(p))}${home ? ' ls-home-place' : ''}"${cueOf(p)} data-region="${escapeHtml(p.id)}" data-dr-map-place="${escapeHtml(p.areaId)}" data-ls-region="${escapeHtml(p.region)}"`
    + ` data-x="${n(x)}" data-y="${n(y)}" role="button" tabindex="0" aria-label="${escapeHtml(`${p.name}: ${p.line ?? ''}`)}">`
    + `<circle class="tm-hit" cx="${n(x)}" cy="${n(y)}" r="${LS_HIT_R}"/>${glow}${dot}${words}</g>`;
}

// Her board's lake, river, pond and bridge, moved with her places; the island is a button of its own (a second way into the Pines).
/** @param {MapModel} m */
function boardHtml(m) {
  const fit = (/** @type {number[][]} */ ps) => ps.map(fitBoard);
  const water = (m.river ? `<path class="ls-river-bank" d="${smooth(fit(m.river), false)}"/><path class="ls-river ls-her-river" d="${smooth(fit(m.river), false)}"/>` : '')
    + (m.lake ? `<path class="ls-lake" d="${smooth(fit(m.lake), true)}"/>` : '')
    + (m.pond ? `<circle class="ls-lake" cx="${n(fitBoard([m.pond.x, m.pond.y])[0])}" cy="${n(fitBoard([m.pond.x, m.pond.y])[1])}" r="${n(m.pond.r)}"/>` : '');
  const bridge = m.bridge ? `<path class="ls-bridge" d="M${pt(fitBoard(m.bridge[0]))} L${pt(fitBoard(m.bridge[1]))}"/>` : '';
  return `<g class="ls-board">${water}${bridge}</g>`;
}
/** @param {MapModel} m @param {import('./landscapelabels.js').LabelOut | undefined} l */
function islandHtml(m, l) {
  const isl = m.island, star = m.star;
  if (!isl || !star) return '';
  const [x, y] = fitBoard([star.x, star.y]);
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 7 : 17; pts.push(`${n(x + Math.cos(a) * r)},${n(y + Math.sin(a) * r)}`); }
  return `<g class="tm-region ls-isle ${escapeHtml(stateOf(/** @type {Region} */ (/** @type {unknown} */ (isl))))}" data-region="island" data-dr-map-place="${escapeHtml(isl.areaId)}" data-x="${n(x)}" data-y="${n(y)}" role="button" tabindex="0" aria-label="${escapeHtml(`${isl.name}: ${isl.line ?? ''}`)}">`
    + `<path class="tm-island" d="${smooth(isl.outline.map(fitBoard), true)}"/><polygon class="tm-star" points="${pts.join(' ')}"/>`
    + `${l ? wordsHtml(l, '', x, y) : ''}<circle class="tm-hit" cx="${n(x)}" cy="${n(y)}" r="${STAR_HIT_R}"/></g>`;
}

// ---- badges ----

// Drawn in screen pixels round their spot: the pan scales each by 1 / its scale (ui/mappan.js), so a badge is the same size at
// every zoom: a 48 px disc (over the 44 px a finger needs) with the region's icon, and its name under it.
/** @param {string} key a region, or 'tour' for the World Tour's balloon @param {string} name @param {string} short @param {string} icon @param {readonly number[]} at */
function badgeHtml(key, name, short, icon, at) {
  const attrs = key === 'tour' ? 'data-ls-tour="" data-map-spot=""' : `data-land="${escapeHtml(key)}"`;
  return `<g class="wm-badge ls-badge" ${attrs} data-x="${n(at[0])}" data-y="${n(at[1])}" data-ls-px="" transform="translate(${n(at[0])} ${n(at[1])}) scale(10)" role="button" tabindex="0" aria-label="${escapeHtml(name)}">`
    + `<circle class="wm-badge-bg ls-badge-disc" r="24"/><text class="ls-badge-icon" y="8" text-anchor="middle" font-size="22">${escapeHtml(icon)}</text>`
    + `<text class="ls-badge-name ls-short" y="44" text-anchor="middle">${escapeHtml(short)}</text><text class="ls-badge-name ls-full" y="44" text-anchor="middle">${escapeHtml(name)}</text>`
    + '<circle class="tm-hit" r="30"/></g>';
}
/** @param {Placed[]} places */
function badgesHtml(places) {
  const used = new Set(places.map((p) => p.region));
  const regions = [...LAND_REGIONS, 'sky'].filter((r) => used.has(r));
  return `<g class="wm-badges ls-badges">${regions.map((r) => { const b = REGION_LOOK[r]; return badgeHtml(r, b.name, b.short, b.icon, b.at); }).join('')}`
    + (tourOn() ? badgeHtml('tour', 'World Tour', 'World Tour', '🎈', TOUR_AT) : '') + '</g>';
}

// The Sky: a bank of cloud out over the north-east sea, under Skyreach and the Moon.
function cloudsHtml() {
  const c = [];
  for (let i = 0; i < 16; i++) c.push(`<circle cx="${n(3880 + i * 46 + hash(i, 1) * 30)}" cy="${n(470 + Math.sin(i * 1.3) * 60 + hash(i, 2) * 40)}" r="${n(70 + hash(i, 3) * 60)}"/>`);
  return `<g class="ls-clouds">${c.join('')}</g>`;
}

/**
 * The whole map, one SVG string (the pan only moves its viewBox and sizes its words). Every place a keyboard button with a
 * screen-reader label, so the map is a group, never role="img".
 * @param {MapModel} model
 */
export function renderLandscapeHtml(model) {
  const places = landscapePlaces(model);
  const shown = new Set(places.map((p) => p.areaId));
  const star = model.star && model.island ? fitBoard([model.star.x, model.star.y]) : null;
  const labels = labelsFor(places, star && model.island ? { x: star[0], y: star[1], name: model.island.name } : null);
  const shallow = [150, 84, 34].map((w, i) => `<path class="ls-shallow ls-shallow-${i}" d="${LAND_D}" stroke-width="${w}"/>`).join('');
  const rivers = RIVERS.map((r) => `<path class="ls-river-bank" d="${smooth(r, false)}"/><path class="ls-river" d="${smooth(r, false)}"/>`).join('');
  const F = FRAME;
  return `<svg viewBox="${F.x} ${F.y} ${F.w} ${F.h}" class="territory-map world-map ls-map" data-landscape="" data-ls-filled="" data-tier="land" role="group" aria-label="Map of the world" xmlns="http://www.w3.org/2000/svg">`
    + `<defs><clipPath id="ls-land"><path d="${LAND_D}"/></clipPath><linearGradient id="ls-sea" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#2d6a96"/><stop offset="1" stop-color="#245a84"/></linearGradient></defs>`
    + `<rect class="ls-sea" x="${-BEYOND}" y="${-BEYOND}" width="${F.w + 2 * BEYOND}" height="${F.h + 2 * BEYOND}" fill="url(#ls-sea)"/>${shallow}`
    + `<path class="ls-beach" d="${LAND_D}"/><path class="ls-coast" d="${LAND_D}"/><path class="ls-ground" d="${LAND_D}"/>`
    + `<image class="ls-picture" data-ls-land="" x="${F.x}" y="${F.y}" width="${F.w}" height="${F.h}" preserveAspectRatio="none" clip-path="url(#ls-land)"/>`
    + `${cloudsHtml()}<g class="ls-peaks" clip-path="url(#ls-land)">${PEAKS}</g>${glyphsHtml([...labels.values()].map(labelRect), roadsFor(shown).filter((r) => r.kind !== 'beam').map(roadPoints))}`
    + `<g class="ls-water">${rivers}<ellipse class="ls-lake" cx="${LAKE.x}" cy="${LAKE.y}" rx="${LAKE.rx}" ry="${LAKE.ry}"/></g>${boardHtml(model)}`
    + `${roadsHtml(shown)}${places.map((p) => placeHtml(p, labels.get(p.areaId))).join('')}${islandHtml(model, labels.get('island'))}${badgesHtml(places)}</svg>`;
}

/** Fills the drawn map's ground picture (once painted, the same picture for every render). @param {Element} svg */
export function paintGround(svg) {
  const img = svg.querySelector('image[data-ls-land]');
  const doc = svg.ownerDocument;
  if (!img || !doc) return;
  const url = paintLand(doc);
  if (url) /** @type {SVGImageElement} */ (/** @type {unknown} */ (img)).href.baseVal = url; // (our own canvas's picture, a data: address; docs/csp.md allows img-src data:)
}

// The pan's side: names keep 12 to 15 px on screen at every zoom (never smaller: from afar fewer names, not smaller ones).
// Each is sized about the point of its plate nearest its dot, so it never slides over its own dot. Where they no longer fit
// as laid out, the most important stay (home, today's, a door that opens, the built ones, then the rest) and the others step
// out of sight until there is room; from the furthest out, where a name would be under 7 px drawn, the badges carry the map.
const NAME_PX = 15, MIN_PX = 12;
const rankOf = (/** @type {Element | null} */ g) => {
  const c = g?.classList;
  return !c ? 6 : c.contains('ls-home-place') ? 0 : c.contains('sel') ? 1 : g?.hasAttribute('data-open') ? 2 : c.contains('ls-isle') ? 3.5 : g?.hasAttribute('data-far') ? 5 : c.contains('locked') ? 4 : 3;
};
/** @param {Element} svg @returns {(view: { x: number, y: number, w: number, h: number }, box: { w: number, h: number }, land: number) => void} */
export function keepLandscapeWords(svg) {
  const words = [.../** @type {Iterable<Element>} */ (svg.querySelectorAll?.('.wm-words') ?? [])];
  const badges = [.../** @type {Iterable<Element>} */ (svg.querySelectorAll?.('[data-ls-px]') ?? [])];
  const boxes = words.map((el) => {
    const [x0, y0, x1, y1] = (el.getAttribute('data-box') ?? '').split(' ').map(Number), ax = Number(el.getAttribute('data-ax')), ay = Number(el.getAttribute('data-ay'));
    return { x0, y0, x1, y1, ax, ay, px: Math.min(x1, Math.max(x0, ax)), py: Math.min(y1, Math.max(y0, ay)), rank: rankOf(el.parentElement) };
  });
  let lastB = -1;
  return (view, box, land) => {
    const s = box.w / view.w;
    const k = Math.max(0.25, Math.min(NAME_PX, Math.max(MIN_PX, NAME_FONT * s)) / (NAME_FONT * s));
    const flag = (/** @type {string} */ a, /** @type {boolean} */ on) => (on ? svg.setAttribute(a, '') : svg.removeAttribute(a));
    flag('data-names', NAME_FONT * s >= 7);
    flag('data-wide', box.w >= 700);
    flag('data-lines', s >= land * 2.2);
    const names = svg.hasAttribute('data-names');
    // sized about its own point, then a name whose middle is in view is slid in from the side, never cut in half (as ui/mapnames.js does)
    const pad = 6 / s;
    const placed = boxes.map((o, i) => {
      const x0 = o.px + (o.x0 - o.px) * k, x1 = o.px + (o.x1 - o.px) * k, mid = (x0 + x1) / 2;
      const inView = mid > view.x && mid < view.x + view.w;
      const dx = !inView ? 0 : x0 < view.x + pad ? view.x + pad - x0 : x1 > view.x + view.w - pad ? view.x + view.w - pad - x1 : 0;
      const t = k === 1 && dx === 0 ? '' : `translate(${n(o.px * (1 - k) + dx)} ${n(o.py * (1 - k))}) scale(${Math.round(k * 1000) / 1000})`;
      if (words[i].getAttribute('transform') !== t) words[i].setAttribute('transform', t);
      return { x0: x0 + dx, x1: x1 + dx, y0: o.py + (o.y0 - o.py) * k, y1: o.py + (o.y1 - o.py) * k, x: o.ax, y: o.ay, rank: o.rank };
    });
    const b = 1 / s;
    if (Math.abs(b - lastB) > 1e-4) {
      lastB = b;
      for (const el of badges) el.setAttribute('transform', `translate(${el.getAttribute('data-x')} ${el.getAttribute('data-y')}) scale(${Math.round(b * 1000) / 1000})`);
    }
    const caption = (/** @type {Element} */ el) => {
      const x = Number(el.getAttribute('data-x')), y = Number(el.getAttribute('data-y'));
      const w = (textWidth((el.querySelector(box.w >= 700 ? '.ls-full' : '.ls-short')?.textContent ?? '').toUpperCase(), 15) * 1.15 + 16) * b;
      return { x0: x - w / 2, x1: x + w / 2, y0: y + 26 * b, y1: y + 50 * b };
    };
    const regions = badges.filter((el) => !el.hasAttribute('data-ls-tour'));
    // from afar (wider than the land tier, or names larger than laid out) the region captions keep their place and the names make room
    const far = names && (k > 1 + 1e-6 || s < land);
    const show = far ? pickNames(placed, regions.map(caption), DOT_R + 4, 2 / s) : placed.map(() => true);
    words.forEach((el, i) => { const v = show[i] ? 'visible' : 'hidden'; if (el.getAttribute('visibility') !== v) el.setAttribute('visibility', v); });
    // nearer in, a region's caption steps aside (hides) wherever it would sit on a place's name
    for (const el of badges) {
      const c = caption(el);
      const hit = names && !far && !el.hasAttribute('data-ls-tour') && placed.some((o) => !(o.x1 < c.x0 || o.x0 > c.x1 || o.y1 < c.y0 || o.y0 > c.y1));
      el.setAttribute('visibility', hit ? 'hidden' : 'visible');
    }
  };
}
