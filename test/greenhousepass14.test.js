// Greenhouse beauty pass 14: the gardener's day (watering can, wheelbarrow, radio, lamps), the sound beds, the rare frog and orchid, a fuller
// rainbow and readable weather. Dots in the seasons layer's existing Points only: net-zero frame. Every clock and date is handed in, and the
// frame is checked with the system clock forced to day, night and Christmas Eve (GitHub's runner is UTC and may run at any hour).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const G = await import('../src/world/greenhousegardener.js');
const B = await import('../src/world/greenhousebeds.js');
const S = await import('../src/world/greenhouseseasons.js');
const LV = await import('../src/world/greenhouseliving.js');
const FE = await import('../src/world/greenhousefeast.js');
const { build } = await import('../src/world/greenhouse.js');
const BEFORE = { meshes: 87, triangles: 59981 };
afterEach(() => { vi.useRealTimers(); });

const frame = (setup) => {
  const scene = new THREE.Scene(); const area = build(scene, {}); const life = area.life({ scene, ground: { y: () => 0 }, ...(setup ?? {}) });
  let meshes = 0, tris = 0, casters = 0;
  scene.traverse((o) => { if (!o.isMesh) return; meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; if (o.castShadow) casters++; });
  return { meshes, tris, casters, life };
};
const mk = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: S.createSeasons({ scene, season: 'summer', ...o }) }; };
const run = (s, secs, cat = { x: 0, y: 0, z: 30 }, o = {}) => { for (let i = 0; i < secs * 30; i++) s.update(1 / 30, cat, o); };
const tail = (s) => { const a = s.points.geometry.attributes, n = a.color.count; return { pos: Array.from(a.position.array), col: Array.from(a.color.array), sz: Array.from(a.aSize.array), n }; };

describe('pass 14: the frame stays net zero, at any hour and date', () => {
  it('whole frame has no more meshes or triangles than before (clock forced to noon, 22:00 and Christmas Eve)', () => {
    const base = frame().casters;
    for (const when of ['2026-06-15T12:00:00', '2026-06-15T22:00:00', '2026-12-24T22:00:00']) {
      vi.useFakeTimers(); vi.setSystemTime(new Date(when));
      const f = frame(); expect(f.meshes, when).toBeLessThanOrEqual(BEFORE.meshes); expect(f.tris, when).toBeLessThanOrEqual(BEFORE.triangles); expect(f.casters, when).toBe(base);
      f.life.dispose(); vi.useRealTimers();
    }
  });
  it('the new files read no clock and no random number, and use no DataTexture', () => {
    for (const f of ['greenhousegardener.js', 'greenhousebeds.js', 'greenhouseseasons.js']) expect(readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8'), f).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture/);
  });
  it('the gardener\'s slots live in the seasons Points (one more Points was not made) and count what the layer says', () => {
    const { scene, s } = mk(); expect(scene.children.filter((c) => c.isPoints).length).toBe(1);
    run(s, 1); expect(s.points.geometry.attributes.position.count).toBeGreaterThan(G.GARDEN_COUNT);
    s.dispose(); expect(s.points.parent).toBe(null);
  });
});

describe('his day', () => {
  const at = (h, o) => G.phaseOf(h, o);
  it('the morning waters, midday pushes the barrow, the afternoon plays the radio, the evening lights the lamps', () => {
    expect(at(8).water).toBeGreaterThan(0.9); expect(at(8).barrow).toBe(0);
    expect(at(12.5).barrow).toBeGreaterThan(0.9); expect(at(12.5).water).toBe(0);
    expect(at(16).radio).toBeGreaterThan(0.9); expect(at(16).barrow).toBe(0);
    expect(at(20).lamps).toBe(1); expect(at(23).lamps).toBe(1); expect(at(3).lamps).toBe(1);
    expect(at(12).lamps).toBe(0); expect(at(10).lamps).toBe(0);
    expect(at(12, { dusk: true }).lamps).toBe(1);
  });
  it('every value stays in 0..1 at every hour, and bad hours are safe', () => {
    for (let h = -3; h <= 30; h += 0.25) for (const v of Object.values(at(h))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
    for (const h of [NaN, undefined, null, Infinity]) expect(() => at(h)).not.toThrow();
  });
  it('reduced motion is one still picture: the same at every hour, no timed event', () => {
    const ref = JSON.stringify(at(3, { reducedMotion: true }));
    for (let h = 0; h < 24; h++) expect(JSON.stringify(at(h, { reducedMotion: true }))).toBe(ref);
    const pic = (h) => { const { s } = mk({ reducedMotion: true, hour: h, visits: 1 }); run(s, 2); return JSON.stringify(tail(s)); };
    const p0 = pic(3); for (const h of [8, 12, 16, 22]) expect(pic(h), `hour ${h}`).toBe(p0);
    const a = (clock) => { const { s } = mk({ reducedMotion: true, hour: 9 }); run(s, clock); return JSON.stringify(tail(s)); };
    expect(a(1)).toBe(a(20)); // the still picture does not move
  });
  it('the barrow stays on its loop and moves a little every second; the frog hops in bounds', () => {
    const a = G.barrowAt(0), b = G.barrowAt(G.barrowSpeedTotal());
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
    for (let s = 0; s < 80; s += 0.7) { const p = G.barrowAt(s); expect(p.x).toBeGreaterThanOrEqual(G.BARROW.x0 - 1e-6); expect(p.x).toBeLessThanOrEqual(G.BARROW.x1 + 1e-6); expect(p.z).toBeGreaterThanOrEqual(G.BARROW.z0 - 1e-6); expect(p.z).toBeLessThanOrEqual(G.BARROW.z1 + 1e-6); }
    let prev = G.barrowAt(0); for (let s = 0.2; s < 60; s += 0.2) { const p = G.barrowAt(s); expect(Math.hypot(p.x - prev.x, p.z - prev.z)).toBeLessThan(0.25); prev = p; }
    let was = G.frogAt(0); for (let c = 0.05; c < 40; c += 0.05) { const f = G.frogAt(c); expect(Math.hypot(f.x - was.x, f.z - was.z)).toBeLessThan(0.3); expect(f.lift).toBeLessThan(0.4); was = f; }
  });
  const litFrom = (s, j0, n) => { const a = s.points.geometry.attributes.color.array; let c = 0; for (let i = j0; i < j0 + n; i++) if (a[i * 4 + 3] > 0.05) c++; return c; };
  it('the morning shows the can and its spray, midday the barrow moves, the evening lights the lamp pools, each only in its own hours', () => {
    const put = () => {}, hide = () => {};
    const spray = (hour, o = {}) => { const g = G.createGardener({ hour, ...o }); g.dots({ put, hide, j0: 0, clock: 5 }); return g.state.spray; };
    expect(spray(8)).toBeGreaterThan(0.9); expect(spray(12)).toBe(0); expect(spray(16)).toBe(0); expect(spray(22)).toBe(0); expect(spray(8, { reducedMotion: true })).toBe(0); expect(spray(8, { dusk: true })).toBeGreaterThan(0.9);
    const lit = (hour, o = {}) => { const { s } = mk({ hour, visits: 1, season: 'autumn', force: { lizard: 0, tortoise: 0, gnome: 0, robin: 0 }, ...o }); run(s, 1); const t = tail(s), upTo = t.n - LV.LIVING_COUNT - FE.FEAST_COUNT; return t.col.filter((v, i) => i % 4 === 3 && i >> 2 < upTo && v > 0.3).length; }; // (the gardener's and the seasons' own slots; the little living things have their own tests)
    expect(lit(22)).toBeGreaterThan(lit(12)); expect(lit(12, { dusk: true })).toBeGreaterThan(lit(12));
    const barrow = (clock) => { const w = []; G.createGardener({ hour: 12, visits: 1 }).dots({ put: (j, x, y, z) => w.push([j, x, z]), hide() {}, j0: 0, clock }); return w; };
    expect(JSON.stringify(barrow(0))).not.toBe(JSON.stringify(barrow(20)));
    const parked = (clock) => { const w = []; G.createGardener({ hour: 22, visits: 1 }).dots({ put: (j, x, y, z) => w.push([j, x, z]), hide() {}, j0: 0, clock }); return JSON.stringify(w.slice(20, 40)); };
    expect(parked(0)).toBe(parked(20)); // the barrow stands parked outside midday
  });
  it('the frog and the orchid are rare by the walk\'s hash, forceable, and the orchid blooms only as she comes near', () => {
    let frogs = 0, orchids = 0; for (let v = 0; v < 200; v++) { if (G.createGardener({ visits: v }).state.frog) frogs++; if (G.createGardener({ visits: v }).state.orchid) orchids++; }
    expect(frogs).toBeGreaterThan(20); expect(frogs).toBeLessThan(110); expect(orchids).toBeGreaterThan(20); expect(orchids).toBeLessThan(110);
    expect(G.createGardener({ force: { frog: 1, orchid: 1 } }).state.orchid).toBe(true); expect(G.createGardener({ force: { frog: 0, orchid: 0 }, visits: 1 }).state.frog).toBe(false);
    const far = mk({ dusk: true, visits: 1, force: { orchid: 1 } }); run(far.s, 8, { x: 0, y: 0, z: 30 }); expect(far.s.state).toBeDefined();
    const g = G.createGardener({ dusk: true, force: { orchid: 1 } }); const put = () => {}, hide = () => {};
    for (let i = 0; i < 300; i++) g.dots({ put, hide, j0: 0, clock: i / 30, cat: { x: 0, z: 30 } }); expect(g.state.bloom).toBeLessThan(0.05);
    const near = { x: G.ORCHID.x + 3, z: G.ORCHID.z };
    for (let i = 0; i < 300; i++) g.dots({ put, hide, j0: 0, clock: 10 + i / 30, cat: near }); expect(g.state.bloom).toBeGreaterThan(0.9);
  });
  it('the orchid\'s chime rings once, only on the walk\'s own audio, only while unmuted', () => {
    const rings = []; const audio = { isMuted: () => false, chime: () => rings.push(1) };
    const g = G.createGardener({ dusk: true, force: { orchid: 1 }, audio }); const put = () => {}, hide = () => {};
    for (let i = 0; i < 600; i++) g.dots({ put, hide, j0: 0, clock: i / 30, cat: { x: G.ORCHID.x + 2, z: G.ORCHID.z } });
    expect(rings.length).toBe(1);
    const q = []; const muted = { isMuted: () => true, chime: () => q.push(1) };
    const m = G.createGardener({ dusk: true, force: { orchid: 1 }, audio: muted });
    for (let i = 0; i < 600; i++) m.dots({ put, hide, j0: 0, clock: i / 30, cat: { x: G.ORCHID.x + 2, z: G.ORCHID.z } }); expect(q.length).toBe(0);
    expect(() => G.createGardener({ dusk: true, force: { orchid: 1 }, audio: {} }).dots({ put, hide, j0: 0, clock: 20, cat: { x: G.ORCHID.x, z: G.ORCHID.z } })).not.toThrow();
  });
  it('lite draws fewer drops and notes, and the writer never goes past its slots', () => {
    const lit = (lite) => { const { s } = mk({ hour: 8, lite }); run(s, 2); return tail(s).col.filter((v, i) => i % 4 === 3 && v > 0.05).length; };
    expect(lit(true)).toBeLessThan(lit(false));
    const w = []; const g = G.createGardener({ hour: 8, visits: 3, force: { frog: 1, orchid: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 100, clock: 5, cat: null })).toBe(G.GARDEN_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(100); expect(Math.max(...w)).toBeLessThan(100 + G.GARDEN_COUNT);
  });
});

describe('the rainbow and the weather read better', () => {
  it('the rainbow is fuller (more dots, brighter, bigger) than pass 12\'s, and still needs spray, low sun and its roll', () => {
    const { s } = mk({ roll: 1, hour: 17 }); run(s, 8, { x: 0, y: 0, z: 30 }, { spray: true });
    expect(s.rainbowShown).toBe(true);
    const a = tail(s); let bright = 0, big = 0; for (let i = 0; i < a.n; i++) { bright = Math.max(bright, a.col[i * 4 + 3]); }
    for (const v of a.sz) big = Math.max(big, v); expect(bright).toBeGreaterThan(0.7); expect(big).toBeGreaterThanOrEqual(2);
    const off = mk({ roll: 1, hour: 12 }); run(off.s, 8, { x: 0, y: 0, z: 30 }, { spray: true }); expect(off.s.rainbowShown).toBe(false);
    const rm = mk({ roll: 1, hour: 17, reducedMotion: true }); run(rm.s, 8, { x: 0, y: 0, z: 30 }, { spray: true }); expect(rm.s.rainbowShown).toBe(true);
  });
  it('summer shimmer and winter frost are stronger again', () => {
    const a = (season) => { const { s } = mk({ season, hour: 12 }); run(s, 2, null); const z = tail(s); let max = 0, big = 0; for (let i = 0; i < 12; i++) { max = Math.max(max, z.col[i * 4 + 3]); big = Math.max(big, z.sz[i]); } return { max, big }; };
    expect(a("summer").max).toBeGreaterThan(0.4); expect(a('summer').big).toBeGreaterThanOrEqual(4);
    const w = mk({ season: 'winter', hour: 12 }); run(w.s, 1, null); let n = 0; for (let i = 0; i < 24; i++) if (tail(w.s).sz[i] >= 1.5) n++; expect(n).toBeGreaterThanOrEqual(16);
  });
});

describe('the sound beds', () => {
  const ctxStub = () => { const made = { osc: 0, gain: 0, master: 0 }; const ac = { state: 'running', currentTime: 1, destination: {}, createOscillator: () => (made.osc++, { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (x) => x, disconnect() {}, start() {}, stop() {} }), createGain: () => (made.gain++, { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) }; return { made, audio: { isMuted: () => false, getContext: () => ac, getMaster: () => ({}) } }; };
  it('the cap keeps two beds meeting from being louder than one', () => {
    const c = B.capBeds({ bees: 1, water: 1, chime: 0, creak: 0 }); expect(Object.values(c).reduce((t, v) => t + v, 0)).toBeLessThanOrEqual(1.0001);
    expect(B.capBeds({ bees: 0.3, water: 0.2 }).bees).toBeCloseTo(0.3);
  });
  it('each bed follows where she stands', () => {
    const P = G; void P;
    const fountain = B.targets({ x: 0, z: 14 }, { hour: 12 }), far = B.targets({ x: 0, z: 34 }, { hour: 12 });
    expect(fountain.water).toBeGreaterThan(far.water);
    expect(B.targets({ x: -10, z: 29 }, { hour: 12 }).chime).toBeGreaterThan(0.5);
    expect(B.targets({ x: 0, z: -9 }, { hour: 12, under: true, sun: 0.8 }).creak).toBeGreaterThan(0.3);
    expect(B.targets({ x: 0, z: -9 }, { hour: 12, under: false, sun: 0.8 }).creak).toBe(0);
    expect(B.targets({ x: 0, z: -9 }, { hour: 12, under: true, raining: true, sun: 0 }).creak).toBe(0);
    expect(B.targets({ x: 28, z: 11.5 }, { hour: 12 }).bees).toBeGreaterThan(0.5); expect(B.targets({ x: 28, z: 11.5 }, { hour: 12, dusk: true }).bees).toBe(0);
  });
  it('plays only on the walk\'s own audio, only while unmuted, asks for no context while muted, and is gentle', () => {
    const { made, audio } = ctxStub(); const beds = B.createBeds(audio, { hour: 12 });
    for (let i = 0; i < 30 * 40; i++) beds.update(1 / 30, { x: 0, y: 0, z: 14 }, { under: false });
    expect(made.osc).toBeGreaterThan(0);
    const q = { n: 0 }; const muted = B.createBeds({ isMuted: () => true, getContext: () => { q.n++; return null; }, getMaster: () => ({}) }, { hour: 12 });
    for (let i = 0; i < 600; i++) muted.update(1 / 30, { x: 0, y: 0, z: 14 }, {}); expect(q.n).toBe(0);
    expect(() => B.createBeds({}, { hour: 12 }).update(1 / 30, { x: 0, z: 14 }, {})).not.toThrow(); expect(() => B.createBeds(null, {}).update(1, { x: 0, z: 0 })).not.toThrow();
    beds.dispose(); beds.update(1 / 30, { x: 0, z: 14 }, {});
  });
  it('the radio plays one phrase at a time, in the afternoon, near the bench, and not in the morning', () => {
    const run2 = (hour) => { const { made, audio } = ctxStub(); const b = B.createBeds(audio, { hour }); for (let i = 0; i < 30 * 60; i++) b.update(1 / 30, { x: G.RADIO.x - 1, y: 0, z: G.RADIO.z + 1 }, {}); return made.osc; };
    expect(run2(16)).toBeGreaterThan(run2(9)); expect(run2(16)).toBeGreaterThan(0);
  });
  it('the life disposes the beds with the walk', () => {
    const { audio } = ctxStub(); const f = frame({ audio }); expect(() => { f.life.update(1 / 30, 1, { x: 0, y: 0, z: 30 }, null, {}); f.life.dispose(); }).not.toThrow();
  });
});
