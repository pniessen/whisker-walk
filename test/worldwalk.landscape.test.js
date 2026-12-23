// The landscape map's walk-around 3-D map (?landscape=1; slice 3 of docs/superpowers/plans/2026-12-21-landscape-map.md, its own
// plan docs/superpowers/plans/2026-12-22-landscape-3d.md). Off: nothing changes. On: the land of src/mapregions.js, every place
// at its spot (or a site being built, or nothing for a secret not found), the roads of ROADS, under the map's triangle ceiling.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { CATALOG } from '../src/progression.js';
import { PLACES, SECRET_IDS, TOUR_IDS, ROADS, RANGES, RIVERS, regionOf } from '../src/mapregions.js';
import { walkMapModel, tripTo } from '../src/worldwalk/model.js';
import { reachable } from '../src/worldwalk/graph.js';
import { buildTerrain, createWorldScene } from '../src/worldwalk/scene.js';
import { drawLandmark } from '../src/worldwalk/places.js';
import { Soup } from '../src/worldwalk/soup.js';
import { groundH, landColor, SEA_Y } from '../src/worldwalk/terrain.js';
import { seam } from '../src/worldwalk/lsseam.js';
import { install, uninstall, everyPlaceModel } from '../src/worldwalk/landscape/index.js';
import { markFor } from '../src/worldwalk/landscape/marks.js';
import { drawLandscapeScenery } from '../src/worldwalk/landscape/scenery.js';
import { setLandscape } from '../src/landscapeflag.js';
import { setTele } from '../src/teleflag.js';
import { setTreehouse } from '../src/treehouseflag.js';
import { setJungle } from '../src/jungleflag.js';
import { readSource } from './helpers/readsrc.js';

const S = 0.1;
const ids = Object.keys(CATALOG.areas);
const full = (/** @type {Record<string, unknown>} */ extra = {}) => ({
  edition: 'canon', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' }, journal: { tngorgepark: 1 }, ...extra,
});
const fresh = () => ({ edition: 'canon', points: 0, walks: {}, area: 'neighborhood', unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' } });
const tris = (/** @type {import('three').BufferGeometry} */ g) => g.getAttribute('position').count / 3;
const fp = (/** @type {ArrayLike<number>} */ a) => { let h = 2166136261; for (let i = 0; i < a.length; i++) h = Math.imul(h ^ Math.round(a[i] * 1e4), 16777619); return `${h >>> 0}:${a.length}`; };
const fake = () => ({ domElement: {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {} });

beforeAll(() => { setTele(true); setTreehouse(true); setJungle(true); });
afterAll(() => { uninstall(); setLandscape(null); setTele(null); setTreehouse(null); setJungle(null); });

describe('with the switch off, the map is exactly as today', () => {
  it('nothing is installed, and importing the landscape chunk installs nothing', () => {
    expect(seam.parts).toBeNull();
  });
  it('the model, the land and the whole map are the same before and after the chunk was loaded and taken out again', () => {
    const before = walkMapModel(full(), CATALOG), g0 = buildTerrain(before, null, null, drawLandmark);
    install(); uninstall();
    const after = walkMapModel(full(), CATALOG), g1 = buildTerrain(after, null, null, drawLandmark);
    expect(after.stops.map((s) => [s.id, s.x, s.z, s.h])).toEqual(before.stops.map((s) => [s.id, s.x, s.z, s.h]));
    expect(after.links.map((l) => [l.a, l.b, l.kind, fp(l.pts.flat())])).toEqual(before.links.map((l) => [l.a, l.b, l.kind, fp(l.pts.flat())]));
    expect(fp(g1.getAttribute('position').array)).toBe(fp(g0.getAttribute('position').array));
    expect(fp(g1.getAttribute('color').array)).toBe(fp(g0.getAttribute('color').array));
    expect('sites' in after).toBe(false);
  });
  it('the door fetches the landscape only with the switch on and today\'s look (not the Board)', () => {
    const src = readSource('src/worldwalk/index.js');
    expect(src).toMatch(/landscapeOn\(\) && !want \? import\('\.\/landscape\/index\.js'\)/);
  });
  it('every hook in the map\'s own files reads the seam, and nothing else does', () => {
    for (const f of ['terrain.js', 'model.js', 'scene.js', 'tourballoon.js', 'life/regions.js', 'life/daylight.js']) {
      const src = readSource(`src/worldwalk/${f}`);
      expect(src, f).toMatch(/seam\.parts/);
      expect(src, f).not.toMatch(/from '\.{1,2}\/(?:\.\.\/)?landscape\//); // (only the door imports the chunk, lazily)
    }
  });
});

describe('with the switch on', () => {
  beforeAll(() => { setLandscape(true); install(); });
  afterAll(() => { uninstall(); setLandscape(null); });

  it('installs its parts', () => { expect(seam.parts).not.toBeNull(); });

  it('every place of the land is a stop at its spot, a site being built, or (a secret not found) nothing at all', () => {
    for (const save of [full(), fresh()]) {
      const m = /** @type {any} */ (walkMapModel(save, CATALOG));
      const stopIds = m.stops.map((/** @type {{ id: string }} */ s) => s.id), siteIds = m.sites.map((/** @type {{ id: string }} */ s) => s.id);
      for (const [id, [, x, y]] of Object.entries(PLACES)) {
        const stop = m.stops.find((/** @type {{ id: string }} */ s) => s.id === id);
        if (stop) { expect(stop.x, id).toBeCloseTo(x * S, 6); expect(stop.z, id).toBeCloseTo(y * S, 6); }
        if (SECRET_IDS.includes(id) && !stop) expect(siteIds, `${id} is secret`).not.toContain(id);
        else expect(stopIds.includes(id) !== siteIds.includes(id), `${id}: a stop or a site, never both`).toBe(true);
      }
      for (const t of TOUR_IDS) expect(stopIds, `${t} is a World Tour stop, not on the land`).not.toContain(t);
      for (const l of m.later) for (const end of [l.a, l.b]) expect(SECRET_IDS, `${l.a}-${l.b}`).not.toContain(end);
    }
  });

  it('a site is never an open door: no stop, no gate, no name, no walkable road', () => {
    const m = /** @type {any} */ (walkMapModel(fresh(), CATALOG));
    expect(m.sites.length).toBeGreaterThan(10);
    for (const s of m.sites) {
      expect(m.graph.nodes.has(s.id), s.id).toBe(false);
      expect(m.graph.nodes.has(`${s.id}#gate`), s.id).toBe(false);
      expect(m.links.some((/** @type {{ a: string, b: string }} */ l) => l.a === s.id || l.b === s.id), s.id).toBe(false);
      expect('name' in s, s.id).toBe(false);
    }
  });

  it('the roads are the roads of ROADS between the places shown, and every place can be reached from the town', () => {
    const m = /** @type {any} */ (walkMapModel(full(), CATALOG));
    const shown = new Set(m.stops.map((/** @type {{ id: string }} */ s) => s.id));
    for (const r of ROADS) {
      if (r.kind === 'secret' && !(shown.has(r.from) && shown.has(r.to))) continue;
      if (!shown.has(r.from) || !shown.has(r.to)) continue;
      expect(m.links.some((/** @type {{ a: string, b: string }} */ l) => (l.a === r.from && l.b === r.to) || (l.a === r.to && l.b === r.from)), r.id).toBe(true);
    }
    // every stop joins the town over the links (gates aside: today's map rules for them do not change)
    const seen = new Set(['neighborhood']);
    for (let grew = true; grew;) { grew = false; for (const l of m.links) if (seen.has(l.a) !== seen.has(l.b)) { seen.add(l.a); seen.add(l.b); grew = true; } }
    for (const s of m.stops) expect(seen.has(s.id), s.id).toBe(true);
  });

  it('fast travel: she starts at today\'s place and finds a way to every open place', () => {
    const m = walkMapModel(full({ area: 'farm' }), CATALOG);
    expect(m.start).toBe('farm');
    const from = { node: m.start, x: 0, z: 0, h: 0 };
    const ok = reachable(m.graph, m.start);
    for (const s of m.stops.filter((q) => q.open && q.id !== m.start)) {
      expect(ok.has(s.id), s.id).toBe(true);
      expect(tripTo(m, from, s.id), s.id).not.toBeNull();
    }
  });

  it('the land: places on dry land, roads above the water, the ranges high, the rivers down to the sea', () => {
    const m = walkMapModel(full(), CATALOG);
    for (const s of m.stops.filter((q) => !q.afar)) expect(s.h, s.id).toBeGreaterThan(SEA_Y + 0.6);
    for (const l of m.links.filter((k) => k.kind === 'road')) for (const p of l.pts) expect(p[2], `${l.a}-${l.b}`).toBeGreaterThan(SEA_Y + 0.3);
    const town = groundH(2270 * S, 1520 * S);
    for (const r of RANGES.filter((q) => q.height >= 0.8)) {
      const peak = Math.max(...r.line.map(([x, y]) => groundH(x * S, y * S)));
      expect(peak, JSON.stringify(r.line[0])).toBeGreaterThan(town + 3);
    }
    for (const river of RIVERS) {
      const [x0, y0] = river[0], [x1, y1] = river[river.length - 1];
      expect(groundH(x0 * S, y0 * S), 'a river starts up in the land').toBeGreaterThan(groundH(x1 * S, y1 * S));
    }
  });

  it('regions look different from far away: snow is white, drylands warm, forests dark, farms golden', () => {
    const at = (/** @type {string} */ id) => { const [, x, y] = PLACES[id]; return landColor(x * S + 9, y * S + 9); };
    const bright = (/** @type {number[]} */ c) => c[0] + c[1] + c[2];
    expect(bright(at('aurora'))).toBeGreaterThan(2.4);
    expect(at('dunes')[0]).toBeGreaterThan(at('dunes')[2] + 0.25); // (red over blue: sand and ochre)
    expect(bright(at('redwoodfog'))).toBeLessThan(bright(at('neighborhood')));
    expect(at('hollow')[0]).toBeGreaterThan(at('neighborhood')[0]);
    const regions = new Set(Object.keys(PLACES).map(regionOf));
    expect(regions.size).toBeGreaterThanOrEqual(7);
  });

  it(`stays under the map's ceiling of 50,000 triangles with every place shown, and adds no draw call`, () => {
    const every = everyPlaceModel();
    expect(every.stops.length).toBe(Object.keys(PLACES).length);
    const n = tris(buildTerrain(every, null, null, drawLandmark));
    expect(n).toBeLessThanOrEqual(50000);
    expect(n).toBeGreaterThan(30000); // (detailed: the landmarks and the land are all there)
    // the moving parts are today's: one per part of a shown place's miniature; a site's miniature goes into the land mesh
    const m = walkMapModel(fresh(), CATALOG);
    /** @type {{ id: string }[]} */ const parts = [];
    buildTerrain(m, parts, null, drawLandmark);
    let want = 0;
    for (const s of m.stops) drawLandmark(new Soup(), s, () => [0, 0, 0], () => { want++; });
    expect(parts.every((p) => m.stops.some((s) => p.id.startsWith(`${s.id}:`)))).toBe(true);
    expect(parts.length).toBe(want);
  });

  it('every place has a miniature of its own, never the bare signpost; the map\'s own one wins where it has one', () => {
    const tris = (/** @type {string} */ id) => { const s = new Soup(); markFor(drawLandmark, id)(s, { id, x: 0, z: 0, h: 0 }, () => [0, 0, 0]); return s.tris; };
    const bare = tris('\u0000none');
    for (const id of Object.keys(PLACES)) expect(tris(id), id).toBeGreaterThan(bare * 2);
    expect(markFor(drawLandmark, 'farm')).toBe(drawLandmark);
  });

  it('the scene covers the whole land: the camera\'s overview and the sea reach past every place', () => {
    const sc = createWorldScene({ landmarks: drawLandmark, createRenderer: () => /** @type {any} */ (fake()) });
    sc.resize(800, 600);
    sc.setModel(walkMapModel(full(), CATALOG));
    expect(sc.camera.far).toBeGreaterThan(sc.cam.far + 200);
    expect(sc.api.coast?.length).toBeGreaterThan(40);
    const xs = sc.api.coast?.map((p) => p[0]) ?? [];
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(300);
    sc.dispose();
  });
});

describe('the landscape chunk', () => {
  it('never pulls in the grass or the wild plants (src/render/grass.js, src/world/natureplant.js)', () => {
    const seen = new Set();
    const walk = (/** @type {string} */ file) => {
      if (seen.has(file)) return;
      seen.add(file);
      const src = readFileSync(file, 'utf8');
      for (const [, spec] of src.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s+'([^']+)'/gm)) {
        if (!spec.startsWith('.')) continue;
        const next = new URL(spec, `file://${process.cwd()}/${file}`).pathname.slice(process.cwd().length + 1);
        if (existsSync(next)) walk(next);
      }
    };
    walk('src/worldwalk/landscape/index.js');
    expect([...seen].some((f) => f.endsWith('render/grass.js') || f.endsWith('world/natureplant.js'))).toBe(false);
    expect(seen.has('src/mapregions.js')).toBe(true);
  });
});

describe('the jungle palms', () => {
  it('every frond shows from above, so no palm is a bare brown spike', () => {
    for (const v of [0.05, 0.4, 0.9]) {
      /** @type {number[][][]} */ const fronds = [];
      const soup = /** @type {any} */ ({ tri: (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ col) => { if (col[1] > col[0] * 1.5) fronds.push([a, b, c]); }, cone() {} });
      drawLandscapeScenery(soup, [{ kind: 'palm', x: 200, z: 200, s: 1, v }]);
      const up = fronds.filter(([a, b, c]) => (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0);
      expect(fronds.length).toBeGreaterThanOrEqual(4);
      expect(up.length).toBeGreaterThanOrEqual(4); // (a face-up winding for each of the four fronds)
    }
  });
});
