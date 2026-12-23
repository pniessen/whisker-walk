// The map's zoom levels: root.dataset.zoom says near, mid or far (life.css draws each), and far out the places are grouped
// into regions, each a chip with how many of its places are open. A tap on a chip glides to that region at the middle zoom.
// The chips are placed by the same projection as the places' names, stepping aside so they do not cover a place's dot.
import { addPhrases, phrase } from '../../clanphrases.js';
import { LINES } from './words.js';
import { seam } from '../lsseam.js';

addPhrases(LINES);

/** @type {Record<string, () => string>} */
const NAMES = {
  hills: () => phrase('wwm.region.hills'), east: () => phrase('wwm.region.east'), town: () => phrase('wwm.region.town'),
  woods: () => phrase('wwm.region.woods'), shore: () => phrase('wwm.region.shore'), moon: () => phrase('wwm.region.moon'),
};

/** Every place of the map is in exactly one (the Moon floats on its own, so it has its own chip). */
export const REGIONS = Object.freeze({
  hills: [
    'pines',
    'moor',
    'arches',
    'castlehill',
    'snowville',
    'treehouse',
    'skyreach',
    'alpine',
    'aurora',
    'fjord',
    'kettle',
    'himalayantrail',
  ],
  east: [
    'greenhouse',
    'jungle',
    'bamboo',
    'wattle',
    'farm',
    'family',
    'lakefen',
    'nightmarket',
    'greatwall',
    'polder',
    'canallock',
    'windisle',
    'paris',
    'hillpath',
    'tinytown',
  ],
  // (clockbend is conditional; north-east of the River, the Rooftops are its nearest neighbour)
  town: [
    'neighborhood',
    'roofs',
    'gorge',
    'fair',
    'park',
    'clockbend',
  ],
  // (venice is on the west edge by the river: the nearest group; savanna, dunes, granite, terraces and bonebrook are conditional; bonebrook is south-east of the River, the nearest one there)
  woods: [
    'river',
    'woods',
    'crystal',
    'house',
    'venice',
    'savanna',
    'hollow',
    'dunes',
    'granite',
    'terraces',
    'bonebrook',
    'silverleaf',
    'floatingmarket',
    'lavender',
    'templegarden',
    'railwayhalt',
    'piratecove',
    'redrockdesert',
    'redwoodfog',
    'starobservatory',
    'mangroveboardwalk',
    'tidepoolcove',
  ],
  shore: [
    'docks',
    'market',
    'souk',
    'seaside',
    'lighthouse',
    'reef',
    'chimneyvale',
    'canyon',
    'kettlequay',
    'sunreed',
    'cenote',
    'tumbleford',
    'steppe',
    'scentmeadow',
    'scottishhighlands',
  ],
  moon: [
    'moon',
  ],
});
const nameOf = (/** @type {string} */ id) => (seam.parts ? seam.parts.regionName(id) : NAMES[id]());
export const NEAR_BELOW = 0.35, FAR_ABOVE = 0.7;
/** @param {number} t camera.js's zoomT: 0 the close view, 1 the whole map */
export const zoomName = (t) => (t < NEAR_BELOW ? 'near' : t > FAR_ABOVE ? 'far' : 'mid');

/** The regions this map has places in, with their tallies. @param {{ id: string, open: boolean, x: number, z: number, h: number }[]} stops */
export function regionList(stops) {
  if (seam.parts) return seam.parts.regionList(stops); // (the landscape map's regions, ?landscape=1)
  return Object.entries(REGIONS).flatMap(([id, ids]) => {
    const mine = stops.filter((s) => ids.includes(s.id));
    if (!mine.length) return [];
    const mean = (/** @type {'x' | 'z' | 'h'} */ k) => mine.reduce((n, s) => n + s[k], 0) / mine.length;
    return [{ id, open: mine.filter((s) => s.open).length, all: mine.length, x: mean('x'), z: mean('z'), h: mean('h') }];
  });
}

const STEPS = [[0, 0], ...[30, 56, 84, 112].flatMap((r) => [[0, -1], [0, 1], [-1, 0], [1, 0], [-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].map(([x, y]) => [x * r, y * r]))];
const DOT = 11; // how far from a place's dot a chip keeps, px

/**
 * Where each chip goes: its middle as near (x, y) as it can be without covering another chip or a place's dot, inside the view.
 * @param {{ x: number, y: number, w: number, h: number }[]} chips @param {{ x: number, y: number }[]} dots @param {number} W @param {number} H
 * @param {{ x: number, y: number, w: number, h: number }[]} [names] the place names showing (middles and sizes, px), kept clear like chips
 */
export function layoutChips(chips, dots, W, H, names = []) {
  const placed = /** @type {{ x: number, y: number, w: number, h: number }[]} */ ([]);
  const keep = (/** @type {number} */ v, /** @type {number} */ half, /** @type {number} */ size) => Math.min(Math.max(v, half + 2), Math.max(half + 2, size - half - 2));
  for (const c of chips) {
    let best = { x: c.x, y: c.y, w: c.w, h: c.h }, bad = Infinity;
    const cx = keep(c.x, c.w / 2, W), cy = keep(c.y, c.h / 2, H); // (steps start inside the view)
    for (const [dx, dy] of STEPS) {
      const x = keep(cx + dx, c.w / 2, W), y = keep(cy + dy, c.h / 2, H);
      const score = [...placed, ...names].filter((p) => Math.abs(p.x - x) * 2 < p.w + c.w + 4 && Math.abs(p.y - y) * 2 < p.h + c.h + 4).length * 100
        + dots.filter((d) => Math.abs(d.x - x) < c.w / 2 + DOT && Math.abs(d.y - y) < c.h / 2 + DOT).length;
      if (score < bad) { bad = score; best = { x, y, w: c.w, h: c.h }; }
      if (!score) break;
    }
    placed.push(best);
  }
  return placed;
}

/** @param {import('../features.js').FeatureCtx} ctx @returns {import('../features.js').Feature} */
export function createRegions(ctx) {
  if (!ctx?.root || !ctx.scene) return {};
  const { cam } = ctx.scene;
  const doc = ctx.root.ownerDocument;
  const box = doc.createElement('div');
  box.className = 'wwm-regions';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', phrase('wwm.regions'));
  ctx.view.appendChild(box);
  let list = /** @type {ReturnType<typeof regionList>} */ ([]);
  const chips = /** @type {Map<string, HTMLButtonElement>} */ (new Map());
  let zoom = '';

  function chipFor(/** @type {string} */ id) {
    let b = chips.get(id);
    if (b) return b;
    b = doc.createElement('button');
    b.type = 'button';
    b.className = 'wwm-region';
    b.setAttribute('data-wwm-region', id);
    b.appendChild(doc.createElement('span')).textContent = nameOf(id);
    b.appendChild(doc.createElement('small'));
    b.addEventListener('click', () => {
      const r = list.find((x) => x.id === id);
      if (!r) return;
      cam.lookAtPoint(r.x, r.z, cam.near + (cam.far - cam.near) / 2);
      ctx.redraw();
    });
    box.appendChild(b);
    chips.set(id, b);
    return b;
  }
  const apply = () => {
    const next = zoomName(cam.zoomT);
    if (next === zoom) return;
    zoom = ctx.root.dataset.zoom = next;
    ctx.redraw(); // (the chips are placed with the names, at the next picture)
  };
  apply();

  return {
    tick() { apply(); return false; },
    update(model) {
      list = regionList(model.stops);
      for (const r of list) {
        const b = chipFor(r.id);
        /** @type {HTMLElement} */ (b.lastChild).textContent = phrase('wwm.region.tally', r.open, r.all);
        b.setAttribute('aria-label', phrase('wwm.region.label', nameOf(r.id), r.open, r.all));
      }
      for (const [id, b] of chips) b.hidden = !list.some((r) => r.id === id);
    },
    placed(project) {
      /** The names still showing far out (hers, the next one, a focused one), as boxes in the view (the landscape map's chips keep off them). */
      const namesShowing = () => {
        const v = ctx.view.getBoundingClientRect();
        return [...ctx.root.querySelectorAll('.wwm-stop:is(.here, .next, :focus) .wwm-name')].flatMap((n) => {
          const r = n.getBoundingClientRect();
          return r.width ? [{ x: r.left - v.left + r.width / 2, y: r.top - v.top + r.height / 2, w: r.width, h: r.height }] : [];
        });
      };
      if (zoomName(cam.zoomT) !== 'far') return;
      const dots = ctx.getModel().stops.flatMap((s) => {
        const a = ctx.scene.style?.anchor?.(s) ?? { x: s.x, z: s.z, h: s.h + 1.5 }, p = project(a.x, a.z, a.h);
        if (!p) return [];
        // (her place and the next one keep their names under the dot: the chips keep off those too)
        return s.selected || s.next ? [p, ...[-30, 0, 30].map((dx) => ({ x: p.x + dx, y: p.y + 16 }))] : [p];
      });
      const shown = list.flatMap((r) => {
        const b = chipFor(r.id), p = project(r.x, r.z, r.h + 1.5);
        b.style.visibility = p ? 'visible' : 'hidden';
        return p ? [{ b, x: p.x, y: p.y, w: b.offsetWidth || 92, h: b.offsetHeight || 44 }] : [];
      });
      layoutChips(shown, dots, ctx.view.clientWidth, ctx.view.clientHeight, seam.parts ? namesShowing() : []).forEach((at, i) => {
        shown[i].b.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translate(-50%, -50%)`;
      });
    },
    dispose() { box.remove(); delete ctx.root.dataset.zoom; },
  };
}
