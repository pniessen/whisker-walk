// Lighthouse Point, beauty pass 16: butterflies, fireflies, a rare turtle and balloon, and a whale that reads as a whale. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or a named walk time); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { createLighthouseSound } from '../src/world/lighthousesound.js';
import { createCaps } from '../src/world/lighthousecaps.js';
import { turtleWalk, balloonWalk, turtleAt, balloonAt, D16 } from '../src/world/lighthousedetail16.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, ...o }) }; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const kinds = (s) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((_, i) => z[i] > 0); };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const at = (o, t) => { const m = make({ clock: null, ...o }); for (let x = 0; x <= t; x += 0.25) m.s.update(0.25, x); return m; };

describe('the pure rules', () => {
  it('the turtle (1 in 5) and the balloon (1 in 7) are rare, and a missing room seed never has one', () => {
    let a = 0; let b = 0; for (let s = 1; s <= 700; s++) { if (turtleWalk(s)) a++; if (balloonWalk(s)) b++; }
    expect(a).toBeGreaterThan(80); expect(a).toBeLessThan(200); expect(b).toBeGreaterThan(55); expect(b).toBeLessThan(150); expect(turtleWalk(null)).toBe(false); expect(balloonWalk(undefined)).toBe(false);
  });
  it('they fade in and out at the ends of their path', () => {
    expect(turtleAt(0).e).toBe(0); expect(turtleAt(0.5).e).toBe(1); expect(turtleAt(1).e).toBe(0); expect(balloonAt(0).e).toBe(0); expect(balloonAt(0.5).e).toBe(1); expect(balloonAt(1).e).toBe(0);
  });
});

describe('the meadow', () => {
  it('butterflies flutter by day, not at night, in a storm or in winter; fireflies blink at dusk', () => {
    const d = make({ hour: 12 }); d.s.update(0.03, 3); expect(kinds(d.s).filter((k) => k === KIND.butterfly).length).toBe(4);
    const n = make({ hour: 23 }); n.s.update(0.03, 3); expect(kinds(n.s)).not.toContain(KIND.butterfly);
    const w = make({ hour: 12, wx: { storm: 0.9, fog: 0, stars: 0 } }); w.s.update(0.03, 3); expect(kinds(w.s)).not.toContain(KIND.butterfly);
    const c = make({ hour: 12, season: 'winter' }); c.s.update(0.03, 3); expect(kinds(c.s)).not.toContain(KIND.butterfly);
    const l = make({ hour: 12, lite: true }); l.s.update(0.03, 3); expect(kinds(l.s).filter((k) => k === KIND.butterfly).length).toBe(2);
    const e = make({ hour: 20 }); const nn = make({ hour: 14 }); e.s.update(0.03, 5); nn.s.update(0.03, 5); expect(live(e.s, 'glow')).toBeGreaterThan(live(nn.s, 'glow') + 6);
    const e2 = make({ hour: 20, lite: true }); e2.s.update(0.03, 5); expect(live(e2.s, 'glow')).toBeLessThan(live(e.s, 'glow'));
  });
  it('they move when she has motion and stand still under reduced motion', () => {
    const a = make({ hour: 12, clock: null }); a.s.update(0.03, 1); const s1 = snap(a.s); a.s.update(0.03, 4); expect(snap(a.s)).not.toBe(s1);
    const r = make({ hour: 12, clock: null, tide: 0.3, reducedMotion: true }); r.s.update(0.03, 1); const r1 = snap(r.s); r.s.update(0.03, 4); expect(snap(r.s)).toBe(r1);
  });
});

describe('the rare ones', () => {
  it('a turtle crosses the bay by day with one soft breath: not at night, in a storm, lite or still', () => {
    const run = (o, hour = 12) => { const puff = vi.fn(() => true); const m = make({ hour, clock: null, sound: { caps: createCaps(), puff }, ...o }); let seen = 0; for (let t = 0; t < 40; t += 0.25) { m.s.update(0.25, t); if (m.s.state.turtle > 0.5) seen++; } return { puff, seen, m }; };
    const a = run({ turtle: 'now' }); expect(a.puff).toHaveBeenCalledTimes(1); expect(a.seen).toBeGreaterThan(20); expect(a.m.s.state.counts.puff).toBe(1);
    expect(run({}).puff).not.toHaveBeenCalled(); expect(run({ turtle: 'now' }, 23).puff).not.toHaveBeenCalled(); expect(run({ turtle: 'now', lite: true }).puff).not.toHaveBeenCalled();
    expect(run({ turtle: 'now', reducedMotion: true }).puff).not.toHaveBeenCalled(); expect(run({ turtle: 'now', wx: { storm: 0.8, fog: 0, stars: 0 } }).puff).not.toHaveBeenCalled();
    let seed = 1; while (!turtleWalk(seed)) seed++; expect(run({ seed }).puff).toHaveBeenCalledTimes(1);
  });
  it('a balloon drifts across the sky by day, not at night, lite or still', () => {
    const seen = (o, hour = 12) => { const m = make({ hour, clock: null, ...o }); let n = 0; for (let t = 0; t < 100; t += 1) { m.s.update(1, t); if (kinds(m.s).includes(KIND.balloon)) n++; } return n; };
    expect(seen({ balloon: 'now' })).toBeGreaterThan(40); expect(seen({})).toBe(0); expect(seen({ balloon: 'now' }, 23)).toBe(0); expect(seen({ balloon: 'now', lite: true })).toBe(0); expect(seen({ balloon: 'now', reducedMotion: true })).toBe(0);
  });
  it('the sound never plays a tune and the soft breath is silent while muted', () => {
    const tune = vi.fn(); const mk = (muted) => { const gains = []; const ctx = { state: 'running', currentTime: 10, createOscillator: () => ({ type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (g) => g, start() {}, stop() {}, disconnect() {} }), createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime: (v) => gains.push(v), exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) }; return { s: createLighthouseSound({ isMuted: () => muted, getContext: () => ctx, getMaster: () => ({}), playTune: tune }), gains }; };
    const a = mk(false); expect(a.s.puff()).toBe(true); expect(Math.max(...a.gains)).toBeLessThanOrEqual(0.02); expect(mk(true).s.puff()).toBe(false); expect(tune).not.toHaveBeenCalled();
  });
});

describe('the whale reads as a whale', () => {
  it('shows a long back of several slots with a fin, a spout and a tail fluke that lifts as it dives', () => {
    const peak = (hit) => { const m = make({ hour: 12, clock: null, whale: 'now' }); let best = 0; for (let t = 0; t < 10; t += 0.25) { m.s.update(0.25, t); const k = kinds(m.s); best = Math.max(best, hit(k)); } return best; };
    expect(peak((k) => k.filter((x) => x === KIND.whale || x === KIND.whaleFin).length)).toBeGreaterThanOrEqual(3);
    expect(peak((k) => k.filter((x) => x === KIND.whaleFin).length)).toBe(1); expect(peak((k) => k.filter((x) => x === KIND.fluke).length)).toBe(1); expect(peak((k) => k.filter((x) => x === KIND.wisp).length)).toBeGreaterThanOrEqual(3);
    expect(at({ whale: 'now', hour: 12 }, 1.5).s.state.whale).toBeGreaterThan(0);
  });
  it('the back is no longer a seal: the old seal cell is not used by the whale', () => {
    const m = make({ hour: 12, clock: null, whale: 'now' }); for (let t = 0; t < 6; t += 0.25) m.s.update(0.25, t); expect(kinds(m.s)).not.toContain(KIND.seal);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 20, 22]) { const ref = make({ hour, reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung and weather, rare ones forced', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17, 20, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, whale: 'now', turtle: 'now', balloon: 'now', shoot: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 40; t += 0.5) m.s.update(0.5, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    expect(D16.solid).toBeGreaterThan(D16.solidLite);
  });
  it('never grows and frees its points', () => {
    const { scene, s } = make({ hour: 12, clock: null, turtle: 'now', balloon: 'now', whale: 'now' }); const pos = s.solid.geometry.attributes.position.array;
    for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
