// Snowville beauty pass 18: a squirrel, a falling clump of snow and proper bunny ears (snowvillesmall18.js, slots of pass 12's one night Points).
// Every clock-reading case takes `now` / the weather's hour; run also under TZ=UTC.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall18.js');
const S16 = await import('../src/world/snowvillesmall.js');
const S17 = await import('../src/world/snowvillesmall17.js');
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
const slot = (n, k, i = 0) => n.small18.offsets[k] + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shown = (n, k, len) => { let c = 0; for (let i = 0; i < len; i++) if (A(n, 'aS', slot(n, k, i)) > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
const far = (x, z, m) => P.snowvilleColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + m);
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 18: the plan', () => {
  it('the squirrel sits clear of every solid but one step from its fir; the clump hangs by the village fir', () => {
    const Q = S.SMALL18.squirrel; expect(far(Q.x, Q.z, 0.4)).toBe(true); expect(P.clearOf(Q.x, Q.z, 0.4)).toBe(true); expect(Math.hypot(Q.tx - Q.x, Q.tz - Q.z)).toBeLessThan(3);
    const c = S.clumpSpot(); expect(Math.hypot(c.x - P.SQUARE_FIR.x, c.z - P.SQUARE_FIR.z)).toBeLessThan(2); expect(Math.abs(c.x)).toBeLessThan(P.SNOWVILLE_BOUNDS.maxX);
  });
  it('the clump rests, falls faster and faster, bursts, and the branch gathers snow again', () => {
    expect(S.clumpAt(-1)).toEqual({ y: 0, puff: 0, back: 1 }); const a = S.clumpAt(0.2); const b = S.clumpAt(0.6); expect(a.y).toBeGreaterThan(0); expect(b.y - a.y).toBeGreaterThan(a.y);
    const m = S.clumpAt(S.SMALL18.clump.fall + 1); expect(m.y).toBe(1); expect(m.puff).toBeGreaterThan(0.2); expect(S.clumpAt(20).back).toBe(1); expect(S.clumpAt(S.SMALL18.clump.fall + 1).back).toBe(0);
  });
});

describe('snowville beauty pass 18: the pictures in the Points', () => {
  it('no new object: slots of the one night Points; counts follow the rung', () => {
    for (const rung of ['high', 'low', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.small18.count).toBe(S.small18Count(rung)); }
    expect(S.small18Count('lite')).toBeLessThan(S.small18Count('high'));
  });
  it('the squirrel sits by day, runs up the fir when she comes close, returns after she has gone, sleeps at night', () => {
    const Q = S.SMALL18.squirrel; const { n } = mk(12); run(n, 1, 3); expect(shown(n, 'sq', 1)).toBe(1); expect(Math.abs(A(n, 'aK', slot(n, 'sq', 0)))).toBe(S.SQUIRREL);
    for (let t = 3; t < 6; t += 1 / 15) n.step(1 / 15, t, { x: Q.x + 1, y: 0, z: Q.z + 1 }, null); expect(n.small18.state.scare).toBeGreaterThan(0.9); expect(shown(n, 'sq', 1)).toBe(0); expect(n.small18.state.chits).toBe(1);
    run(n, 6, 80, { x: 0, y: 0, z: 10 }); expect(shown(n, 'sq', 1)).toBe(1);
    const k = mk(23); run(k.n, 1, 4); expect(shown(k.n, 'sq', 1)).toBe(0);
  });
  it('the clump slips on its own and sooner when she is near, bursts into puffs, and the puffs are gone after', () => {
    const F = P.SQUARE_FIR; const { n } = mk(12); run(n, 1, 8, { x: 0, y: 0, z: 28 }); expect(n.small18.state.drops).toBe(0); expect(shown(n, 'clump', 2)).toBe(1);
    run(n, 8, 17, { x: 0, y: 0, z: 28 }); expect(n.small18.state.drops).toBe(1);
    let puffs = 0; const m = mk(12); run(m.n, 1, 6, { x: F.x + 1, y: 0, z: F.z + 5 }); expect(m.n.small18.state.drops).toBe(1);
    const nP = S.SMALL18.clump.puffs; const m2 = mk(12); for (let t = 1; t < 6; t += 1 / 15) { m2.n.step(1 / 15, t, { x: F.x + 1, y: 0, z: F.z + 5 }, null); let c = 0; for (let j = 0; j < nP; j++) if (A(m2.n, 'aS', slot(m2.n, 'clump', 2 + j)) > 0 && A(m2.n, 'color', slot(m2.n, 'clump', 2 + j) * 4 + 3) > 0.05) c++; puffs = Math.max(puffs, c); }
    expect(puffs).toBeGreaterThanOrEqual(nP - 1); run(m2.n, 6, 14, { x: 0, y: 0, z: 28 }); expect(A(m2.n, 'color', slot(m2.n, 'clump', 2) * 4 + 3)).toBe(0);
  });
  it('the squirrel\'s chitter is day only', () => {
    const Q = S.SMALL18.squirrel; const a = fakeAudio(); const { n } = mk(12, { audio: a }); run(n, 1, 3, { x: 0, y: 0, z: 10 }, a.ac); for (let t = 3; t < 5; t += 1 / 15) { a.ac.currentTime = t; n.step(1 / 15, t, { x: Q.x + 1, y: 0, z: Q.z + 1 }, null); }
    expect(n.small18.state.chits).toBe(1); expect(a.log.osc).toBeGreaterThan(0); expect(a.log.tune).toBe(0);
  });
  it('reduced motion is still and the same at 12:00, 22:00 and 07:30 on every date', () => {
    for (const now of NOWS) for (const h of [12, 22, 7.5]) { const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const a = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(a); }
    const a = mk(12, { motion: false }); const b = mk(23, { motion: false, now: D(11, 24, 22) }); run(a.n, 1, 2); run(b.n, 1, 2);
    const sl = (x) => Array.from({ length: x.n.small18.count }, (_, i) => A(x.n, 'aS', slot(x.n, 'sq') + i).toFixed(4) + A(x.n, 'color', (slot(x.n, 'sq') + i) * 4).toFixed(3)).join(); expect(sl(a)).toBe(sl(b));
    expect(shown(a.n, 'sq', 1)).toBe(1); expect(a.n.small18.state.drops).toBe(0);
  });
  it('the bare rung draws nothing; half an hour changes no buffer; every number stays finite; the audio is optional', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(shown(b.n, 'sq', 1)).toBe(0); setBareGate(THREE.Points, false);
    const { n } = mk(17.8, { rich: true }); const len = n.points.geometry.attributes.position.array.length; for (let t = 1; t < 1800; t += 0.25) n.step(0.25, t, { x: Math.sin(t) * 20, y: 0, z: 10 + Math.cos(t) * 18 }); expect(n.points.geometry.attributes.position.array.length).toBe(len);
    const pos = n.points.geometry.attributes.position.array; for (let i = 0; i < n.count; i++) expect(Number.isFinite(pos[i * 3] + pos[i * 3 + 1] + pos[i * 3 + 2])).toBe(true);
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const q = mk(12, { audio: bad }); expect(() => run(q.n, 0, 40, { x: -11, y: 0, z: 22 })).not.toThrow(); }
  });
});

describe('snowville beauty pass 18: the ears, the drawings and the sound', () => {
  it('the bunny\'s ears are the new ear cell, mirrored for the left one; the cells are new; drawing does not throw', () => {
    const { n } = mk(12); run(n, 1, 3); const b0 = n.count - n.folk.count - n.tales.count - n.small.count; const ear = (i) => A(n, 'aK', b0 + n.small.offsets.bunny + i);
    expect(ear(2)).toBe(-S.EAR); expect(ear(3)).toBe(S.EAR); expect(S.CELLS).toBe(18); expect(S.EAR).toBeGreaterThanOrEqual(S17.CELLS); expect(S.SQUIRREL).toBeLessThan(S.CELLS);
    expect(A(n, 'aS', b0 + n.small.offsets.bunny + 2)).toBeGreaterThan(A(n, 'aS', b0 + n.small.offsets.bunny + 4) * 4); expect(S16.SMALL.bunny.x).toBe(-6);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall18Cells(g); }).not.toThrow();
  });
  it('the chitter takes one chime voice under the cap and nothing without a real, unmuted audio object', () => {
    const ac = fakeAudio(); expect(S.squirrelChitter(ac, 1)).toBe(true); expect(ac.log.osc).toBe(1); expect(S.squirrelChitter({ isMuted: () => true, getContext: () => ac.ac }, 1)).toBe(false); expect(S.squirrelChitter(null)).toBe(false); expect(S.squirrelChitter({})).toBe(false);
    const cap = fakeAudio(); let k = 0; for (let i = 0; i < 10; i++) if (SND.sleighBells(cap, i)) k++; expect(k).toBe(SND.VOICE_CAP); expect(S.squirrelChitter(cap, 1)).toBe(false);
  });
  it('dispose clears the pool and leaves nothing running', () => {
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small18.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
