import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import {
  FRAME, REGION_IDS, PLACES, SECRET_IDS, TOUR_IDS, COAST, ISLES, RANGES, RIVERS, LAKE,
  regionOf, placeAt, placesIn, ROADS, TODAY_ONLY, openFrom,
} from '../src/mapregions.js';
import { landscapeOn, setLandscape } from '../src/landscapeflag.js';
import { STOPS } from '../src/tour/stops.js';
import { BORDER_POSTS } from '../src/borderposts.js';
import { CATALOG } from '../src/progcatalogue.js';

const ids = Object.keys(PLACES);

/** @param {number[]} p @param {number[][]} line */
function distToLine(p, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i];
    const [bx, by] = line[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / len2));
    best = Math.min(best, Math.hypot(p[0] - (ax + t * dx), p[1] - (ay + t * dy)));
  }
  return best;
}
/** @param {number[]} p @param {number[][]} poly */
function inPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** @param {number[]} p */
const onLand = (p) => inPoly(p, COAST) || ISLES.some(([x, y, rx, ry]) => ((p[0] - x) / rx) ** 2 + ((p[1] - y) / ry) ** 2 <= 1);
const coastLine = [...COAST, COAST[0]];

describe('the landscape map data', () => {
  it('places keep their distance', () => {
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = PLACES[ids[i]];
        const b = PLACES[ids[j]];
        expect(Math.hypot(a[1] - b[1], a[2] - b[2]), `${ids[i]} and ${ids[j]}`).toBeGreaterThanOrEqual(184);
      }
    }
  });

  it('every place stands on land', () => {
    for (const id of ids) {
      const [region, x, y] = PLACES[id];
      expect(x >= FRAME.x && x <= FRAME.x + FRAME.w && y >= FRAME.y && y <= FRAME.y + FRAME.h, `${id} in the frame`).toBe(true);
      if (region === 'sky') continue;
      if (id === 'reef') expect(onLand([x, y]), 'reef is in the water').toBe(false);
      else expect(onLand([x, y]), `${id} on land`).toBe(true);
    }
  });

  it('a region fits one phone screen', () => {
    expect([...new Set(ids.map((id) => PLACES[id][0]))].sort()).toEqual([...REGION_IDS].sort());
    for (const r of REGION_IDS) {
      const n = placesIn(r).length;
      expect(n, r).toBeGreaterThanOrEqual(1);
      expect(n, r).toBeLessThanOrEqual(13);
    }
    expect(ids.length).toBe(61);
  });

  it('water places are near water', () => {
    for (const id of ['docks', 'seaside', 'lighthouse', 'venice', 'tidepoolcove', 'fjord']) {
      const [, x, y] = PLACES[id];
      expect(distToLine([x, y], coastLine), id).toBeLessThanOrEqual(260);
    }
    for (const id of ['river', 'bamboo', 'floatingmarket', 'mangroveboardwalk']) {
      const [, x, y] = PLACES[id];
      const d = Math.min(distToLine([x, y], coastLine), ...RIVERS.map((r) => distToLine([x, y], r)));
      expect(d, id).toBeLessThanOrEqual(420);
    }
  });

  it('the World Tour is not on the land', () => {
    expect(TOUR_IDS).toEqual(['terraces', 'greatwall', 'silverleaf', 'castlehill', 'clockbend', 'polder', 'canallock', 'paris']);
    for (const s of STOPS) if (!s.practice) expect(TOUR_IDS, s.id).toContain(s.id);
    for (const t of TOUR_IDS) expect(Object.hasOwn(PLACES, t), t).toBe(false);
  });

  it('every world has a place', () => {
    const rooms = ['den', 'garden', 'playroom', 'upstairs'];
    for (const f of readdirSync(new URL('../features/worlds/', import.meta.url))) {
      const id = f.replace(/\.json$/, '');
      if (rooms.includes(id)) continue;
      expect(Object.hasOwn(PLACES, id) || TOUR_IDS.includes(id), `world "${id}" has no row in src/mapregions.js`).toBe(true);
    }
  });

  it('unknown ids are calm', () => {
    expect(regionOf('nowhere')).toBeNull();
    expect(placeAt('nowhere')).toBeNull();
    expect(regionOf('toString')).toBeNull();
    expect(placesIn('nowhere')).toEqual([]);
    expect(regionOf('park')).toBe('home');
    expect(placeAt('park')).toEqual([2600, 1460]);
  });

  it('the lists are frozen', () => {
    for (const c of [FRAME, REGION_IDS, PLACES, SECRET_IDS, TOUR_IDS, COAST, ISLES, RANGES, RIVERS, LAKE, ROADS, TODAY_ONLY, PLACES.park, COAST[0]]) {
      expect(Object.isFrozen(c)).toBe(true);
    }
  });

  it('the switch', () => {
    try {
      expect(landscapeOn()).toBe(false);
      setLandscape(true);
      expect(landscapeOn()).toBe(true);
      setLandscape(null);
      expect(landscapeOn()).toBe(false);
    } finally {
      setLandscape(null);
    }
  });
});

const LIVE = [
  'neighborhood', 'park', 'roofs', 'market', 'house', 'fair', 'greenhouse', 'woods', 'river', 'moor', 'pines', 'gorge',
  'farm', 'hollow', 'lakefen',
  'alpine', 'fjord', 'aurora',
  'granite', 'treehouse', 'hillpath', 'bonebrook',
  'souk', 'canyon', 'arches', 'savanna', 'wattle', 'dunes', 'sunreed',
  'bamboo', 'floatingmarket', 'cenote', 'nightmarket',
  'docks', 'seaside', 'lighthouse', 'windisle',
  'skyreach',
];

describe('roads, boats and which worlds open which', () => {
  it('roads join places that exist', () => {
    const seen = new Set();
    for (const r of ROADS) {
      expect(Object.hasOwn(PLACES, r.from), `${r.id} from`).toBe(true);
      expect(Object.hasOwn(PLACES, r.to), `${r.id} to`).toBe(true);
      expect(r.id).toBe(`${r.from}-${r.to}`);
      expect(seen.has(r.id) || seen.has(`${r.to}-${r.from}`), `${r.id} twice`).toBe(false);
      seen.add(r.id);
    }
  });

  it('the live worlds hang together', () => {
    const live = new Set(LIVE);
    const reached = new Set(['neighborhood']);
    for (let again = true; again;) {
      again = false;
      for (const r of ROADS) {
        if (!['road', 'boat', 'path', 'beam'].includes(r.kind) || !live.has(r.from) || !live.has(r.to)) continue;
        if (reached.has(r.from) !== reached.has(r.to)) { reached.add(r.from).add(r.to); again = true; }
      }
    }
    for (const id of LIVE) expect(reached.has(id), id).toBe(true);
  });

  it('a world still to come joins a live one', () => {
    for (const id of ids) {
      if (LIVE.includes(id) || SECRET_IDS.includes(id)) continue;
      const joined = ROADS.some((r) => (r.kind === 'road' || r.kind === 'boat') && ((r.from === id && LIVE.includes(r.to)) || (r.to === id && LIVE.includes(r.from))));
      expect(joined, id).toBe(true);
    }
  });

  it('secret places are joined only by secret rows', () => {
    for (const r of ROADS) {
      const touches = SECRET_IDS.includes(r.from) || SECRET_IDS.includes(r.to);
      if (r.id === 'park-moon') expect(r.kind).toBe('beam');
      else expect(touches, r.id).toBe(r.kind === 'secret');
    }
  });

  it('the clan lands keep their border posts', () => {
    const pairs = new Set();
    for (const [a, posts] of Object.entries(BORDER_POSTS)) for (const p of posts) pairs.add([a, p.to].sort().join('-'));
    for (const key of pairs) {
      const rows = ROADS.filter((r) => [r.from, r.to].sort().join('-') === key);
      expect(rows.some((r) => r.kind === 'path'), `${key} path`).toBe(true);
      expect(rows.some((r) => r.kind === 'road'), `${key} road`).toBe(false);
    }
  });

  it('paid places and clan lands are not opened by a road', () => {
    for (const id of [...TODAY_ONLY, ...SECRET_IDS, ...TOUR_IDS]) expect(openFrom(id, () => true), id).toEqual([]);
    for (const [id, a] of Object.entries(CATALOG.areas)) if (a.price > 0) expect(TODAY_ONLY, id).toContain(id);
  });

  it('never a secret or a missing world in the answer', () => {
    for (const id of ids) for (const o of openFrom(id, () => true)) expect(SECRET_IDS, `${id} -> ${o}`).not.toContain(o);
    expect(openFrom('fjord', (id) => id !== 'alpine')).toEqual(['aurora']);
    expect(openFrom('nowhere', () => true)).toEqual([]);
  });

  it('the way from home comes first', () => {
    expect(openFrom('granite', () => true)[0]).toBe('treehouse');
    expect(openFrom('bamboo', () => true)[0]).toBe('docks');
    expect(openFrom('lakefen', () => true)[0]).toBe('farm');
  });
});
