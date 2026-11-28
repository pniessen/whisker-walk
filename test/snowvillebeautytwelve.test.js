// Snowville beauty pass 12: night life and the town's warmth. One pooled Points, no mesh, no caster, bounded pools.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const S = await import('../src/world/snowvillesound.js');
const { SHARED } = await import('../src/world/snowvillealive.js');
const { createCoherence } = await import('../src/world/snowvillecoherence.js');
const { setBareGate } = await import('../src/render/baregate.js');

const fakeAudio = (muted = false) => { const log = { osc: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); } }; return { log, isMuted: () => muted, getContext: () => ac, getMaster: () => null }; };
const wx = (hour, night) => ({ state: { hour }, night: night ?? N.eveningAt(hour) });
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const audio = fakeAudio(); const weather = wx(hour, o.night); const n = N.createNight({ scene, audio, weather, ...o }); return { scene, audio, weather, n }; };
const cat = { x: 0, y: P.snowY(0, 20), z: 20 };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 30) n.step(1 / 30, t, cat); };
const shown = (n, a = 0, b = n.count) => { const s = n.points.geometry.attributes.aS.array; let c = 0; for (let i = a; i < b; i++) if (s[i] > 0) c++; return c; };
const alphaMax = (n, a, b) => { const c = n.points.geometry.attributes.color.array; let m = 0; for (let i = a; i < b; i++) m = Math.max(m, c[i * 4 + 3]); return m; };

describe('snowville beauty pass 12: night life', () => {
  it('adds one non-casting Points and no mesh; dispose takes it away and the night wind is put back', () => {
    const { scene, n } = mk(22); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.points.userData.noCast).toBe(true); expect(n.points.userData.noMerge).toBe(true);
    run(n, 1, 2); expect(SHARED.night).toBeGreaterThan(0.9); n.dispose(); expect(scene.children).toHaveLength(0); expect(SHARED.night).toBe(0);
  });
  it('the evening and dusk windows follow the hour', () => {
    expect(N.eveningAt(12)).toBe(0); expect(N.eveningAt(21)).toBe(1); expect(N.eveningAt(3)).toBe(1); expect(N.eveningAt(16.5)).toBeGreaterThan(0.1); expect(N.eveningAt(16.5)).toBeLessThan(0.9);
    expect(N.duskAt(12)).toBe(0); expect(N.duskAt(17.5)).toBeGreaterThan(0.95); expect(N.duskAt(21)).toBe(0); expect(N.duskAt(21, true)).toBeGreaterThan(0.95); expect(N.duskAt(22.6, true)).toBe(0);
  });
  it('the lamplighter visits every lamp once, lights each, then goes in; the skaters stay on the pond', () => {
    const tour = N.lampTour(); expect(tour.stops.map((s) => s.lamp).sort()).toEqual(P.LAMPS.map((_, i) => i)); const out = { x: 0, z: 0, a: 0, pose: 2, lamp: -1, hx: 1, hz: 0, lit: [] };
    let prev = 0; for (let u = 0; u <= tour.end + 2; u += 0.5) { N.lighterAt(u, out); const lit = out.lit.reduce((a, b) => a + b, 0); expect(lit).toBeGreaterThanOrEqual(prev - 1e-9); prev = lit; }
    expect(prev).toBeCloseTo(P.LAMPS.length, 5); expect(out.a).toBe(0); N.lighterAt(-3, out); expect(out.a).toBe(0); N.lighterAt(tour.stops[0].t1 + 0.5, out); expect(out.pose).toBe(1); expect(out.lamp).toBe(tour.stops[0].lamp); expect(out.a).toBeGreaterThan(0.9);
    const sk = { x: 0, z: 0, hx: 0, hz: 0 }; for (let t = 0; t < 300; t += 0.7) for (const w of [0, 1]) { N.skaterAt(w, t, sk); expect(Math.hypot(sk.x - P.POND.x, sk.z - P.POND.z)).toBeLessThan(P.POND.r - 2); expect(Math.hypot(sk.hx, sk.hz)).toBeCloseTo(1, 5); }
  });
  it('by day: no figures, no lamplighter, no skaters, only a gentle smoke; at dusk: the lamplighter and the skaters; at night: silhouettes, lamps lit, moon glints', () => {
    const day = mk(13); run(day.n, 1, 40); const o = day.n.points.geometry.attributes.aS.array; expect(alphaMax(day.n, 0, 14)).toBe(0); expect(day.n.state.lighter.a).toBe(0); expect(day.n.state.skate).toBe(0); expect(shown(day.n, 14, 14 + 35)).toBeGreaterThan(20); expect(o.length).toBe(day.n.count);
    const dusk = mk(17.5, { night: 0 }); run(dusk.n, 1, 14); expect(dusk.n.state.lighter.a).toBeGreaterThan(0.9); expect(dusk.n.state.skate).toBeGreaterThan(0.9);
    const lit0 = dusk.n.state.lighter.lit.reduce((a, b) => a + b, 0); run(dusk.n, 14, 50); expect(dusk.n.state.lighter.lit.reduce((a, b) => a + b, 0)).toBeGreaterThan(lit0);
    const night = mk(22.5); run(night.n, 1, 40); expect(night.n.state.silhouettes).toBeGreaterThan(0); expect(night.n.state.lighter.a).toBe(0); expect(night.n.state.skate).toBe(0); expect(night.n.glow).toBeGreaterThan(0.2);
  });
  it('a festival evening is richer than an ordinary one (more windows, lanterns in every colour, skaters carry lanterns)', () => {
    const a = mk(20.5, { rich: false }); const b = mk(20.5, { rich: true }); run(a.n, 1, 120); run(b.n, 1, 120); expect(b.n.state.silhouettes).toBeGreaterThanOrEqual(a.n.state.silhouettes); expect(shown(b.n)).toBeGreaterThan(shown(a.n));
    expect(b.n.state.skate).toBeGreaterThan(0); expect(a.n.state.skate).toBe(0);
  });
  it('reduced motion is still; lite draws fewer', () => {
    const a = mk(22.5, { motion: false }); run(a.n, 1, 3); const p1 = Array.from(a.n.points.geometry.attributes.position.array); const c1 = Array.from(a.n.points.geometry.attributes.color.array); run(a.n, 3, 60); expect(Array.from(a.n.points.geometry.attributes.position.array)).toEqual(p1); expect(Array.from(a.n.points.geometry.attributes.color.array)).toEqual(c1);
    const b = mk(22.5, { rung: 'lite' }); const c = mk(22.5); expect(b.n.count).toBeLessThan(c.n.count);
  });
  it('is bounded: half an hour of walking changes no buffer and every dot stays finite and low enough to be on the ground or in the village sky', () => {
    const { n } = mk(17.8, { rich: true }); const len = n.points.geometry.attributes.position.array.length; for (let t = 1; t < 1800; t += 0.25) n.step(0.25, t, { x: Math.sin(t) * 10, y: 0, z: 10 + Math.cos(t) * 8 });
    const pos = n.points.geometry.attributes.position.array; expect(pos.length).toBe(len); for (let i = 0; i < pos.length; i++) expect(Number.isFinite(pos[i])).toBe(true);
    for (let i = 0; i < n.count; i++) { expect(pos[i * 3 + 1]).toBeLessThan(12); expect(pos[i * 3 + 1]).toBeGreaterThan(-1); }
    expect(n.state.lighter.lit.length).toBe(P.LAMPS.length);
  });
  it('the bare rung skips its frame', () => {
    const { n } = mk(22); setBareGate(THREE.Points, true); n.step(0.03, 1, cat); expect(n.state.has).toBe(false); setBareGate(THREE.Points, false);
  });
  it('an owl and far bells sound at night, nothing when muted, and a bare audio object is safe', () => {
    const { n, audio } = mk(22.5); run(n, 1, 200); expect(n.state.owls).toBeGreaterThan(1); expect(n.state.fars).toBeGreaterThan(0); expect(audio.log.osc).toBeGreaterThan(5);
    const m = fakeAudio(true); expect(S.owlHoot(m, 1)).toBe(false); expect(S.farSleigh(m, 1)).toBe(false); expect(m.log.osc).toBe(0); expect(S.owlHoot({}, 1)).toBe(false); expect(S.owlHoot(null, 1)).toBe(false); expect(S.owlHoot(fakeAudio(), 1)).toBe(true);
    const day = mk(13); run(day.n, 1, 200); expect(day.n.state.owls).toBe(0); const bare = N.createNight({ scene: new THREE.Scene(), audio: {}, weather: wx(22), rich: false }); run(bare, 1, 100);
  });
  it('the coherence budget counts the night life and eases its sprites only a little', () => {
    const { n } = mk(22.5); run(n, 1, 3); const co = createCoherence({ weather: { state: {}, w: { glow: 1.4 } }, night: n, halos: [] }); co.apply(1); expect(n.glow).toBeLessThanOrEqual(0.5); expect(n.points.material.opacity).toBeGreaterThanOrEqual(0.75);
  });
});
