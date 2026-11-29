// Snowville beauty pass 19: a crow in the snow, a red kite and the squirrel's run moved into view (snowvillesmall19.js, slots of pass 12's one night Points).
// Every clock-reading case takes `now` / the weather's hour; run also under TZ=UTC.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall19.js');
const S18 = await import('../src/world/snowvillesmall18.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const { setBareGate } = await import('../src/render/baregate.js');
const SND = await import('../src/world/snowvillesound.js');

const fakeAudio = () => {
  const log = { osc: 0, src: 0, tune: 0 };
  const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const n = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '', buffer: null, loop: false });
  const ac = { currentTime: 0, destination: {}, sampleRate: 8000, createGain: n, createBiquadFilter: n, createOscillator: () => { log.osc++; return n(); }, createBufferSource: () => { log.src++; return n(); }, createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }) };
  return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null, playTune: () => { log.tune++; } };
};
const wx = (hour, kind = null) => ({ state: { hour, kind }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour, o.kind), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const run = (n, from, to, c = { x: 0, y: 0, z: 20 }, ac = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c, null); } };
const slot = (n, k, i = 0) => n.small19.offsets[k] + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shown = (n, k, len) => { let c = 0; for (let i = 0; i < len; i++) if (A(n, 'aS', slot(n, k, i)) > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
const far = (x, z, m) => P.snowvilleColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + m);
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 19: the plan', () => {
  it('the crow\'s spots and the kite\'s stake are clear of every solid; the kite stands off its stake and flies high', () => {
    for (const [x, z] of S.SMALL19.crow.spots) { expect(far(x, z, 0.5)).toBe(true); expect(Math.abs(x)).toBeLessThan(P.SNOWVILLE_BOUNDS.maxX); }
    const K = S.kiteSpot(); expect(far(K.ax, K.az, 0.5)).toBe(true); expect(Math.hypot(K.kx - K.ax, K.kz - K.az)).toBeGreaterThan(2); expect(K.up).toBeGreaterThan(2); expect(K.up).toBeLessThan(P.SQUARE_FIR.h);
  });
  it('the crow walks between its spots, pecks and is still without motion; the same all day', () => {
    const a = S.crowAt(0, true); const m = S.crowAt(1.5, true); expect(m.bob).toBeGreaterThanOrEqual(0); expect(Math.hypot(m.x - a.x, m.z - a.z)).toBeGreaterThan(0);
    let peck = 0; for (let u = 0; u < 40; u += 0.1) peck = Math.max(peck, S.crowAt(u).peck); expect(peck).toBeGreaterThan(0.5);
    expect(S.crowAt(99, false)).toEqual(S.crowAt(3, false)); expect(S.crowAt(5, false).x).toBe(S.SMALL19.crow.spots[0][0]);
  });
  it('the squirrel\'s run (pass 18\'s nit) now ends at the edge of the fir\'s skirt, in the open, not under the boughs', () => {
    const Q = S18.SMALL18.squirrel; const f = P.scatterFirs().filter((k) => !k.rim).reduce((b, k) => (Math.hypot(k.x - Q.x, k.z - Q.z) < Math.hypot(b.x - Q.x, b.z - Q.z) ? k : b));
    const d = Math.hypot(Q.tx - f.x, Q.tz - f.z); expect(d).toBeGreaterThan(1.4); expect(d).toBeLessThan(2.2); expect(Math.hypot(Q.x - f.x, Q.z - f.z)).toBeGreaterThan(d); expect(Q.up).toBeLessThan(1);
  });
});

describe('snowville beauty pass 19: the pictures in the Points', () => {
  it('no new object: slots of the one night Points; counts follow the rung', () => {
    for (const rung of ['high', 'low', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.small19.count).toBe(S.small19Count(rung)); }
    expect(S.small19Count('lite')).toBeLessThan(S.small19Count('high'));
  });
  it('the crow stands by day, flaps up and away when she comes close, drifts back after she has gone, and is gone at night', () => {
    const sp = S.SMALL19.crow.spots[0]; const { n } = mk(12, { }); run(n, 0.1, 0.5, { x: 0, y: 0, z: 28 }); expect(shown(n, 'crow', 1)).toBe(1); expect(Math.abs(A(n, 'aK', slot(n, 'crow', 0)))).toBe(S.CROW);
    for (let t = 0.5; t < 3.5; t += 1 / 15) n.step(1 / 15, t, { x: sp[0] - 1.5, y: 0, z: sp[1] - 1.5 }, null);
    expect(n.small19.state.scare).toBeGreaterThan(0.9); expect(shown(n, 'crow', 1)).toBe(0); expect(n.small19.state.kahs).toBe(1);
    run(n, 3.5, 60, { x: 0, y: 0, z: 28 }); expect(n.small19.state.scare).toBeLessThan(0.1); expect(shown(n, 'crow', 1)).toBe(1);
    const k = mk(23); run(k.n, 1, 4); expect(shown(k.n, 'crow', 1)).toBe(0); expect(shown(k.n, 'kite', 1)).toBe(0);
  });
  it('the flying crow uses the flight cell and rises; the kite rides high with its tail and string by day', () => {
    const sp = S.SMALL19.crow.spots[0]; const { n } = mk(12); run(n, 0.1, 0.4, { x: 0, y: 0, z: 28 }); const y0 = A(n, 'position', slot(n, 'crow') * 3 + 1);
    let top = y0; let cell = 0; for (let t = 0.4; t < 1.6; t += 1 / 15) { n.step(1 / 15, t, { x: sp[0] - 1.5, y: 0, z: sp[1] - 1.5 }, null); if (A(n, 'aS', slot(n, 'crow')) > 0) { top = Math.max(top, A(n, 'position', slot(n, 'crow') * 3 + 1)); cell = Math.abs(A(n, 'aK', slot(n, 'crow'))); } }
    expect(top).toBeGreaterThan(y0 + 0.6); expect(cell).toBe(S.CROWFLY);
    const kk = mk(12); run(kk.n, 1, 3); expect(shown(kk.n, 'kite', S.small19Count('high') - 2)).toBe(S.small19Count('high') - 2); expect(S.SMALL19.kite.line).toBeGreaterThanOrEqual(16); expect(Math.abs(A(kk.n, 'aK', slot(kk.n, 'kite', 0)))).toBe(S.KITE);
    expect(A(kk.n, 'position', slot(kk.n, 'kite', 0) * 3 + 1)).toBeGreaterThan(P.snowY(S.SMALL19.kite.ax, S.SMALL19.kite.az) + 2);
  });
  it('the kite sways and its tail flicks over time', () => {
    const { n } = mk(12); const xs = new Set(); for (let t = 1; t < 20; t += 1) { n.step(1, t, { x: 0, y: 0, z: 28 }, null); xs.add(A(n, 'position', slot(n, 'kite', 0) * 3).toFixed(2)); } expect(xs.size).toBeGreaterThan(8);
  });
  it('the crow\'s kah is day only, one chime voice, no tune', () => {
    const sp = S.SMALL19.crow.spots[0]; const a = fakeAudio(); const { n } = mk(12, { audio: a }); run(n, 0.1, 0.5, { x: 0, y: 0, z: 28 }, a.ac);
    for (let t = 0.5; t < 3; t += 1 / 15) { a.ac.currentTime = t; n.step(1 / 15, t, { x: sp[0] - 1.5, y: 0, z: sp[1] - 1.5 }, null); }
    expect(n.small19.state.kahs).toBe(1); expect(a.log.osc).toBeGreaterThan(0); expect(a.log.tune).toBe(0);
  });
  it('reduced motion is still and the same at 12:00, 22:00 and 07:30 on every date; the rungs keep it too', () => {
    for (const now of NOWS) for (const h of [12, 22, 7.5]) for (const rung of ['high', 'lite']) { const { n } = mk(h, { now, motion: false, rung }); run(n, 1, 2); const a = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(a); }
    const a = mk(12, { motion: false }); const b = mk(23, { motion: false, now: D(11, 24, 22) }); run(a.n, 1, 2); run(b.n, 1, 2);
    const len = a.n.small19.count; const sl = (x) => Array.from({ length: len }, (_, i) => A(x.n, 'aS', slot(x.n, 'crow') + i).toFixed(4) + A(x.n, 'color', (slot(x.n, 'crow') + i) * 4).toFixed(3) + A(x.n, 'position', (slot(x.n, 'crow') + i) * 3 + 1).toFixed(3)).join(); expect(sl(a)).toBe(sl(b));
    expect(shown(a.n, 'crow', 1)).toBe(1); expect(a.n.small19.state.kahs).toBe(0);
  });
  it('the bare rung draws nothing; half an hour changes no buffer; every number stays finite; the audio is optional', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(shown(b.n, 'crow', 1)).toBe(0); setBareGate(THREE.Points, false);
    const { n } = mk(17.8, { rich: true }); const len = n.points.geometry.attributes.position.array.length; for (let t = 1; t < 1800; t += 0.25) n.step(0.25, t, { x: 12 + Math.sin(t) * 6, y: 0, z: 9 + Math.cos(t) * 6 }); expect(n.points.geometry.attributes.position.array.length).toBe(len);
    const pos = n.points.geometry.attributes.position.array; for (let i = 0; i < n.count; i++) expect(Number.isFinite(pos[i * 3] + pos[i * 3 + 1] + pos[i * 3 + 2])).toBe(true);
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const q = mk(12, { audio: bad }); expect(() => run(q.n, 0, 40, { x: 12, y: 0, z: 9 })).not.toThrow(); }
  });
});

describe('snowville beauty pass 19: the drawings and the sound', () => {
  it('the cells are new and fit the atlas; the shader reads the wider atlas; drawing does not throw', async () => {
    expect(S.CELLS).toBe(21); expect(S.CROW).toBeGreaterThanOrEqual(S18.CELLS); expect(S.KITE).toBeLessThan(S.CELLS);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall19Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * (await import('../src/world/snowvillesmall22.js')).CELLS);
  });
  it('the kah takes one chime voice under the cap and nothing without a real, unmuted audio object', () => {
    const ac = fakeAudio(); expect(S.crowKah(ac, 1)).toBe(true); expect(ac.log.osc).toBe(1); expect(S.crowKah({ isMuted: () => true, getContext: () => ac.ac }, 1)).toBe(false); expect(S.crowKah(null)).toBe(false); expect(S.crowKah({})).toBe(false);
    const cap = fakeAudio(); let k = 0; for (let i = 0; i < 10; i++) if (SND.sleighBells(cap, i)) k++; expect(k).toBe(SND.VOICE_CAP); expect(S.crowKah(cap, 1)).toBe(false);
  });
  it('dispose clears the pool and leaves nothing running', () => {
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small19.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
