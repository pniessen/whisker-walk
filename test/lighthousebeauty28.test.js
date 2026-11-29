// Lighthouse Point, beauty pass 28: a ring of starfish, a paper boat, a dew web. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { ringWalk, boatWalk, webWalk, boatHour, webHour, ringAt, boatAt, beadAt, sparkAt, D28 } from '../src/world/lighthousedetail28.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, ...kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && kd.includes(q)).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const at = (o, t = 1) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const off = { clock: 'off' };
// (starfish, sails and glow beads also belong to the pools, the ferry's cabin and the night: each case counts the difference from the same walk without the rare thing)
const dK = (a, b, kind, t = 1) => count(at(a, t), kind) - count(at(b, t), kind);
const dG = (a, b, t = 1) => live(at(a, t), 'glow') - live(at(b, t), 'glow');

describe('the pure rules', () => {
  it('the walks, the hours, the ring, the boat and the beads', () => {
    const n = { r: 0, b: 0, w: 0 }; for (let i = 0; i < 600; i++) { if (ringWalk(i)) n.r++; if (boatWalk(i)) n.b++; if (webWalk(i)) n.w++; }
    expect(n.r).toBeGreaterThan(80); expect(n.r).toBeLessThan(170); expect(n.b).toBeGreaterThan(80); expect(n.b).toBeLessThan(170); expect(n.w).toBeGreaterThan(150); expect(n.w).toBeLessThan(260); expect(ringWalk(null)).toBe(false); expect(boatWalk(undefined)).toBe(false); expect(webWalk(null)).toBe(false);
    expect(boatHour(3)).toBe(0); expect(boatHour(12)).toBeGreaterThan(0.9); expect(webHour(12)).toBe(0); expect(webHour(7)).toBeGreaterThan(0.9); expect(webHour(23)).toBe(0);
    expect(ringAt(0, 1).a - ringAt(0, 0).a).toBeCloseTo((2 * Math.PI) / D28.stars, 6); expect(ringAt(0, 0).d).toBeGreaterThan(0.2); expect(ringAt(0, 0).d).toBeLessThan(0.7);
    expect(boatAt(0).k).toBe(0); expect(boatAt(34).k).toBe(1); expect(boatAt(40).e).toBe(0); expect(boatAt(D28.boatRound + 10).k).toBe(boatAt(10).k);
    expect(beadAt(2 * D28.spokes)).toEqual({ x: 0, y: 0 }); expect(Math.hypot(beadAt(1).x, beadAt(1).y)).toBeGreaterThan(Math.hypot(beadAt(0).x, beadAt(0).y));
    for (let t = 0; t < 100; t += 0.5) for (const e of [boatAt(t).e, boatAt(t).k, sparkAt(t, 5)]) { expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThanOrEqual(1); }
  });
});

describe('the starfish ring', () => {
  it('five starfish gather at a low tide; not at high tide or in lite', () => {
    const b = { hour: 12 }; expect(dK({ ...b, cluster: 'now' }, { ...b, ...off }, KIND.star)).toBe(D28.stars);
    expect(dK({ ...b, tide: 1, cluster: 'now' }, { ...b, tide: 1, ...off }, KIND.star)).toBe(0); expect(dK({ ...b, lite: true, cluster: 'now' }, { ...b, lite: true, ...off }, KIND.star)).toBe(0);
  });
});

describe('the paper boat', () => {
  it('sails across a pool with a wake by day at low tide; not at night, in a storm, at high tide or in lite', () => {
    const b = { hour: 12 }; expect(dK({ ...b, paper: 'now' }, { ...b, ...off }, KIND.sail, 10)).toBe(1); expect(dK({ ...b, paper: 'now' }, { ...b, ...off }, KIND.dot, 10)).toBe(D28.wake);
    expect(dK({ ...b, paper: 'now' }, { ...b, ...off }, KIND.sail, 37)).toBe(0);
    expect(dK({ hour: 23, paper: 'now' }, { hour: 23, ...off }, KIND.sail, 10)).toBe(0); const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(dK({ ...b, ...w, paper: 'now' }, { ...b, ...w, ...off }, KIND.sail, 10)).toBe(0);
    expect(dK({ ...b, tide: 1, paper: 'now' }, { ...b, tide: 1, ...off }, KIND.sail, 10)).toBe(0); expect(dK({ ...b, lite: true, paper: 'now' }, { ...b, lite: true, ...off }, KIND.sail, 10)).toBe(0);
  });
});

describe('the dew web', () => {
  it('seventeen beads at dawn; not at noon, at night or in rain', () => {
    expect(dG({ hour: 7, web: 'now' }, { hour: 7, ...off })).toBe(2 * D28.spokes + 1 + 8); expect(dG({ hour: 12, web: 'now' }, { hour: 12, ...off })).toBe(0); expect(dG({ hour: 23, web: 'now' }, { hour: 23, ...off })).toBe(0);
    const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(dG({ hour: 7, ...w, web: 'now' }, { hour: 7, ...w, ...off })).toBe(0); expect(dG({ hour: 7, lite: true, web: 'now' }, { hour: 7, lite: true, ...off })).toBe(0);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 13, 18, 22]) { const o = { hour, cluster: 'now', paper: 'now', web: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make(o); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 18, 22]) for (const storm of [0, 0.5, 0.9]) { const m = make({ hour, lite, tide: 0, cluster: 'now', paper: 'now', web: 'now', trail: 'now', climber: 'now', geese: 'now', season: 'summer', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 120; t += 1) { m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); } }
    const { scene, s } = make({ hour: 7, clock: null, cluster: 'now', paper: 'now', web: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
