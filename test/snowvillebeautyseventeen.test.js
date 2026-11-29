// Snowville beauty pass 17: a cardinal and the ice lanterns (snowvillesmall17.js, slots of pass 12's one night Points) and the bunny, bowl and mouse drawn larger.
// Every clock-reading case takes `now` / the weather's hour; run also under TZ=UTC.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall17.js');
const S16 = await import('../src/world/snowvillesmall.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const { setBareGate } = await import('../src/render/baregate.js');
const SND = await import('../src/world/snowvillesound.js');

const fakeAudio = () => {
  const log = { osc: 0, src: 0 };
  const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const n = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '', buffer: null, loop: false });
  const ac = { currentTime: 0, destination: {}, sampleRate: 8000, createGain: n, createBiquadFilter: n, createOscillator: () => { log.osc++; return n(); }, createBufferSource: () => { log.src++; return n(); }, createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }) };
  return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null };
};
const wx = (hour, kind = null) => ({ state: { hour, kind }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour, o.kind), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const run = (n, from, to, c = { x: 0, y: 0, z: 20 }, ac = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c, null); } };
const slot = (n, k, i = 0) => n.small17.offsets[k] + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shown = (n, k, len) => { let c = 0; for (let i = 0; i < len; i++) if (A(n, 'aS', slot(n, k, i)) > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array));
const far = (x, z, m) => P.snowvilleColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + m);
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 17: the plan', () => {
  it('the cardinal spots and the lanterns stand clear of every solid, inside the bounds', () => {
    for (const [x, z] of S.SMALL17.card.spots) { expect(far(x, z, 0.6)).toBe(true); expect(P.clearOf(x, z, 0.5)).toBe(true); }
    for (let j = 0; j < S.SMALL17.lamps.n; j++) { const [x, z] = S.lampSpot(j); expect(far(x, z, 0.8)).toBe(true); expect(P.clearOf(x, z, 0.5)).toBe(true); expect(Math.abs(x)).toBeLessThan(P.SNOWVILLE_BOUNDS.maxX); }
    for (let j = 0; j < S.SMALL17.lamps.nLite; j++) expect(S.lampSpot(j, S.SMALL17.lamps.nLite)).toEqual(S.SMALL17.lamps.spots[j * 2]);
  });
  it('the cardinal hops between spots, pecks, and sits still in reduced motion; the mate day is the date\'s own draw', () => {
    const C = S.SMALL17.card; const a = S.cardAt(0); expect(a.x).toBeCloseTo(C.spots[0][0], 1); const m = S.cardAt(C.hop * 0.1); expect(m.lift).toBeGreaterThan(0.05);
    let peck = 0; for (let u = 0; u < C.hop; u += 0.1) peck = Math.max(peck, S.cardAt(u).peck); expect(peck).toBeGreaterThan(0.5);
    expect(S.cardAt(3, false)).toEqual({ x: C.spots[0][0], z: C.spots[0][1], lift: 0, peck: 0, spot: 0 }); expect(S.cardAt(C.hop * 3).x).toBeCloseTo(a.x, 5);
    let plain = 0; let rich = 0; for (let d = 0; d < 365; d++) { const dt = new Date(2026, 0, 1 + d, 12); if (S.rareMate(dt)) plain++; if (S.rareMate(dt, true)) rich++; expect(S.rareMate(new Date(2026, 0, 1 + d, 22))).toBe(S.rareMate(dt)); }
    expect(plain).toBeGreaterThan(40); expect(plain).toBeLessThan(180); expect(rich).toBeGreaterThan(plain);
  });
});

describe('snowville beauty pass 17: the pictures in the Points', () => {
  it('no new object: slots of the one night Points; counts follow the rung', () => {
    for (const rung of ['high', 'low', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.small17.count).toBe(S.small17Count(rung)); }
    expect(S.small17Count('lite')).toBeLessThan(S.small17Count('high'));
  });
  it('the cardinal shows, flies up when she comes close, and returns after she has gone; the lanterns glow more at night', () => {
    const c0 = S.SMALL17.card.spots[0]; const { n } = mk(12); run(n, 1, 3, { x: 0, y: 0, z: 25 }); expect(shown(n, 'card', 1)).toBe(1);
    const cell = A(n, 'aK', slot(n, 'card', 0)); expect(Math.abs(cell)).toBe(S.CARD);
    for (let t = 3; t < 8; t += 1 / 15) n.step(1 / 15, t, { x: S.cardAt(t).x + 0.8, y: 0, z: S.cardAt(t).z + 0.8 }, null); expect(n.small17.state.scare).toBeGreaterThan(0.8); expect(shown(n, 'card', 1)).toBe(0);
    run(n, 8, 80, { x: 0, y: 0, z: 25 }); expect(shown(n, 'card', 1)).toBe(1); void c0;
    const day = mk(12); const nt = mk(23); run(day.n, 1, 3); run(nt.n, 1, 3); const glow = (x) => A(x.n, 'color', slot(x.n, 'lamp', 2) * 4 + 3); expect(glow(nt)).toBeGreaterThan(glow(day) * 0.9); expect(shown(day.n, 'lamp', 18)).toBe(18);
  });
  it('a mate joins on a rare day, in motion, not on the lite rung; the note is day only, under the cap', () => {
    const a = fakeAudio(); const { n } = mk(12, { audio: a }); n.small17.state.mate = true; run(n, 1, 25, { x: -5, y: 0, z: 8 }, a.ac); expect(shown(n, 'card', 2)).toBe(2); expect(n.small17.state.notes).toBeGreaterThan(0); expect(a.log.osc).toBeGreaterThan(0);
    const l = mk(12, { rung: 'lite' }); l.n.small17.state.mate = true; run(l.n, 1, 12); expect(shown(l.n, 'card', 2)).toBe(1);
    const k = mk(23, { audio: fakeAudio() }); run(k.n, 1, 40, { x: -5, y: 0, z: 8 }); expect(k.n.small17.state.notes).toBe(0);
  });
  it('reduced motion is still and the same at 12:00, 22:00 and 07:30 on every date, mate day or not', () => {
    for (const now of NOWS) for (const h of [12, 22, 7.5]) for (const mate of [false, true]) { const { n } = mk(h, { now, motion: false }); n.small17.state.mate = mate; run(n, 1, 2); const a = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(a); }
    const a = mk(12, { motion: false }); const b = mk(23, { motion: false, now: D(11, 24, 22) }); run(a.n, 1, 2); run(b.n, 1, 2);
    const sl = (x) => Array.from({ length: x.n.small17.count }, (_, i) => A(x.n, 'aS', slot(x.n, 'card') + i).toFixed(4) + A(x.n, 'color', (slot(x.n, 'card') + i) * 4).toFixed(3)).join(); expect(sl(a)).toBe(sl(b));
  });
  it('the bare rung draws nothing; half an hour changes no buffer; every number stays finite', () => {
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(shown(b.n, 'card', 1)).toBe(0); setBareGate(THREE.Points, false);
    for (const now of NOWS) { const { n } = mk(22, { now, rich: true }); run(n, 1, 40); expect(n.glow).toBeLessThanOrEqual(0.5); }
    const { n } = mk(17.8, { rich: true }); const len = n.points.geometry.attributes.position.array.length; for (let t = 1; t < 1800; t += 0.25) n.step(0.25, t, { x: Math.sin(t) * 20, y: 0, z: 10 + Math.cos(t) * 18 }); expect(n.points.geometry.attributes.position.array.length).toBe(len);
    const pos = n.points.geometry.attributes.position.array; for (let i = 0; i < n.count; i++) expect(Number.isFinite(pos[i * 3] + pos[i * 3 + 1] + pos[i * 3 + 2])).toBe(true);
  });
  it('pass 16\'s bunny, bowl and mouse head read 1.3x larger', () => {
    const { n } = mk(12); run(n, 1, 3); const b0 = n.count - n.folk.count - n.tales.count - n.small.count; const at = (k, i) => A(n, 'aS', b0 + n.small.offsets[k] + i);
    expect(at('bunny', 0) / at('dog', 3)).toBeCloseTo((0.95 * 1.3) / 0.62, 2); expect(at('dog', 3)).toBeGreaterThan(0); expect(S16.SMALL.bunny.x).toBe(-6);
  });
});

describe('snowville beauty pass 17: the drawings and the sound', () => {
  it('the atlas is sixteen cells wide; the cardinal cells are new and a mirrored cell is negative; drawing does not throw', () => {
    expect(S.CELLS).toBe(16); expect(S.CARD).toBeGreaterThanOrEqual(S16.CELLS); expect(S.CARDUP).toBeLessThan(S.CELLS);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall17Cells(g); }).not.toThrow();
  });
  it('the note takes one chime voice under the cap and nothing without a real, unmuted audio object', () => {
    const ac = fakeAudio(); expect(S.cardinalNote(ac, 1)).toBe(true); expect(ac.log.osc).toBe(1); expect(S.cardinalNote({ isMuted: () => true, getContext: () => ac.ac }, 1)).toBe(false); expect(S.cardinalNote(null)).toBe(false); expect(S.cardinalNote({})).toBe(false);
    const cap = fakeAudio(); let k = 0; for (let i = 0; i < 10; i++) if (SND.sleighBells(cap, i)) k++; expect(k).toBe(SND.VOICE_CAP); expect(S.cardinalNote(cap, 1)).toBe(false);
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const b = mk(12, { audio: bad }); b.n.small17.state.mate = true; expect(() => run(b.n, 0, 40, { x: -8, y: 0, z: 3 })).not.toThrow(); }
  });
  it('dispose clears the pool and leaves nothing running', () => {
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small17.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
