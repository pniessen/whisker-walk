// Snowville beauty pass 20: cats at the windows and on a step (snowvillesmall20.js, slots of pass 12's one night Points).
// Every clock-reading case takes `now` / the weather's hour; run also under TZ=UTC.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const SMALL = await import('../src/world/snowvillesmall20.js');

const S = await import('../src/world/snowvillesmall20.js');
const S19 = await import('../src/world/snowvillesmall19.js');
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
const slot = (n, k, i = 0) => n.small20.offsets[k] + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shown = (n, k, len) => { let c = 0; for (let i = 0; i < len; i++) if (A(n, 'aS', slot(n, k, i)) > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });
const AWAY = { x: 0, y: 0, z: 30 };

describe('snowville beauty pass 20: the plan', () => {
  it('each window cat sits on a real cottage window sill facing out; the step cat lies just off the wall by a door', () => {
    for (let i = 0; i < S.SMALL20.windows.length; i++) { const w = S.windowSpot(i); const c = P.COTTAGES.find((k) => k.id === S.SMALL20.windows[i].id); expect(Math.hypot(w.x - c.x, w.z - c.z)).toBeGreaterThan(c.d / 2); expect(w.y).toBeGreaterThan(P.snowY(c.x, c.z) + 0.8); expect(w.y).toBeLessThan(P.snowY(c.x, c.z) + c.h); }
    const s = S.stepSpot(); const c = P.COTTAGES.find((k) => k.id === S.SMALL20.step.id); expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(c.d / 2 + 0.4); expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeLessThan(c.d / 2 + 1.6);
  });
});

describe('snowville beauty pass 20: the pictures in the Points', () => {
  it('no new object: slots of the one night Points; counts follow the rung', () => {
    for (const rung of ['high', 'low', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.small20.count).toBe(S.small20Count(rung)); }
    expect(S.small20Count('lite')).toBeLessThan(S.small20Count('high'));
  });
  it('the window cats sit all day and night in the sit cell, black and in front of the glass; one stands up and mews when she comes to the window', () => {
    for (const h of [12, 23]) { const { n } = mk(h); run(n, 0.1, 1, AWAY); expect(shown(n, 'win', 1)).toBe(1); expect(Math.abs(A(n, 'aK', slot(n, 'win', 0)))).toBe(S.CATSIT); }
    const a = fakeAudio(); const { n } = mk(12, { audio: a }); run(n, 0.1, 1, AWAY, a.ac); const s0 = A(n, 'aS', slot(n, 'win', 0)); const w = S.windowSpot(0);
    for (let t = 1; t < 4; t += 1 / 15) { a.ac.currentTime = t; n.step(1 / 15, t, { x: w.x + w.nx * 2.2, y: 0, z: w.z + w.nz * 2.2 }, null); }
    expect(A(n, 'aS', slot(n, 'win', 0))).toBeGreaterThan(s0 * 1.08); expect(n.small20.state.mews).toBe(1); expect(a.log.osc).toBe(1); expect(a.log.tune).toBe(0);
  });
  it('the eyes blink and the head turns over time', () => {
    const { n } = mk(12); const al = new Set(); const ks = new Set(); for (let t = 1; t < 60; t += 0.1) { n.step(0.1, t, AWAY, null); al.add(A(n, 'aS', slot(n, 'win', 1)) > 0); ks.add(Math.sign(A(n, 'aK', slot(n, 'win', 0)))); }
    expect(al.has(true)).toBe(true); expect(ks.size).toBe(2);
  });
  it('the step cat sleeps in a loaf by day, sits up and mews when she comes close, curls up again after, and is gone at night', () => {
    const s = S.stepSpot(); const a = fakeAudio(); const { n } = mk(12, { audio: a }); run(n, 0.1, 1, AWAY, a.ac); expect(shown(n, 'step', 1)).toBe(1); expect(Math.abs(A(n, 'aK', slot(n, 'step', 0)))).toBe(S.CATLOAF);
    for (let t = 1; t < 4; t += 1 / 15) { a.ac.currentTime = t; n.step(1 / 15, t, { x: s.x + s.nx * 2, y: 0, z: s.z + s.nz * 2 }, null); }
    expect(Math.abs(A(n, 'aK', slot(n, 'step', 0)))).toBe(S.CATSIT); expect(n.small20.state.mews).toBeGreaterThanOrEqual(1); expect(a.log.tune).toBe(0);
    run(n, 4, 70, AWAY, a.ac); expect(Math.abs(A(n, 'aK', slot(n, 'step', 0)))).toBe(S.CATLOAF);
    const k = mk(23); run(k.n, 1, 4, AWAY); expect(shown(k.n, 'step', 1)).toBe(0);
  });
  it('reduced motion is still and the same at 12:00, 22:00 and 07:30 on every date; the rungs keep it too', () => {
    for (const now of NOWS) for (const h of [12, 22, 7.5]) for (const rung of ['high', 'lite']) { const { n } = mk(h, { now, motion: false, rung }); run(n, 1, 2); const a = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(a); }
    const a = mk(12, { motion: false }); const b = mk(23, { motion: false, now: D(11, 24, 22) }); run(a.n, 1, 2); run(b.n, 1, 2);
    const len = a.n.small20.count; const sl = (x) => Array.from({ length: len }, (_, i) => A(x.n, 'aS', slot(x.n, 'win') + i).toFixed(4) + A(x.n, 'color', (slot(x.n, 'win') + i) * 4).toFixed(3) + A(x.n, 'position', (slot(x.n, 'win') + i) * 3 + 1).toFixed(3)).join(); expect(sl(a)).toBe(sl(b));
    expect(a.n.small20.state.mews).toBe(0); const near = S.stepSpot(); run(a.n, 3, 6, { x: near.x + near.nx, y: 0, z: near.z + near.nz }); expect(a.n.small20.state.mews).toBe(0);
  });
  it('the bare rung draws nothing; half an hour changes no buffer; every number stays finite; the audio is optional', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(shown(b.n, 'win', 1)).toBe(0); setBareGate(THREE.Points, false);
    const { n } = mk(17.8, { rich: true }); const len = n.points.geometry.attributes.position.array.length; for (let t = 1; t < 1800; t += 0.25) n.step(0.25, t, { x: 12 + Math.sin(t) * 6, y: 0, z: 9 + Math.cos(t) * 6 }); expect(n.points.geometry.attributes.position.array.length).toBe(len);
    const pos = n.points.geometry.attributes.position.array; for (let i = 0; i < n.count; i++) expect(Number.isFinite(pos[i * 3] + pos[i * 3 + 1] + pos[i * 3 + 2])).toBe(true);
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const q = mk(12, { audio: bad }); expect(() => run(q.n, 0, 40, { x: 12, y: 0, z: 9 })).not.toThrow(); }
  });
});

describe('snowville beauty pass 20: the drawings, the sound and the kite string', () => {
  it('the cells are new and fit the atlas; the shader reads the wider atlas; drawing does not throw', () => {
    expect(S.CELLS).toBe(23); expect(S.CATSIT).toBeGreaterThanOrEqual(S19.CELLS); expect(S.CATLOAF).toBeLessThan(S.CELLS);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall20Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * SMALL.CELLS);
  });
  it('the mew takes one chime voice under the cap and nothing without a real, unmuted audio object', () => {
    const ac = fakeAudio(); expect(S.catMew(ac, 1)).toBe(true); expect(ac.log.osc).toBe(1); expect(S.catMew({ isMuted: () => true, getContext: () => ac.ac }, 1)).toBe(false); expect(S.catMew(null)).toBe(false); expect(S.catMew({})).toBe(false);
    const cap = fakeAudio(); let k = 0; for (let i = 0; i < 10; i++) if (SND.sleighBells(cap, i)) k++; expect(k).toBe(SND.VOICE_CAP); expect(S.catMew(cap, 1)).toBe(false);
  });
  it('pass 19\'s kite string is denser and darker now: a dot every half metre or less', () => {
    const K = S19.kiteSpot(); const len = Math.hypot(K.kx - K.ax, K.kz - K.az, K.up); expect(len / (S19.SMALL19.kite.line + 1)).toBeLessThan(0.65); expect(S19.small19Count('lite')).toBeLessThan(S19.small19Count('high'));
  });
  it('dispose clears the pool and leaves nothing running', () => {
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small20.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
