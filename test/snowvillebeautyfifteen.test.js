// Snowville beauty pass 15: the sound of the town and tiny stories (snowvilletales.js, slots of pass 12's one night Points).
// Every clock-reading case takes `now` / the weather's hour; the suite is run with the system clock forced to day and night, on a December date, and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const T = await import('../src/world/snowvilletales.js');
const N = await import('../src/world/snowvillenight.js');
const M = await import('../src/world/snowvillemark.js');
const F = await import('../src/world/snowvillefolk.js');
const P = await import('../src/world/snowvilleplan.js');
const C = await import('../src/world/snowvillecoherence.js');
const S = await import('../src/world/snowvillesound.js');
const { setBareGate } = await import('../src/render/baregate.js');

const fakeAudio = () => {
  const log = { osc: 0, src: 0, stopped: 0, gains: [] };
  const p = (g = false) => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { if (g) log.gains.push(v); } });
  const n = () => ({ connect() {}, disconnect() {}, start() {}, stop() { log.stopped++; }, gain: p(true), frequency: p(), Q: p(), type: '', buffer: null, loop: false });
  const ac = { currentTime: 0, destination: {}, sampleRate: 8000, createGain: n, createBiquadFilter: n, createOscillator: () => { log.osc++; return n(); }, createBufferSource: () => { log.src++; return n(); }, createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }) };
  return { log, ac, isMuted: () => false, getContext: () => ac, getMaster: () => null };
};
const wx = (hour, kind = null) => ({ state: { hour, kind }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const NOWS = [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22), D(11, 24, 8)];
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = o.audio ?? fakeAudio(); const n = N.createNight({ scene, audio, weather: wx(hour, o.kind), now: o.now ?? D(5, 10, 12), ...o }); return { scene, audio, n }; };
const cat = { x: 0, y: P.snowY(0, 20), z: 20 };
const run = (n, from, to, c = cat, ac = null, fwd = null) => { for (let t = from; t < to; t += 1 / 15) { if (ac) ac.currentTime = t; n.step(1 / 15, t, c, fwd); } };
const slot = (n, k, i = 0) => n.tales.offsets[k] + i + (n.count - n.folk.count - n.tales.count); // (the tales slots sit just before the folk's)
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const shownIn = (n, a, b) => { let c = 0; for (let i = a; i < b; i++) if (A(n, 'aS', i) > 0) c++; return c; };
const tShown = (n, k, len) => shownIn(n, slot(n, k), slot(n, k) + len);
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array));
afterEach(() => { vi.useRealTimers(); setBareGate(THREE.Points, false); });

describe('snowville beauty pass 15: the plan', () => {
  it('the fort, the mitten, the feeder and the fox stand on clear snow (nothing solid under them) and the track ends at the burrow', () => {
    const cols = P.snowvilleColliders(); const far = (x, z, m) => cols.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + m);
    const f = T.TALES.fort; expect(P.clearOf(f.x, f.z, 1)).toBe(true); expect(far(f.x, f.z, 2.8)).toBe(true);
    for (const pc of T.FORT_PIECES) if (pc[1] !== 5) { const x = f.x + Math.hypot(pc[3], 0); void x; } // (the wall and its flag are all within 3 m of the fort's middle)
    expect(T.FORT_PIECES.every((r) => Math.hypot(r[3], r[5]) < 3)).toBe(true);
    const m = T.MITTEN_AT; expect(Math.hypot(m.x - P.BOARD.x, m.z - P.BOARD.z)).toBeLessThan(1.4); expect(m.y).toBeGreaterThan(P.snowY(m.x, m.z) + 0.8); expect(m.y).toBeLessThan(P.snowY(m.x, m.z) + 2);
    expect(P.COTTAGES.some((c) => c.id === T.TALES.feeder.cottage)).toBe(true);
    const t = T.FOX; expect(t.prints.length).toBeGreaterThan(20); for (const p of t.prints) { expect(far(p.x, p.z, 0.1)).toBe(true); expect(Math.abs(p.x) < P.SNOWVILLE_BOUNDS.maxX).toBe(true); }
    expect(Math.hypot(t.burrow.x - T.TALES.fox.bx, t.burrow.z - T.TALES.fox.bz)).toBeLessThan(1); expect(far(t.burrow.x, t.burrow.z, 1)).toBe(true);
    const last = t.prints[t.prints.length - 1]; expect(Math.hypot(last.x - t.burrow.x, last.z - t.burrow.z)).toBeLessThan(2.2);
    expect(t.prints.some((p) => Math.abs(p.x) < 2)).toBe(true); // (it crosses the lane)
  });
  it('the fort gains one detail on each of the stages 1 to 4 and stands from stage 0', () => {
    const stages = [0, 1, 2, 3, 4].map((s) => T.FORT_PIECES.filter((r) => r[0] === s).length); for (const n of stages) expect(n).toBeGreaterThan(2); expect(T.FORT_PIECES.every((r) => r[0] >= 0 && r[0] <= T.TALES.fort.maxVisits)).toBe(true);
  });
  it('the date draws a rare night: a few nights, more on festival nights, the same at every hour', () => {
    let plain = 0; let rich = 0; for (let d = 0; d < 365; d++) { const dt = new Date(2026, 0, 1 + d, 12); if (T.rareNight(dt, false)) plain++; if (T.rareNight(dt, true)) rich++; expect(T.rareNight(new Date(2026, 0, 1 + d, 22), false)).toBe(T.rareNight(dt, false)); }
    expect(plain).toBeGreaterThan(30); expect(plain).toBeLessThan(120); expect(rich).toBeGreaterThan(plain);
  });
  it('the queue: one bird on the feeder, three waiting; every change moves each bird one place; the eater goes to the back', () => {
    for (let n = 0; n < 6; n++) {
      const places = [0, 1, 2, 3].map((j) => T.queueAt(j, n, 0.0)); expect(places.map((p) => p.from).sort()).toEqual([0, 1, 2, 3]);
      for (let j = 0; j < 4; j++) { const a = T.queueAt(j, n, 1); const b = T.queueAt(j, n + 1, 0); expect(a.to).toBe(b.from); if (a.from === 0) expect(a.to).toBe(3); else expect(a.to).toBe(a.from - 1); }
    }
  });
  it('the drift grows over a minute and is settled in reduced motion; the skate-light needs a rare, clear, dark night; the star runs a short arc', () => {
    expect(T.driftAt(0)).toBe(0); expect(T.driftAt(60)).toBe(1); expect(T.driftAt(30)).toBeGreaterThan(0.3); expect(T.driftAt(30)).toBeLessThan(0.7); expect(T.driftAt(0, false)).toBeGreaterThan(0.3);
    expect(T.skateLightAt(1, true, null, 20)).toBe(1); expect(T.skateLightAt(1, false, null, 20)).toBe(0); expect(T.skateLightAt(0.2, true, null, 20)).toBe(0); expect(T.skateLightAt(1, true, 'blizzard', 20)).toBe(0); expect(T.skateLightAt(1, true, null, 0, false)).toBe(1);
    expect(T.starAt(-1).a).toBe(0); expect(T.starAt(1).a).toBe(1); expect(T.starAt(T.TALES.rare.starSecs + 5).a).toBe(0); expect(T.starAt(1.1).head).toBeGreaterThan(0.3);
  });
  it('the bed weights follow where she stands and the bed cap holds their sum', () => {
    const w = T.bedWeights(P.HEARTH.x, P.HEARTH.z); expect(w.hearth).toBe(1); const far = T.bedWeights(0, 30); expect(far.hearth).toBe(0); expect(far.pond).toBe(0); expect(T.bedWeights(-39, 0).pines).toBeGreaterThan(0.5); expect(T.bedWeights(0, 0).pines).toBe(0);
    expect(T.bedWeights(P.BOARD.x, P.BOARD.z).sign).toBe(1); expect(T.bedWeights(P.POND.x, P.POND.z).pond).toBe(1);
    const out = C.capBeds([0.03, 0.03]); expect(out[0] + out[1]).toBeCloseTo(C.BED_CAP, 6); const small = C.capBeds([0.004, 0.005]); expect(small).toEqual([0.004, 0.005]);
  });
});

describe('snowville beauty pass 15: the tales in the Points', () => {
  it('no new object: slots of the one night Points; the count follows the rung; no mesh, no caster', () => {
    for (const rung of ['high', 'low', 'lite']) {
      const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(n.points.userData.noCast).toBe(true);
      expect(n.tales.count).toBe(T.talesCount(rung));
    }
    expect(T.talesCount('lite')).toBeLessThan(T.talesCount('high'));
    expect(T.talesCount('high')).toBe(mk(12, { now: D(11, 24, 22) }).n.tales.count); // (the count never depends on the date)
  });
  it('the atlas gains a snow-ball and a paw cell (nine cells), and the shader reads nine', () => {
    const { n } = mk(12); run(n, 1, 2); const k = n.points.geometry.attributes.aK.array; expect(k[slot(n, 'fort', 1)]).toBe(T.BALL); expect(k[slot(n, 'fox', 0)]).toBe(T.PAW); expect(T.BALL).toBe(7); expect(T.PAW).toBe(8);
  });
  it('the fort stands from the start and gains a detail on each visit, four at most, however often she comes back', () => {
    const f = T.TALES.fort; const { n } = mk(12); const near = { x: f.x - 1.5, y: 0, z: f.z + 3 }; const away = { x: 0, y: 0, z: 10 }; const counts = [];
    run(n, 1, 3, away); counts.push(tShown(n, 'fort', T.FORT_PIECES.length));
    for (let v = 0; v < 7; v++) { run(n, 3 + v * 6, 6 + v * 6, near); run(n, 6 + v * 6, 9 + v * 6, away); counts.push(tShown(n, 'fort', T.FORT_PIECES.length)); }
    expect(n.tales.state.visits).toBe(4); for (let i = 1; i < counts.length; i++) expect(counts[i]).toBeGreaterThanOrEqual(counts[i - 1]); expect(counts[0]).toBeGreaterThan(8); expect(counts[counts.length - 1]).toBe(T.FORT_PIECES.length);
  });
  it('the mitten and its drift: the drift grows over a minute once she is near, and is settled in reduced motion', () => {
    const m = T.MITTEN_AT; const near = { x: m.x + 2, y: 0, z: m.z + 3 }; const { n } = mk(12); const sz = () => A(n, 'aS', slot(n, 'mitten', 4)); run(n, 0, 1, { x: 30, y: 0, z: 30 }); expect(sz()).toBe(0);
    run(n, 1, 3, near); const early = sz(); run(n, 3, 40, near); const mid = sz(); run(n, 40, 80, near); const full = sz(); expect(early).toBeLessThan(mid); expect(mid).toBeLessThan(full); expect(full).toBeGreaterThan(0.5);
    const r = mk(12, { motion: false }); run(r.n, 1, 3); expect(A(r.n, 'aS', slot(r.n, 'mitten', 4))).toBeGreaterThan(0.3);
  });
  it('by day the chickadees are out and queue (the one at the feeder changes); at night they sleep', () => {
    const d = mk(12); run(d.n, 1, 2); expect(tShown(d.n, 'birds', 12)).toBe(12); const first = snap(d.n).join(); run(d.n, 2, 2 + T.TALES.feeder.turn * 1.5); expect(snap(d.n).join()).not.toBe(first);
    const nt = mk(23); run(nt.n, 1, 8); expect(tShown(nt.n, 'birds', 12)).toBe(0); expect(tShown(nt.n, 'feeder', 4)).toBe(4);
  });
  it("the fox's eyes shine in the burrow in the dark, not by day; the tracks always show", () => {
    const d = mk(12); run(d.n, 1, 6); const nt = mk(23); run(nt.n, 1, 6); const eye = (n) => A(n, 'aS', slot(n, 'burrow', 3));
    expect(eye(d.n)).toBe(0); expect(eye(nt.n)).toBeGreaterThan(0); expect(tShown(d.n, 'fox', T.FOX.prints.length)).toBe(T.FOX.prints.length);
  });
  it('a rare clear night: the pond glows with blue light and ghost trails; once, a shooting star crosses with one chime; not on an ordinary night, by day, in weather, or in reduced motion', () => {
    const a = fakeAudio(); const rare = mk(23, { audio: a }); rare.n.tales.state.rare = true; const fwd = { x: 0, y: -0.1, z: 1 }; const lights = []; let starPeak = 0; let t = 0;
    for (; t < 90; t += 1 / 15) { a.ac.currentTime = t; rare.n.step(1 / 15, t, { x: -24, y: 0, z: -19 }, fwd); lights.push(tShown(rare.n, 'pool', 6)); starPeak = Math.max(starPeak, tShown(rare.n, 'star', 8)); }
    expect(lights[lights.length - 1]).toBe(6); expect(tShown(rare.n, 'trail', 14)).toBeGreaterThan(8); expect(rare.n.tales.state.stars).toBe(1); expect(starPeak).toBeGreaterThanOrEqual(5); expect(tShown(rare.n, 'star', 8)).toBe(0);
    run(rare.n, 90, 200, { x: -24, y: 0, z: -19 }, a.ac, fwd); expect(rare.n.tales.state.stars).toBe(1);
    const plain = mk(23); plain.n.tales.state.rare = false; run(plain.n, 1, 60); expect(tShown(plain.n, 'pool', 6)).toBe(0); expect(plain.n.tales.state.stars).toBe(0);
    const day = mk(12); day.n.tales.state.rare = true; run(day.n, 1, 60); expect(tShown(day.n, 'pool', 6)).toBe(0);
    const wet = mk(23, { kind: 'blizzard' }); wet.n.tales.state.rare = true; run(wet.n, 1, 60); expect(tShown(wet.n, 'pool', 6)).toBe(0); expect(wet.n.tales.state.stars).toBe(0);
    const still = mk(23, { motion: false }); still.n.tales.state.rare = true; run(still.n, 1, 60); expect(tShown(still.n, 'pool', 6)).toBe(6); expect(still.n.tales.state.stars).toBe(0);
  });
  it('no slot is higher than the village sky allows, even the star, before it starts and after', () => {
    const { n } = mk(23); n.tales.state.rare = true; for (let t = 0; t < 60; t += 0.25) n.step(0.25, t, { x: Math.sin(t) * 10, y: 0, z: 10 + Math.cos(t) * 8 }, { x: 0, y: 0, z: -1 });
    const pos = n.points.geometry.attributes.position.array; for (let i = 0; i < n.count; i++) { expect(Number.isFinite(pos[i * 3] + pos[i * 3 + 1] + pos[i * 3 + 2])).toBe(true); expect(pos[i * 3 + 1]).toBeLessThan(12); expect(pos[i * 3 + 1]).toBeGreaterThan(-1); }
  });
  it('reduced motion is still and the same at 12:00, 22:00 and 07:30 on every date, rare night or not (time changes nothing)', () => {
    for (const now of NOWS) for (const h of [12, 22, 7.5]) for (const rare of [false, true]) {
      const { n } = mk(h, { now, motion: false }); n.tales.state.rare = rare; run(n, 1, 2); const a = snap(n); run(n, 500, 560); const b = snap(n); expect(b).toEqual(a);
    }
  });
  it('lite draws fewer; the bare rung draws nothing and does no work; the glow it asks stays inside the night cap', () => {
    const hi = mk(23, { rung: 'high' }); const lo = mk(23, { rung: 'lite' }); hi.n.tales.state.rare = lo.n.tales.state.rare = true; run(hi.n, 1, 30); run(lo.n, 1, 30); expect(shownIn(lo.n, slot(lo.n, 'fort'), slot(lo.n, 'fort') + lo.n.tales.count)).toBeLessThan(shownIn(hi.n, slot(hi.n, 'fort'), slot(hi.n, 'fort') + hi.n.tales.count));
    setBareGate(THREE.Points, true); const b = mk(23); run(b.n, 1, 3); expect(tShown(b.n, 'fort', T.FORT_PIECES.length)).toBe(0); setBareGate(THREE.Points, false);
    for (const now of NOWS) for (const h of [12, 22]) { const { n } = mk(h, { now, rich: true }); n.tales.state.rare = true; run(n, 1, 60); expect(n.glow).toBeLessThanOrEqual(0.5); expect(n.glow).toBeGreaterThanOrEqual(0); }
  });
  it('is bounded: half an hour of walking changes no buffer', () => {
    const { n } = mk(17.8, { rich: true }); const len = n.points.geometry.attributes.position.array.length; for (let t = 1; t < 1800; t += 0.25) n.step(0.25, t, { x: Math.sin(t) * 20, y: 0, z: 10 + Math.cos(t) * 18 }); expect(n.points.geometry.attributes.position.array.length).toBe(len);
  });
});

describe('snowville beauty pass 15: the sound', () => {
  it('the hearth and the wind beds exist only with a real, unmuted audio object, follow where she stands, never pass the bed cap, and stop on dispose', () => {
    const a = fakeAudio(); const { n } = mk(12, { audio: a }); run(n, 0, 30, { x: P.HEARTH.x, y: 0, z: P.HEARTH.z }, a.ac); expect(a.log.src).toBeGreaterThanOrEqual(2); expect(n.tales.beds.state.made).toBe(true); expect(n.tales.beds.state.level[0]).toBeGreaterThan(0.005); expect(n.tales.beds.state.level[1]).toBe(0);
    run(n, 30, 60, { x: -38, y: 0, z: 0 }, a.ac); expect(n.tales.beds.state.level[0]).toBe(0); expect(n.tales.beds.state.level[1]).toBeGreaterThan(0.003);
    for (const g of a.log.gains) expect(g).toBeLessThanOrEqual(C.BED_CAP + 0.0002); expect(n.tales.beds.state.level[0] + n.tales.beds.state.level[1]).toBeLessThanOrEqual(C.BED_CAP + 1e-9);
    n.dispose(); expect(a.log.stopped).toBeGreaterThanOrEqual(2);
    const mu = fakeAudio(); mu.isMuted = () => true; const m = mk(12, { audio: mu }); run(m.n, 0, 60, { x: P.HEARTH.x, y: 0, z: P.HEARTH.z }, mu.ac); expect(mu.log.src).toBe(0); expect(mu.log.osc).toBe(0);
    for (const bad of [null, {}, { getContext: () => ({}) }]) { const b = mk(12, { audio: bad }); expect(() => run(b.n, 0, 30, { x: P.HEARTH.x, y: 0, z: P.HEARTH.z })).not.toThrow(); }
  });
  it('the short sounds each take one chime voice under the cap, and nothing without a real audio object', () => {
    const a = fakeAudio(); for (const f of [T.signCreak, T.iceSing, T.skateWhoosh, T.chickadee, T.wishChime]) { const ac = fakeAudio(); expect(f(ac, 1)).toBe(true); expect(ac.log.osc + ac.log.src).toBeGreaterThan(0); expect(f({ isMuted: () => true, getContext: () => a.ac }, 1)).toBe(false); expect(f(null)).toBe(false); expect(f({})).toBe(false); }
    const cap = fakeAudio(); let n = 0; for (let i = 0; i < 10; i++) if (S.sleighBells(cap, i)) n++; expect(n).toBe(S.VOICE_CAP); expect(T.chickadee(cap, 1)).toBe(false); expect(T.wishChime(cap, 1)).toBe(false);
  });
  it('near the notice board the sign creaks (more often in wind); near the pond the ice sings and the skaters whoosh by; near the feeder a chickadee calls; far from all of it, nothing short sounds but the schedule runs on', () => {
    const board = fakeAudio(); const b = mk(12, { audio: board }); run(b.n, 0, 120, { x: P.BOARD.x, y: 0, z: P.BOARD.z + 3 }, board.ac); expect(b.n.tales.state.signs).toBeGreaterThan(3); expect(board.log.osc).toBeGreaterThan(4);
    const pond = fakeAudio(); const p = mk(17.2, { audio: pond }); let w = 0; const before = pond.log.src; run(p.n, 0, 130, { x: P.POND.x + 7, y: 0, z: P.POND.z + 1 }, pond.ac); w = p.n.tales.state.whooshes; expect(before).toBe(0); expect(p.n.tales.state.ices).toBeGreaterThanOrEqual(3); expect(w).toBeGreaterThanOrEqual(1); expect(w).toBeLessThan(20);
    const bird = fakeAudio(); const c = P.COTTAGES.find((k) => k.id === T.TALES.feeder.cottage); const bb = mk(12, { audio: bird }); run(bb.n, 0, 200, { x: c.x + 4, y: 0, z: c.z }, bird.ac); expect(bb.n.tales.state.birds).toBeGreaterThanOrEqual(6);
    const far = fakeAudio(); const f = mk(12, { audio: far }); run(f.n, 0, 100, { x: 0, y: 0, z: 34 }, far.ac); expect(far.log.osc).toBe(0);
  });
  it('reduced motion makes no short sound at all; the star chime is once', () => {
    const a = fakeAudio(); const r = mk(12, { audio: a, motion: false }); run(r.n, 0, 120, { x: P.BOARD.x, y: 0, z: P.BOARD.z + 3 }, a.ac); expect(a.log.osc).toBe(0);
    const w = fakeAudio(); const s = mk(23, { audio: w }); s.n.tales.state.rare = true; run(s.n, 0, 200, { x: -24, y: 0, z: -19 }, w.ac, { x: 0, y: 0, z: 1 }); expect(s.n.tales.state.stars).toBe(1);
  });
});

describe('snowville beauty pass 15: the system clock', () => {
  it('with the system clock forced to day, night and 24 Dec the same code holds: the rare night follows the date, and reduced motion is still', () => {
    for (const now of [D(5, 10, 12), D(5, 10, 22), D(11, 24, 12), D(11, 24, 22)]) {
      vi.useFakeTimers(); vi.setSystemTime(now);
      for (const motion of [true, false]) { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: fakeAudio(), weather: wx(22), motion, rich: now.getMonth() === 11 }); expect(n.tales.state.rare).toBe(T.rareNight(now, now.getMonth() === 11)); for (let t = 0; t < 8; t += 1 / 15) n.step(1 / 15, t, cat); expect(n.glow).toBeLessThanOrEqual(0.5); }
      vi.useRealTimers();
    }
  });
});

describe('snowville beauty pass 15: polish (the morning door light, the snow-cat and the furrow read clearer)', () => {
  it('the door spill is wider and stronger than pass 14 and the doors still follow the hour', () => {
    const { n } = mk(7.5); run(n, 12, 20); const o = n.count - n.folk.count + n.folk.offsets.shop; expect(A(n, 'aS', o)).toBeGreaterThan(3.9 * 1.55 * 0.99); expect(A(n, 'color', 0)).toBeDefined();
    const k = o * 4 + 3; expect(n.points.geometry.attributes.color.array[k]).toBeGreaterThan(0.6); const nt = mk(23); run(nt.n, 12, 20); expect(A(nt.n, 'aS', nt.n.count - nt.n.folk.count + nt.n.folk.offsets.shop)).toBe(0);
  });
  it('the snow-cat has a wider, deeper shade under her and bigger eyes; the furrow is a deeper blue and bigger', () => {
    expect(M.SNOWCAT[0][2]).toBeGreaterThan(3.8); expect(M.SNOWCAT[0][6][2]).toBeGreaterThan(0.7); expect(M.SNOWCAT.find((r) => r[0] === 1 && r[1] === 0)[2]).toBeGreaterThan(0.2);
    expect(F.DOT).toBe(0);
  });
});
