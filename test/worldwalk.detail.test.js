// The walkable world map's detail (src/worldwalk/terrain.js, scenery.js, landmarks*.js): the land is shaped, and the roads, the
// plazas, the gates and the cat all stand on the land as it is drawn; the scenery never stands on a road, the river or a plaza;
// the picture is the same every time; every solid faces outward (none culled away); and the whole map stays under its triangle
// ceiling for the iPad 7.
import { describe, it, expect, afterAll } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { walkMapModel, tripTo } from '../src/worldwalk/model.js';
import { atNode, PLAZA_R } from '../src/worldwalk/graph.js';
import { createWalker } from '../src/worldwalk/walker.js';
import { Soup } from '../src/worldwalk/soup.js';
import { buildTerrain, ROAD_LIFT } from '../src/worldwalk/scene.js';
import { drawLandmark } from '../src/worldwalk/places.js';
import { groundH, drawLand, lineDist, RIVER, STEP, SEA_Y, TERRACES, FLAT_IN } from '../src/worldwalk/terrain.js';
import { placeScenery, footprint, ROAD_CLEAR } from '../src/worldwalk/scenery.js';
import { setTele } from '../src/teleflag.js';
import { setTreehouse } from '../src/treehouseflag.js';
import { setJungle } from '../src/jungleflag.js';

// Every place on (the gate places' switches, and every place walked so the map draws it), so the counts are the most the map draws.
setTele(true); setTreehouse(true); setJungle(true);
afterAll(() => { setTele(null); setTreehouse(null); setJungle(null); });
const ids = Object.keys(CATALOG.areas);
const full = () => ({
  edition: 'canon', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' },
  journal: { tngorgepark: 1 },
});

// Triangles: before this pass the whole map was 6,920 (every place shown). The ceiling is 50,000: the owner raised it to 50,000
// on 2026-12-17 (14 more worlds need map room; whole map is 33,010 triangles with 7,000 under the new ceiling). iPad 7 / iPhone
// frame-time reading has not yet confirmed the new number. The iPad 7 draws the game's own areas at up to 75,000 triangles with
// a shadow pass on top; the map has no shadow map (its shadows are baked into the colours) and is one merged mesh plus a few
// small parts, so it may use about half an area's budget and no more.
const BEFORE_TRIS = 6920;
const TRI_CEILING = 50000;

/** The land as drawn: its triangles binned by grid cell, and the height of the drawn surface at (x, z) (null off the land). */
function drawnLand() {
  const s = new Soup();
  drawLand(s);
  /** @type {Map<string, number[][]>} */ const bins = new Map();
  for (let i = 0; i < s.p.length; i += 9) {
    const t = [0, 3, 6].map((o) => [s.p[i + o], s.p[i + o + 1], s.p[i + o + 2]]);
    const key = `${Math.floor((t[0][0] + t[1][0] + t[2][0]) / 3 / STEP)},${Math.floor((t[0][2] + t[1][2] + t[2][2]) / 3 / STEP)}`;
    bins.set(key, [...(bins.get(key) ?? []), ...t]);
  }
  return (x, z) => {
    for (const [di, dj] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      const v = bins.get(`${Math.floor(x / STEP) + di},${Math.floor(z / STEP) + dj}`) ?? [];
      for (let k = 0; k < v.length; k += 3) {
        const [a, b, c] = [v[k], v[k + 1], v[k + 2]];
        const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
        const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, w = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
        if (u >= -1e-9 && w >= -1e-9 && u + w <= 1 + 1e-9) return u * a[1] + w * b[1] + (1 - u - w) * c[1];
      }
    }
    return null;
  };
}

describe('the shaped land', () => {
  const m = walkMapModel(full(), CATALOG);
  const surface = drawnLand();
  it('has hills and low places: the north (the Moor, the Pines, Snowville) stands higher than the south shore', () => {
    const h = (id) => /** @type {{ h: number }} */ (m.stops.find((s) => s.id === id)).h;
    for (const hi of ['moor', 'pines', 'snowville']) for (const lo of ['seaside', 'docks', 'river']) expect(h(hi), `${hi} above ${lo}`).toBeGreaterThan(h(lo) + 1);
    const hs = m.stops.filter((s) => !s.afar).map((s) => s.h);
    expect(Math.max(...hs) - Math.min(...hs)).toBeGreaterThan(4);
  });
  it('every road point is at the ground\'s height, and the drawn land never rises over the road (its middle or its edges)', () => {
    let n = 0;
    for (const l of m.links.filter((k) => k.kind === 'road')) {
      for (let i = 0; i < l.pts.length; i++) {
        const [x, z, h] = l.pts[i];
        expect(h, `${l.a}-${l.b} #${i}`).toBeCloseTo(groundH(x, z), 9);
        expect(h, `${l.a}-${l.b} #${i} above the water`).toBeGreaterThan(SEA_Y + 0.3);
        const a = l.pts[Math.max(0, i - 1)], b = l.pts[Math.min(l.pts.length - 1, i + 1)], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (const side of [-1.2, 0, 1.2]) {
          const ex = x - ((b[1] - a[1]) / len) * side, ez = z + ((b[0] - a[0]) / len) * side;
          const drawn = surface(ex, ez);
          expect(drawn, `${l.a}-${l.b} #${i}`).not.toBeNull();
          expect(Math.abs(/** @type {number} */ (drawn) - groundH(ex, ez)), `${l.a}-${l.b} #${i} side ${side}`).toBeLessThan(1e-6); // (one surface: the road's edges are drawn ROAD_LIFT over it)
          n++;
        }
        if (i) for (const f of [0.25, 0.5, 0.75]) { // between two points the road runs straight: it must not cut into a fold of the land
          const p = l.pts[i - 1], mx = p[0] + (x - p[0]) * f, mz = p[1] + (z - p[1]) * f;
          expect(p[2] + (h - p[2]) * f + ROAD_LIFT, `${l.a}-${l.b} #${i} chord`).toBeGreaterThan(/** @type {number} */ (surface(mx, mz)) + 0.02);
        }
      }
      for (let i = 1; i < l.pts.length; i++) expect(Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1])).toBeLessThanOrEqual(1.5 + 1e-9);
    }
    expect(n).toBeGreaterThan(1500);
  });
  it('every plaza sits on its flat terrace: the drawn land under it is within the plaza drum (0.25 under, 0.18 over its top)', () => {
    for (const s of m.stops.filter((k) => !k.afar)) {
      expect(s.h, s.id).toBeCloseTo(groundH(s.x, s.z), 9);
      for (let r = 0; r <= PLAZA_R; r += 0.5) for (let a = 0; a < 16; a++) {
        const x = s.x + Math.sin((a / 16) * Math.PI * 2) * r, z = s.z + Math.cos((a / 16) * Math.PI * 2) * r;
        const d = /** @type {number} */ (surface(x, z));
        expect(d, `${s.id} r ${r}`).toBeGreaterThan(s.h - 0.25);
        expect(d, `${s.id} r ${r}`).toBeLessThan(s.h + 0.18);
      }
    }
    expect(TERRACES.length).toBeGreaterThanOrEqual(20);
    expect(FLAT_IN).toBeGreaterThan(PLAZA_R + STEP * Math.SQRT2); // (a grid cell that touches the plaza is all on the terrace)
  });
  it('the gates stand on the road and the cat walks on the ground all the way', () => {
    const shut = walkMapModel({ ...full(), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood', 'park'] } }, CATALOG);
    const gates = [...shut.graph.nodes.values()].filter((n) => n.gate);
    expect(gates.length).toBeGreaterThan(3);
    for (const g of gates) if (g.gate !== 'moon' && g.gate !== 'reef') expect(Math.abs(g.h - groundH(g.x, g.z)), g.id).toBeLessThan(0.15); // (on the road's straight between two of its points; she stands 0.2 over it)
    const w = createWalker({ model: m });
    w.walk(tripTo(m, atNode(m.graph, 'neighborhood'), 'snowville'));
    let worst = 0;
    for (let t = 0; t < 3 && w.moving; t += 1 / 30) { w.tick(1 / 30); worst = Math.max(worst, Math.abs(w.h - groundH(w.x, w.z))); }
    expect(worst).toBeLessThan(0.15); // (she stands 0.2 over the road's line, on the road's top)
  });
});

describe('the scenery', () => {
  const m = walkMapModel(full(), CATALOG);
  const things = placeScenery(m);
  it('is plentiful and of many kinds: woods, fields, ponds, cottages, fences, rocks, each place\'s own', () => {
    expect(things.length).toBeGreaterThan(150);
    const kinds = new Set(things.map((t) => t.kind));
    for (const k of ['tree', 'fir', 'field', 'pond', 'cottage', 'fence', 'rock', 'palm', 'snowfir', 'crystal']) expect(kinds.has(k), k).toBe(true);
  });
  it('never stands on a road, the river or a plaza, and nothing tall stands near enough to a road to hide her or a gate', () => {
    for (const t of things) for (const [x, z, r] of footprint(t)) {
      const low = ['fence', 'field', 'pond'].includes(t.kind);
      for (const l of m.links) expect(lineDist(l.pts, x, z), `${t.kind} at ${x.toFixed(1)},${z.toFixed(1)} by ${l.a}-${l.b}`).toBeGreaterThan((low ? 1.2 : ROAD_CLEAR) + r);
      expect(lineDist(RIVER, x, z), t.kind).toBeGreaterThan(1.6 + r);
      for (const s of m.stops.filter((k) => !k.afar)) expect(Math.hypot(x - s.x, z - s.z), `${t.kind} by ${s.id}`).toBeGreaterThan(PLAZA_R + 2 + r);
      expect(groundH(x, z), t.kind).toBeGreaterThan(SEA_Y);
    }
  });
  it('is the same picture every time', () => {
    expect(placeScenery(walkMapModel(full(), CATALOG))).toEqual(things);
    const a = buildTerrain(m, null, null, drawLandmark).getAttribute('position').array, b = buildTerrain(walkMapModel(full(), CATALOG), null, null, drawLandmark).getAttribute('position').array;
    expect(a.length).toBe(b.length);
    expect(a.every((v, i) => v === b[i])).toBe(true);
  });
});

describe('the triangles', () => {
  const m = walkMapModel(full(), CATALOG);
  it(`the whole map is about twice the detail it was and stays under its ceiling (${TRI_CEILING})`, () => {
    const tris = buildTerrain(m, null, null, drawLandmark).getAttribute('position').count / 3;
    expect(m.stops.length).toBeGreaterThanOrEqual(22);
    expect(tris).toBeGreaterThan(BEFORE_TRIS * 2);
    expect(tris).toBeLessThanOrEqual(TRI_CEILING);
  });
  it('the moving parts are their own small meshes, and nothing is lost or doubled by drawing them apart', () => {
    /** @type {{ id: string, pivot: number[], geometry: import('three').BufferGeometry }[]} */
    const parts = [];
    const main = buildTerrain(m, parts, null, drawLandmark).getAttribute('position').count;
    const all = buildTerrain(m, null, null, drawLandmark).getAttribute('position').count;
    expect(main + parts.reduce((n, p) => n + p.geometry.getAttribute('position').count, 0)).toBe(all);
    const names = parts.map((p) => p.id);
    for (const id of ['fair:wheel', 'fair:carousel', 'docks:boat', 'docks:boat2', 'lighthouse:lamp', 'market:bunting']) expect(names, id).toContain(id);
    expect(new Set(names).size).toBe(names.length);
    expect(parts.length).toBeLessThan(40); // (a few small draw calls)
  });
  it('every solid faces outward, so none is culled away (plaza tops, box tops, tree crowns)', () => {
    const outward = (draw, c) => {
      const s = new Soup(); draw(s);
      for (let i = 0; i < s.p.length; i += 9) {
        const mid = [0, 1, 2].map((k) => (s.p[i + k] + s.p[i + 3 + k] + s.p[i + 6 + k]) / 3);
        expect((mid[0] - c[0]) * s.n[i] + (mid[1] - c[1]) * s.n[i + 1] + (mid[2] - c[2]) * s.n[i + 2]).toBeGreaterThan(-1e-9);
      }
    };
    const W = [1, 1, 1];
    outward((s) => s.box(0, 0, 0, 1, 2, 3, W, 0.7), [0, 1, 0]);
    outward((s) => s.drum(0, 0, 1, 0, 1, W, W, 12), [0, 0.5, 0]);
    outward((s) => s.cone(0, 0, 0, 1, 2, W, 9), [0, 0.4, 0]);
    outward((s) => s.ball(0, 0, 0, 1, W, 5, 8), [0, 0, 0]);
    outward((s) => s.disc(0, 0, 0, 1, W, 10), [0, -1, 0]);
    outward((s) => s.ring(0, 0, 0, 1, 2, W, 10), [0, -1, 0]);
    const land = new Soup(); drawLand(land); // (the land: every triangle wound facing up)
    for (let i = 0; i < land.p.length; i += 9) {
      const ux = land.p[i + 3] - land.p[i], uz = land.p[i + 5] - land.p[i + 2], vx = land.p[i + 6] - land.p[i], vz = land.p[i + 8] - land.p[i + 2];
      expect(uz * vx - ux * vz).toBeGreaterThan(0);
    }
  });
});
