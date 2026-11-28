// Snowville beauty pass 13: weather events and voice. Snowfall, gust and diamond dust by the real clock (overridable `now`), her voice and moves, a snow-cat, a crescent moon and soft pools.
// Every clock-reading case below is run at 12:00, 22:00 and on 24 Dec (the pure helpers take the hour; createWeather takes `now`).
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const W = await import('../src/world/snowvilleweather.js');
const M = await import('../src/world/snowvillemark.js');
const R = await import('../src/world/snowvillebeauty8.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const { SHARED } = await import('../src/world/snowvillealive.js');
const { createCoherence, eventGains } = await import('../src/world/snowvillecoherence.js');
const { bus } = await import('../src/events.js');

const fakeAudio = () => { const log = { osc: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); } }; return { log, isMuted: () => false, getContext: () => ac, getMaster: () => null }; };
const fakeAudio8 = () => { const log = { osc: 0, dog: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), Q: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); }, createBiquadFilter: n, createBufferSource: n, createBuffer: () => ({ getChannelData: () => new Float32Array(64) }), sampleRate: 100 }; return { log, ['ba' + 'rk']() { log.dog++; }, isMuted: () => false, getContext: () => ac, getMaster: () => null }; };
const cam = () => { const c = new THREE.PerspectiveCamera(); c.position.set(0, 3, 14); c.lookAt(0, 1, 5); c.updateMatrixWorld(); return c; };
const NOWS = [new Date(2026, 5, 10, 12, 0), new Date(2026, 5, 10, 22, 0), new Date(2026, 11, 24, 12, 0), new Date(2026, 11, 24, 22, 0), new Date(2026, 11, 24, 8, 0)];
afterEach(() => { vi.useRealTimers(); });

describe('snowville beauty pass 13: weather events', () => {
  it('the cycle starts with the soft snowfall; a snowfall builds slowly, a gust is short; dust only in the morning', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(W.eventKind)).toEqual(['snowfall', 'blizzard', 'gust', 'hush', 'snowfall', 'gust', 'blizzard', 'hush']);
    const r = W.EVENTS.ramps.snowfall; expect(r).toBeGreaterThanOrEqual(80); expect(W.EVENTS.dur.gust).toBeLessThan(40);
    expect(W.envAt(r / 2, W.EVENTS.dur.snowfall, r)).toBeLessThan(0.6); expect(W.envAt(W.EVENTS.dur.snowfall / 2, W.EVENTS.dur.snowfall, r)).toBe(1); expect(W.envAt(W.EVENTS.dur.snowfall, W.EVENTS.dur.snowfall, r)).toBe(0);
    const s = W.weatherAt(13, 'snowfall', 1); expect(s.sn).toBe(1); expect(s.bl).toBe(0); expect(s.glow).toBeGreaterThan(1); expect(s.glow).toBeLessThan(1.5); expect(s.far).toBeGreaterThan(0.6);
    const g = W.weatherAt(13, 'gust', 1); expect(g.bl).toBeGreaterThan(0.5); expect(g.bl).toBeLessThan(1);
    expect(W.diamondAt(8)).toBe(1); expect(W.diamondAt(13)).toBe(0); expect(W.diamondAt(23)).toBe(0); expect(W.diamondAt(3)).toBe(0); expect(W.weatherAt(8).dd).toBe(1); expect(W.weatherAt(8, 'blizzard', 1).dd).toBeLessThan(0.3);
    const n = W.weatherAt(13); expect(n.bg).toBe(1); expect(n.glow).toBe(1); expect(n.sn).toBe(0); expect(n.dd).toBe(0);
  });
  it('a snowfall shows flakes that thin out and clear; a gust blows and ends; the hour is `now`, not the real clock, and the glow ask stays inside the budget', () => {
    for (const now of NOWS) {
      const scene = new THREE.Scene(); const w = W.createWeather({ scene, now }); const c = cam(); const p = { x: 0, y: 0, z: 30 };
      expect(w.trigger('snowfall')).toBe(true);
      const lit = () => { const a = scene.children.find((o) => o.name === 'snowville:weather').geometry.attributes.aS.array; let k = 0; for (let i = 150 * 3 + 32 + 2 + 21 + 6 + 14; i < a.length; i++) if (a[i] > 0) k++; return k; };
      let t = 10; let early = 0; let mid = 0;
      for (; t < 40; t += 0.5) { w.update(0.5, t, p, c); } early = lit();
      for (; t < 150; t += 0.5) { w.update(0.5, t, p, c); } mid = lit();
      expect(mid).toBeGreaterThan(early); expect(w.state.kind).toBe('snowfall'); expect(w.w.glow).toBeLessThan(W.weatherAt(13, 'blizzard', 1).glow);
      for (; t < 400; t += 0.5) w.update(0.5, t, p, c);
      expect(w.state.kind).toBe(null); w.update(0.5, t, p, c); expect(lit() === 0 || !scene.children.find((o) => o.name === 'snowville:weather').visible || w.w.sn === 0).toBe(true);
      expect(w.trigger('gust')).toBe(true); for (let u = 0; u < 12; u += 0.5) { t += 0.5; w.update(0.5, t, p, c); } expect(w.state.kind).toBe('gust'); expect(w.w.bl).toBeGreaterThan(0.3);
      for (let u = 0; u < 40; u += 0.5) { t += 0.5; w.update(0.5, t, p, c); } expect(w.state.kind).toBe(null);
      w.dispose();
    }
  });
  it('reduced motion: no event and the same still look at 12:00, 22:00 and on 24 Dec; the diamond dust is still, never moving', () => {
    for (const now of NOWS) {
      const scene = new THREE.Scene(); const w = W.createWeather({ scene, now, reducedMotion: true }); expect(w.trigger('snowfall')).toBe(false);
      w.update(0.1, 100, { x: 0, y: 0, z: 30 }, cam()); const a = Array.from(scene.children.find((o) => o.name === 'snowville:sparkle').geometry.attributes.color.array);
      w.update(0.1, 900, { x: 0, y: 0, z: 30 }, cam()); expect(Array.from(scene.children.find((o) => o.name === 'snowville:sparkle').geometry.attributes.color.array)).toEqual(a); expect(w.state.kind).toBe(null); w.dispose();
    }
    const sc = new THREE.Scene(); const d = W.createWeather({ scene: sc, now: new Date(2026, 11, 24, 8, 0), reducedMotion: true }); d.update(0.1, 10, { x: 0, y: 0, z: 30 }, cam());
    const s = sc.children.find((o) => o.name === 'snowville:sparkle').geometry.attributes; const lastN = s.aS.count; let any = 0; for (let i = lastN - 34; i < lastN; i++) if (s.aS.array[i] > 0) any++; expect(any).toBeGreaterThan(3); d.dispose();
  });
  it('the moon core is a crescent in the shader and nothing else is that size; the system clock does not matter', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, 22, 0));
    const sc = new THREE.Scene(); const w = W.createWeather({ scene: sc, now: new Date(2026, 11, 24, 22, 0) }); const o = sc.children.find((x) => x.name === 'snowville:sparkle');
    const sh = { vertexShader: 'void main() {\n gl_PointSize = size;\n}', fragmentShader: 'void main() {\n#include <map_particle_fragment>\n}' }; o.material.onBeforeCompile(sh);
    expect(sh.fragmentShader).toContain('mc'); expect(sh.vertexShader).toContain('vM'); w.update(0.1, 5, { x: 0, y: 0, z: 30 }, cam());
    const a = o.geometry.attributes.aS.array; const big = []; for (let i = 0; i < a.length; i++) if (a[i] >= 11 && a[i] <= 15) big.push(i); expect(big).toHaveLength(1); w.dispose();
  });
  it('the coherence rule counts the new events as the one weather event (priority, glow budget)', () => {
    const w = W.createWeather({ scene: new THREE.Scene(), now: new Date(2026, 11, 24, 12, 0) }); w.trigger('snowfall'); w.update(0.1, 200, { x: 0, y: 0, z: 30 }, cam()); expect(w.state.kind).toBe('snowfall');
    const co = createCoherence({ weather: w, rx: { pulse: () => 1 }, vista: { state: { gold: 1 } } }); co.apply(1); expect(co.gains.voice).toBe(1); expect(co.gains.weather).toBeLessThan(1.01);
    expect(eventGains({ voice: true, golden: true, weather: true }).weather).toBe(0.3); w.dispose();
  });
});

describe('snowville beauty pass 13: her voice, her moves, the snow-cat, the soft pools', () => {
  const rxMk = (o = {}) => { const scene = new THREE.Scene(); const audio = fakeAudio8(); const rx = R.createReactions({ scene, audio, rung: 'high', targets: [], ...o }); return { scene, audio, rx }; };
  const cat = { x: 9, y: 0, z: 9 }; const fwd = { x: 0, z: -1 }; const quiet = () => ({ pounceTime: 0, sniffTime: 0, idleTime: 0, wasZooming: false, perched: null });
  const run = (rx, a, b) => { for (let t = a; t < b; t += 1 / 30) rx.step(1 / 30, t, cat, quiet(), fwd); };
  it('a meow slides snow off the nearest roof, tinkles icicles, answers with a hare, and makes the chimneys puff', () => {
    for (const now of NOWS) {
      vi.useFakeTimers(); vi.setSystemTime(now);
      const { rx, audio } = rxMk(); SHARED.hear = -99; run(rx, 10, 10.1); bus.emit('tip:did', { id: 'call' }); const osc0 = audio.log.osc; run(rx, 10.1, 15);
      expect(rx.state.counts.slide).toBe(1); expect(audio.log.osc - osc0).toBeGreaterThan(14); expect(SHARED.hear).toBeGreaterThan(10);
      expect(N.puffAfter(-1)).toBe(0); expect(N.puffAfter(1.5)).toBeGreaterThan(0.9); expect(N.puffAfter(4)).toBe(0); rx.dispose(); vi.useRealTimers();
    }
  });
  it('a landing shakes the nearest boughs (two at most); reduced motion makes sounds only', () => {
    const f = P.scatterFirs().find((q) => !q.rim); const at = { x: f.x + 2, y: P.snowY(f.x + 2, f.z), z: f.z };
    const { rx } = rxMk(); rx.step(1 / 30, 10, at, quiet(), fwd); bus.emit('pounce:land'); rx.step(1 / 30, 10.05, at, quiet(), fwd); expect(rx.state.counts.boughs).toBe(1); expect(rx.ps.filter((p) => p.t0 >= 0).length).toBeGreaterThan(14); rx.dispose();
    const r2 = rxMk({ motion: false }); r2.rx.step(1 / 30, 10, at, quiet(), fwd); bus.emit('pounce:land'); r2.rx.step(1 / 30, 10.05, at, quiet(), fwd); expect(r2.rx.ps.filter((p) => p.t0 >= 0)).toHaveLength(0); bus.emit('tip:did', { id: 'call' }); r2.rx.step(1 / 30, 12, at, quiet(), fwd); expect(r2.rx.state.counts.slide).toBe(0); r2.rx.dispose();
  });
  const mk = (o = {}) => { const scene = new THREE.Scene(); const audio = fakeAudio(); const m = M.createMarks({ scene, audio, rung: 'high', ...o }); return { scene, m }; };
  const q = () => ({ sniffTime: 0, wasZooming: false, perched: null });
  const go = (m, x0, z0, x1, z1, v, t0) => { const L = Math.hypot(x1 - x0, z1 - z0); let t = t0; for (let s = 0; s < L; s += v / 30) { const u = s / L; t += 1 / 30; const x = x0 + (x1 - x0) * u; const z = z0 + (z1 - z0) * u; m.step(1 / 30, t, { x, y: P.snowY(x, z), z }, q(), fwd0, { x: 0, y: 3, z: 30 }); } return t; };
  const fwd0 = { x: 0, z: -1 };
  it('the snow-cat gains a detail group on each visit, once per approach, and stops at four; it stands from the start', () => {
    const { m } = mk(); const S = M.MARK.snowcat; let t = go(m, 0, 30, 0, 29, 1, 1); const shown = () => m.cborn.filter((b) => b !== -1).length; expect(shown()).toBe(M.SNOWCAT.filter((r) => r[0] === 0).length);
    for (let v = 1; v <= 6; v++) { t = go(m, 0, 0, S.x, S.z + 2, 8, t); t = go(m, S.x, S.z + 2, S.x, S.z + 2.1, 0.5, t); expect(m.state.catVisits).toBe(Math.min(v, 4)); t = go(m, S.x, S.z + 2, 0, 0, 8, t); }
    expect(shown()).toBe(M.SNOWCAT.length); expect([...new Set(M.SNOWCAT.map((r) => r[0]))].sort()).toEqual([0, 1, 2, 3, 4]); expect(M.SNOWCAT.length).toBeLessThan(30); expect(P.snowY(S.x, S.z)).toBeLessThan(0.5); expect(Math.hypot(S.x - P.POND.x, S.z - P.POND.z)).toBeGreaterThan(P.POND.r);
  });
  it('running leaves a bounded deeper furrow, deeper in fresh snow; none on foot, none in reduced motion', () => {
    const { m } = mk({ weather: { state: { kind: 'snowfall' }, w: { sn: 1, bl: 0 } } }); go(m, -10, 20, 10, 20, 8, 1); expect(m.state.counts.furrow).toBeGreaterThan(5); const deep = m.prints.filter((p) => p.on && p.deep);
    expect(deep.length).toBeGreaterThan(5); expect(deep[0].deep).toBeGreaterThan(1.5); expect(m.prints.length).toBe(64); expect(m.points.geometry.attributes.aS.count).toBe(m.count);
    const w = mk(); go(w.m, -10, 20, 10, 20, 2, 1); expect(w.m.state.counts.furrow).toBe(0);
    const r = mk({ motion: false }); go(r.m, -10, 20, 10, 20, 8, 1); expect(r.m.state.counts.furrow).toBe(0);
  });
  it('the warm pools use the pool cell (a 5th and 6th atlas cell) and stay under the bright caps', () => {
    const { m } = mk(); expect(m.points.geometry.attributes.aK.array[m.count - 1]).toBe(4);
    const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: fakeAudio(), weather: { state: { hour: 22 }, night: 1 } }); n.step(1 / 30, 10, { x: 0, z: 20 });
    expect(n.points.geometry.attributes.aK.array.includes(5)).toBe(true); const al = n.points.geometry.attributes.color.array; let mx = 0; for (let i = 0; i < n.count; i++) if (n.points.geometry.attributes.aK.array[i] === 5) mx = Math.max(mx, al[i * 4 + 3]); expect(mx).toBeLessThan(0.3); n.dispose();
  });
});
