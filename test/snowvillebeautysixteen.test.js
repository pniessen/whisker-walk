// Snowville beauty pass 16: small living things and a rare visitor (snowvillesmall.js, slots of pass 12's one night Points) and pass 15's feeder and mitten drawn 1.5x bigger.
// Every clock-reading case takes `now` / the weather's hour; run with the system clock forced to day and night, on a December date, and under TZ=UTC.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall.js');
const T = await import('../src/world/snowvilletales.js');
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
const slot = (n, k, i = 0) => n.small.offsets[k] + i + (n.count - n.folk.count - n.tales.count - n.small.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shown = (n, k, len) => { let c = 0; for (let i = 0; i < len; i++) if (A(n, 'aS', slot(n, k, i)) > 0) c++; return c; };
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array));
const far = (x, z, m) => P.snowvilleColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + m);
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 16: the plan', () => {
  it('the dog, the mouse line, the bunny and the reindeer path stand clear of every solid, inside the bounds', () => {
    const d = S.SMALL.dog; expect(far(d.x, d.z, 1.5)).toBe(true); expect(P.clearOf(d.x, d.z, 1)).toBe(true);
    const m = S.SMALL.mouse; for (let f = 0; f <= 1; f += 0.1) expect(far(m.ax + (m.bx - m.ax) * f, m.az + (m.bz - m.az) * f, 0.6)).toBe(true);
    const b = S.SMALL.bunny; expect(far(b.x, b.z, 1.2)).toBe(true); expect(P.clearOf(b.x, b.z, 1)).toBe(true);
    const r = S.SMALL.deer; for (let f = 0; f <= 1; f += 0.1) { const x = r.x0 + (r.x1 - r.x0) * f; const z = r.z0 + (r.z1 - r.z0) * f; expect(far(x, z, 2)).toBe(true); expect(Math.abs(x)).toBeLessThan(P.SNOWVILLE_BOUNDS.maxX); expect(Math.abs(z)).toBeLessThan(P.SNOWVILLE_BOUNDS.maxZ); }
  });
  it('the date draws a rare reindeer day: some days, more when rich, the same at every hour', () => {
    let plain = 0; let rich = 0; for (let d = 0; d < 365; d++) { const dt = new Date(2026, 0, 1 + d, 12); if (S.rareDeer(dt, false)) plain++; if (S.rareDeer(dt, true)) rich++; expect(S.rareDeer(new Date(2026, 0, 1 + d, 22), false)).toBe(S.rareDeer(dt, false)); }
    expect(plain).toBeGreaterThan(30); expect(plain).toBeLessThan(140); expect(rich).toBeGreaterThan(plain);
  });
  it('the mouse cycle: a ridge runs, then the head rises, then ducks, then rests; reduced motion peeks still', () => {
    const M = S.SMALL.mouse; expect(S.mouseAt(2).head).toBeGreaterThan(0.2); expect(S.mouseAt(2).up).toBe(0); expect(S.mouseAt(M.popAt + 2).up).toBe(1); expect(S.mouseAt(M.duckAt + 2).up).toBe(0); expect(S.mouseAt(M.period - 1).head).toBe(0);
    expect(S.mouseAt(2 + M.period).head).toBe(S.mouseAt(2).head); expect(S.mouseAt(0, false)).toEqual({ head: 0, up: 1 });
  });
  it('the reindeer fades in and out along a short path; the dog wakes as she comes close', () => {
    expect(S.deerAt(-1).a).toBe(0); expect(S.deerAt(S.SMALL.deer.secs / 2).a).toBe(1); expect(S.deerAt(S.SMALL.deer.secs + 1).a).toBe(0); expect(S.deerAt(10).f).toBeGreaterThan(S.deerAt(5).f);
    expect(S.dogWake(0.5)).toBe(1); expect(S.dogWake(S.SMALL.dog.wake)).toBe(0); expect(S.dogWake(3)).toBeGreaterThan(0);
  });
});

describe('snowville beauty pass 16: the small things in the Points', () => {
  it('no new object: slots of the one night Points; counts follow the rung; no mesh, no caster', () => {
    for (const rung of ['high', 'low', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.points.userData.noCast).toBe(true); expect(n.small.count).toBe(S.smallCount(rung)); }
    expect(S.smallCount('lite')).toBeLessThan(S.smallCount('high'));
  });
  it('the dog sleeps (z drifts up), and lifts its head and huffs once when she comes close; the huff comes again only after she has gone away', () => {
    const a = fakeAudio(); const { n } = mk(12, { audio: a }); const d = S.SMALL.dog; const headY = () => A(n, 'color', slot(n, 'dog', 2) * 4 + 3);
    run(n, 0, 3, { x: 0, y: 0, z: 10 }, a.ac); const asleep = headY(); expect(shown(n, 'dog', 4 + 3)).toBe(1 + 1 + 3); expect(A(n, 'color', slot(n, 'dog', 2) * 4 + 3)).toBe(0); const osc0 = a.log.src;
    run(n, 3, 9, { x: d.x - 1.4, y: 0, z: d.z - 0.5 }, a.ac); expect(headY()).toBeGreaterThan(asleep + 0.5); expect(A(n, 'aS', slot(n, 'dog', 2))).toBeGreaterThan(0); expect(A(n, 'color', slot(n, 'dog', 1) * 4 + 3)).toBeLessThan(0.1); expect(n.small.state.huffs).toBe(1); expect(a.log.src).toBeGreaterThan(osc0);
    run(n, 9, 14, { x: d.x - 2, y: 0, z: d.z - 1 }, a.ac); expect(n.small.state.huffs).toBe(1);
    run(n, 14, 20, { x: 0, y: 0, z: 10 }, a.ac); run(n, 20, 24, { x: d.x - 1.4, y: 0, z: d.z - 0.5 }, a.ac); expect(n.small.state.huffs).toBe(2); void osc0;
  });
  it('the mouse: a ridge runs, a head peeks, and it ducks at once when she is near; one squeak a cycle', () => {
    const a = fakeAudio(); const { n } = mk(12, { audio: a }); const M = S.SMALL.mouse; const headIdx = (nn) => slot(nn, 'mouse', 1 + 5);
    let ridge = 0; let peek = 0; const far0 = { x: 0, y: 0, z: 20 }; for (let t = 0; t < 30; t += 1 / 15) { a.ac.currentTime = t; n.step(1 / 15, t, { x: M.bx + 6, y: 0, z: M.bz }, null); ridge = Math.max(ridge, shown(n, 'mouse', 6) - 1); if (A(n, 'aS', headIdx(n)) > 0) peek++; } void far0;
    expect(ridge).toBeGreaterThan(1); expect(peek).toBeGreaterThan(10); expect(n.small.state.squeaks).toBe(1);
    const b = mk(12); let peeks = 0; for (let t = 0; t < 30; t += 1 / 15) { b.n.step(1 / 15, t, { x: M.bx + 1.5, y: 0, z: M.bz }, null); if (t > 12 && A(b.n, 'aS', headIdx(b.n)) > 0.01) peeks++; } expect(peeks).toBe(0);
  });
  it('the bunny stands the same at every hour and always', () => {
    const d = mk(12); run(d.n, 1, 3); const nt = mk(23); run(nt.n, 1, 3); expect(shown(d.n, 'bunny', 9)).toBe(9); expect(shown(nt.n, 'bunny', 9)).toBe(9);
  });
  it('the rare reindeer crosses once a walk on a rare day, only in motion, and is gone after', () => {
    const r = mk(12); r.n.small.state.rare = true; let peak = 0; run(r.n, 0, 70); for (let t = 0; t < 70; t += 0.25) { r.n.step(0.25, 100 + t, { x: 0, y: 0, z: 20 }, null); } expect(r.n.small.state.deers).toBe(1); void peak;
    const n = mk(12); n.n.small.state.rare = true; let top = 0; for (let t = 0; t < 70; t += 0.25) { n.n.step(0.25, t, { x: 0, y: 0, z: 20 }, null); top = Math.max(top, shown(n.n, 'deer', S.smallCount('high') - n.n.small.offsets.deer)); } expect(top).toBeGreaterThanOrEqual(4); expect(shown(n.n, 'deer', 5)).toBe(0);
    const p = mk(12); p.n.small.state.rare = false; run(p.n, 0, 70); expect(p.n.small.state.deers).toBe(0); const s = mk(12, { motion: false }); s.n.small.state.rare = true; run(s.n, 0, 70); expect(s.n.small.state.deers).toBe(0); expect(shown(s.n, 'deer', 5)).toBe(0);
  });
  it('reduced motion is still and the same at 12:00, 22:00 and 07:30 on every date, rare day or not', () => {
    for (const now of NOWS) for (const h of [12, 22, 7.5]) for (const rare of [false, true]) { const { n } = mk(h, { now, motion: false }); n.small.state.rare = rare; run(n, 1, 2); const a = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(a); }
    const a = mk(12, { motion: false }); const b = mk(23, { motion: false, now: D(11, 24, 22) }); run(a.n, 1, 2); run(b.n, 1, 2); const sl = (x) => Array.from({ length: x.n.small.count }, (_, i) => A(x.n, 'aS', slot(x.n, 'dog') + i).toFixed(4) + A(x.n, 'color', (slot(x.n, 'dog') + i) * 4).toFixed(3)).join();
    expect(sl(a)).toBe(sl(b));
  });
  it('lite draws fewer; the bare rung draws nothing; the glow stays inside the night cap; half an hour changes no buffer', () => {
    const hi = mk(12, { rung: 'high' }); const lo = mk(12, { rung: 'lite' }); hi.n.small.state.rare = lo.n.small.state.rare = true; run(hi.n, 0, 40); run(lo.n, 0, 40);
    const sh = (x) => { let c = 0; for (let i = 0; i < x.n.small.count; i++) if (A(x.n, 'aS', slot(x.n, 'dog') + i) > 0) c++; return c; }; expect(sh(lo)).toBeLessThan(sh(hi));
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(shown(b.n, 'dog', 7)).toBe(0); setBareGate(THREE.Points, false);
    for (const now of NOWS) { const { n } = mk(22, { now, rich: true }); n.small.state.rare = true; run(n, 1, 40); expect(n.glow).toBeLessThanOrEqual(0.5); }
    const { n } = mk(17.8, { rich: true }); const len = n.points.geometry.attributes.position.array.length; for (let t = 1; t < 1800; t += 0.25) n.step(0.25, t, { x: Math.sin(t) * 20, y: 0, z: 10 + Math.cos(t) * 18 }); expect(n.points.geometry.attributes.position.array.length).toBe(len);
    const pos = n.points.geometry.attributes.position.array; for (let i = 0; i < n.count; i++) { expect(Number.isFinite(pos[i * 3] + pos[i * 3 + 1] + pos[i * 3 + 2])).toBe(true); }
  });
  it('the feeder and the mitten read larger (1.5x of pass 15) from further away', () => {
    const { n } = mk(12); run(n, 1, 3, { x: 0, y: 0, z: 20 }); const sz = (k, i) => A(n, 'aS', n.tales.offsets[k] + i + (n.count - n.folk.count - n.tales.count));
    expect(sz('feeder', 2)).toBeCloseTo(0.69 * 1.55, 2); expect(sz('feeder', 1)).toBeCloseTo(0.9 * 1.55, 2); expect(sz('birds', 0)).toBeCloseTo(0.54 * 1.55, 2); expect(sz('mitten', 0)).toBeCloseTo(0.6 * 1.55, 2); expect(sz('mitten', 2)).toBeCloseTo(0.4 * 1.55, 2);
  });
});

describe('snowville beauty pass 16: the drawings', () => {
  it('the atlas is fourteen cells wide, the new cells are the ones the dog, mouse and reindeer use, and a mirrored cell is a negative number', () => {
    expect(S.CELLS).toBe(14); const { n } = mk(12); run(n, 1, 3); const k = (name, i) => A(n, 'aK', slot(n, name, i));
    expect(Math.abs(k('dog', 1))).toBe(S.DOGZ); expect(Math.abs(k('dog', 2))).toBe(S.DOGUP); expect(Math.abs(k('mouse', 1 + 5))).toBe(S.MOUSEC);
    expect(S.faceOf(0, 20, 8, 33, 1, 0)).toBe(-1); expect(S.faceOf(0, 40, 8, 33, 1, 0)).toBe(1); expect(S.faceOf(30, -5, 20, -5, 0, -1)).toBe(1); expect(S.faceOf(10, -5, 20, -5, 0, -1)).toBe(-1);
    for (const c of [S.DOGZ, S.DOGUP, S.MOUSEC, S.DEERA, S.DEERB]) { expect(c).toBeGreaterThanOrEqual(9); expect(c).toBeLessThan(S.CELLS); }
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmallCells(g); }).not.toThrow();
  });
  it('the reindeer alternates its two strides', () => {
    const n = mk(12); n.n.small.state.rare = true; const seen = new Set(); for (let t = 0; t < 60; t += 0.1) { n.n.step(0.1, t, { x: 24, y: 0, z: -4 }, null); if (t > 29) seen.add(Math.abs(A(n.n, 'aK', slot(n.n, 'deer', 1)))); } expect(seen.has(S.DEERA)).toBe(true); expect(seen.has(S.DEERB)).toBe(true);
  });
});

describe('snowville beauty pass 16: the sound', () => {
  it('each short sound takes one chime voice under the cap, and nothing without a real, unmuted audio object', () => {
    for (const f of [S.dogHuff, S.mouseSqueak]) { const ac = fakeAudio(); expect(f(ac, 1)).toBe(true); expect(ac.log.osc + ac.log.src).toBeGreaterThan(0); expect(f({ isMuted: () => true, getContext: () => ac.ac }, 1)).toBe(false); expect(f(null)).toBe(false); expect(f({})).toBe(false); }
    const cap = fakeAudio(); let k = 0; for (let i = 0; i < 10; i++) if (SND.sleighBells(cap, i)) k++; expect(k).toBe(SND.VOICE_CAP); expect(S.dogHuff(cap, 1)).toBe(false); expect(S.mouseSqueak(cap, 1)).toBe(false);
  });
  it('no audio, a muted one or a broken one never throws and the walk still draws', () => {
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const b = mk(12, { audio: bad }); b.n.small.state.rare = true; expect(() => run(b.n, 0, 40, { x: S.SMALL.dog.x - 2, y: 0, z: S.SMALL.dog.z - 1 })).not.toThrow(); }
  });
  it('dispose clears the pool and leaves nothing running', () => {
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
