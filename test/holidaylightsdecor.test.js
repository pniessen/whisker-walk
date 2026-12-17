// Light the Lights, the drawing side (src/world/holidaydecor.js setLit + WINTER_STRINGS in holidayspots.js): lit and dark bulbs by
// vertex colour in the one glow mesh, thirds, the tree only at three, the flames never touched, the ripple, strings in every area
// in the window at one draw, and the table's points inside their areas.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { existsSync, readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();

// a made-up Reef entry, so the "strings only" area path is drawn (the real table leaves it empty until the helpers fill it)
vi.mock('../src/world/holidayspots.js', async (orig) => {
  const real = /** @type {any} */ (await orig());
  return { ...real, WINTER_STRINGS: { ...real.WINTER_STRINGS, reef: [{ points: [[-6, 2, 0], [0, 2.4, 0], [6, 2, 0]], sag: 0.3 }] } };
});

const decor = await import('../src/world/holidaydecor.js');
decor.bind(decor.NEEDS.map((k) => THREE[k]));
const { dress, setLit, rippleStep, partsFor, dressesIn, DECOR_PLACES } = decor;
const { setHolidayOverride } = await import('../src/holidays.js');
const real = /** @type {any} */ (await vi.importActual('../src/world/holidayspots.js'));
const { HOUSE_BOUNDS } = await import('../src/world/houseplan.js');
const { MARKET_BOUNDS } = await import('../src/world/marketplan.js');
const { SNOWVILLE_BOUNDS } = await import('../src/world/snowvilleplan.js');
const { FARM_BOUNDS } = await import('../src/world/farm.js');
const { LIGHTHOUSE_BOUNDS } = await import('../src/world/lighthouseplan.js');
const { GREENHOUSE_BOUNDS } = await import('../src/world/greenhouseplan.js');
const { FAIR_BOUNDS } = await import('../src/world/fair.js');
const { ROOFS_BOUNDS } = await import('../src/world/roofsplan.js');
const { HOLLOW_BOUNDS } = await import('../src/world/hollowplan.js');
const { LAKEFEN_BOUNDS } = await import('../src/world/lakefenplan.js');
const { AURORA_BOUNDS } = await import('../src/world/auroraplan.js');
const { VENICE_BOUNDS } = await import('../src/world/veniceplan.js');
const { BONEBROOK_BOUNDS } = await import('../src/world/bonebrookplan.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const WIDE_CORE = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };

const at = (m, d, y = 2026) => new Date(y, m - 1, d, 12);
function dressed(id, holiday = 'christmas', opts = {}) {
  setHolidayOverride({ holiday, night: 3 });
  try { return dress(id, new THREE.Scene(), {}, { pick: 'auto', ...opts }); } finally { setHolidayOverride(null); }
}
const glowOf = (r) => r.meshes.find((m) => m.name === 'holidayGlow');
const colorAt = (m, v) => { const a = m.geometry.attributes.color; return [a.getX(v), a.getY(v), a.getZ(v)]; };
const same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-6);
const isLit = (m, r) => same(colorAt(m, r.start), r.lit);
const isDark = (m, r) => !same(colorAt(m, r.start), r.lit) && [...Array(r.count).keys()].every((k) => same(colorAt(m, r.start + k), colorAt(m, r.start)));

describe('lit and dark bulbs', () => {
  it('thirds: each third of a place\'s string bulbs comes on with its spark, in build order', () => {
    const r = dressed('neighborhood');
    const m = glowOf(r);
    const strings = m.userData.bulbs.filter((b) => b.g !== 't');
    expect(new Set(strings.map((b) => b.g))).toEqual(new Set([1, 2, 3]));
    for (let n = 0; n <= 3; n++) {
      setLit(r, n);
      for (const b of strings) expect(isLit(m, b), `thirds ${n} bulb third ${b.g}`).toBe(b.g <= n);
      for (const b of strings) if (b.g > n) expect(isDark(m, b)).toBe(true);
    }
    const counts = [1, 2, 3].map((g) => strings.filter((b) => b.g === g).length);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });
  it('marks the attribute for update and never adds a draw: the same one glow mesh', () => {
    const r = dressed('park');
    const m = glowOf(r);
    const before = r.meshes.length;
    m.geometry.attributes.color.version = 0;
    setLit(r, 1);
    expect(m.geometry.attributes.color.version).toBeGreaterThan(0);
    expect(r.meshes.length).toBe(before);
  });
  it('tree beads and the star are lit only when all three thirds are', () => {
    const r = dressed('farm', 'christmas');
    const m = glowOf(r);
    const tree = m.userData.bulbs.filter((b) => b.g === 't');
    expect(tree.length).toBeGreaterThan(5);
    for (const n of [0, 1, 2]) { setLit(r, n); for (const b of tree) expect(isDark(m, b), `thirds ${n}`).toBe(true); }
    setLit(r, 3);
    for (const b of tree) expect(isLit(m, b)).toBe(true);
    setLit(r, 2);
    for (const b of tree) expect(isDark(m, b)).toBe(true);
  });
  it('menorah flames, candles and wires are never changed', () => {
    const r = dressed('farm', 'hanukkah');
    const m = glowOf(r);
    const tagged = new Set();
    for (const b of m.userData.bulbs) for (let v = b.start; v < b.start + b.count; v++) tagged.add(v);
    const snap = Float32Array.from(m.geometry.attributes.color.array);
    const solid = Float32Array.from(r.meshes.find((x) => x.name === 'holidaySolid').geometry.attributes.color.array);
    expect(tagged.size).toBeLessThan(snap.length / 3); // the flames are in the mesh and untagged
    for (const n of [0, 2, 3]) {
      setLit(r, n);
      const now = m.geometry.attributes.color.array;
      for (let v = 0; v < snap.length / 3; v++) if (!tagged.has(v)) expect(same([now[v * 3], now[v * 3 + 1], now[v * 3 + 2]], [snap[v * 3], snap[v * 3 + 1], snap[v * 3 + 2]])).toBe(true);
      expect(Array.from(r.meshes.find((x) => x.name === 'holidaySolid').geometry.attributes.color.array)).toEqual(Array.from(solid));
    }
  });
  it('a bad count is clamped: nothing negative, nothing over three, nothing from a missing value', () => {
    const r = dressed('neighborhood');
    expect(setLit(r, undefined)).toBe(0);
    expect(setLit(r, 9)).toBe(3);
    expect(setLit(r, -2)).toBe(0);
  });
});

describe('the ripple on a newly lit tree', () => {
  const clockAt = (t) => () => t;
  it('without justLit, or under reduced motion, the tree simply comes on', () => {
    for (const o of [{ justLit: false, clock: clockAt(0) }, { justLit: true, reducedMotion: true, clock: clockAt(0) }]) {
      const r = dressed('farm', 'christmas');
      const m = glowOf(r);
      setLit(r, 3, o);
      expect(r.ripple).toBe(null);
      for (const b of m.userData.bulbs.filter((x) => x.g === 't')) expect(isLit(m, b)).toBe(true);
    }
  });
  it('with justLit the tree starts dark, comes on bottom to star about 2 s after arrival, and the star is last', () => {
    let t = 0;
    const r = dressed('farm', 'christmas');
    const m = glowOf(r);
    setLit(r, 3, { justLit: true, clock: () => t });
    const tree = m.userData.bulbs.filter((b) => b.g === 't').sort((a, b) => a.y - b.y);
    expect(r.ripple).toBeTruthy();
    for (const b of tree) expect(isDark(m, b)).toBe(true);
    t = 1.9; m.onBeforeRender();
    for (const b of tree) expect(isDark(m, b)).toBe(true);
    t = 2.05; m.onBeforeRender();
    expect(isLit(m, tree[0])).toBe(true);
    expect(isLit(m, tree[tree.length - 1])).toBe(false);
    t = 2.9; m.onBeforeRender();
    const lit = tree.filter((b) => isLit(m, b)).length;
    expect(lit).toBeGreaterThan(1);
    expect(lit).toBeLessThan(tree.length);
    for (let k = 0; k < lit; k++) expect(isLit(m, tree[k])).toBe(true); // a prefix from the bottom
    t = 4; m.onBeforeRender();
    for (const b of tree) expect(isLit(m, b)).toBe(true);
    expect(r.ripple).toBe(null);
  });
  it('rippleStep only ever adds beads, bottom first', () => {
    const r = dressed('farm', 'christmas');
    const m = glowOf(r);
    setLit(r, 3, { justLit: true, clock: () => 0 });
    const order = m.userData.bulbs.filter((b) => b.g === 't').sort((a, b) => a.y - b.y);
    const st = { shown: 0 };
    expect(rippleStep(m, order, st, -1)).toBe(0);
    const a = rippleStep(m, order, st, 0.5);
    const b = rippleStep(m, order, st, 0.2);
    expect(b).toBeGreaterThanOrEqual(a);
    expect(rippleStep(m, order, st, 99)).toBe(order.length);
  });
});

describe('Winter Lights strings in every area', () => {
  it('the table has an entry for every area id, every area (but the private family one) with at least one string', () => {
    const ids = ['neighborhood', 'park', 'farm', 'market', 'house', 'snowville', 'lighthouse', 'greenhouse', 'moon', 'reef', 'crystal', 'treehouse', 'jungle', 'seaside', 'den', 'docks', 'woods', 'river', 'moor', 'pines', 'gorge', 'fair', 'roofs'];
    for (const id of ids) expect(Array.isArray(real.WINTER_STRINGS[id]), id).toBe(true);
    for (const id of DECOR_PLACES) expect(real.WINTER_STRINGS[id].length, id).toBeGreaterThanOrEqual(1);
    for (const id of ['park', 'market', 'farm', 'house']) expect(real.WINTER_STRINGS[id].length, id).toBeGreaterThanOrEqual(2);
    for (const id of Object.keys(AREA_LOADERS).filter((i) => i !== 'family')) expect(real.WINTER_STRINGS[id]?.length, id).toBeGreaterThanOrEqual(1);
  });
  it('every point of every string is inside its area\'s bounds, and a string has two or more points', async () => {
    const wide = { minX: -55, maxX: 55, minZ: -55, maxZ: 55 };
    const bounds = { neighborhood: wide, park: wide, farm: FARM_BOUNDS, market: MARKET_BOUNDS, house: HOUSE_BOUNDS, snowville: SNOWVILLE_BOUNDS,
      seaside: { minX: -48, maxX: 36, minZ: -34, maxZ: 48 }, docks: { minX: -38, maxX: 38, minZ: -40, maxZ: 40 }, lighthouse: LIGHTHOUSE_BOUNDS,
      greenhouse: GREENHOUSE_BOUNDS, fair: FAIR_BOUNDS, roofs: ROOFS_BOUNDS, den: { minX: -8, maxX: 8, minZ: -8, maxZ: 8 }, garden: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 }, upstairs: { minX: -8, maxX: 8, minZ: -4, maxZ: 4 }, playroom: { minX: -6, maxX: 6, minZ: -6, maxZ: 6 }, woods: WIDE_CORE, river: WIDE_CORE };
    const sq = (h, d = h) => ({ minX: -h, maxX: h, minZ: -d, maxZ: d });
    Object.assign(bounds, {
      aurora: AURORA_BOUNDS,
      venice: VENICE_BOUNDS,
      bonebrook: BONEBROOK_BOUNDS,
      skyreach: { minX: -17.5, maxX: 46.5, minZ: -14.5, maxZ: 14.5 },
      lakefen: LAKEFEN_BOUNDS,
      hollow: HOLLOW_BOUNDS, moor: sq(50), pines: sq(50), gorge: sq(50), moon: sq(54, 50), reef: sq(48, 42),
      crystal: sq(36, 32), treehouse: sq(32), jungle: sq(44, 38),
    });
    // a world with no line above (scripts/newworld.mjs writes none) is checked against its plan's own <ID>_BOUNDS
    /** @type {{ id: string }[]} */
    const rows = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds;
    for (const { id } of rows.filter((r) => !bounds[r.id] && existsSync(new URL(`../src/world/${r.id}plan.js`, import.meta.url)))) {
      bounds[id] = (await import(`../src/world/${id}plan.js`))[`${id.toUpperCase()}_BOUNDS`];
    }
    for (const [id, list] of Object.entries(real.WINTER_STRINGS)) {
      for (const s of /** @type {any[]} */ (list)) {
        expect(s.points.length, id).toBeGreaterThanOrEqual(2);
        for (const [x, y, z] of s.points) {
          const b = bounds[id];
          expect(b, `${id} has no bounds in this test`).toBeTruthy();
          expect(x, id).toBeGreaterThanOrEqual(b.minX); expect(x, id).toBeLessThanOrEqual(b.maxX);
          expect(z, id).toBeGreaterThanOrEqual(b.minZ); expect(z, id).toBeLessThanOrEqual(b.maxZ);
          expect(y, id).toBeGreaterThan(0.3); expect(y, id).toBeLessThan(20); // world heights: the Lighthouse's plateau is at 6 and its gallery at 13.5
        }
      }
    }
  });
  it('an area with strings and no decor of its own draws ONE mesh (wire and bulbs together) when the window is open', () => {
    expect(dressesIn('reef')).toBe(true);
    expect(dressesIn('family')).toBe(false);
    const r = dressed('reef', 'hanukkah');
    expect(r.meshes.map((m) => m.name)).toEqual(['holidayGlow']);
    const m = glowOf(r);
    expect(m.userData.bulbs.length).toBeGreaterThan(5);
    const wires = m.geometry.attributes.position.count - m.userData.bulbs.reduce((n, b) => n + b.count, 0);
    expect(wires).toBeGreaterThan(0); // the wire is in the glow, untagged
    setLit(r, 0);
    for (const b of m.userData.bulbs) expect(isDark(m, b)).toBe(true);
    setLit(r, 3);
    for (const b of m.userData.bulbs) expect(isLit(m, b)).toBe(true);
  });
  it('the six decor places pay no extra draw: still their solid and glow pair', () => {
    for (const id of ['neighborhood', 'park', 'farm', 'market', 'snowville']) {
      const r = dressed(id, 'christmas');
      expect(r.meshes.map((m) => m.name), id).toEqual(['holidaySolid', 'holidayGlow']);
    }
  });
  it('the low rungs draw fewer bulbs in a strings-only area and in a decor place', () => {
    for (const id of ['reef', 'market', 'neighborhood']) {
      const n = (sparse) => dressed(id, 'christmas', { sparse }).meshes.find((m) => m.name === 'holidayGlow').userData.bulbs.length;
      expect(n(true), id).toBeLessThan(n(false));
    }
  });
  it('outside the window, or Off, nothing is drawn anywhere, strings included', () => {
    setHolidayOverride(null);
    for (const id of ['reef', 'neighborhood', 'den']) {
      expect(dress(id, new THREE.Scene(), {}, { pick: 'auto', now: at(7, 4) }), id).toBe(null);
      expect(dress(id, new THREE.Scene(), {}, { pick: 'off', now: at(12, 20) }), id).toBe(null);
    }
    expect(dress('reef', new THREE.Scene(), {}, { pick: 'auto', now: at(12, 20) })).toBeTruthy(); // inside the window, whatever holiday is chosen
    expect(dress('reef', new THREE.Scene(), {}, { pick: 'hanukkah', now: at(1, 3, 2027) })).toBeTruthy(); // a Winter Lights day with neither holiday on
    expect(partsFor('reef', null)).toBe(null);
  });
  it('the chunk stays lazy: the decor draws with the classes it is handed and never imports three', () => {
    for (const f of ['src/world/holidaydecor.js', 'src/world/holidayspots.js']) expect(readSource(f)).not.toMatch(/from\s+['"]three['"]/);
  });
});
