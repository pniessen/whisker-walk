// Greenhouse beauty pass 16: a bee at the marigolds and the sunflower, thistledown, a caterpillar, a rare sparrow at the fountain; and pass 15's
// two nits (seedlings seated on the soil, the sunflower forward and bigger). Slots in the existing Points: the frame stays net zero. Clocks and dates
// are handed in; the file also runs under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const { build } = await import('../src/world/greenhouse.js');
const BEFORE = { meshes: 87, triangles: 59981 };
afterEach(() => { vi.useRealTimers(); });

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const BEE = [59, 63], DOWN = [66, 72], CAT = [72, 77], BIRD = [77, 83]; // slot ranges (pass 15 used 0-58)
const slots = (g) => { const w = collect(g, 3); return w.size; };

describe('pass 16: the frame stays net zero, at any hour and date', () => {
  it('no more meshes or triangles than before, casters unchanged (clock forced to noon, 22:00 and Christmas Eve)', () => {
    const casters = (f) => { let c = 0; f.traverse((o) => { if (o.isMesh && o.castShadow) c++; }); return c; };
    let base = null;
    for (const when of ['2026-06-15T12:00:00', '2026-06-15T22:00:00', '2026-12-24T22:00:00']) {
      vi.useFakeTimers(); vi.setSystemTime(new Date(when));
      const scene = new THREE.Scene(); const area = build(scene, {}); const life = area.life({ scene, ground: { y: () => 0 } });
      let m = 0, t = 0; scene.traverse((o) => { if (!o.isMesh) return; m++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; });
      expect(m, when).toBeLessThanOrEqual(BEFORE.meshes); expect(t, when).toBeLessThanOrEqual(BEFORE.triangles);
      const c = casters(scene); if (base === null) base = c; expect(c, when).toBe(base);
      life.dispose(); vi.useRealTimers();
    }
  });
  it('no clock, no random number, no DataTexture, no banned words, and not playTune', () => {
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
  it('the writer fills exactly its slots and never goes past them', () => {
    const w = []; const g = L.createLiving({ hour: 12, visits: 3, force: { sunflower: 1, mouse: 1, sparrow: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 50, clock: 5, cat: null, rain: 0 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(50); expect(Math.max(...w)).toBeLessThan(50 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
  });
});

describe('the two nits of pass 15', () => {
  it('the seedlings sit on the soil (none below the earth, none floating high above it) and rise as they grow', () => {
    const lo = collect(L.createLiving({ hour: 12 }), 0), hi = collect(L.createLiving({ hour: 12 }), L.GROW_SECS);
    for (let j = 0; j < 10; j++) { expect(lo.get(j)[1]).toBeGreaterThanOrEqual(L.SOIL); expect(lo.get(j)[1]).toBeLessThan(L.SOIL + 0.2); expect(hi.get(j)[1]).toBeLessThan(L.SOIL + 0.45); }
    expect(hi.get(10)[1]).toBeLessThan(L.SOIL + 0.45);
  });
  it('the sunflower stands in the bed\'s front corner, forward of the middle of the bed, with a bigger head and a taller stem', () => {
    expect(L.SUNFLOWER.z).toBeLessThan(11.5 - 0.8);
    const g = L.createLiving({ hour: 12, force: { sunflower: 1 }, reducedMotion: true }), w = collect(g, 1);
    const head = [...w.entries()].filter(([j]) => j >= 11 && j < 23).map(([, v]) => v);
    expect(Math.max(...head.map((v) => v[4]))).toBeGreaterThanOrEqual(0.9); expect(Math.max(...head.map((v) => v[1]))).toBeGreaterThan(1.1);
    for (const v of head) expect(v[2]).toBeLessThan(11.5 - 0.7);
  });
});

describe('the bee, the thistledown, the caterpillar', () => {
  it('the bee rests on a marigold and hums to another, always within the bed\'s row of flowers', () => {
    for (let c = 0; c < 120; c += 0.37) { const b = L.beeAt(c); const f0 = L.flowerAt(0), f7 = L.flowerAt(L.BED_FLOWERS - 1); expect(b.x).toBeGreaterThanOrEqual(f0.x - 0.05); expect(b.x).toBeLessThanOrEqual(f7.x + 0.05); expect(b.y).toBeGreaterThan(0.4); expect(b.y).toBeLessThan(0.9); }
    expect(L.beeAt(0).x).not.toBe(L.beeAt(12).x);
  });
  it('by day all of them show; at night or on a dusk walk, none of the bee, thistledown or caterpillar does', () => {
    const day = collect(L.createLiving({ hour: 12 }), 7), night = collect(L.createLiving({ hour: 22 }), 7), dusk = collect(L.createLiving({ hour: 12, dusk: true }), 7);
    for (const [a, b] of [BEE, DOWN, CAT]) { expect(shown(day, a, b), `${a}`).toBeGreaterThan(0); expect(shown(night, a, b)).toBe(0); expect(shown(dusk, a, b)).toBe(0); }
  });
  it('the thistledown stays off in rain, fades at both ends of its drift, and is fewer on lite', () => {
    const rain = collect(L.createLiving({ hour: 12 }), 7, { rain: 1 }); expect(shown(rain, ...DOWN)).toBe(0);
    for (let i = 0; i < L.DOWN_SEEDS; i++) for (let c = 0; c < 900; c += 13) { const d = L.downAt(i, c); expect(d.x).toBeGreaterThanOrEqual(L.DOWN_AT.x0); expect(d.x).toBeLessThanOrEqual(L.DOWN_AT.x1); expect(d.y).toBeGreaterThan(0.4); expect(d.y).toBeLessThan(2.4); }
    expect(shown(collect(L.createLiving({ hour: 12, lite: true }), 7), ...DOWN)).toBeLessThan(shown(collect(L.createLiving({ hour: 12 }), 7), ...DOWN));
  });
  it('the bee at the sunflower only comes when the head is open', () => {
    const g = L.createLiving({ hour: 12, force: { sunflower: 1 } }), far = { x: 0, z: 30 };
    for (let i = 0; i < 100; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: i / 30, cat: far });
    expect(shown(collect(g, 4, { cat: far }), 63, 66)).toBe(0);
    const near = { x: L.SUNFLOWER.x, z: L.SUNFLOWER.z - 3 }; for (let i = 0; i < 400; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: 5 + i / 30, cat: near });
    expect(g.state.bloom).toBeGreaterThan(0.9); expect(shown(collect(g, 20, { cat: near }), 63, 66)).toBeGreaterThan(1);
  });
  it('the caterpillar stays on its stretch of board', () => {
    for (let c = 0; c < 2000; c += 11) { const w = collect(L.createLiving({ hour: 12 }), c); for (let j = CAT[0]; j < CAT[1]; j++) { const v = w.get(j); expect(v[0]).toBeGreaterThan(L.CATERPILLAR.x0 - 0.5); expect(v[0]).toBeLessThanOrEqual(L.CATERPILLAR.x1 + 0.01); } }
  });
});

describe('the rare sparrow', () => {
  it('is rare by the walk\'s hash and forceable', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.sparrow) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    expect(L.createLiving({ force: { sparrow: 1 } }).state.sparrow).toBe(true); expect(L.createLiving({ force: { sparrow: 0 }, visits: 1 }).state.sparrow).toBe(false);
  });
  it('arrives, perches, leaves and is away for the rest of its cycle; by day only', () => {
    const g = (o) => L.createLiving({ hour: 12, force: { sparrow: 1 }, ...o });
    expect(shown(collect(g(), L.SPARROW.land + 3), ...BIRD)).toBeGreaterThan(4); expect(shown(collect(g(), L.SPARROW.gone + 5), ...BIRD)).toBe(0);
    expect(shown(collect(g({ hour: 22 }), L.SPARROW.land + 3), ...BIRD)).toBe(0); expect(shown(collect(g({ dusk: true }), L.SPARROW.land + 3), ...BIRD)).toBe(0);
    expect(shown(collect(g(), L.SPARROW.cycle + L.SPARROW.land + 3), ...BIRD)).toBeGreaterThan(4);
    const w = collect(g(), L.SPARROW.land + 3); for (let j = BIRD[0]; j < BIRD[1]; j++) { const v = w.get(j); expect(Math.hypot(v[0] - L.FLY_AT.x, v[2] - L.FLY_AT.z)).toBeLessThan(3.2); expect(v[1]).toBeGreaterThan(0.6); expect(v[1]).toBeLessThan(1.4); }
  });
  it('flies off early when she comes close', () => {
    const run = (cat) => { const g = L.createLiving({ hour: 12, force: { sparrow: 1 } }); let w; for (let i = 0; i < 300; i++) w = collect(g, L.SPARROW.land + 2 + i / 30, { cat }); return shown(w, ...BIRD); };
    const a0 = 0.35 * Math.PI; void a0;
    const close = { x: L.FLY_AT.x, z: L.FLY_AT.z + 2.5 }; expect(run({ x: -20, z: 40 })).toBeGreaterThan(4); expect(run(close)).toBeLessThan(run({ x: -20, z: 40 }));
  });
  it('peeps once on landing, only on the walk\'s own audio, only while unmuted and with a free voice', () => {
    const go = (audio) => { const g = L.createLiving({ hour: 12, force: { sparrow: 1 }, audio }); for (let i = 0; i < 40 * 30; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: i / 30, cat: { x: -20, z: 40 } }); };
    const a = { n: 0, isMuted: () => false, peep() { a.n++; }, playTune() { throw new Error('no tune'); } }; go(a); expect(a.n).toBe(1);
    const m = { n: 0, isMuted: () => true, peep() { m.n++; } }; go(m); expect(m.n).toBe(0);
    expect(() => go({})).not.toThrow(); expect(() => go(null)).not.toThrow();
  });
});

describe('reduced motion and lite', () => {
  it('reduced motion is one still picture at every hour, date and rain', () => {
    const pic = (h, c, rain, d) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { sparrow: 1 } }), c, { rain }).entries()]);
    const ref = pic(3, 1, 0, false); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true), `hour ${h} rain`).toBe(ref); }
  });
  it('lite hides the wing shimmer of the bees', () => {
    const f = (lite) => shown(collect(L.createLiving({ hour: 12, lite }), 3), ...BEE); expect(f(true)).toBeLessThan(f(false));
    expect(slots(L.createLiving({ lite: true }))).toBe(L.LIVING_COUNT);
  });
});
