// Greenhouse beauty pass 19: ants, a dandelion clock, a sleeping bee, a rare gnome and a rare robin, and the can's sound bed following the can itself.
// Dots in the existing Points: net zero frame. Clocks and dates are handed in; the file also runs under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();
const L = await import('../src/world/greenhouseliving.js');
const { build } = await import('../src/world/greenhouse.js');
const BEFORE = { meshes: 87, triangles: 59981 };
afterEach(() => { vi.useRealTimers(); });

const collect = (g, clock, extra = {}) => { const w = new Map(); g.dots({ put: (j, x, y, z, c, a, sz) => w.set(j, [x, y, z, a, sz]), hide: (j) => w.set(j, null), j0: 0, clock, ...extra }); return w; };
const shown = (w, a, b) => [...w.entries()].filter(([j, v]) => j >= a && j < b && v && v[3] > 0.05).length;
const ANT = [164, 175], DAN = [175, 188], BEE = [188, 192], GNO = [192, 210], ROB = [210, 216]; // pass 20 redrew the gnome with 18 slots

const B = await import('../src/world/greenhousebeds.js');
const ctxStub = () => { const made = { n: 0 }; const ac = { state: 'running', currentTime: 1, destination: {}, createOscillator: () => (made.n++, { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (x) => x, disconnect() {}, start() {}, stop() {} }), createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) }; return { made, audio: { isMuted: () => false, getContext: () => ac, getMaster: () => ({}) } }; };

describe('pass 19: the frame stays net zero', () => {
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
      const src = readFileSync(new URL('../src/world/' + f, import.meta.url), 'utf8');
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
      expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
    }
  });
  it('the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 12, visits: 3, force: { gnome: 1, robin: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(ROB[1]);
  });
});

describe('the can\'s sound bed follows the can', () => {
  const home = { x: 20.2, z: 15.6 }, near = { x: 20.6, y: 0, z: 16 };
  it('is heard near the hook while the can hangs there, silent while it is carried, and follows the can\'s own place', () => {
    expect(B.targets(near, { can: { ...home, home: true } }).can).toBeGreaterThan(0.2);
    expect(B.targets(near, { can: { x: 20.3, z: 15.7, home: false } }).can).toBe(0);
    expect(B.targets(near, {}).can).toBeGreaterThan(0.2);
    const a = B.targets({ x: -30, y: 0, z: 40 }, { can: { x: -29, z: 40, home: true } }).can, b = B.targets({ x: -30, y: 0, z: 40 }, { can: { ...home, home: true } }).can;
    expect(a).toBeGreaterThan(b);
  });
  it('the game hands the can\'s place and home state to the beds', () => {
    expect(readSource('src/world/greenhouselife.js')).toMatch(/can: \{ x: can\.position\.x, z: can\.position\.z, home: !held \}/);
  });
  it('carried: no can sounds from the bed even right beside the hook; at the hook it sounds', () => {
    const run = (h) => { const { made, audio } = ctxStub(); const beds = B.createBeds(audio, { hour: 12 }); for (let i = 0; i < 30 * 40; i++) beds.update(1 / 30, near, { under: false, can: { x: near.x, z: near.z, home: h } }); const lv = beds.levels.can; beds.dispose(); return lv; };
    expect(run(false)).toBe(0); expect(run(true)).toBeGreaterThan(0.1);
  });
});

describe('ants, dandelion, sleeping bee', () => {
  it('ants march east on a dry day, hidden in rain and at night; still at every hour', () => {
    expect(shown(collect(L.createLiving({ hour: 12 }), 4), ...ANT)).toBe(11);
    expect(shown(collect(L.createLiving({ hour: 12 }), 4, { rain: 1 }), ...ANT)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 22 }), 4), ...ANT)).toBe(0);
    for (let c = 0; c < 200; c += 3.7) for (let q = 0; q < L.ANTS.n; q++) { const x = L.antX(q, c); expect(x).toBeGreaterThanOrEqual(L.ANTS.x0 - 1e-9); expect(x).toBeLessThanOrEqual(L.ANTS.x1 + 1e-9); }
    expect(L.antX(0, 10)).not.toBe(L.antX(0, 12));
  });
  it('the dandelion keeps its head, blows seeds in a gust or when she comes close, and grows back', () => {
    const g = L.createLiving({ hour: 12 }); let w = collect(g, 1); expect(shown(w, ...DAN)).toBe(8);
    w = collect(g, 2, { wind: 1 }); expect(g.state.fluff).toBeLessThan(0.3); expect(shown(w, ...DAN)).toBeGreaterThan(5);
    const h = L.createLiving({ hour: 12 }); collect(h, 1); collect(h, 2, { cat: { x: L.DANDELION.x + 0.5, z: L.DANDELION.z } }); expect(h.state.fluff).toBeLessThan(0.3);
    let c = 2; for (let i = 0; i < 3000; i++) { c += 0.1; collect(g, c, { wind: 0 }); } expect(g.state.fluff).toBeGreaterThan(0.95);
    const calm = L.createLiving({ hour: 12 }); for (let i = 0; i < 300; i++) collect(calm, i / 10, { wind: 0.2, cat: { x: -20, z: 40 } }); expect(calm.state.fluff).toBe(1);
  });
  it('a bee sleeps on a marigold at dusk and night only', () => {
    expect(shown(collect(L.createLiving({ hour: 12 }), 4), ...BEE)).toBe(0);
    expect(shown(collect(L.createLiving({ hour: 22 }), 4), ...BEE)).toBe(4);
    expect(shown(collect(L.createLiving({ hour: 18.5, dusk: true }), 4), ...BEE)).toBe(4);
  });
});

describe('the rare gnome and the rare robin', () => {
  it('are rare by the walk\'s hash and forceable', () => {
    for (const k of ['gnome', 'robin']) { let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state[k]) n++; expect(n, k).toBeGreaterThan(20); expect(n, k).toBeLessThan(110); expect(L.createLiving({ force: { [k]: 1 } }).state[k]).toBe(true); expect(L.createLiving({ force: { [k]: 0 }, visits: 1 }).state[k]).toBe(false); }
  });
  it('the gnome stands day and night and its lantern glows only after dark', () => {
    const day = collect(L.createLiving({ hour: 12, force: { gnome: 1 } }), 4), nt = collect(L.createLiving({ hour: 22, force: { gnome: 1 } }), 4);
    expect(shown(day, ...GNO)).toBe(17); expect(shown(nt, ...GNO)).toBeGreaterThanOrEqual(17); expect(shown(collect(L.createLiving({ hour: 12, force: { gnome: 0 } }), 4), ...GNO)).toBe(0);
    for (let c = 0; c < 4; c += 0.37) expect(shown(collect(L.createLiving({ hour: 22, force: { gnome: 1 } }), c), ...GNO)).toBeGreaterThanOrEqual(17);
  });
  it('the robin lands on the rim by day, peeps once when unmuted, flees if she is close, and not at night', () => {
    const at = (o, cl, extra) => shown(collect(L.createLiving({ hour: 12, force: { robin: 1 }, ...o }), cl, extra), ...ROB);
    expect(at({}, 8)).toBe(6); expect(at({}, 30)).toBe(0); expect(at({ hour: 22 }, 8)).toBe(0); expect(at({ force: { robin: 0 } }, 8)).toBe(0);
    for (const [m, want] of [[true, 0], [false, 1]]) { const rings = []; const g = L.createLiving({ hour: 12, force: { robin: 1 }, audio: { isMuted: () => m, peep: () => rings.push(1) } }); for (let i = 0; i < 40 * 30; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: i / 30 }); expect(rings.length, `muted ${m}`).toBe(want); }
    const none = L.createLiving({ hour: 12, force: { robin: 1 }, audio: {} }); expect(() => { for (let i = 0; i < 1200; i++) none.dots({ put() {}, hide() {}, j0: 0, clock: i / 30 }); }).not.toThrow();
    const g = L.createLiving({ hour: 12, force: { robin: 1 } }); let w; for (let i = 0; i < 150; i++) w = collect(g, 5 + i / 30, { cat: { x: 29.2, z: 19 } }); expect(shown(w, ...ROB)).toBe(0);
  });
});

describe('reduced motion and lite', () => {
  it('reduced motion is one still picture at every hour, rain, wind and date, and never sounds', () => {
    const pic = (h, c, rain, d, wind) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, audio: { isMuted: () => false, peep() { throw new Error('no'); }, chime() { throw new Error('no'); } }, force: { sparrow: 1, lizard: 1, tortoise: 1, gnome: 1, robin: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false, 0), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1), `hour ${h} rain`).toBe(ref); }
  });
  it('lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 12, force: { gnome: 1, robin: 1 } }), 8, { rain: 0 }).size).toBe(L.LIVING_COUNT); });
});
