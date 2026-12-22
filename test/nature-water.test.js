// The shared nature kit, water and drift (src/world/naturewater*.js, naturedrift*.js; docs/nature-kit/water.md). One file for the whole part: same seed gives the same result, counts and triangles are
// capped per tier, LITE draws nothing, reduced motion is steady, dispose frees everything, and update allocates nothing.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/lakefenplan.js';
import { makeShoreline, makeStones, makeWaterPlants, shallowSpots, makeRipples, makeFall, makeDrift, tierOf, inspect } from '../src/world/naturewater.js';
import { makeMist, MIST_MAX } from '../src/world/naturedriftmist.js';
import { FOAM_MAX } from '../src/world/naturewatershore.js';
import { waterClearance } from '../src/world/water.js';

const waters = P.lakefenWaters();
const spots = shallowSpots({ waters, count: 60, seed: 5 });
const pads = Array.from({ length: 12 }, (_, i) => ({ x: -16 + (i % 4) * 0.9, z: -28 + Math.floor(i / 4) * 0.9, r: 0.3, flower: i % 5 === 0 }));
const crowns = [{ x: -12, z: 32, r: 2.6, height: 2.7 }];

/** Every builder, with the caps it promises at HIGH (triangles, draws). */
const BUILDERS = /** @type {const} */ ({
  shoreline: { make: (/** @type {any} */ o) => makeShoreline({ waters, ...o }), tris: 8400, draws: 1 },
  stones: { make: (/** @type {any} */ o) => makeStones({ spots, ...o }), tris: 80 * 60, draws: 1 },
  plants: { make: (/** @type {any} */ o) => makeWaterPlants({ weed: spots.slice(0, 30), pads, ...o }), tris: 30 * 6 * 14 + 12 * 48 + 3 * 20, draws: 1 },
  ripples: { make: (/** @type {any} */ o) => makeRipples({ ambient: [{ x: 0, z: 0 }, { x: 3, z: 1 }], ...o }), tris: 8 * 240, draws: 1 },
  fall: { make: (/** @type {any} */ o) => makeFall({ x: 0, z: 0, height: 2.4, width: 1.5, ...o }), tris: 500, draws: 1 },
  drift: { make: (/** @type {any} */ o) => makeDrift({ sources: crowns, count: 36, ...o }), tris: 36 * 10, draws: 1 },
  petals: { make: (/** @type {any} */ o) => makeDrift({ kind: 'petal', sources: crowns, count: 36, ...o }), tris: 36 * 10, draws: 1 },
  seeds: { make: (/** @type {any} */ o) => makeDrift({ kind: 'seed', sources: crowns, count: 36, ...o }), tris: 36 * 10, draws: 1 },
  mist: { make: (/** @type {any} */ o) => makeMist({ patches: Array.from({ length: 10 }, (_, i) => ({ x: i * 3, z: 0, r: 2.5 })), ...o }), tris: MIST_MAX * 80, draws: 1 },
});
const names = /** @type {(keyof typeof BUILDERS)[]} */ (Object.keys(BUILDERS));

/** The live numbers of a built object: every vertex position, or every instance matrix. */
function snapshot(/** @type {THREE.Object3D} */ object) {
  /** @type {number[]} */ const out = [];
  object.traverse((o) => {
    const m = /** @type {THREE.InstancedMesh} */ (o);
    if (!m.isMesh) return;
    out.push(...m.geometry.attributes.position.array, ...(m.geometry.attributes.color?.array ?? []));
    if (m.isInstancedMesh) out.push(...m.instanceMatrix.array);
  });
  return out;
}

describe('the shared nature kit: water and drift', () => {
  it('reads a tier from a word or from the walk\'s own tier object', () => {
    expect(tierOf({})).toBe('high');
    expect(tierOf({ tier: 'low' })).toBe('low');
    expect(tierOf({ quality: 'low' })).toBe('low');
    expect(tierOf({ tier: 'lite' })).toBe('lite');
    expect(tierOf({ tier: { name: 'low', rung: 3 } })).toBe('low');
    expect(tierOf({ tier: { name: 'low', rung: 5 } })).toBe('lite');
    expect(tierOf({ tier: { name: 'low', rung: 7, bare: true } })).toBe('lite');
    expect(tierOf({ tier: { name: 'high', rung: 0 } })).toBe('high');
  });

  it.each(names)('%s: the same seed gives the same result, another seed a different one', (name) => {
    const a = BUILDERS[name].make({ seed: 7 }), b = BUILDERS[name].make({ seed: 7 }), c = BUILDERS[name].make({ seed: 8 });
    expect(snapshot(a.object)).toEqual(snapshot(b.object));
    if (name !== 'fall' && name !== 'shoreline' && name !== 'ripples') expect(snapshot(a.object)).not.toEqual(snapshot(c.object));
    for (const x of [a, b, c]) x.dispose();
  });

  it.each(names)('%s: one draw call and a triangle count under its cap at HIGH, about half at LOW, nothing at LITE', (name) => {
    const hi = BUILDERS[name].make({ seed: 3, tier: 'high' }), lo = BUILDERS[name].make({ seed: 3, tier: 'low' }), lite = BUILDERS[name].make({ seed: 3, tier: 'lite' });
    const H = inspect(hi.object), L = inspect(lo.object), N = inspect(lite.object);
    expect(H.draws).toBe(BUILDERS[name].draws);
    expect(H.tris).toBeGreaterThan(0);
    expect(H.tris).toBeLessThanOrEqual(BUILDERS[name].tris);
    expect(L.tris).toBeLessThanOrEqual(H.tris * 0.75 + 1);
    expect(L.tris).toBeGreaterThan(0);
    expect(N).toEqual({ tris: 0, draws: 0 });
    expect(lite.object.children).toHaveLength(0);
    expect(() => { lite.update(5, { x: 0, z: 0 }); lite.dispose(); }).not.toThrow();
    for (const x of [hi, lo]) x.dispose();
  });

  it.each(names)('%s: reduced motion holds one steady frame whatever the clock says', (name) => {
    const k = BUILDERS[name].make({ seed: 4, reducedMotion: true });
    const before = snapshot(k.object);
    for (const t of [0, 1.7, 33, 1000]) k.update(t, { x: 1, z: 2 });
    expect(snapshot(k.object)).toEqual(before);
    expect(before.every(Number.isFinite)).toBe(true);
    k.dispose();
  });

  it.each(['shoreline', 'plants', 'ripples', 'fall', 'drift', 'petals', 'seeds', 'mist'])('%s: moves with the walk\'s clock, and is a pure function of it (the same time, the same frame)', (name) => {
    const k = BUILDERS[/** @type {keyof typeof BUILDERS} */ (name)].make({ seed: 4 });
    k.update(10, undefined);
    const a = snapshot(k.object);
    const frames = [11.4, 13.3, 16.1, 21.7].map((t) => { k.update(t, undefined); return JSON.stringify(snapshot(k.object)); });
    k.update(10, undefined);
    expect(new Set([JSON.stringify(a), ...frames]).size).toBeGreaterThan(1);
    expect(snapshot(k.object)).toEqual(a);
    expect(a.every(Number.isFinite)).toBe(true);
    k.dispose();
  });

  it.each(names)('%s: dispose takes it out of the scene and frees every geometry and material', (name) => {
    const scene = new THREE.Scene();
    const k = BUILDERS[name].make({ seed: 2 });
    scene.add(k.object);
    /** @type {{ dispose: () => void }[]} */ const owned = [];
    k.object.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) owned.push(m.geometry, /** @type {THREE.Material} */ (m.material)); });
    const spies = owned.map((r) => vi.spyOn(r, 'dispose'));
    k.dispose();
    expect(scene.children).toHaveLength(0);
    for (const s of spies) expect(s).toHaveBeenCalled();
    expect(() => k.dispose()).not.toThrow();
  });

  it.each(names)('%s: update keeps its buffers and its children (it writes in place)', (name) => {
    const k = BUILDERS[name].make({ seed: 6 });
    /** @type {unknown[]} */ const held = [];
    k.object.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) held.push(m.geometry, ...Object.values(m.geometry.attributes).map((a) => /** @type {THREE.BufferAttribute} */ (a).array)); });
    const kids = k.object.children.length;
    for (let i = 0; i < 300; i++) k.update(i * 0.05, { x: i % 7, z: i % 5 });
    /** @type {unknown[]} */ const after = [];
    k.object.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) after.push(m.geometry, ...Object.values(m.geometry.attributes).map((a) => /** @type {THREE.BufferAttribute} */ (a).array)); });
    expect(after).toEqual(held);
    after.forEach((a, i) => expect(a).toBe(held[i]));
    expect(k.object.children).toHaveLength(kids);
    k.dispose();
  });

  it('allocates nothing in update: no `new`, no closure or object literal made inside a per-frame function', () => {
    for (const file of ['naturewatershore', 'naturewaterbed', 'naturewaterripples', 'naturewaterfall', 'naturedrift', 'naturedriftmist']) {
      const src = readSource(`src/world/${file}.js`);
      const bare = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      for (const m of bare.matchAll(/function (frame|draw|place)\([^)]*\)\s*\{/g)) {
        let depth = 1, j = m.index + m[0].length;
        for (; j < bare.length && depth > 0; j++) { if (bare[j] === '{') depth++; else if (bare[j] === '}') depth--; }
        const body = bare.slice(m.index + m[0].length, j);
        expect(body, `${file}: ${m[1]}`).not.toMatch(/\bnew [A-Z]|=> *[({]|\.map\(|\.filter\(|\[\.\.\./);
      }
    }
  });

  it('draws no random number and reads no clock; no glowing Points, no light, no collider', () => {
    for (const file of ['naturewatercore', 'naturewatershore', 'naturewaterbed', 'naturewaterripples', 'naturewaterfall', 'naturedrift', 'naturedriftmist', 'naturewater', 'lakefennature']) {
      const src = readSource(`src/world/${file}.js`);
      expect(src, file).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|THREE\.Points|new Points|AdditiveBlending|PointLight|SpotLight|RectAreaLight/);
      expect(src.split('\n').length, file).toBeLessThan(500);
    }
  });

  it('makeMist never draws more than MIST_MAX patches, however many it is given', () => {
    const k = makeMist({ patches: Array.from({ length: 40 }, (_, i) => ({ x: i, z: 0 })) });
    expect(k.count).toBe(MIST_MAX);
    expect(makeMist({ patches: Array.from({ length: 40 }, (_, i) => ({ x: i, z: 0 })), tier: 'low' }).count).toBe(MIST_MAX / 2);
    const alphas = Array.from(/** @type {THREE.Mesh} */ (k.object).geometry.attributes.color.array).filter((_, i) => i % 4 === 3);
    expect(Math.max(...alphas)).toBeLessThanOrEqual(0.35); // soft: never a solid cloud
    k.dispose();
  });

  it('shallowSpots stay in the water, off the decks, and are the same every time', () => {
    const s = shallowSpots({ waters, count: 80, seed: 9 });
    expect(JSON.stringify(s)).toBe(JSON.stringify(shallowSpots({ waters, count: 80, seed: 9 })));
    expect(s.length).toBeGreaterThan(40);
    for (const p of s) {
      const near = waters.map((w) => (w.kind === 'circle' ? Math.hypot(p.x - w.x, p.z - w.z) - w.r : Math.max(w.minX - p.x, p.x - w.maxX, w.minZ - p.z, p.z - w.maxZ)));
      expect(Math.min(...near), `${p.x},${p.z}`).toBeLessThan(0);
    }
  });

  it('the shoreline follows the real shore: every foam vertex is within a metre of the outline, and nothing lies inside the lake\'s capes', () => {
    const k = makeShoreline({ waters, seed: 1 });
    expect(k.info.samples).toBeGreaterThan(200);
    expect(k.info.length).toBeGreaterThan(100);
    const pos = /** @type {THREE.Mesh} */ (k.object).geometry.attributes.position.array;
    const island = P.REED_ISLAND;
    let nearIsland = 0;
    for (let i = 0; i < pos.length; i += 3) if (Math.abs(Math.hypot(pos[i] - island.x, pos[i + 2] - island.z) - island.r) < 1) nearIsland++;
    expect(nearIsland).toBeGreaterThan(20); // the island's rim is dressed
    for (const c of P.CAPES) for (let i = 0; i < pos.length; i += 3) expect(Math.hypot(pos[i] - c.x, pos[i + 2] - c.z)).toBeGreaterThan(c.r - 1); // nothing deep inside land
    k.dispose();
  });

  it('the shoreline on calm water: no foam on most of the shore, never pure white, a damp that fades to nothing, and nothing round a still pool under 8 m across', () => {
    const foamShare = (/** @type {number} */ strength) => {
      const k = makeShoreline({ waters, seed: 4, strength, water: P.LOOK.water, light: P.LOOK.hemiSky });
      const g = /** @type {THREE.Mesh} */ (k.object).geometry, c = g.attributes.color.array, N = k.info.samples;
      let lit = 0, damp = 0, white = 0, edge = 0;
      for (let v = 0; v < c.length / 4; v++) { // (per line: 3 damp vertices a sample, then 3 foam vertices a sample; v % 3 is the place across)
        const bright = c[v * 4] > 0.2, a = c[v * 4 + 3];
        if (bright && a > 0.04 && (v % 3) === 1) lit++;
        if (bright && Math.min(c[v * 4], c[v * 4 + 1], c[v * 4 + 2]) > 0.95) white++;
        if (!bright) { damp++; if ((v % 3) === 2 && a !== 0) edge++; }
      }
      k.dispose();
      return { share: lit / N, white, damp, edge };
    };
    const calm = foamShare(0.3), beach = foamShare(1);
    expect(calm.share).toBeLessThan(0.3); // short wisps, most of the shore bare
    expect(calm.share).toBeGreaterThan(0); // but not none
    expect(beach.share).toBeGreaterThan(calm.share * 2);
    expect(calm.white + beach.white).toBe(0);
    expect(calm.damp).toBeGreaterThan(0);
    expect(calm.edge).toBe(0); // the damp's outer row is clear: no line of its own
    const small = makeShoreline({ waters: P.POOLS, seed: 1 }), all = makeShoreline({ waters, seed: 1 });
    const kept = P.POOLS.filter((w) => w.r * 2 >= 8).reduce((s, w) => s + 2 * Math.PI * w.r, 0);
    expect(small.info.length).toBeGreaterThan(kept * 0.95);
    expect(small.info.length).toBeLessThan(kept * 1.05); // only the pools 8 m or more across
    expect(makeShoreline({ waters: P.POOLS, seed: 1, minAcross: 0 }).info.length).toBeGreaterThan(small.info.length);
    expect(all.info.length).toBeGreaterThan(small.info.length);
    for (const k of [small, all]) k.dispose();
  });

  it('`near` keeps only the shore within its discs and fades it out at their edges; `dampAlpha` makes the damp show more', () => {
    const disc = { x: P.POOLS[0].x, z: P.POOLS[0].z, r: 7 }; // the first pool (r 6) wholly in range; the rest of the shore is not
    const whole = makeShoreline({ waters: P.POOLS, seed: 1, minAcross: 0 }), part = makeShoreline({ waters: P.POOLS, seed: 1, minAcross: 0, near: [disc] });
    expect(part.info.samples).toBeGreaterThan(0);
    expect(part.info.samples).toBeLessThan(whole.info.samples);
    const p = part.object.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) expect(Math.hypot(p[i] - disc.x, p[i + 2] - disc.z)).toBeLessThan(disc.r + 2.5);
    const alpha = (/** @type {number | undefined} */ k) => { const s = makeShoreline({ waters: P.POOLS, seed: 1, minAcross: 0, dampAlpha: k }); const c = s.object.geometry.attributes.color.array; let m = 0; for (let i = 3; i < c.length; i += 4) m = Math.max(m, c[i]); s.dispose(); return m; };
    expect(alpha(2)).toBeGreaterThan(alpha(1));
    expect(alpha(9)).toBeLessThanOrEqual(0.9201); // (a float32 holds it)
    expect(makeShoreline({ waters: P.POOLS, seed: 1, minAcross: 0, near: [] }).info.samples).toBe(whole.info.samples);
    for (const k of [whole, part]) k.dispose();
  });

  it('a ripple starts where it is touched, spreads and fades away', () => {
    const k = makeRipples({ max: 4, seed: 2 });
    expect(k.active()).toBe(0);
    k.update(1, undefined);
    k.touch(2, 3, 1);
    k.update(1.5, undefined);
    expect(k.active()).toBe(1);
    const radius = (/** @type {number} */ t) => {
      k.update(t, undefined);
      const g = /** @type {THREE.Mesh} */ (k.object).geometry, p = g.attributes.position.array, c = g.attributes.color.array;
      let r = 0;
      for (let i = 0; i < p.length / 3; i++) if (c[i * 4 + 3] > 0.001) r = Math.max(r, Math.hypot(p[i * 3] - 2, p[i * 3 + 2] - 3));
      return r;
    };
    expect(radius(2.2)).toBeGreaterThan(radius(1.4));
    k.update(5, undefined);
    expect(k.active()).toBe(0);
    k.dispose();
  });

  it('a drift piece falls, settles on the ground, lies a while, and is blown along it', () => {
    const k = makeDrift({ sources: crowns, count: 6, seed: 3, ground: 0.01 });
    const seen = new Set();
    let lowest = Infinity, highest = 0;
    for (let t = 0; t < 40; t += 0.25) { const s = k.state(0, t); seen.add(s.phase); lowest = Math.min(lowest, s.y); highest = Math.max(highest, s.y); }
    expect([...seen].sort()).toEqual(['blown', 'fall', 'rest']);
    expect(highest).toBeGreaterThan(1.5);
    expect(lowest).toBeGreaterThan(-0.01);
    expect(lowest).toBeLessThan(0.05);
    k.dispose();
  });
});

// The first nine worlds on the kit were judged on 2026-12-22: five faults belonged to the kit (foam fog, a glass-disc rim, rayed damp, wide weed, faces lit from below).
describe('the shared nature kit: water edges that lie right', () => {
  const pond = [{ id: 'pond', kind: 'circle', x: 0, z: 0, r: 6 }];
  /** Every vertex of a built mesh: position, colour (rgba) and its distance from the pond's centre. */
  const verts = (/** @type {THREE.Object3D} */ object) => {
    const g = /** @type {THREE.Mesh} */ (object).geometry, p = g.attributes.position.array, c = g.attributes.color.array, n = p.length / 3;
    return Array.from({ length: n }, (_, i) => ({ x: p[i * 3], y: p[i * 3 + 1], z: p[i * 3 + 2], d: Math.hypot(p[i * 3], p[i * 3 + 2]), rgb: [c[i * 4], c[i * 4 + 1], c[i * 4 + 2]], a: c[i * 4 + 3], i }));
  };
  /** The face normal's y of every triangle (positions as drawn, index order as wound). */
  const faceUps = (/** @type {THREE.Object3D} */ object) => {
    const g = /** @type {THREE.Mesh} */ (object).geometry, p = g.attributes.position.array, ix = /** @type {THREE.BufferAttribute} */ (g.index).array, out = [];
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
      const ux = p[b] - p[a], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vz = p[c + 2] - p[a + 2];
      out.push(uz * vx - ux * vz); // (u x v).y
    }
    return out;
  };

  it('foam never reaches more than FOAM_MAX (0.45 m) out over the water, however wide it is asked to be', () => {
    const k = makeShoreline({ waters: pond, minAcross: 0, seed: 3, strength: 1, width: 6 });
    const foam = verts(k.object).filter((v) => v.rgb[0] > 0.2);
    expect(foam.length).toBeGreaterThan(50);
    for (const v of foam) expect(6 - v.d).toBeLessThanOrEqual(FOAM_MAX + 0.051); // (+ the edge's own 5 cm wobble)
    k.dispose();
  });

  it('still water (the default strength) has no foam at all, and still a damp bank', () => {
    const k = makeShoreline({ waters: pond, minAcross: 0, seed: 3 });
    for (const t of [0, 4, 9]) k.update(t, undefined);
    const all = verts(k.object);
    expect(all.filter((v) => v.rgb[0] > 0.2 && v.a > 0)).toHaveLength(0);
    expect(all.filter((v) => v.rgb[0] <= 0.2 && v.a > 0.2).length).toBeGreaterThan(20);
    k.dispose();
  });

  it('the damp\'s inner row lies under the water at every point, even on a bank that stands over the water', () => {
    for (const ground of [0.012, 0.15]) {
      const k = makeShoreline({ waters: pond, minAcross: 0, seed: 5, y: 0.03, ground, strength: 0.6 });
      for (const t of [0, 3.3, 7.1]) {
        k.update(t, undefined);
        const inner = verts(k.object).filter((v) => v.rgb[0] <= 0.2 && v.d < 6 - 0.06);
        expect(inner.length).toBeGreaterThan(40);
        for (const v of inner) expect(v.y).toBeLessThan(0.03);
      }
      k.dispose();
    }
  });

  it('a wide damp band keeps an even edge (no finger-like rays)', () => {
    const spread = (/** @type {number} */ wetWidth) => {
      const k = makeShoreline({ waters: pond, minAcross: 0, seed: 8, wetWidth, reducedMotion: true });
      const reach = verts(k.object).filter((v) => v.rgb[0] <= 0.2 && v.a === 0 && v.d > 6).map((v) => v.d - 6);
      k.dispose();
      const mean = reach.reduce((s, r) => s + r, 0) / reach.length, sd = Math.sqrt(reach.reduce((s, r) => s + (r - mean) ** 2, 0) / reach.length);
      return { mean, cv: sd / mean };
    };
    const narrow = spread(0.5), wide = spread(3);
    expect(wide.mean).toBeGreaterThan(narrow.mean * 3);
    expect(wide.cv).toBeLessThan(narrow.cv * 0.5);
  });

  it('weed ribbons are as wide as their scale says (2.4 to 3.6 cm at scale 1) and never lie on the bank', () => {
    for (const scale of [0.5, 1, 2]) {
      const k = makeWaterPlants({ weed: [{ x: 0, z: 0, scale }], seed: 2, reducedMotion: true });
      const p = /** @type {THREE.Mesh} */ (k.object).geometry.attributes.position.array;
      for (let b = 0; b < 6; b++) { const v = b * 16 * 3, w = Math.hypot(p[v] - p[v + 3], p[v + 2] - p[v + 5]); expect(w).toBeGreaterThanOrEqual(0.024 * scale - 1e-6); expect(w).toBeLessThanOrEqual(0.036 * scale + 1e-6); }
      k.dispose();
    }
    for (const [ws, near] of [[waters, 0.3], [pond, 0.15], [[{ id: 'p', kind: 'circle', x: 0, z: 0, r: 2.6 }], 0.3]]) {
      const weed = shallowSpots({ waters: /** @type {readonly unknown[]} */ (ws), count: 90, seed: 11, near: /** @type {number} */ (near), far: 1.4 });
      const k = makeWaterPlants({ weed, seed: 4 });
      for (const t of [0, 2.2, 5.9, 13.4]) {
        k.update(t, undefined);
        for (const v of verts(k.object)) expect(waterClearance(ws, v.x, v.z), `${v.x.toFixed(2)},${v.z.toFixed(2)}`).toBeLessThan(0);
      }
      k.dispose();
    }
  });

  it('every pad, flower, weed and mist triangle faces up (the lit two-sided material lights a down-wound face from below)', () => {
    const plants = makeWaterPlants({ weed: spots.slice(0, 20), pads, seed: 3, reducedMotion: true }), mist = BUILDERS.mist.make({ seed: 3 });
    for (const k of [plants, mist]) {
      const ups = faceUps(k.object);
      expect(ups.length).toBeGreaterThan(200);
      expect(ups.filter((u) => !(u > 0))).toHaveLength(0);
      k.dispose();
    }
  });

  it('mist is a low, flat mound whose edge has faded to nearly nothing by 0.7 of its radius', () => {
    const k = makeMist({ patches: [{ x: 0, z: 0, r: 2 }, { x: 6, z: 0, r: 2 }], y: 0.03, height: 0.5, alpha: 0.34, reducedMotion: true });
    const v = verts(k.object), per = v.length / 2;
    for (let p = 0; p < 2; p++) {
      const ring = (/** @type {number} */ r) => v.slice(p * per + 1 + r * 16, p * per + 1 + (r + 1) * 16);
      for (const x of ring(1)) { expect(x.a).toBeLessThanOrEqual(0.05); expect(x.y).toBeLessThan(0.03 + 0.02 + 0.5 * 0.3); }
      for (const x of ring(2)) expect(x.a).toBe(0);
    }
    k.dispose();
  });
});
