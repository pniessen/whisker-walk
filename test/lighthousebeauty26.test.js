// Lighthouse Point, beauty pass 26: geese in a V, a gull stealing a chip from the bench, flying fish. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null) and season; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { geeseWalk, gullWalk, fishWalk, flockAt, gooseSlot, gullAt, fishAt, geeseHour, gullHour, fishHour, D26 } from '../src/world/lighthousedetail26.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const WILD = { storm: 0.9, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, ...kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && kd.includes(q)).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 40, step = 0.5) => { const m = make({ clock: null, ...o }); const mx = { geese: 0, gull: 0, chip: 0, fish: 0, glow: 0 }; for (let t = 0; t < secs; t += step) { m.s.update(step, t); mx.geese = Math.max(mx.geese, count(m.s, KIND.goose, KIND.gooseD)); mx.gull = Math.max(mx.gull, count(m.s, KIND.gull)); mx.chip = Math.max(mx.chip, count(m.s, KIND.chip)); mx.fish = Math.max(mx.fish, count(m.s, KIND.fish)); mx.glow = Math.max(mx.glow, live(m.s, 'glow')); } return { m, ...mx }; };
const off = { clock: 'off' }; // (no rare thing asked for: the walk's own seed is null, so none is chosen)

describe('the pure rules', () => {
  it('the rare walks, the rounds and the hours', () => {
    const n = { g: 0, u: 0, f: 0 }; for (let i = 0; i < 600; i++) { if (geeseWalk(i)) n.g++; if (gullWalk(i)) n.u++; if (fishWalk(i)) n.f++; }
    expect(n.g).toBeGreaterThan(100); expect(n.g).toBeLessThan(200); expect(n.u).toBeGreaterThan(100); expect(n.u).toBeLessThan(200); expect(n.f).toBeGreaterThan(80); expect(n.f).toBeLessThan(160); expect(fishWalk(null)).toBe(false);
    expect(flockAt(0).e).toBe(0); expect(flockAt(45).e).toBe(1); expect(flockAt(D26.flockRound + 45).x).toBe(flockAt(45).x); expect(flockAt(60).x).toBeGreaterThan(flockAt(30).x);
    expect(gooseSlot(0).dx + 0).toBe(0); expect(gooseSlot(0).dz + 0).toBe(0); expect(gooseSlot(1).dz).toBe(-gooseSlot(2).dz); expect(gooseSlot(3).dx).toBeLessThan(gooseSlot(1).dx);
    expect(gullAt(0).mode).toBe(1); expect(gullAt(10).mode).toBe(2); expect(gullAt(10).chip).toBe(1); expect(gullAt(16).mode).toBe(3); expect(gullAt(16).chip).toBe(2); expect(gullAt(30).mode).toBe(0); expect(gullAt(30).chip).toBe(0); expect(gullAt(3).x).toBeGreaterThan(gullAt(6).x);
    expect(fishAt(0, 0).u).toBe(0); expect(fishAt(1.1, 0).y).toBeGreaterThan(1.5); expect(fishAt(1.1, 0).y).toBeGreaterThan(fishAt(0.2, 0).y); expect(fishAt(10, 0).u).toBe(-1); expect(fishAt(0.1, 2).u).toBe(-1);
    for (let t = 0; t < 120; t += 0.5) for (const e of [flockAt(t).e, gullAt(t).e]) { expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThanOrEqual(1); }
    expect(geeseHour(3)).toBe(0); expect(geeseHour(12)).toBeGreaterThan(0.9); expect(gullHour(23)).toBe(0); expect(gullHour(12)).toBeGreaterThan(0.9); expect(fishHour(8)).toBe(0); expect(fishHour(13)).toBeGreaterThan(0.9);
    expect(new Set([KIND.goose, KIND.gooseD, KIND.chip, KIND.fish, KIND.dog, KIND.trawler]).size).toBe(6);
  });
});

describe('the geese', () => {
  it('five in a V in spring and autumn by day, crossing the sky; not in summer, at night, in a storm or in lite', () => {
    expect(run({ hour: 12, geese: 'now', season: 'spring' }, 80).geese).toBe(D26.flock);
    expect(run({ hour: 12, geese: 'now', season: 'autumn' }, 80).geese).toBe(D26.flock);
    expect(run({ hour: 12, season: 'summer', ...off }, 80).geese).toBe(0);
    expect(run({ hour: 3, geese: 'now', season: 'spring' }, 80).geese).toBe(0); expect(run({ hour: 12, geese: 'now', season: 'spring', wx: WILD }, 80).geese).toBe(0); expect(run({ hour: 12, geese: 'now', season: 'spring', lite: true }, 80).geese).toBe(0);
  });
});

describe('the gull', () => {
  it('lands by the chip, takes it and flies off; not at night, in a storm or in lite', () => {
    const r = run({ hour: 12, gullchip: 'now' }, 40); expect(r.gull).toBe(1); expect(r.chip).toBe(1);
    const at = (t) => { const m = make({ hour: 12, clock: null, gullchip: 'now' }); m.s.update(0.03, t); return m.s; };
    expect(count(at(4), KIND.chip)).toBe(1); expect(count(at(4), KIND.gull)).toBe(1); // (the walk's clock is the gull's round + 3 s)
    expect(count(at(14), KIND.tern)).toBe(1); expect(count(at(14), KIND.chip)).toBe(1); // (flying off, the chip in its beak)
    expect(count(at(26), KIND.chip, KIND.gull)).toBe(0);
    expect(run({ hour: 23, gullchip: 'now' }, 40).gull).toBe(0); expect(run({ hour: 12, gullchip: 'now', wx: WILD }, 40).gull).toBe(0); expect(run({ hour: 12, gullchip: 'now', lite: true }, 40).gull).toBe(0); expect(run({ hour: 12, ...off }, 40).gull).toBe(0);
  });
});

describe('the flying fish', () => {
  it('three leap across the bay on a summer midday ; not in autumn, early, in a storm or in lite', () => {
    const r = run({ hour: 13, fish: 'now', season: 'summer' }, 14, 0.25); expect(r.fish).toBe(D26.fish);
    expect(run({ hour: 13, season: 'autumn', ...off }, 14, 0.25).fish).toBe(0);
    expect(run({ hour: 8, fish: 'now', season: 'summer' }, 14, 0.25).fish).toBe(0); expect(run({ hour: 13, fish: 'now', season: 'summer', wx: WILD }, 14, 0.25).fish).toBe(0); expect(run({ hour: 13, fish: 'now', season: 'summer', lite: true }, 14, 0.25).fish).toBe(0);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 13, 18, 23]) { const o = { hour, geese: 'now', gullchip: 'now', fish: 'now', season: 'summer', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make(o); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 13, 18, 23]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, geese: 'now', gullchip: 'now', fish: 'now', boat: 'now', plankton: 'now', dog: 'now', tern: 'now', sailor: 'now', buoy: 'now', season: 'summer', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 120; t += 1) { m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); } }
    const { scene, s } = make({ hour: 13, clock: null, geese: 'now', gullchip: 'now', fish: 'now', season: 'spring' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
