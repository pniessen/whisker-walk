// Greenhouse beauty pass 18: toadstool ring, dewy cobweb, wind chime, puddle, a rare tortoise, and pass 17's drip fix (the drip shows only while the
// can hangs at its hook). Dots in the existing Points: net zero frame. Clocks and dates are handed in; the file also runs under TZ=UTC.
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
const CAN = [91, 95], MUSH = [100, 109], WEB = [109, 131], CHIME = [131, 145], PUD = [145, 155], TORT = [155, 164];

describe('pass 18: the frame stays net zero', () => {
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
    const src = readFileSync(new URL('../src/world/greenhouseliving.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture|playTune/);
    expect(src.toLowerCase()).not.toMatch(/moonflow|great oak|bark|hiss/);
  });
  it('the writer fills exactly its slots', () => {
    const w = []; const g = L.createLiving({ hour: 12, visits: 3, force: { tortoise: 1 } });
    expect(g.dots({ put: (j) => w.push(j), hide: (j) => w.push(j), j0: 10, clock: 5, wind: 0.8 })).toBe(L.LIVING_COUNT);
    expect(Math.min(...w)).toBeGreaterThanOrEqual(10); expect(Math.max(...w)).toBeLessThan(10 + L.LIVING_COUNT); expect(new Set(w).size).toBe(L.LIVING_COUNT);
    expect(L.LIVING_COUNT).toBeGreaterThanOrEqual(TORT[1]);
  });
});

describe('the can\'s drip fix', () => {
  it('shows only while the can hangs at its hook, not while she carries it', () => {
    for (const c of [0.2, 0.7, 1.5]) {
      expect(shown(collect(L.createLiving({ hour: 12 }), c), ...CAN), `at hook ${c}`).toBeGreaterThan(0);
      expect(shown(collect(L.createLiving({ hour: 12 }), c, { canHome: false }), ...CAN), `carried ${c}`).toBe(0);
    }
  });
  it('the game hands the flag through: life passes canHome from the held state', () => {
    const src = readFileSync(new URL('../src/world/greenhouselife.js', import.meta.url), 'utf8'); expect(src).toMatch(/canHome: !held/);
    expect(readFileSync(new URL('../src/world/greenhouseseasons.js', import.meta.url), 'utf8')).toMatch(/canHome: o\.canHome !== false/);
  });
});

describe('toadstools, cobweb, chime, puddle', () => {
  it('toadstools stand after rain or in the morning dew, and not on a dry noon or at dusk', () => {
    const run = (o, c) => { const g = L.createLiving({ hour: 12, ...o.opt }); let w; for (let i = 0; i < 400; i++) w = collect(g, c + i / 10, o.dots); return w; };
    expect(shown(run({ opt: {}, dots: {} }, 5), ...MUSH)).toBe(0);
    expect(shown(run({ opt: {}, dots: { rain: 1 } }, 5), ...MUSH)).toBe(9);
    expect(shown(run({ opt: { hour: 7 }, dots: {} }, 5), ...MUSH)).toBe(9);
    expect(shown(run({ opt: { dusk: true }, dots: { rain: 1 } }, 5), ...MUSH)).toBe(0);
  });
  it('the cobweb is always there, with dew glints only when it is wet', () => {
    expect(shown(collect(L.createLiving({ hour: 12 }), 4), ...WEB)).toBe(19); expect(shown(collect(L.createLiving({ hour: 12 }), 4, { rain: 1 }), ...WEB)).toBeGreaterThanOrEqual(21);
  });
  it('the chime hangs from the eave under the roof, swings more in wind, and a gust rings once under the cooldown only when unmuted', () => {
    const calm = collect(L.createLiving({ hour: 12 }), 3.3, { wind: 0 }), gust = collect(L.createLiving({ hour: 12 }), 3.3, { wind: 1 });
    expect(shown(calm, ...CHIME)).toBe(14);
    const spread = (w) => { let lo = 1e9, hi = -1e9; for (let j = CHIME[0] + 4; j < CHIME[1]; j++) { lo = Math.min(lo, w.get(j)[0]); hi = Math.max(hi, w.get(j)[0]); } return hi - lo; };
    expect(spread(gust)).toBeGreaterThan(spread(calm) - 1e-9);
    for (let j = CHIME[0]; j < CHIME[1]; j++) { expect(calm.get(j)[1]).toBeLessThanOrEqual(L.CHIME.top + 1e-9); expect(calm.get(j)[1]).toBeGreaterThan(0.5); }
    const mk = (muted) => { const rings = []; return { rings, audio: { isMuted: () => muted, chime: () => rings.push(1) } }; };
    for (const [m, want] of [[true, 0], [false, 1]]) { const k = mk(m), g = L.createLiving({ hour: 12, audio: k.audio }); for (let i = 0; i < 600; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: i / 30, wind: 1 }); expect(k.rings.length, `muted ${m}`).toBe(want); }
    const none = L.createLiving({ hour: 12, audio: {} }); expect(() => { for (let i = 0; i < 100; i++) none.dots({ put() {}, hide() {}, j0: 0, clock: i / 30, wind: 1 }); }).not.toThrow();
  });
  it('the puddle shows while it rains and ripples spread', () => {
    expect(shown(collect(L.createLiving({ hour: 12 }), 4), ...PUD)).toBe(0); expect(shown(collect(L.createLiving({ hour: 12 }), 4, { rain: 1 }), ...PUD)).toBe(10);
    const sn = (c) => JSON.stringify([...collect(L.createLiving({ hour: 12 }), c, { rain: 1 }).entries()].filter(([j]) => j >= PUD[0] && j < PUD[1])); expect(sn(4)).not.toBe(sn(4.5));
  });
});

describe('the rare tortoise', () => {
  it('is rare by the walk\'s hash and forceable; by day only', () => {
    let n = 0; for (let v = 0; v < 200; v++) if (L.createLiving({ visits: v }).state.tortoise) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(110);
    expect(L.createLiving({ force: { tortoise: 1 } }).state.tortoise).toBe(true); expect(L.createLiving({ force: { tortoise: 0 }, visits: 1 }).state.tortoise).toBe(false);
    expect(shown(collect(L.createLiving({ hour: 12, force: { tortoise: 1 } }), 4), ...TORT)).toBe(9);
    expect(shown(collect(L.createLiving({ hour: 22, force: { tortoise: 1 } }), 4), ...TORT)).toBe(0); expect(shown(collect(L.createLiving({ hour: 12, force: { tortoise: 0 } }), 4), ...TORT)).toBe(0);
  });
  it('plods along its stretch both ways, and tucks its head in and stops when she comes close', () => {
    for (let w = 0; w < 400; w += 1.3) { const p = L.tortoiseAt(w); expect(p.x).toBeGreaterThanOrEqual(L.TORTOISE.x0 - 1e-9); expect(p.x).toBeLessThanOrEqual(L.TORTOISE.x1 + 1e-9); }
    expect(L.tortoiseAt(0).dir).toBe(1); expect(L.tortoiseAt(L.TORTOISE.x1 - L.TORTOISE.x0 + 1).dir).toBe(-1);
    const run = (cat) => { const g = L.createLiving({ hour: 12, force: { tortoise: 1 } }); let w; for (let i = 0; i < 300; i++) w = collect(g, i / 30, { cat }); return { w, g }; };
    const far = run({ x: -20, z: 40 }), near = run({ x: L.TORTOISE.x0 + 0.5, z: L.TORTOISE.z + 1.5 });
    expect(shown(far.w, ...TORT)).toBe(9); expect(shown(near.w, ...TORT)).toBeLessThan(9); expect(near.g.state.tuck).toBeGreaterThan(0.9); expect(far.g.state.walked).toBeGreaterThan(near.g.state.walked);
  });
});

describe('reduced motion and lite', () => {
  it('reduced motion is one still picture at every hour, rain, wind and date', () => {
    const pic = (h, c, rain, d, wind) => JSON.stringify([...collect(L.createLiving({ reducedMotion: true, hour: h, dusk: d, visits: 1, force: { sparrow: 1, lizard: 1, tortoise: 1 } }), c, { rain, wind }).entries()]);
    const ref = pic(3, 1, 0, false, 0); for (const h of [0, 8, 12, 17.6, 22]) { expect(pic(h, 1, 0, false, 0), `hour ${h}`).toBe(ref); expect(pic(h, 77, 1, true, 1), `hour ${h} rain`).toBe(ref); }
  });
  it('reduced motion never rings the chime', () => {
    const rings = []; const g = L.createLiving({ reducedMotion: true, hour: 12, audio: { isMuted: () => false, chime: () => rings.push(1) } }); for (let i = 0; i < 600; i++) g.dots({ put() {}, hide() {}, j0: 0, clock: i / 30, wind: 1 }); expect(rings.length).toBe(0);
  });
  it('lite fills the same slots', () => { expect(collect(L.createLiving({ lite: true, hour: 12, force: { tortoise: 1 } }), 3, { rain: 1 }).size).toBe(L.LIVING_COUNT); });
});
