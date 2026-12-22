// THE NATURE KIT, BIRDS AND INSECTS (src/world/naturebird*.js, natureinsect*.js): same seed gives the same result, counts and triangles are capped per tier, LITE draws
// none, reduced motion is steady, dispose frees everything, and nothing is allocated per frame. Rows for Alpine Village are in test/alpinevillage.contract.test.js.
import { describe, it, expect } from 'vitest';
import v8 from 'node:v8';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { makeBirds, BIRD_CAPS, birdTier, lowPick, fullBodies } from '../src/world/naturebirds.js';
import { makeInsects, INSECT_CAPS } from '../src/world/natureinsects.js';
import { KINDS, birdSpec, birdPieces, floatLine, RECIPES } from '../src/world/naturebirdshape.js';
import { insectPieces } from '../src/world/natureinsectshape.js';
import { NOTICE_R, FLUSH_R } from '../src/world/naturebirdmove.js';
import { readSource } from './helpers/readsrc.js';

/** @typedef {import('../src/world/naturebirds.js').BirdPlace} Place */
v8.setFlagsFromString('--expose_gc');
const gc = /** @type {() => void} */ (vm.runInNewContext('gc')); // so the heap can be read with the garbage swept
const heapNow = () => { gc(); gc(); return process.memoryUsage().heapUsed; };
const flock = (/** @type {number} */ n) => /** @type {Place[]} */ (Array.from({ length: n }, (_, i) => ({ kind: KINDS[i % KINDS.length], x: (i % 5) * 1.2, z: Math.floor(i / 5) * 1.4, y: KINDS[i % KINDS.length] === 'soarer' ? 12 : 0, scale: 1 })));
const bugs = (/** @type {number} */ n) => Array.from({ length: n }, (_, i) => ({ kind: /** @type {const} */ (['butterfly', 'dragonfly', 'bee'][i % 3]), x: i * 0.9, z: 0.5 * i, y: 0.4 }));
const SITES = [[0, 0.4, 0], [1.5, 0.4, 1], [3, 0.45, 0.5], [2, 0.4, 3]];
const snap = (/** @type {{ object: import('three').Group }} */ r) => Array.from(/** @type {import('three').Mesh} */ (r.object.children[0]).geometry.attributes.position.array).map((v) => Math.round(v * 1e5) / 1e5).join(',');

describe('nature kit: birds', () => {
  it('gives the same flock for the same seed, and another for another seed', () => {
    const run = (/** @type {number} */ seed) => { const b = makeBirds({ birds: flock(8), seed }); for (let i = 0; i < 90; i++) b.update(i / 30, { x: 2, z: 2 }); const out = snap(b); b.dispose(); return out; };
    expect(run(4)).toBe(run(4));
    expect(run(4)).not.toBe(run(5));
  });
  it('draws the five kinds as different shapes, each under its triangle cap, in one draw call', () => {
    const tris = KINDS.map((k) => birdPieces(birdSpec(k)).triangles);
    for (const t of tris) { expect(t).toBeGreaterThan(300); expect(t).toBeLessThanOrEqual(1300); }
    const heights = KINDS.map((k) => Math.round(birdPieces(birdSpec(k)).height * 100));
    expect(new Set(heights).size).toBe(KINDS.length);
    for (const k of KINDS) expect(birdPieces(birdSpec(k), { low: true }).triangles).toBeLessThan(birdPieces(birdSpec(k)).triangles * 0.8);
    const b = makeBirds({ birds: flock(5), seed: 1 });
    expect(b.info.drawCalls).toBe(1);
    expect(b.object.children.length).toBe(1);
    b.dispose();
  });
  it('caps the count per tier: LOW about half, LITE none', () => {
    const many = flock(40);
    const hi = makeBirds({ birds: many, quality: 'high' }), lo = makeBirds({ birds: many, quality: 'low' }), lite = makeBirds({ birds: many, quality: 'lite' });
    expect(hi.info.count).toBe(BIRD_CAPS.high);
    expect(lo.info.count).toBeLessThanOrEqual(BIRD_CAPS.low);
    expect(lite.info.count).toBe(0);
    expect(lite.info.drawCalls).toBe(0);
    expect(lite.object.children.length).toBe(0);
    const six = /** @type {Place[]} */ (Array.from({ length: 6 }, (_, i) => ({ kind: 'songbird', x: i * 0.5, z: 0 })));
    expect(makeBirds({ birds: six, quality: 'low' }).info.count).toBe(3);
    expect(makeBirds({ birds: six, quality: 'low' }).info.triangles).toBeLessThan(makeBirds({ birds: six, quality: 'high' }).info.triangles / 2 + 1);
    expect([birdTier(0), birdTier(3), birdTier(5), birdTier(6), birdTier(7)]).toEqual(['high', 'low', 'low', 'lite', 'lite']);
    for (const r of [hi, lo, lite]) r.dispose();
  });
  it('holds one steady frame under reduced motion', () => {
    const b = makeBirds({ birds: flock(6), seed: 2, reducedMotion: true });
    const first = snap(b);
    for (let i = 0; i < 60; i++) b.update(i / 10, { x: 0.5, z: 0.5 });
    expect(snap(b)).toBe(first);
    b.dispose();
    const m = makeBirds({ birds: flock(6), seed: 2 });
    for (let i = 0; i < 60; i++) m.update(i / 10, null);
    expect(snap(m)).not.toBe(first);
    m.dispose();
  });
  it('notices the cat: head up at 6 m, flutters away at 3 m, and comes back; nothing is ever touched', () => {
    const b = makeBirds({ birds: [{ kind: 'crow', x: 0, z: 0 }], seed: 3 });
    const s = b.birds[0];
    for (let i = 0; i < 40; i++) b.update(i / 20, { x: 30, z: 30 });
    expect(s.alert).toBeLessThan(0.05);
    const t0 = 2;
    for (let i = 1; i <= 30; i++) b.update(t0 + i / 20, { x: s.x + NOTICE_R - 1, z: s.z }); // 5 m away: head up, still on the ground
    expect(s.alert).toBeGreaterThan(0.8);
    expect(s.mode).toBe(0);
    const from = { x: s.x, z: s.z };
    let cat = { x: s.x + FLUSH_R - 0.5, z: s.z };
    b.update(5, cat);
    expect(s.mode).toBe(1); // it is off
    let up = 0;
    for (let i = 1; i <= 80; i++) { b.update(5 + i / 20, cat); up = Math.max(up, s.y); }
    expect(up).toBeGreaterThan(0.15);
    expect(Math.hypot(s.x - cat.x, s.z - cat.z)).toBeGreaterThan(FLUSH_R); // it landed out of her reach, never towards her
    expect(Math.hypot(s.x - from.x, s.z - from.z)).toBeLessThan(8); // a short flutter
    cat = { x: 60, z: 60 };
    for (let i = 1; i <= 400; i++) b.update(9 + i / 20, cat);
    expect(s.mode).toBe(0); // it came back to its round
    expect(Math.hypot(s.x - from.x, s.z - from.z)).toBeLessThan(5);
    b.dispose();
  });
  it('floats a duck sunk to a third of its belly, legs under water and the wake from the breast; ashore it stands on its feet', () => {
    const sp = birdSpec('duck'), t = birdPieces(sp), wl = floatLine(sp), W = 0.5;
    const body = t.pieces[0].pos, ys = Array.from(body.filter((_, i) => i % 3 === 1)), lo = Math.min(...ys);
    const belly = sp.girth * sp.ry * 2; // the trunk's depth at its widest
    expect((wl - lo) / belly).toBeGreaterThan(0.28); expect((wl - lo) / belly).toBeLessThan(0.4);
    for (const leg of [t.pieces[4], t.pieces[5]]) for (let i = 1; i < leg.pos.length; i += 3) expect(leg.pos[i]).toBeLessThan(wl + sp.girth * 0.05); // legs and feet under the water (the thigh tucked into the belly)
    const wz = /** @type {NonNullable<typeof t.wake>} */ (t.wake).pos.filter((_, i) => i % 3 === 2);
    expect(Math.max(...wz)).toBeGreaterThan(0.4); // the V opens at the breast (unit length: the breast is at +0.5)
    const swim = makeBirds({ birds: [{ kind: 'duck', x: 0, z: 0, scale: 2 }], seed: 6, water: W, ground: () => 0 });
    const s = swim.birds[0];
    for (let i = 0; i < 300; i++) { swim.update(i / 20, null); expect(s.afloat).toBe(1); expect(s.y + wl * 2).toBeCloseTo(W, 2); }
    swim.dispose();
    const ashore = makeBirds({ birds: [{ kind: 'duck', x: 0, z: 0 }], seed: 6, water: W, ground: () => 1 });
    const a = ashore.birds[0];
    for (let i = 0; i < 300; i++) { ashore.update(i / 20, null); expect(a.afloat).toBe(0); expect(a.y).toBeGreaterThanOrEqual(1); expect(a.wake).toBe(0); }
    ashore.dispose();
  });
  it('keeps `ok`: never walks or lands where it says no, and with nowhere to go circles and comes back down on its own spot', () => {
    const fence = (/** @type {number} */ x) => x < 0.6; // a fence just east of home: half of every round's points are refused
    const b = makeBirds({ birds: [{ kind: 'crow', x: 0, z: 0 }, { kind: 'songbird', x: -1, z: 0.5 }], seed: 3, ok: fence });
    let flights = 0;
    for (let i = 0; i < 1600; i++) {
      const t = i / 20, cat = i % 400 > 300 ? { x: b.birds[0].x + 2, z: b.birds[0].z + 0.3 } : null; // now and then she comes close from the east
      b.update(t, cat);
      for (const s of b.birds) if (s.mode === 0 || s.mode === 2) expect(fence(s.x), `${s.sp.move} at ${s.x.toFixed(2)}`).toBe(true);
      flights += b.birds[0].mode === 1 ? 1 : 0;
    }
    expect(flights).toBeGreaterThan(0);
    b.dispose();
    const pen = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x, z) < 0.5; // nowhere it may land but where it stands
    const c = makeBirds({ birds: [{ kind: 'crow', x: 0, z: 0 }], seed: 3, ok: pen });
    const s = c.birds[0];
    for (let i = 0; i < 40; i++) c.update(i / 20, null);
    const from = { x: s.x, z: s.z };
    c.update(2.05, { x: s.x + 2, z: s.z });
    expect(s.mode).toBe(1);
    expect(s.loop).toBe(1);
    let wide = 0, up = 0;
    for (let i = 2; s.mode === 1 && i < 200; i++) { c.update(2 + i / 20, { x: from.x + 2, z: from.z }); wide = Math.max(wide, Math.hypot(s.x - from.x, s.z - from.z)); up = Math.max(up, s.y); }
    expect(wide).toBeGreaterThan(1.5); // a real circle
    expect(up).toBeGreaterThan(0.3);
    expect(s.mode).toBe(2);
    expect(Math.hypot(s.x - from.x, s.z - from.z)).toBeLessThan(0.01); // back on its own spot
    c.dispose();
  });
  it('folds the wings onto the back, the tips together over the tail (not raised apart like scissors)', () => {
    for (const k of KINDS) {
      const sp = birdSpec(k, k === 'soarer' ? { move: 'walk' } : {}), w = birdPieces(sp).pieces[2].shut?.pos ?? new Float32Array();
      const rootY = sp.legLen + sp.girth * 0.8 - sp.len * sp.lean * 0.5, rootZ = -sp.len / 2;
      const tailTop = (/** @type {number} */ z) => rootY - Math.min(1, Math.max(0, (rootZ + 0.07 * sp.len - z) / sp.tail.len)) * sp.tail.len * 0.16 + 0.004 * sp.girth / 0.05;
      let n = 0;
      for (let i = 0; i < w.length; i += 3) {
        if (w[i + 2] > rootZ - 0.1 * sp.len) continue; // behind the rump only
        n++;
        expect(Math.abs(w[i]) / sp.girth, k).toBeLessThan(0.12); // over the tail's middle, the two tips together
        const over = (w[i + 1] - tailTop(w[i + 2])) / sp.girth;
        expect(over, k).toBeGreaterThan(0.05); expect(over, k).toBeLessThan(0.3); // lying on it, not standing up
      }
      expect(n, k).toBeGreaterThan(0);
    }
  });
  it('LOW keeps half, chosen kind by kind: no kind goes missing while there is room, a group of one keeps its one', () => {
    const P = (/** @type {string} */ kind, /** @type {number} */ x) => /** @type {Place} */ ({ kind, x, z: 0 });
    expect(lowPick([P('crow', 0)]).length).toBe(1);
    expect(lowPick([0, 1, 2, 3, 4].map((x) => P('crow', x))).map((p) => p.x)).toEqual([0, 2, 4]); // one kind: as before, every other one
    const four = [P('crow', 0), P('crow', 1), P('crow', 2), P('wader', 3)];
    expect(four.filter((_, i) => i % 2 === 0).map((p) => p.kind)).not.toContain('wader'); // the old every-other pick lost the heron
    expect(lowPick(four).map((p) => p.kind)).toEqual(['crow', 'wader']);
    const chough = { kind: 'crow', x: 5, z: 0, look: { legColour: 0xd2392b } }; // another look is another kind
    expect(lowPick([P('crow', 0), P('crow', 1), P('crow', 2), P('crow', 3), chough])).toContain(chough);
    for (let n = 1; n < 12; n++) { const g = Array.from({ length: n }, (_, i) => P(KINDS[i % 3], i)); expect(lowPick(g).length).toBe(Math.ceil(n / 2)); } // never more than half (every world's contract)
    expect(makeBirds({ birds: four, quality: 'low' }).info.count).toBe(2);
  });
  it('draws a group of three or more lean beyond the first of each kind: five cost about 2,500 triangles', () => {
    const crows = (/** @type {number} */ n) => /** @type {Place[]} */ (Array.from({ length: n }, (_, i) => ({ kind: 'crow', x: i, z: 0 })));
    const full = birdPieces(birdSpec('crow')).triangles, lean = birdPieces(birdSpec('crow'), { low: true }).triangles;
    expect(lean).toBeLessThan(500);
    expect(makeBirds({ birds: crows(2) }).info.triangles).toBe(2 * full);
    const five = makeBirds({ birds: crows(5) }).info.triangles;
    expect(five).toBe(full + 4 * lean);
    expect(five).toBeGreaterThan(2200); expect(five).toBeLessThan(2700);
    expect(fullBodies([...crows(2), { kind: 'wader', x: 9, z: 0 }])).toEqual([true, false, true]); // a lone heron in a group keeps its full body
  });
  it('has the words for a round ground bird: a deep belly, a small head and a short tail (the guineafowl recipe)', () => {
    const g = RECIPES.guineafowl, sp = birdSpec(g.kind, g.look), crow = birdSpec('crow');
    expect(sp.ry / sp.rx).toBeGreaterThan(1.5 * crow.ry / crow.rx); // deep, round body
    expect(sp.head / sp.girth).toBeLessThan(0.6 * crow.head / crow.girth); // small head
    expect(sp.tail.len / sp.len).toBeLessThan(0.5 * crow.tail.len / crow.len); // short tail
    const t = birdPieces(sp), legs = t.pieces[4].pos, body = t.pieces[0].pos;
    expect(Math.min(...Array.from(legs.filter((_, i) => i % 3 === 1)))).toBeLessThan(0.005); // the feet still on the ground
    expect(Math.min(...Array.from(body.filter((_, i) => i % 3 === 1)))).toBeGreaterThan(sp.legLen * 0.5); // the belly clear of it
    expect(t.triangles).toBeLessThanOrEqual(birdPieces(crow).triangles);
    expect(readFileSync('docs/nature-kit/birds.md', 'utf8')).toMatch(/white bird on snow/i);
  });
  it('keeps a group a body apart and never in step', () => {
    const birds = /** @type {Place[]} */ (Array.from({ length: 6 }, () => ({ kind: 'songbird', x: 0, z: 0 })));
    const b = makeBirds({ birds, seed: 9 });
    let nearest = 9;
    for (let i = 0; i < 600; i++) {
      b.update(i / 20, null);
      for (let a = 0; a < 6; a++) for (let c = a + 1; c < 6; c++) nearest = Math.min(nearest, Math.hypot(b.birds[a].x - b.birds[c].x, b.birds[a].z - b.birds[c].z));
    }
    expect(nearest).toBeGreaterThan(0.1);
    expect(new Set(b.birds.map((s) => Math.round(s.per * 100))).size).toBe(6);
    expect(new Set(b.birds.map((s) => Math.round(s.ph * 100))).size).toBe(6);
    b.dispose();
  });
  it('keeps every vertex finite and near the bird, over a long walk', () => {
    const b = makeBirds({ birds: flock(10), seed: 6, water: 0.1, ground: (/** @type {number} */ x) => x * 0.05 });
    for (let i = 0; i < 400; i++) b.update(i / 10, { x: 1 + (i % 7), z: 1 });
    const a = /** @type {import('three').Mesh} */ (b.object.children[0]).geometry.attributes.position.array;
    for (let i = 0; i < a.length; i++) expect(Number.isFinite(a[i])).toBe(true);
    for (let i = 0; i < a.length; i += 3) expect(Math.abs(a[i + 1])).toBeLessThan(60);
    b.dispose();
  });
  it('frees everything on dispose, twice', () => {
    const b = makeBirds({ birds: flock(5) });
    const mesh = /** @type {import('three').Mesh} */ (b.object.children[0]);
    let freed = 0;
    mesh.geometry.addEventListener('dispose', () => freed++);
    mesh.material.addEventListener?.('dispose', () => freed++);
    b.dispose(); b.dispose();
    expect(freed).toBe(2);
    expect(b.object.children.length).toBe(0);
    expect(() => b.update(1, null)).not.toThrow();
  });
  it('allocates nothing per frame: the same buffers, and the heap does not grow', () => {
    const b = makeBirds({ birds: flock(12), seed: 7 });
    const mesh = /** @type {import('three').Mesh} */ (b.object.children[0]);
    const arr = mesh.geometry.attributes.position.array;
    for (let i = 0; i < 200; i++) b.update(i / 30, { x: 2, z: 2 });
    const before = heapNow();
    for (let i = 0; i < 3000; i++) b.update(7 + i / 30, { x: 2 + (i % 9) * 0.1, z: 2 });
    expect(heapNow() - before).toBeLessThan(400_000);
    expect(mesh.geometry.attributes.position.array).toBe(arr);
    b.dispose();
  });
  it('is seeded and clock-driven: no Math.random, no Date.now, no performance.now', () => {
    for (const f of ['naturebirds', 'naturebirdshape', 'naturebirdmove', 'natureinsects', 'natureinsectshape', 'natureinsectmove']) {
      const src = readSource(`src/world/${f}.js`);
      expect(src, f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
      expect(src.split('\n').length, f).toBeLessThan(500);
    }
    for (const f of ['naturebirdshape', 'naturebirdmove', 'natureinsectshape', 'natureinsectmove']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/from 'three'/);
    for (const f of ['naturebirds', 'natureinsects']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/import \* as THREE/);
  });
});

describe('nature kit: insects', () => {
  it('gives the same insects for the same seed', () => {
    const run = (/** @type {number} */ seed) => { const b = makeInsects({ insects: bugs(6), sites: SITES, seed }); for (let i = 0; i < 120; i++) b.update(i / 20, null); const out = snap(b); b.dispose(); return out; };
    expect(run(2)).toBe(run(2));
    expect(run(2)).not.toBe(run(3));
  });
  it('caps the count per tier, draws in one call, and LITE draws none', () => {
    const many = bugs(30);
    const hi = makeInsects({ insects: many }), lo = makeInsects({ insects: many, quality: 'low' }), lite = makeInsects({ insects: many, quality: 'lite' });
    expect(hi.info.count).toBe(INSECT_CAPS.high);
    expect(lo.info.count).toBeLessThanOrEqual(INSECT_CAPS.low);
    expect(hi.info.drawCalls).toBe(1);
    expect(hi.info.triangles).toBeLessThan(INSECT_CAPS.high * 360);
    expect(lite.info.count).toBe(0);
    expect(lite.object.children.length).toBe(0);
    for (const r of [hi, lo, lite]) r.dispose();
  });
  it('has real wing shapes: four wings a butterfly, four a dragonfly, four a bee, each wing a smooth fan with a spot or mark', () => {
    for (const k of /** @type {const} */ (['butterfly', 'dragonfly', 'bee'])) {
      const t = insectPieces(k, undefined, 1);
      expect(t.wings.length).toBe(4);
      for (const w of t.wings) expect(w.mesh.index.length / 3).toBeGreaterThanOrEqual(16);
      expect(new Set(t.wings.flatMap((w) => w.mesh.hex)).size).toBeGreaterThanOrEqual(3);
    }
  });
  it('is near only: nothing is drawn or moved while she is far away, and it flutters from flower to flower otherwise', () => {
    const b = makeInsects({ insects: bugs(3), sites: SITES, seed: 4, near: 10 });
    b.update(1, { x: 200, z: 200 });
    expect(b.object.visible).toBe(false);
    const before = snap(b);
    b.update(5, { x: 200, z: 200 });
    expect(snap(b)).toBe(before);
    const seen = new Set();
    for (let i = 0; i < 600; i++) { b.update(i / 10, { x: 1, z: 1 }); seen.add(Math.round(b.insects[0].x * 4)); }
    expect(b.object.visible).toBe(true);
    expect(seen.size).toBeGreaterThan(5);
    b.dispose();
  });
  it('holds a steady frame under reduced motion', () => {
    const b = makeInsects({ insects: bugs(6), sites: SITES, reducedMotion: true });
    const first = snap(b);
    for (let i = 0; i < 50; i++) b.update(i / 5, { x: 0, z: 0 });
    expect(snap(b)).toBe(first);
    b.dispose();
  });
  it('frees everything on dispose, and allocates nothing per frame', () => {
    const b = makeInsects({ insects: bugs(9), sites: SITES });
    const mesh = /** @type {import('three').Mesh} */ (b.object.children[0]);
    const arr = mesh.geometry.attributes.position.array;
    for (let i = 0; i < 200; i++) b.update(i / 30, null);
    const before = heapNow();
    for (let i = 0; i < 3000; i++) b.update(7 + i / 30, null);
    expect(heapNow() - before).toBeLessThan(400_000);
    expect(mesh.geometry.attributes.position.array).toBe(arr);
    let freed = 0;
    mesh.geometry.addEventListener('dispose', () => freed++);
    b.dispose(); b.dispose();
    expect(freed).toBe(1);
    expect(b.object.children.length).toBe(0);
  });
});
