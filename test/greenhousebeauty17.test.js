// Greenhouse beauty pass 17: a spider on a thread, an earthworm after rain or dew, the watering can's drip, a rare lizard on a cold frame; larger
// small things; two more sound beds (the can's drip, the wind in the vents) under the one ceiling. Dots in the existing Points: net zero frame.
// Clocks and dates are handed in; the file also runs under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const B = await import('../src/world/greenhousebeds.js');
const { build } = await import('../src/world/greenhouse.js');
const BEFORE = { meshes: 87, triangles: 59981 };
afterEach(() => { vi.useRealTimers(); });

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const SPIDER = [83, 88], WORM = [88, 91], CAN = [91, 95], LIZ = [95, 100];

describe('pass 17: the frame stays net zero', () => {
  it('no more meshes or triangles than before, at noon, 22:00 and Christmas Eve', () => {
    for (const when of ['2026-06-15T12:00:00', '2026-06-15T22:00:00', '2026-12-24T22:00:00']) {
      vi.useFakeTimers(); vi.setSystemTime(new Date(when));
      const scene = new THREE.Scene(); const area = build(scene, {}); const life = area.life({ scene, ground: { y: () => 0 } });
      let m = 0, t = 0; scene.traverse((o) => { if (!o.isMesh) return; m++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; });
      expect(m, when).toBeLessThanOrEqual(BEFORE.meshes); expect(t, when).toBeLessThanOrEqual(BEFORE.triangles);
      life.dispose(); vi.useRealTimers();
    }
  });
  it('no clock, no random number, no DataTexture, no banned words, no playTune', () => {
    for (const f of ['greenhouseliving.js', 'greenhousebeds.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
      expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
    }
  });
  it('the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 12, visits: 3, force: { lizard: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
  });
});

describe('the spider, the worm, the can', () => {
  it('the spider hangs under the eave on its thread by day, stays in its range, and is away at night', () => {
    for (let c = 0; c < 200; c += 3) { const y = L.spiderY(c); expect(y).toBeGreaterThanOrEqual(L.SPIDER.lo - 1e-9); expect(y).toBeLessThanOrEqual(L.SPIDER.hi + 1e-9); }
    const day = collect(L.createLiving({ hour: 12 }), 9);
    expect(shown(day, ...SPIDER)).toBeGreaterThan(3); for (let j = SPIDER[0] + 1; j < SPIDER[1]; j++) expect(day.get(j)[1]).toBeLessThanOrEqual(L.SPIDER.top);
    expect(shown(collect(L.createLiving({ hour: 22 }), 9), ...SPIDER)).toBe(0); expect(shown(collect(L.createLiving({ hour: 12, dusk: true }), 9), ...SPIDER)).toBe(0);
  });
  it('the worm shows in rain and morning dew only, never at night, and stays on its stretch', () => {
    expect(shown(collect(L.createLiving({ hour: 12 }), 5), ...WORM)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 12 }), 5, { rain: 1 }), ...WORM)).toBe(3); expect(shown(collect(L.createLiving({ hour: 7 }), 5), ...WORM)).toBe(3);
    expect(shown(collect(L.createLiving({ hour: 12, dusk: true }), 5, { rain: 1 }), ...WORM)).toBe(0);
    for (let c = 0; c < 3000; c += 17) { const w = collect(L.createLiving({ hour: 12 }), c, { rain: 1 }); for (let j = WORM[0]; j < WORM[1]; j++) { expect(w.get(j)[0]).toBeGreaterThan(L.WORM.x0 - 0.4); expect(w.get(j)[0]).toBeLessThanOrEqual(L.WORM.x1 + 0.01); } }
  });
  it('the can drips: a drop falls, then a ring spreads, all day and night, never below the ground', () => {
    for (const hour of [3, 12, 22]) {
      let sawDrop = false, sawRing = false;
      for (let c = 0; c < 4; c += 0.1) { const w = collect(L.createLiving({ hour }), c); for (let j = CAN[0]; j < CAN[1]; j++) { const v = w.get(j); if (v) { expect(v[1]).toBeGreaterThanOrEqual(0.02); expect(v[1]).toBeLessThanOrEqual(L.CAN_DRIP.y0 + 1e-9); } } if (w.get(CAN[0]) && w.get(CAN[0])[3] > 0.05) sawDrop = true; if (w.get(CAN[0] + 1) && w.get(CAN[0] + 1)[3] > 0.05) sawRing = true; }
      expect(sawDrop && sawRing, `hour ${hour}`).toBe(true);
    }
  });
});

describe('the rare lizard', () => {
  it('is rare by the walk\'s hash and forceable; by day only', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.lizard) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    expect(L.createLiving({ force: { lizard: 1 } }).state.lizard).toBe(true); expect(L.createLiving({ force: { lizard: 0 }, visits: 1 }).state.lizard).toBe(false);
    expect(shown(collect(L.createLiving({ hour: 12, force: { lizard: 1 } }), 4), ...LIZ)).toBe(5);
    expect(shown(collect(L.createLiving({ hour: 22, force: { lizard: 1 } }), 4), ...LIZ)).toBe(0); expect(shown(collect(L.createLiving({ hour: 12, force: { lizard: 0 } }), 4), ...LIZ)).toBe(0);
  });
  it('darts off when she comes close, and stays on the cold frame\'s lid otherwise', () => {
    const run = (cat) => { const g = L.createLiving({ hour: 12, force: { lizard: 1 } }); let w; for (let i = 0; i < 90; i++) w = collect(g, i / 30, { cat }); return w; };
    const far = run({ x: -20, z: 40 }), near = run({ x: L.LIZARD.x, z: L.LIZARD.z + 1.5 });
    expect(shown(far, ...LIZ)).toBe(5); expect(shown(near, ...LIZ)).toBe(0);
    for (let j = LIZ[0]; j < LIZ[1]; j++) { expect(Math.abs(far.get(j)[0] - L.LIZARD.x)).toBeLessThan(0.6); expect(far.get(j)[1]).toBeGreaterThan(0.7); expect(far.get(j)[1]).toBeLessThan(1.1); }
  });
});

describe('reduced motion, lite and the beds', () => {
  it('reduced motion is one still picture at every hour, rain and date', () => {
    const pic = (h, c, rain, d) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { sparrow: 1, lizard: 1 } }), c, { rain }).entries()]);
    const ref = pic(3, 1, 0, false); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true), `hour ${h} rain`).toBe(ref); }
  });
  it('lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 12, force: { lizard: 1 } }), 3).size).toBe(L.LIVING_COUNT); });
  it('the sound beds are eight, with the can and the vents, and still share one ceiling', () => {
    expect(B.BEDS).toContain('can'); expect(B.BEDS).toContain('vents');
    const all = Object.fromEntries(B.BEDS.map((k) => [k, 1])); expect(Object.values(B.capBeds(all)).reduce((t, v) => t + v, 0)).toBeLessThanOrEqual(1.0001);
    const home = { x: 20.2, z: 15.6 }, far = { x: -30, z: 40 };
    expect(B.targets(home, {}).can).toBeGreaterThan(B.targets(far, {}).can); expect(B.targets(far, {}).can).toBe(0);
    expect(B.targets(far, { under: true }).vents).toBeGreaterThan(0.3); expect(B.targets(far, { under: false }).vents).toBe(0);
    expect(B.targets(far, { under: true, wind: 1 }).vents).toBeGreaterThan(B.targets(far, { under: true, wind: 0 }).vents);
  });
  it('the beds stay silent while muted and without isMuted, and sound once unmuted near the can', () => {
    const mk = (muted) => { const made = { n: 0 }; const ac = { currentTime: 1, state: 'running', createOscillator: () => { made.n++; return { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: () => ({ connect() {} }), start() {}, stop() {}, disconnect() {} }; }, createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() { return { connect() {} }; }, disconnect() {} }) }; return { made, audio: { getContext: () => ac, getMaster: () => ({}), isMuted: muted === undefined ? undefined : () => muted } }; };
    const run = (m) => { const beds = B.createBeds(m.audio, { hour: 12 }); for (let i = 0; i < 30 * 40; i++) beds.update(1 / 30, { x: 20.5, y: 0, z: 16 }, { under: false }); beds.dispose(); return m.made.n; };
    expect(run(mk(true))).toBe(0); expect(run(mk(undefined))).toBe(0); expect(run(mk(false))).toBeGreaterThan(0);
  });
});
