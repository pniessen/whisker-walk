// Lighthouse Point, beauty pass 25: a boat home at dusk, plankton in the night surf, a stray dog, the tern splash as a ring. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { boatWalk, planktonWalk, dogWalk, boatAt, dogAt, sparkAt, boatHour, dogHour, D25 } from '../src/world/lighthousedetail25.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const WILD = { storm: 0.9, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 40, step = 0.5) => { const m = make({ clock: null, ...o }); const mx = { boat: 0, dog: 0, print: 0, glow: 0 }; for (let t = 0; t < secs; t += step) { m.s.update(step, t); mx.boat = Math.max(mx.boat, count(m.s, KIND.trawler)); mx.dog = Math.max(mx.dog, count(m.s, KIND.dog)); mx.print = Math.max(mx.print, count(m.s, KIND.print)); mx.glow = Math.max(mx.glow, live(m.s, 'glow')); } return { m, ...mx }; };

describe('the pure rules', () => {
  it('the rare walks, the rounds and the hours', () => {
    const n = { b: 0, p: 0, d: 0 }; for (let i = 0; i < 600; i++) { if (boatWalk(i)) n.b++; if (planktonWalk(i)) n.p++; if (dogWalk(i)) n.d++; }
    expect(n.b).toBeGreaterThan(150); expect(n.b).toBeLessThan(250); expect(n.p).toBeGreaterThan(150); expect(n.p).toBeLessThan(250); expect(n.d).toBeGreaterThan(80); expect(n.d).toBeLessThan(160); expect(dogWalk(null)).toBe(false);
    expect(boatAt(0).e).toBe(0); expect(boatAt(40).x).toBe(D25.boatMoor); expect(boatAt(60).e).toBe(1); expect(boatAt(D25.boatRound + 60).x).toBe(boatAt(60).x); expect(boatAt(100).x).toBeGreaterThan(D25.boatMoor);
    expect(dogAt(0).e).toBe(0); expect(dogAt(14).sniff).toBe(1); expect(dogAt(5).z).toBeGreaterThan(dogAt(25).z); expect(dogAt(31).e).toBe(0);
    for (let t = 0; t < 120; t += 0.5) { for (const e of [boatAt(t).e, dogAt(t).e, sparkAt(t, 2)]) { expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThanOrEqual(1); } }
    expect(boatHour(12)).toBe(0); expect(boatHour(19)).toBeGreaterThan(0.9); expect(dogHour(7)).toBeGreaterThan(0.9); expect(dogHour(12)).toBe(0); expect(dogHour(18)).toBeGreaterThan(0.9);
    expect(new Set([KIND.trawler, KIND.dog, KIND.print, KIND.buoy]).size).toBe(4);
  });
});

describe('the boat', () => {
  it('home at dusk with its lantern; not by day, in a storm or in lite', () => {
    const r = run({ hour: 19, boat: 'now' }, 100); expect(r.boat).toBe(1); expect(r.glow).toBeGreaterThan(run({ hour: 19, boat: null, clock: 'off' }, 100).glow);
    expect(run({ hour: 12, boat: 'now' }, 60).boat).toBe(0); expect(run({ hour: 19, boat: 'now', wx: WILD }, 60).boat).toBe(0); expect(run({ hour: 19, boat: 'now', lite: true }, 60).boat).toBe(0); expect(run({ hour: 19, boat: null, clock: 'off' }, 60).boat).toBe(0);
  });
});

describe('the plankton', () => {
  it('sparks in the surf on a calm night only', () => {
    const base = run({ hour: 23, plankton: null, clock: 'off' }, 30).glow; expect(run({ hour: 23, plankton: 'now' }, 30).glow).toBeGreaterThan(base);
    expect(run({ hour: 12, plankton: 'now' }, 30).glow).toBe(run({ hour: 12, plankton: null, clock: 'off' }, 30).glow); expect(run({ hour: 23, plankton: 'now', wx: WILD }, 30).glow).toBe(run({ hour: 23, plankton: null, clock: 'off', wx: WILD }, 30).glow); expect(run({ hour: 23, plankton: 'now', lite: true }, 30).glow).toBe(run({ hour: 23, plankton: null, clock: 'off', lite: true }, 30).glow);
  });
});

describe('the dog', () => {
  it('trots the strand at dawn and dusk and leaves prints; not at noon, in a storm or in lite', () => {
    const r = run({ hour: 7, dog: 'now' }, 40); expect(r.dog).toBe(1); expect(r.print).toBeGreaterThanOrEqual(3);
    expect(run({ hour: 18, dog: 'now' }, 40).dog).toBe(1); expect(run({ hour: 12, dog: 'now' }, 40).dog).toBe(0); expect(run({ hour: 7, dog: 'now', wx: WILD }, 40).dog).toBe(0); expect(run({ hour: 7, dog: 'now', lite: true }, 40).dog).toBe(0);
  });
});

describe('the tern splash ring', () => {
  it('six separate drops that spread and are gone by the end of the splash', () => {
    const dots = (t) => { const m = make({ hour: 12, clock: null, tern: 'now' }); const b = make({ hour: 12, clock: null, tern: null }); m.s.update(0.03, t); b.s.update(0.03, t); return count(m.s, KIND.dot) - count(b.s, KIND.dot); };
    let best = 0; for (let t = 0; t < 16; t += 0.25) best = Math.max(best, dots(t)); expect(best).toBe(D25.ring); expect(dots(1)).toBe(0);
    const spread = (t) => { const m = make({ hour: 12, clock: null, tern: 'now' }); m.s.update(0.03, t); const k = m.s.solid.geometry.attributes.aKind.array; const p = m.s.solid.geometry.attributes.position.array; const z = m.s.solid.geometry.attributes.aSize.array; const xs = []; for (let i = 0; i < k.length; i++) if (k[i] === KIND.dot && z[i] > 0) xs.push(p[i * 3]); return xs.length ? Math.max(...xs) - Math.min(...xs) : 0; };
    expect(spread(5.8)).toBeGreaterThan(spread(5.3)); // (the walk's clock is the tern's round + 4 s)
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 18, 19.5, 23]) { const ref = make({ hour, boat: 'now', plankton: 'now', dog: 'now', tern: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, boat: 'now', plankton: 'now', dog: 'now', tern: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 18, 19.5, 23]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', duel: 'now', post: 'now', aurora: 'now', puffin: 'now', pup: 'now', surf: 'now', mist: 'now', prints: 'now', swallows: 'now', heat: 'now', sailor: 'now', tern: 'now', buoy: 'now', boat: 'now', plankton: 'now', dog: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 120; t += 1) { m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); } }
    const { scene, s } = make({ hour: 19, clock: null, boat: 'now', plankton: 'now', dog: 'now', tern: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
