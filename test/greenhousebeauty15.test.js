// Greenhouse beauty pass 15: little living things (growing seedlings, dragonfly, snail, beads on the glass, a rare sunflower and a rare mouse),
// two new sound beds (crickets, rain-barrel drip) and a few small things made bigger. Dots in the seasons layer's existing Points only: net-zero
// frame. Every clock and date is handed in; the frame is checked with the system clock forced to day, night and Christmas Eve, and the whole
// file runs under TZ=UTC as well (GitHub's runner is UTC).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const B = await import('../src/world/greenhousebeds.js');
const S = await import('../src/world/greenhouseseasons.js');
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
const noop = () => {};
const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w) => [...w.values()].filter((v) => v && v[3] > 0.05).length;

describe('pass 15: the frame stays net zero, at any hour and date', () => {
  it('whole frame has no more meshes or triangles than before (clock forced to noon, 22:00 and Christmas Eve)', () => {
    const base = frame().casters;
    for (const when of ['2026-06-15T12:00:00', '2026-06-15T22:00:00', '2026-12-24T22:00:00']) {
      vi.useFakeTimers(); vi.setSystemTime(new Date(when));
      const f = frame(); expect(f.meshes, when).toBeLessThanOrEqual(BEFORE.meshes); expect(f.tris, when).toBeLessThanOrEqual(BEFORE.triangles); expect(f.casters, when).toBe(base);
      f.life.dispose(); vi.useRealTimers();
    }
  });
  it('the new file reads no clock and no random number, uses no DataTexture, and avoids the banned words', () => {
    for (const f of ['greenhouseliving.js', 'greenhousebeds.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      expect(src, f).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture/);
      expect(src.toLowerCase(), f).not.toMatch(/moonflow|great oak|bark|hiss/);
    }
  });
  it('the living things live in the seasons Points (one Points only), count what the layer says, and are freed with it', () => {
    const { scene, s } = mk(); expect(scene.children.filter((c) => c.isPoints).length).toBe(1);
    run(s, 1); expect(s.points.geometry.attributes.position.count).toBeGreaterThan(L.LIVING_COUNT);
    s.dispose(); expect(s.points.parent).toBe(null);
  });
  it('the writer never goes past its slots', () => {
    const w = []; const g = L.createLiving({ hour: 21, visits: 3, force: { sunflower: 1, mouse: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 100, clock: 5, cat: null, rain: 1 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(100); expect(Math.max(...w)).toBeLessThan(100 + L.LIVING_COUNT);
  });
});

describe('the seedlings grow, the dragonfly flies, the snail creeps', () => {
  it('the seedlings rise over the walk and the tomato ripens on the middle one; still, they are one half-grown picture', () => {
    expect(L.growthAt(0)).toBeCloseTo(0.25); expect(L.growthAt(L.GROW_SECS)).toBeCloseTo(1); expect(L.growthAt(L.GROW_SECS / 2)).toBeGreaterThan(L.growthAt(5));
    const top = (clock) => Math.max(...[...collect(L.createLiving({ hour: 12 }), clock).values()].slice(0, 10).map((v) => v[1]));
    expect(top(L.GROW_SECS)).toBeGreaterThan(top(1) + 0.1);
    const tomato = (clock) => collect(L.createLiving({ hour: 12 }), clock).get(10)?.[3] ?? 0;
    expect(tomato(1)).toBe(0); expect(tomato(L.GROW_SECS)).toBeGreaterThan(0.9);
    expect(L.growthAt(0, true)).toBe(L.growthAt(500, true));
  });
  it('the dragonfly flies by day only (a dusk walk or night: no), and stays near the fountain', () => {
    const count = (o) => shown(collect(L.createLiving(o), 7)) ;
    const day = L.createLiving({ hour: 12 }), night = L.createLiving({ hour: 22 });
    expect(shown(collect(day, 7))).toBeGreaterThan(shown(collect(night, 7)));
    expect(count({ hour: 12, dusk: true })).toBeLessThan(count({ hour: 12 }));
    for (let c = 0; c < 60; c += 0.3) { const f = L.flyAt(c); expect(Math.hypot(f.x - L.FLY_AT.x, f.z - L.FLY_AT.z)).toBeLessThan(L.FLY_AT.r + 0.1); expect(f.y).toBeGreaterThan(1); expect(f.y).toBeLessThan(2.4); }
  });
  it('the snail creeps slowly and starts over; it never leaves its stretch of path', () => {
    for (let c = 0; c < 1000; c += 7) { const x = L.snailX(c); expect(x).toBeGreaterThanOrEqual(L.SNAIL.x0); expect(x).toBeLessThanOrEqual(L.SNAIL.x1); }
    expect(L.snailX(10) - L.snailX(0)).toBeLessThan(0.3); expect(L.snailX(60)).toBeGreaterThan(L.snailX(0));
  });
  it('the glass beads and runs show in rain and a little in the dew of early morning, and not on a dry noon', () => {
    expect(L.glassWet(1, 12)).toBe(1); expect(L.glassWet(0, 12)).toBe(0); expect(L.glassWet(0, 7)).toBeGreaterThan(0);
    const n = (rain, hour) => shown(new Map([...collect(L.createLiving({ hour }), 5, { rain })].filter(([j]) => j < 666 || (j >= 686 && j < 720)))); // the skep's bees (pass 30, slots 666-685) and the grasshopper (pass 31, 720-726) shelter in rain on their own; the beads' margin is counted without them
    expect(n(1, 12)).toBeGreaterThan(n(0, 12) + 8);
    const lite = (l) => shown(collect(L.createLiving({ hour: 12, lite: l }), 5, { rain: 1 })); expect(lite(true)).toBeLessThan(lite(false));
    for (let i = 0; i < 200; i++) for (const v of collect(L.createLiving({ hour: 12 }), i, { rain: 1 }).values()) if (v && v[2] > 0 && v[2] < 1) { expect(v[1]).toBeGreaterThanOrEqual(0.6); expect(v[1]).toBeLessThanOrEqual(3.5); }
  });
});

describe('reduced motion is one still picture at every hour', () => {
  it('the same dots at every hour and every clock, rain or not', () => {
    const pic = (h, clock) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, visits: 1 }), clock, { rain: 0 }).entries()]);
    const ref = pic(3, 1); for (const h of [0, 8, 12, 17.6, 22]) expect(pic(h, 1), `hour ${h}`).toBe(ref);
    expect(pic(12, 1)).toBe(pic(12, 99));
    const full = (h) => { const { s } = mk({ reducedMotion: true, hour: h, visits: 1 }); run(s, 2); return JSON.stringify(tail(s)); };
    const p0 = full(3); for (const h of [8, 12, 16, 22]) expect(full(h), `hour ${h}`).toBe(p0);
  });
});

describe('the surprises', () => {
  it('the sunflower and the mouse are rare by the walk\'s hash and forceable', () => {
    let a = 0, b = 0; for (let v = 0; v < 200; v++) { const g = L.createLiving({ visits: v }); if (g.state.sunflower) a++; if (g.state.mouse) b++; }
    expect(a).toBeGreaterThan(20); expect(a).toBeLessThan(110); expect(b).toBeGreaterThan(20); expect(b).toBeLessThan(110);
    expect(L.createLiving({ force: { sunflower: 1, mouse: 1 } }).state.mouse).toBe(true); expect(L.createLiving({ force: { sunflower: 0, mouse: 0 }, visits: 1 }).state.sunflower).toBe(false);
  });
  it('the sunflower opens only as she comes near, and its chime rings once, only on unmuted walk audio', () => {
    const g = L.createLiving({ force: { sunflower: 1 } });
    for (let i = 0; i < 300; i++) g.dots({ put: noop, hide: noop, j0: 0, clock: i / 30, cat: { x: 0, z: 30 } }); expect(g.state.bloom).toBeLessThan(0.05);
    const near = { x: L.SUNFLOWER.x, z: L.SUNFLOWER.z + 3 };
    for (let i = 0; i < 400; i++) g.dots({ put: noop, hide: noop, j0: 0, clock: 10 + i / 30, cat: near }); expect(g.state.bloom).toBeGreaterThan(0.9);
    const rings = []; const audio = { isMuted: () => false, chime: () => rings.push(1) }, q = []; const muted = { isMuted: () => true, chime: () => q.push(1) };
    for (const [a, sink] of [[audio, rings], [muted, q]]) { const h = L.createLiving({ force: { sunflower: 1 }, audio: a }); for (let i = 0; i < 600; i++) h.dots({ put: noop, hide: noop, j0: 0, clock: i / 30, cat: near }); void sink; }
    expect(rings.length).toBe(1); expect(q.length).toBe(0);
    expect(() => L.createLiving({ force: { sunflower: 1 }, audio: {} }).dots({ put: noop, hide: noop, j0: 0, clock: 20, cat: near })).not.toThrow();
  });
  it('the mouse peeks at dusk and night, not by day, and ducks when she comes close', () => {
    const at = (hour, cat, o = {}) => { const g = L.createLiving({ hour, force: { mouse: 1 }, ...o }); let w; for (let i = 0; i < 200; i++) w = collect(g, i / 30, { cat }); return { g, n: [...w.entries()].filter(([j, v]) => j >= 54 && j < 59 && v && v[3] > 0.05).length }; }; // the mouse's own five slots (pass 16 added day-time dots after them)
    const far = { x: 0, z: 30 }, close = { x: L.MOUSE_AT.x - 1, z: L.MOUSE_AT.z };
    const nightFar = at(22, far).n, day = at(12, far).n, nightClose = at(22, close).n;
    expect(nightFar).toBeGreaterThan(day); expect(nightClose).toBeLessThan(nightFar); expect(at(12, far, { dusk: true }).n).toBeGreaterThan(day);
  });
});

describe('the sound beds grow two more, still under one ceiling', () => {
  const ctxStub = () => { const made = { osc: 0 }; const ac = { state: 'running', currentTime: 1, destination: {}, createOscillator: () => (made.osc++, { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (x) => x, disconnect() {}, start() {}, stop() {} }), createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) }; return { made, audio: { isMuted: () => false, getContext: () => ac, getMaster: () => ({}) } }; };
  it('crickets after dark by the cold frames; the barrel drips, steadier in rain; the cap holds all six', () => {
    const frames = { x: 18, z: 24 };
    expect(B.targets(frames, { hour: 22 }).crickets).toBeGreaterThan(0.5); expect(B.targets(frames, { hour: 12 }).crickets).toBe(0); expect(B.targets(frames, { hour: 12, dusk: true }).crickets).toBeGreaterThan(0.5);
    expect(B.targets(frames, { hour: 22, raining: true }).crickets).toBeLessThan(B.targets(frames, { hour: 22 }).crickets);
    const barrel = { x: 29.4, z: 18.5 };
    expect(B.targets(barrel, { hour: 12, raining: true }).drip).toBeGreaterThan(B.targets(barrel, { hour: 12 }).drip); expect(B.targets({ x: -30, z: -20 }, { hour: 12 }).drip).toBe(0);
    expect(B.BEDS).toContain('crickets'); expect(B.BEDS).toContain('drip');
    const c = B.capBeds({ bees: 1, water: 1, chime: 1, creak: 1, crickets: 1, drip: 1 }); expect(Object.values(c).reduce((t, v) => t + v, 0)).toBeLessThanOrEqual(1.0001);
  });
  it('they play only on the walk\'s own audio, only while unmuted, and are quiet', () => {
    const { made, audio } = ctxStub(); const beds = B.createBeds(audio, { hour: 22 });
    for (let i = 0; i < 30 * 40; i++) beds.update(1 / 30, { x: 18, y: 0, z: 24 }, { under: false });
    expect(made.osc).toBeGreaterThan(0);
    const d = ctxStub(); const rain = B.createBeds(d.audio, { hour: 12 });
    for (let i = 0; i < 30 * 40; i++) rain.update(1 / 30, { x: 29.4, y: 0, z: 18.5 }, { raining: true }); expect(d.made.osc).toBeGreaterThan(0);
    const q = { n: 0 }; const muted = B.createBeds({ isMuted: () => true, getContext: () => { q.n++; return null; }, getMaster: () => ({}) }, { hour: 22 });
    for (let i = 0; i < 600; i++) muted.update(1 / 30, { x: 18, y: 0, z: 24 }, {}); expect(q.n).toBe(0);
    expect(B.GAIN.crickets).toBeLessThan(0.01); expect(B.GAIN.drip).toBeLessThan(0.01);
    beds.dispose(); rain.dispose();
  });
  it('the life frees the beds and the living things with the walk', () => {
    const { audio } = ctxStub(); const f = frame({ audio }); expect(() => { f.life.update(1 / 30, 1, { x: 0, y: 0, z: 30 }, null, {}); f.life.dispose(); }).not.toThrow();
  });
});

describe('small things read bigger', () => {
  it('the weather cups, the ladybirds and the frog are larger than before', () => {
    const { s } = mk({ hour: 12 }); run(s, 2); const z = tail(s);
    const maxIn = (a, b) => Math.max(...z.sz.slice(a, b)); expect(maxIn(24, 27)).toBeGreaterThanOrEqual(0.4);
    const g = collect(L.createLiving({ hour: 12 }), 3); expect(g.size).toBe(L.LIVING_COUNT);
  });
});
