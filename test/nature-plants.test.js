// The nature kit's plants (src/world/natureplant*.js): same seed same result, triangle and draw caps per tier, LITE draws nothing, reduced motion holds still,
// dispose frees everything, and update allocates nothing.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import * as K from '../src/world/natureplant.js';
import { readSource } from './helpers/readsrc.js';
import * as C from '../src/world/natureplantclear.js';
import { createTreeFade } from '../src/treefade.js';

const spots = Array.from({ length: 24 }, (_, i) => ({ x: (i % 6) * 1.3 - 3, z: Math.floor(i / 6) * 1.3 - 2, scale: 0.9 + (i % 3) * 0.1 }));
const BUILDERS = /** @type {[string, (o: any) => any, number][]} */ ([
  ['grass clump', K.makeGrassClump, 180],
  ['tulips', (o) => K.makeFlowers({ ...o, head: 'tulip' }), 45],
  ['daisies', (o) => K.makeFlowers({ ...o, head: 'daisy' }), 230],
  ['bells', (o) => K.makeFlowers({ ...o, head: 'bell' }), 220],
  ['spikes', (o) => K.makeFlowers({ ...o, head: 'spike' }), 275],
  ['open flowers (buttercup, poppy)', (o) => K.makeFlowers({ ...o, head: 'open' }), 100],
  ['small spikes (lavender, heather)', (o) => K.makeFlowers({ ...o, head: 'sprig' }), 240],
  ['clover', (o) => K.makeFlowers({ ...o, head: 'clover' }), 110],
  ['thistle', (o) => K.makeFlowers({ ...o, head: 'thistle' }), 170],
  ['hanging vine', K.makeVine, 700],
  ['reeds', K.makeReeds, 320],
  ['fern', K.makeFern, 220],
  ['shrub', K.makeShrub, 332], // HQ 2026-12-22: up to 30 % more on HIGH (256 -> 332) for more, smaller leaves; LOW stays 160
  ['broadleaf crown', (o) => K.makeTreeCrown({ ...o, kind: 'broadleaf' }), 840],
  ['poplar crown', (o) => K.makeTreeCrown({ ...o, kind: 'poplar' }), 230],
  ['conifer crown', (o) => K.makeTreeCrown({ ...o, kind: 'conifer' }), 275],
  ['willow crown', (o) => K.makeTreeCrown({ ...o, kind: 'willow' }), 560],
]);
/** @param {THREE.Object3D} root */
const meshes = (root) => { /** @type {THREE.InstancedMesh[]} */ const out = []; root.traverse((o) => { if (/** @type {any} */ (o).isMesh) out.push(/** @type {THREE.InstancedMesh} */ (o)); }); return out; };
const trisEach = (/** @type {THREE.InstancedMesh} */ m) => m.geometry.attributes.position.count / 3;
const fingerprint = (/** @type {any} */ r) => { const m = meshes(r.object)[0]; return [Array.from(m.geometry.attributes.position.array).join(), Array.from(m.instanceMatrix.array.slice(0, m.count * 16)).join(), Array.from((m.instanceColor?.array ?? []).slice(0, m.count * 3)).join()].join('|'); };

describe.each(BUILDERS)('nature kit: %s', (_name, make, cap) => {
  const opts = (/** @type {object} */ o = {}) => ({ placements: spots, seed: 4, colours: [0xc0392b, 0xe8c33a], tier: 'high', ...o });
  it('is one draw call with a triangle count under its cap, and LOW is smaller', () => {
    const hi = make(opts()), lo = make(opts({ tier: 'low' }));
    const mh = meshes(hi.object), ml = meshes(lo.object);
    expect(mh).toHaveLength(1);
    expect(mh[0].count).toBe(spots.length);
    expect(trisEach(mh[0])).toBeLessThanOrEqual(cap);
    expect(ml).toHaveLength(1);
    expect(ml[0].count).toBeLessThan(mh[0].count);
    expect(ml[0].count).toBeGreaterThan(0);
    expect(trisEach(ml[0])).toBeLessThanOrEqual(trisEach(mh[0]));
    hi.dispose(); lo.dispose();
  });
  it('gives the same result for the same seed, and a different one for another', () => {
    const a = make(opts()), b = make(opts()), c = make(opts({ seed: 99 }));
    expect(fingerprint(a)).toBe(fingerprint(b));
    expect(fingerprint(c)).not.toBe(fingerprint(a));
    for (const r of [a, b, c]) r.dispose();
  });
  it('draws nothing on LITE', () => {
    const r = make(opts({ tier: { rung: 5 } }));
    expect(meshes(r.object)).toHaveLength(0);
    expect(() => { r.update(1, { x: 0, z: 0 }); r.dispose(); r.dispose(); }).not.toThrow();
  });
  it('holds one still frame under reduced motion', () => {
    const r = make(opts({ reducedMotion: true })), u = /** @type {any} */ (meshes(r.object)[0].material).userData.plantUniforms;
    r.update(1, { x: 0, z: 0 });
    const before = [u.uTime.value, u.uCat.value.z];
    r.update(40, { x: 1, z: 1 });
    expect([u.uTime.value, u.uCat.value.z]).toEqual(before);
    expect(u.uCat.value.z).toBe(0);
    r.dispose();
  });
  it('moves with the clock, and the cat\'s push reaches only the soft plants', () => {
    const r = make(opts()), u = /** @type {any} */ (meshes(r.object)[0].material).userData.plantUniforms;
    r.update(1, { x: 0, z: 0 });
    r.update(2.5, { x: 0, z: 0 });
    expect(u.uTime.value).toBe(2.5);
    expect(u.uCat.value.z > 0).toBe(u.uPush.value > 0);
    r.dispose();
  });
  it('frees its geometry and material on dispose, twice over', () => {
    const r = make(opts()), m = meshes(r.object)[0];
    let freed = 0;
    m.geometry.addEventListener('dispose', () => freed++);
    /** @type {THREE.Material} */ (m.material).addEventListener('dispose', () => freed++);
    r.dispose(); r.dispose();
    expect(freed).toBeGreaterThanOrEqual(2);
    expect(r.object.children).toHaveLength(0);
  });
  it('allocates nothing in update', () => {
    const r = make(opts({ near: 6 })), cat = { x: 0, z: 0 };
    for (let i = 0; i < 50; i++) { cat.x += 0.05; r.update(i * 0.016, cat); } // warm up (the first calls build the near ring)
    const before = process.memoryUsage().heapUsed;
    for (let i = 50; i < 20050; i++) { cat.x += 0.0001; r.update(i * 0.016, cat); }
    expect(process.memoryUsage().heapUsed - before).toBeLessThan(3_000_000); // a new object every frame would be megabytes more than this
    r.dispose();
  });
});

describe('nature kit: plants, together', () => {
  it('draws only the placements near the cat when `near` is given, and none of the far ones', () => {
    const wide = Array.from({ length: 400 }, (_, i) => ({ x: (i % 20) * 3, z: Math.floor(i / 20) * 3 }));
    const r = K.makeFlowers({ placements: wide, head: 'daisy', seed: 1, near: 10 });
    r.update(0, { x: 0, z: 0 });
    const m = meshes(r.object)[0];
    expect(m.count).toBeGreaterThan(5);
    expect(m.count).toBeLessThan(60);
    for (let i = 0; i < m.count; i++) expect(Math.hypot(m.instanceMatrix.array[i * 16 + 12], m.instanceMatrix.array[i * 16 + 14])).toBeLessThanOrEqual(10.001);
    r.update(1, { x: 57, z: 57 });
    const x0 = m.instanceMatrix.array[12];
    expect(Math.hypot(x0 - 57, m.instanceMatrix.array[14] - 57)).toBeLessThanOrEqual(10.001);
    r.dispose();
  });
  it('keeps the trunk rigid: a tree crown\'s lowest vertices carry no bend', () => {
    const r = K.makeTreeCrown({ placements: [{ x: 0, z: 0 }], seed: 2 });
    const g = meshes(r.object)[0].geometry, p = g.attributes.position, b = g.attributes.aBend;
    let rigid = 0;
    for (let i = 0; i < p.count; i++) { if (p.getY(i) < 1.2) { expect(b.getX(i)).toBe(0); rigid++; } }
    expect(rigid).toBeGreaterThan(20);
    r.dispose();
  });
  it('has an update that makes no object, array or closure', () => {
    const src = readSource('src/world/natureplantbase.js'), body = src.slice(src.indexOf('function update('), src.indexOf('function dispose('));
    expect(body.length).toBeGreaterThan(300);
    expect(body).not.toMatch(/\bnew\b|=>|\[\.\.\.|\.map\(|\.filter\(|\.slice\(|\.subarray\(|`/);
  });
  it('uses the lawn\'s wind direction, no Math.random and no clock of its own', () => {
    const base = readSource('src/world/natureplantbase.js');
    expect(base).toMatch(/WIND_DIR/);
    for (const f of ['natureplant', 'natureplantbase', 'natureplantgeo', 'natureplantflora', 'natureplantwoody', 'natureplantshrub', 'natureplantheads', 'natureplantmeadow', 'natureplantvine', 'natureplantfar']) {
      const src = readSource(`src/world/${f}.js`);
      expect(src, f).not.toMatch(/Math\.random|performance\.now|Date\.now/);
      expect(src.split('\n').length, f).toBeLessThan(500);
    }
  });
});

// ---- Round 3: wildflowers, the meadow, the hanging vine, shade, keep: 'all', trunks to the ground, the willow's closed dome and the shrub's soft leaves ----
const tintedTris = (/** @type {THREE.BufferGeometry} */ g) => { const t = g.attributes.aTint; let n = 0; for (let i = 0; i < t.count; i += 3) if (t.getX(i) > 0) n++; return n; };
/** The y spans of the rigid triangles (the wood: trunk and branches), merged: does it run from the ground up to `to` with no gap? @param {THREE.BufferGeometry} g @param {number} to */
function trunkCovers(g, to) {
  const p = g.attributes.position, b = g.attributes.aBend, spans = [];
  for (let i = 0; i < p.count; i += 3) {
    let rigid = true, lo = Infinity, hi = -Infinity;
    for (let k = 0; k < 3; k++) { if (b.getX(i + k) !== 0) rigid = false; lo = Math.min(lo, p.getY(i + k)); hi = Math.max(hi, p.getY(i + k)); }
    if (rigid) spans.push([lo, hi]);
  }
  spans.sort((a, c) => a[0] - c[0]);
  if (!spans.length || spans[0][0] > 0) return false;
  let reach = spans[0][1];
  for (const [lo, hi] of spans) { if (lo > reach + 1e-6) break; reach = Math.max(reach, hi); }
  return reach >= to;
}
/** The lowest leaf (bending) vertex within 1 m of the axis: where the crown begins over the trunk. @param {THREE.BufferGeometry} g */
function crownFoot(g) {
  const p = g.attributes.position, b = g.attributes.aBend; let low = Infinity;
  for (let i = 0; i < p.count; i++) if (b.getX(i) > 0 && Math.hypot(p.getX(i), p.getZ(i)) < 1) low = Math.min(low, p.getY(i));
  return low;
}

/** The distance from p to the nearest of a set of polylines. @param {number[]} p @param {number[][][]} lines */
function nearestLine(p, lines) {
  let best = Infinity;
  for (const pts of lines) for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l2));
    best = Math.min(best, Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t));
  }
  return best;
}

describe('nature kit: round 3', () => {
  const one = [{ x: 0, z: 0 }];
  it('has five wildflower heads that differ from the tulip and from each other, each carrying coloured heads at two heights', () => {
    /** @type {Record<string, string>} */ const geo = {};
    for (const head of ['tulip', 'open', 'daisy', 'sprig', 'clover', 'thistle']) {
      const r = K.makeFlowers({ placements: one, head: /** @type {any} */ (head), seed: 3 }), g = meshes(r.object)[0].geometry;
      geo[head] = Array.from(g.attributes.position.array).join();
      if (head !== 'tulip') {
        expect(tintedTris(g), head).toBeGreaterThanOrEqual(10);
        const p = g.attributes.position, t = g.attributes.aTint, ys = [];
        for (let i = 0; i < p.count; i++) if (t.getX(i) > 0) ys.push(p.getY(i));
        expect(Math.max(...ys) - Math.min(...ys), head).toBeGreaterThan(0.04); // two heads (or a column of florets), not one disc
      }
      r.dispose();
    }
    expect(new Set(Object.values(geo)).size).toBe(6);
    const five = K.makeFlowers({ placements: one, head: 'open', seed: 3 }), six = K.makeFlowers({ placements: one, head: 'open', seed: 3, petals: 6 });
    expect(tintedTris(meshes(six.object)[0].geometry) - tintedTris(meshes(five.object)[0].geometry)).toBe(6); // a sixth petal (three triangles) on each of the two heads
    const eye = K.makeFlowers({ placements: one, head: 'open', seed: 3, eye: 0x111111 });
    expect(Array.from(meshes(eye.object)[0].geometry.attributes.color.array).join()).not.toBe(Array.from(meshes(five.object)[0].geometry.attributes.color.array).join());
    for (const r of [five, six, eye]) r.dispose();
  });
  it('tilts the open flowers\' and daisies\' faces toward the side (they read from the path, not as a line seen edge-on)', () => {
    for (const head of /** @type {const} */ (['open', 'daisy'])) {
      const r = K.makeFlowers({ placements: one, head, seed: 5 }), g = meshes(r.object)[0].geometry, p = g.attributes.position, t = g.attributes.aTint, nr = g.attributes.normal;
      let side = 0, n = 0;
      for (let i = 0; i < p.count; i += 3) if (t.getX(i) > 0) { n++; if (Math.abs(nr.getY(i)) < 0.9) side++; }
      expect(side / n, head).toBeGreaterThan(0.6);
      r.dispose();
    }
  });
  it('makes a meadow: one draw, under 40 triangles a tuft, every tuft where ok() says, denser in the middle, taller at the back, seeded; LOW about half, LITE a few', () => {
    const area = { minX: 0, maxX: 30, minZ: 0, maxZ: 6 }, ok = (/** @type {number} */ x, /** @type {number} */ z) => x > 1 && x < 29 && z > 0.5 && z < 5.5;
    const opts = { area, ok, count: 70, back: /** @type {[number, number]} */ ([0, 1]), seed: 4 };
    const hi = K.makeMeadow(opts), lo = K.makeMeadow({ ...opts, tier: 'low' }), lite = K.makeMeadow({ ...opts, tier: { rung: 5 } });
    expect(meshes(hi.object)).toHaveLength(1);
    expect(hi.stats.count).toBe(70);
    expect(hi.stats.trianglesEach).toBeLessThanOrEqual(40);
    expect(hi.stats.trianglesEach).toBeGreaterThanOrEqual(25);
    expect(hi.stats.count * hi.stats.trianglesEach).toBeLessThanOrEqual(2800); // about 2,500 triangles green the whole bank
    expect(lo.stats.count).toBeGreaterThan(20); expect(lo.stats.count).toBeLessThan(50);
    expect(lite.stats.count).toBeGreaterThan(0); expect(lite.stats.count).toBeLessThan(18);
    expect(meshes(lite.object)).toHaveLength(1);
    const foot = /** @type {THREE.InstancedMesh} */ (meshes(hi.object)[0]).geometry.attributes.position; // one tight root: whatever touches the ground is within 6 cm of the middle (feet 4 cm wide)
    let feet = 0;
    for (let i = 0; i < foot.count; i++) if (foot.getY(i) < 0.01) { feet++; expect(Math.hypot(foot.getX(i), foot.getZ(i))).toBeLessThanOrEqual(0.06); }
    expect(feet).toBeGreaterThanOrEqual(14);
    const pl = K.meadowPlacements(opts);
    for (const p of pl) expect(ok(p.x, p.z)).toBe(true);
    const disc = { area: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }, ok: (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x, z) < 18, count: 1500, seed: 4 }; // a big round patch, so the drifts average out
    const round = K.meadowPlacements(disc), per = (/** @type {number} */ r0, /** @type {number} */ r1) => round.filter((p) => Math.hypot(p.x, p.z) >= r0 && Math.hypot(p.x, p.z) < r1).length / (Math.PI * (r1 * r1 - r0 * r0));
    expect(per(0, 12)).toBeGreaterThan(per(16.5, 18) * 1.8); // dense in the middle, thinning out toward the edge
    for (const p of round) expect(disc.ok(p.x, p.z)).toBe(true);
    const mean = (/** @type {typeof pl} */ l) => l.reduce((s, p) => s + (p.scale ?? 1), 0) / l.length;
    expect(mean(pl.filter((p) => p.z > 3))).toBeGreaterThan(mean(pl.filter((p) => p.z <= 3)));
    expect(JSON.stringify(K.meadowPlacements(opts))).toBe(JSON.stringify(pl));
    expect(new Set(pl.map((p) => p.colour)).size).toBeGreaterThan(2); // flowers and seed heads, mixed
    for (const r of [hi, lo, lite]) r.dispose();
  });
  it('joins the climber: a rigid woody stem from the ground, many small separate bract clusters among the leaves, spread across the wall and reaching low', () => {
    const r = K.makeVine({ placements: one, seed: 2 }), g = meshes(r.object)[0].geometry, p = g.attributes.position, t = g.attributes.aTint, b = g.attributes.aBend;
    let groundRigid = false, bract = 0, bigBract = 0, lowBract = Infinity, minX = Infinity, maxX = -Infinity;
    for (let i = 0; i < p.count; i += 3) {
      const ys = [p.getY(i), p.getY(i + 1), p.getY(i + 2)];
      if (Math.min(...ys) <= 0 && b.getX(i) === 0) groundRigid = true;
      if (t.getX(i) > 0) {
        bract++;
        const ax = p.getX(i + 1) - p.getX(i), ay = p.getY(i + 1) - p.getY(i), az = p.getZ(i + 1) - p.getZ(i), cx = p.getX(i + 2) - p.getX(i), cy = p.getY(i + 2) - p.getY(i), cz = p.getZ(i + 2) - p.getZ(i);
        if (Math.hypot(ay * cz - az * cy, az * cx - ax * cz, ax * cy - ay * cx) / 2 > 0.004) bigBract++; // a plate or disc would be one big tinted triangle
        lowBract = Math.min(lowBract, ...ys); minX = Math.min(minX, p.getX(i)); maxX = Math.max(maxX, p.getX(i));
      }
    }
    expect(groundRigid).toBe(true);
    expect(bract).toBeGreaterThanOrEqual(150);
    expect(bigBract).toBe(0);
    expect(maxX - minX).toBeGreaterThan(1.2); // across the wall
    expect(lowBract).toBeLessThan(1.6); // loose ends hang below the mass (its arms are at 2.6 m)
    const white = K.makeVine({ placements: [{ x: 0, z: 0, colour: 0xffffff }] });
    expect(Array.from(/** @type {Float32Array} */ (meshes(white.object)[0].instanceColor?.array).slice(0, 3)).every((v) => v > 0.9)).toBe(true); // colour by option
    r.dispose(); white.dispose();
  });
  it('casts shade from one cheap stand-in for the whole group (shadow: true): HIGH only by default, \'all\' on every tier, the plants themselves never cast', () => {
    /** @type {((o: any) => any)[]} */ const makers = [(o) => K.makeTreeCrown({ ...o, kind: 'broadleaf' }), (o) => K.makeTreeCrown({ ...o, kind: 'willow' }), K.makeShrub, K.makeVine];
    for (const make of makers) {
      const hi = make({ placements: spots, shadow: true, seed: 1 }), lo = make({ placements: spots, shadow: true, tier: 'low', seed: 1 }), all = make({ placements: spots, shadow: 'all', tier: 'low', seed: 1 }), off = make({ placements: spots, seed: 1 });
      const sh = (/** @type {any} */ r) => meshes(r.object).filter((m) => m.name.endsWith(':shadow'));
      expect(sh(hi)).toHaveLength(1); expect(sh(lo)).toHaveLength(0); expect(sh(all)).toHaveLength(1); expect(sh(off)).toHaveLength(0);
      const s = sh(hi)[0], main = /** @type {THREE.InstancedMesh} */ (meshes(hi.object).find((m) => !m.name.endsWith(':shadow')));
      expect(s.castShadow).toBe(true); expect(main.castShadow).toBe(false);
      expect(s.instanceMatrix).toBe(main.instanceMatrix); expect(s.count).toBe(main.count);
      expect(/** @type {any} */ (s.material).colorWrite).toBe(false);
      expect(hi.stats.shadowTriangles).toBeGreaterThan(0); expect(hi.stats.shadowTriangles).toBeLessThanOrEqual(30);
      expect(hi.stats.draws).toBe(2);
      hi.dispose(); expect(hi.object.children).toHaveLength(0);
      for (const r of [lo, all, off]) r.dispose();
    }
  });
  it('draws every tree on every tier with keep: \'all\' (LOW at most 160 triangles, LITE about 40), and only then', () => {
    for (const kind of /** @type {const} */ (['broadleaf', 'poplar', 'conifer', 'willow'])) {
      const lo = K.makeTreeCrown({ placements: spots, kind, keep: 'all', tier: 'low' }), lite = K.makeTreeCrown({ placements: spots, kind, keep: 'all', tier: { rung: 5 } }), plain = K.makeTreeCrown({ placements: spots, kind, tier: { rung: 5 } });
      expect(meshes(lo.object)[0].count, kind).toBe(spots.length);
      expect(meshes(lite.object)[0].count, kind).toBe(spots.length);
      expect(lo.stats.trianglesEach, kind).toBeLessThanOrEqual(160);
      expect(lite.stats.trianglesEach, kind).toBeLessThanOrEqual(48);
      expect(lite.stats.trianglesEach, kind).toBeGreaterThanOrEqual(30);
      expect(meshes(plain.object), kind).toHaveLength(0);
      for (const r of [lo, lite, plain]) r.dispose();
    }
  });
  it('stands every tree shape, the far and cheap ones too, on a trunk that runs from the ground up into its crown', () => {
    for (const kind of /** @type {const} */ (['broadleaf', 'poplar', 'conifer', 'willow'])) {
      for (const [tier, keep] of /** @type {['high' | 'low' | 'lite', 'all' | undefined][]} */ ([['high', undefined], ['low', undefined], ['low', 'all'], ['lite', 'all']])) {
        const r = K.makeTreeCrown({ placements: one, kind, tier, keep, seed: 7 }), g = meshes(r.object)[0].geometry, foot = crownFoot(g);
        expect(foot, `${kind} ${tier} ${keep}`).toBeLessThan(4);
        expect(trunkCovers(g, foot - 0.6), `${kind} ${tier} ${keep}`).toBe(true); // the wood reaches into the crown's underside: nothing floats, no bare stick below a gap
        r.dispose();
      }
    }
  });
  it('closes the willow\'s crown into a round dome: its fronds start at the top, near the trunk\'s line, and nothing near the top stands out wide like a lid', () => {
    const r = K.makeTreeCrown({ placements: one, kind: 'willow', seed: 3 }), g = meshes(r.object)[0].geometry, p = g.attributes.position;
    let top = 0;
    for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
    const nearTop = new Set();
    for (let i = 0; i < p.count; i++) {
      const rr = Math.hypot(p.getX(i), p.getZ(i)), y = p.getY(i);
      if (y > top - 0.12) expect(rr).toBeLessThan(0.9);
      if (y > top - 0.3 && rr < 0.3) nearTop.add(`${p.getX(i).toFixed(3)},${y.toFixed(3)},${p.getZ(i).toFixed(3)}`);
    }
    expect(nearTop.size).toBeGreaterThanOrEqual(50); // forty fronds' top ends meet over the crown
    r.dispose();
  });
  it('makes the shrub a loose dome of 5 to 9 leafy sprays from ONE foot, every leaf on a stem, lit on top and dark beneath, within its triangle ceilings (HIGH 332, LOW 160), one draw', async () => {
    const { shrubPlan } = await import('../src/world/natureplantshrub.js');
    for (const tier of /** @type {const} */ (['high', 'low'])) {
      for (const seed of [1, 8, 11]) {
        const plan = shrubPlan({ placements: one, seed, tier }), lines = plan.stems.map((s) => s.pts);
        const fromFoot = lines.filter((pts) => Math.hypot(pts[0][0], pts[0][2]) < 0.05 && pts[0][1] <= 0);
        expect(fromFoot.length, `${tier} ${seed}`).toBeGreaterThanOrEqual(5); expect(fromFoot.length, `${tier} ${seed}`).toBeLessThanOrEqual(9);
        for (const pts of lines) if (!fromFoot.includes(pts)) expect(nearestLine(pts[0], lines.filter((l) => l !== pts)), 'a twig forks off a spray').toBeLessThan(1e-6); // one foot: every other stem forks off one
        for (const L of plan.leaves) expect(nearestLine(L.p, lines), `${tier} ${seed}: a leaf off its stem`).toBeLessThan(1e-6);
        expect(plan.leaves.length).toBeGreaterThanOrEqual(tier === 'high' ? 70 : 40);
      }
      const r = K.makeShrub({ placements: one, seed: 8, tier }), g = meshes(r.object)[0].geometry, plan = shrubPlan({ placements: one, seed: 8, tier }), p = g.attributes.position;
      for (const L of plan.leaves.slice(0, 20)) { let hit = false; for (let i = 0; i < p.count && !hit; i++) hit = Math.hypot(p.getX(i) - L.p[0], p.getY(i) - L.p[1], p.getZ(i) - L.p[2]) < 1e-5; expect(hit, 'the mesh is the plan').toBe(true); }
      const c = g.attributes.color, lum = (/** @type {(y: number) => boolean} */ f) => { let s = 0, n = 0; for (let i = 0; i < p.count; i++) if (f(p.getY(i)) && Math.hypot(p.getX(i), p.getZ(i)) > 0.35) { s += c.getX(i) + c.getY(i) + c.getZ(i); n++; } return s / n; };
      expect(lum((y) => y > 0.7)).toBeGreaterThan(lum((y) => y < 0.3) * 1.4); // light on top, dark beneath
      expect(meshes(r.object)).toHaveLength(1);
      expect(r.stats.trianglesEach, tier).toBeLessThanOrEqual(tier === 'high' ? 332 : 160);
      const b = K.makeShrub({ placements: one, seed: 8, tier, blossom: true });
      expect(b.stats.trianglesEach, `${tier} blossom`).toBeLessThanOrEqual(tier === 'high' ? 364 : 176);
      expect(tintedTris(meshes(b.object)[0].geometry)).toBeGreaterThanOrEqual(tier === 'high' ? 24 : 12);
      r.dispose(); b.dispose();
    }
  });
  it('gives the shrub no stone inside, small narrow blunt leaves with a few big ones inside, a skirt resting ON the ground, and no two bushes in a row alike', async () => {
    const { shrubPlan, softLeaf } = await import('../src/world/natureplantshrub.js');
    for (const tier of /** @type {const} */ (['high', 'low'])) {
      for (const seed of [1, 4, 8, 9, 10, 11]) {
        const plan = shrubPlan({ placements: one, seed, tier });
        for (const L of plan.leaves) {
          const [, lc, tip, rc] = softLeaf(L.p, L.dir, L.side, L.s, L.l, L.sh), a = lc.map((v, i) => v - tip[i]), b = rc.map((v, i) => v - tip[i]);
          expect(Math.min(...[L.p, lc, tip, rc].map((q) => q[1])), `${tier} ${seed}: a leaf under the ground`).toBeGreaterThanOrEqual(0.01);
          expect(Math.acos((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b))) * 180 / Math.PI, 'a blunt tip, never a thorn').toBeGreaterThan(90);
        }
        const r = K.makeShrub({ placements: one, seed, tier }); // nothing but leaves and stems: no lump in the middle to read as a stone
        expect(r.stats.trianglesEach).toBe(plan.leaves.length * 2 + plan.stems.reduce((n, s) => n + 2 * (s.pts.length - 1), 0));
        r.dispose();
      }
      const plan = shrubPlan({ placements: one, seed: 8, tier }), outer = plan.leaves.filter((L) => !L.inner), inner = plan.leaves.filter((L) => L.inner), mid = outer.map((L) => L.l).sort((x, y) => x - y)[outer.length >> 1];
      expect(inner.length).toBeGreaterThanOrEqual(8); expect(inner.length).toBeLessThan(plan.leaves.length * 0.3);
      for (const L of inner) { expect(L.l).toBeGreaterThan(mid); for (const q of softLeaf(L.p, L.dir, L.side, L.s, L.l, L.sh)) expect(Math.hypot(q[0], q[2])).toBeLessThan(0.62); } // big ones, inside the outline
      if (tier === 'high') { expect(mid).toBeLessThanOrEqual(0.24); for (const L of outer) expect((2 * L.s) / (0.9 * L.l)).toBeLessThan(0.7); } // small, narrow leaves on HIGH
    }
    const row = K.makeShrub({ placements: [{ x: 0, z: 0 }, { x: 1.8, z: 0.1 }, { x: 3.6, z: -0.1 }, { x: 5.4, z: 0 }], seed: 8, tier: 'high' }), m = meshes(row.object)[0].instanceMatrix.array;
    const h = [0, 1, 2, 3].map((i) => m[i * 16 + 5]), w = [0, 1, 2, 3].map((i) => Math.hypot(m[i * 16], m[i * 16 + 2])), lean = [0, 1, 2, 3].map((i) => [m[i * 16 + 4] / m[i * 16 + 5], m[i * 16 + 6] / m[i * 16 + 5]]);
    expect(Math.max(...h) - Math.min(...h)).toBeGreaterThan(0.1); expect(Math.max(...w) - Math.min(...w)).toBeGreaterThan(0.05);
    for (const v of [...h, ...w]) { expect(v).toBeGreaterThan(0.65); expect(v).toBeLessThan(1.35); }
    for (const [x, z] of lean) expect(Math.hypot(x, z)).toBeLessThanOrEqual(0.18 + 1e-6);
    expect(new Set(lean.map(([x, z]) => Math.round(Math.atan2(z, x) * 2))).size).toBeGreaterThan(1); // they lean different ways
    row.dispose();
    const grass = K.makeGrassClump({ placements: [{ x: 0, z: 0, scale: 1.2 }], seed: 8, tier: 'high' }), g = meshes(grass.object)[0].instanceMatrix.array; // the other builders stay upright and even
    expect([g[4], g[5], g[6]]).toEqual([0, expect.closeTo(1.2, 5), 0]); expect(Math.hypot(g[0], g[2])).toBeCloseTo(1.2, 5);
    grass.dispose();
  });
  it('lays the climber flat ON its wall: 2 or 3 stems from one foot that fork, leaves and bracts on every stem and thicker toward the top, trailing ends, no lumps, sized by width and height', async () => {
    const { vinePlan } = await import('../src/world/natureplantvine.js');
    for (const tier of /** @type {const} */ (['high', 'low'])) {
      const plan = vinePlan({ placements: one, seed: 3, tier }), lines = plan.stems.map((s) => s.pts), main = plan.stems.filter((s) => s.kind === 'stem');
      expect(main.length).toBeGreaterThanOrEqual(2); expect(main.length).toBeLessThanOrEqual(3);
      for (const s of main) { expect(Math.abs(s.pts[0][0])).toBeLessThan(0.1); expect(s.pts[0][1]).toBeLessThanOrEqual(0); }
      for (const s of plan.stems) if (s.kind !== 'stem') expect(nearestLine(s.pts[0], lines.filter((l) => l !== s.pts)), `a ${s.kind} forks off a stem`).toBeLessThan(1e-6);
      expect(plan.stems.filter((s) => s.kind === 'branch').length).toBeGreaterThanOrEqual(3);
      expect(plan.stems.filter((s) => s.kind === 'trail').length).toBeGreaterThanOrEqual(3);
      for (const L of plan.leaves) expect(nearestLine(L.p, lines)).toBeLessThan(1e-6);
      for (const k of plan.clusters) expect(nearestLine(k.p, lines)).toBeLessThan(1e-6);
      lines.forEach((pts) => { // every stem carries leaves and bracts
        expect(plan.leaves.some((L) => nearestLine(L.p, [pts]) < 1e-6)).toBe(true);
        expect(plan.clusters.some((k) => nearestLine(k.p, [pts]) < 1e-6)).toBe(true);
      });
      const upper = plan.leaves.filter((L) => L.p[1] > plan.H / 2).length + plan.clusters.filter((k) => k.p[1] > plan.H / 2).length;
      expect(upper).toBeGreaterThan((plan.leaves.length + plan.clusters.length) * 0.6); // thicker toward the top
      const r = K.makeVine({ placements: one, seed: 3, tier }), p = meshes(r.object)[0].geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        expect(p.getZ(i)).toBeGreaterThan(-0.01); expect(p.getZ(i)).toBeLessThan(0.3); // flat on the wall, nothing bulging out
        expect(nearestLine([p.getX(i), p.getY(i), p.getZ(i)], lines)).toBeLessThan(0.25); // no lump of its own: every corner is close to a stem
      }
      expect(r.stats.trianglesEach, tier).toBeLessThanOrEqual(tier === 'high' ? 662 : 346);
      r.dispose();
    }
    const span = (/** @type {any} */ plan) => { const xs = plan.stems.flatMap((/** @type {any} */ s) => s.pts.map((/** @type {number[]} */ q) => q[0])), ys = plan.stems.flatMap((/** @type {any} */ s) => s.pts.map((/** @type {number[]} */ q) => q[1])); return [Math.max(...xs) - Math.min(...xs), Math.max(...ys)]; };
    const [w0, h0] = span(vinePlan({ placements: one, seed: 3 })), [w1, h1] = span(vinePlan({ placements: one, seed: 3, width: 3.2, height: 4 }));
    expect(w0).toBeGreaterThan(1.2); expect(w0).toBeLessThanOrEqual(1.8);
    expect(w1).toBeGreaterThan(w0 * 1.4); expect(h1).toBeGreaterThan(h0 * 1.3); expect(h1).toBeLessThanOrEqual(4);
  });
  it('clears the view: every kit plant material takes the shared hole uniforms and cuts its screen-door hole; trees on the line, low plants only round the camera', async () => {
    const fake = () => ({ uniforms: {}, vertexShader: '#include <common>\n#include <color_vertex>\n#include <begin_vertex>\n#include <project_vertex>', fragmentShader: '#include <common>\nvoid main() {\n#include <clipping_planes_fragment>\n}' });
    for (const [name, make] of BUILDERS) {
      for (const tier of ['high', 'low']) {
        const r = make({ placements: spots, seed: 4, tier, keep: 'all' }), m = /** @type {any} */ (meshes(r.object)[0].material), sh = /** @type {any} */ (fake());
        m.onBeforeCompile(sh);
        expect(sh.uniforms.uClearLook, name).toBe(C.clearUniforms.uClearLook);
        expect(sh.uniforms.uClearCam, name).toBe(C.clearUniforms.uClearCam);
        expect(sh.fragmentShader.indexOf('discard'), name).toBeGreaterThan(sh.fragmentShader.indexOf('void main'));
        expect(sh.fragmentShader, name).toMatch(/gl_FragCoord/); expect(sh.fragmentShader, name).not.toMatch(/gl_FragColor\.a|transparent/);
        expect(sh.vertexShader, name).toMatch(/vClearW = /);
        expect(m.transparent, name).toBe(false); expect(m.depthWrite, name).toBe(true); // alpha-tested, never blended or sorted
        const tall = /tree|crown|shrub|reeds|vine/.test(name) ? 1 : 0;
        expect(m.userData.plantUniforms.uClearTall.value, `${name} ${tier}`).toBe(tall);
        r.dispose();
      }
    }
    const own = new THREE.MeshStandardMaterial(); let ran = 0; own.onBeforeCompile = () => { ran++; }; // a world's own tree material, one line: viewClearMaterial(material)
    const key = own.customProgramCacheKey(), sh = /** @type {any} */ (fake());
    C.viewClearMaterial(own).onBeforeCompile(sh, /** @type {any} */ (null));
    expect(ran).toBe(1); expect(sh.uniforms.uClearLook).toBe(C.clearUniforms.uClearLook); expect(sh.fragmentShader).toMatch(/discard/);
    expect(own.customProgramCacheKey()).not.toBe(key);
    const { makeStandInSpruce } = await import('../src/world/fjordtreelow.js'), fjord = makeStandInSpruce([{ x: 0, z: 0, scale: 1, yaw: 0 }]), fs = /** @type {any} */ (fake()); // the Fjord's LOW/LITE stand-in spruce
    /** @type {any} */ (meshes(fjord.object)[0].material).onBeforeCompile(fs, null);
    expect(fs.uniforms.uClearCam).toBe(C.clearUniforms.uClearCam);
    fjord.dispose();
    const meadow = K.makeMeadow({ area: { minX: 0, maxX: 10, minZ: 0, maxZ: 4 }, ok: () => true, count: 20 });
    expect(/** @type {any} */ (meshes(meadow.object)[0].material).userData.plantUniforms.uClearTall.value).toBe(0);
    meadow.dispose();
  });
  it('clears the view on the walk frame\'s line: written each walk frame (no trees needed), easing in over 0.2 s, back to 0 on dispose; 0 with no walking cat', () => {
    C.resetClear();
    expect(C.clearUniforms.uClearLook.value.w).toBe(0); // no walk: title, map and thumbnail pictures are untouched
    const cam = new THREE.PerspectiveCamera(), fade = createTreeFade([], {});
    cam.position.set(0, 3, 8);
    fade.update(0.1, cam, { x: 0, y: 0.4, z: 0 });
    expect(C.clearUniforms.uClearCam.value.toArray()).toEqual([0, 3, 8]);
    expect(C.clearUniforms.uClearLook.value.toArray()).toEqual([0, 0.4, 0, 0.5]);
    cam.position.set(1, 3, 8);
    fade.update(0.1, cam, { x: 2, y: 0.4, z: 0 });
    expect(C.clearUniforms.uClearLook.value.toArray()).toEqual([2, 0.4, 0, 1]);
    expect(C.clearUniforms.uClearCam.value.x).toBe(1);
    fade.dispose();
    expect(C.clearUniforms.uClearLook.value.w).toBe(0);
    fade.update(0.1, cam, { x: 2, y: 0.4, z: 0 }); // a disposed fade writes nothing
    expect(C.clearUniforms.uClearLook.value.w).toBe(0);
    const still = createTreeFade([], { reducedMotion: true });
    still.update(0.016, cam, { x: 0, y: 0.4, z: 0 });
    expect(C.clearUniforms.uClearLook.value.w).toBe(1); // reduced motion: no easing
    still.dispose();
    expect(C.clearUniforms.uClearLook.value.w).toBe(0);
  });
  it('clears the view between camera and cat only: what lies beyond the cat stays solid, a trace stays, another camera cuts nothing, low plants stay unless the camera stands in them', () => {
    const cam = { x: 0, y: 3, z: 8 }, look = { x: 0, y: 0.4, z: 0 };
    C.resetClear();
    expect(C.clearHole(cam, { x: 0, y: 1.7, z: 4 })).toBe(0);
    C.stepClear(1, cam, look);
    const at = (/** @type {number} */ t, /** @type {number} */ side = 0) => ({ x: side, y: cam.y + (look.y - cam.y) * t, z: cam.z + (look.z - cam.z) * t });
    expect(C.clearHole(cam, at(0.5))).toBeCloseTo(C.DOTS, 5); // a trunk halfway: cleared, but never every dot
    expect(C.DOTS).toBeLessThan(1);
    expect(C.clearHole(cam, at(0.85))).toBeGreaterThan(0.8);
    for (const t of [1.0, 1.05, 1.2, 1.6, 3]) expect(C.clearHole(cam, at(t)), `beyond ${t}`).toBe(0); // at and beyond the cat: solid
    expect(C.clearHole(cam, at(0.5, 3))).toBe(0); // well off the line: solid
    const edge = [0.2, 0.35, 0.5, 0.65, 0.8].map((d) => C.clearHole(cam, at(0.5, d))); // the soft edge: thinning step by step, not a hard circle
    for (let i = 1; i < edge.length; i++) expect(edge[i]).toBeLessThanOrEqual(edge[i - 1]);
    expect(edge.filter((v) => v > 0.05 && v < C.DOTS - 0.05).length).toBeGreaterThanOrEqual(2);
    expect(C.clearHole(cam, at(0.5), 0)).toBe(0); // a flower on the line stays
    expect(C.clearHole(cam, { x: 0.3, y: 2.8, z: 8.2 }, 0)).toBe(1); // ...but not a leaf at the lens: round the lens every dot goes (no haze over the screen)
    expect(C.clearHole(cam, { x: 0.3, y: 2.8, z: 8.2 })).toBe(1);
    expect(C.clearHole({ x: 0, y: 30, z: 0 }, at(0.5))).toBe(0); // a map or another view's camera: untouched
    const close = { x: 0, y: 1.2, z: 1.6 }; // the camera pulled in to 2 m: its clear zone round the lens still stops before her
    C.stepClear(1, close, look);
    expect(C.clearHole(close, { x: 0, y: 0.3, z: -0.5 })).toBe(0);
    expect(C.clearHole(close, { x: 0, y: 0.9, z: 1.1 })).toBeGreaterThan(0.8);
    C.resetClear();
  });
  it('clears the view for each screen\'s own cat on a split screen, and is back on cat one after the last view', async () => {
    const { createSplitSys } = await import('../src/coop/splitsys.js');
    const { CAT_LOOK_Y } = await import('../src/cat/model.js');
    const sys = createSplitSys({ renderer: /** @type {any} */ ({ shadowMap: { enabled: false, autoUpdate: true } }) });
    const c0 = new THREE.PerspectiveCamera(), c1 = new THREE.PerspectiveCamera(), cats = [new THREE.Vector3(0, 0, -4), new THREE.Vector3(40, 0, 6)];
    c0.position.set(0, 3, 4); c1.position.set(40, 3, 14);
    const session = /** @type {any} */ ({ scene: new THREE.Scene() });
    sys.beginFrame(session, [c0, c1], cats);
    sys.beforeView(0, c0, cats[0], session);
    expect(C.clearUniforms.uClearCam.value.toArray()).toEqual([0, 3, 4]);
    sys.afterView();
    sys.beforeView(1, c1, cats[1], session);
    expect(C.clearUniforms.uClearCam.value.toArray()).toEqual([40, 3, 14]);
    expect(C.clearUniforms.uClearLook.value.x).toBe(40); expect(C.clearUniforms.uClearLook.value.y).toBeCloseTo(CAT_LOOK_Y, 6);
    sys.afterView();
    expect(C.clearUniforms.uClearCam.value.toArray()).toEqual([0, 3, 4]);
    expect(C.clearUniforms.uClearLook.value.z).toBe(-4);
    C.resetClear();
  });
  it('clears the view with nothing allocated in a walk frame', () => {
    const cam = { x: 0, y: 3, z: 8 }, look = { x: 0, y: 0.4, z: 0 };
    for (let i = 0; i < 100; i++) C.stepClear(0.016, cam, look);
    const before = process.memoryUsage().heapUsed;
    for (let i = 0; i < 200000; i++) { cam.x = i * 1e-6; C.stepClear(0.016, cam, look); }
    expect(process.memoryUsage().heapUsed - before).toBeLessThan(3_000_000);
    const src = readSource('src/world/natureplantclear.js'), body = src.slice(src.indexOf('export function aimClear('), src.indexOf('export function resetClear('));
    expect(body).not.toMatch(/\bnew\b|=>|\[\.\.\.|\.map\(|\.clone\(|[=(,] *\{/); // no object literal either
    C.resetClear();
  });
  it('gives the shrub soft leaves: each a blunt rounded oval (a wide tip), not a thorn', async () => {
    const { softLeaf } = await import('../src/world/natureplantshrub.js');
    for (const [s, l] of [[0.075, 0.17], [0.105, 0.17], [0.075, 0.24], [0.105, 0.24]]) {
      const [, lc, tip, rc] = softLeaf([0, 0, 0], [0, 1, 0], [1, 0, 0], s, l);
      const a = [lc[0] - tip[0], lc[1] - tip[1]], b = [rc[0] - tip[0], rc[1] - tip[1]];
      const angle = Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]))) * 180 / Math.PI;
      expect(angle).toBeGreaterThan(90);
    }
    expect(readSource('src/world/natureplantshrub.js')).toMatch(/softLeaf\(p,/);
  });
});
