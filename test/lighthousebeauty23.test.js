// Lighthouse Point, beauty pass 23: a cat's prints in the wet sand, swallows over the lawn, far heat lightning. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { printHour, swallowHour, heatHour, printWalk, swallowWalk, heatWalk, flashAt, printAt, D23 } from '../src/world/lighthousedetail23.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 40, step = 0.5) => { const m = make({ clock: null, ...o }); const mx = { print: 0, swallow: 0, cloud: 0, glow: 0 }; for (let t = 0; t < secs; t += step) { m.s.update(step, t); mx.print = Math.max(mx.print, count(m.s, KIND.print)); mx.swallow = Math.max(mx.swallow, count(m.s, KIND.swallow)); mx.cloud = Math.max(mx.cloud, count(m.s, KIND.cloud)); mx.glow = Math.max(mx.glow, live(m.s, 'glow')); } return { m, ...mx }; };
const WILD = { storm: 0.9, fog: 0, stars: 0 };
const FOG = { storm: 0, fog: 0.9, stars: 0 };

describe('the pure rules', () => {
  it('the hours, the flash, the prints and the rare walks', () => {
    expect(printHour(12)).toBe(1); expect(printHour(23)).toBe(0); expect(swallowHour(12)).toBe(1); expect(swallowHour(3)).toBe(0); expect(heatHour(23)).toBe(1); expect(heatHour(1)).toBe(1); expect(heatHour(12)).toBe(0); expect(heatHour(18)).toBe(0);
    expect(flashAt(0)).toBe(0); expect(flashAt(1.5 + 0.075)).toBeGreaterThan(0.9); expect(flashAt(10)).toBe(0); expect(flashAt(D23.round + 1.575)).toBeCloseTo(flashAt(1.575), 6);
    for (let t = 0; t < 64; t += 0.1) { expect(flashAt(t)).toBeGreaterThanOrEqual(0); expect(flashAt(t)).toBeLessThanOrEqual(1); }
    const a = printAt(0); const b = printAt(1); expect(b.z).toBeGreaterThan(a.z); expect(b.x).not.toBe(a.x);
    const n = { p: 0, s: 0, h: 0 }; for (let i = 0; i < 600; i++) { if (printWalk(i)) n.p++; if (swallowWalk(i)) n.s++; if (heatWalk(i)) n.h++; }
    expect(n.p).toBeGreaterThan(160); expect(n.p).toBeLessThan(240); expect(n.s).toBeGreaterThan(110); expect(n.s).toBeLessThan(200); expect(n.h).toBeGreaterThan(110); expect(n.h).toBeLessThan(200); expect(printWalk(null)).toBe(false);
    expect(new Set([KIND.cloud, KIND.print, KIND.swallow, KIND.puffin, KIND.surfer]).size).toBe(5);
  });
});

describe('the prints', () => {
  it('a trail on the strand at low tide by day; not at high tide, at night, in a storm or in lite', () => {
    expect(run({ hour: 12, prints: 'now' }, 10).print).toBe(D23.prints);
    expect(run({ hour: 12, prints: 'now', tide: 1 }, 5).print).toBe(0); expect(run({ hour: 23, prints: 'now' }, 5).print).toBe(0); expect(run({ hour: 12, prints: 'now', wx: WILD }, 5).print).toBe(0); expect(run({ hour: 12, prints: 'now', lite: true }, 5).print).toBe(0); expect(run({ hour: 12, prints: null, clock: 'off' }, 5).print).toBe(0);
  });
});

describe('the swallows', () => {
  it('two over the lawn by day in spring and summer; not at night, in a storm, in fog, in winter or in lite', () => {
    expect(run({ hour: 12, swallows: 'now' }, 10).swallow).toBe(2);
    expect(run({ hour: 23, swallows: 'now' }, 5).swallow).toBe(0); expect(run({ hour: 12, swallows: 'now', wx: WILD }, 5).swallow).toBe(0); expect(run({ hour: 12, swallows: 'now', wx: FOG }, 5).swallow).toBe(0); expect(run({ hour: 12, swallows: 'now', lite: true }, 5).swallow).toBe(0); expect(run({ hour: 12, swallows: null, clock: 'off', season: 'winter' }, 5).swallow).toBe(0);
  });
});

describe('the heat lightning', () => {
  it('a far cloud and its flashes on a calm night; not by day, in a storm, in fog or in lite; held and steady when reduced', () => {
    const r = run({ hour: 23, heat: 'now' }, 40); expect(r.cloud).toBe(1); expect(r.glow).toBeGreaterThanOrEqual(2);
    const dark = make({ hour: 23, clock: null, heat: 'now' }); dark.s.update(0.5, 10); expect(dark.s.state.heat).toBe(0); const lit = make({ hour: 23, clock: null, heat: 'now' }); lit.s.update(0.5, 1.6); expect(lit.s.state.heat).toBeGreaterThan(0.5);
    expect(run({ hour: 12, heat: 'now' }, 20).cloud).toBe(0); expect(run({ hour: 23, heat: 'now', wx: WILD }, 20).cloud).toBe(0); expect(run({ hour: 23, heat: 'now', wx: FOG }, 20).cloud).toBe(0); expect(run({ hour: 23, heat: 'now', lite: true }, 20).cloud).toBe(0); expect(run({ hour: 23, heat: null, clock: 'off', season: 'winter' }, 20).cloud).toBe(0);
    const q = make({ hour: 23, heat: 'now', reducedMotion: true }); q.s.update(0.03, 1); const p = snap(q.s); q.s.update(0.03, 91); expect(snap(q.s)).toBe(p);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 17.9, 23]) { const ref = make({ hour, prints: 'now', swallows: 'now', heat: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, prints: 'now', swallows: 'now', heat: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 23]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', duel: 'now', post: 'now', aurora: 'now', puffin: 'now', pup: 'now', surf: 'now', mist: 'now', prints: 'now', swallows: 'now', heat: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 60; t += 1) m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    const { scene, s } = make({ hour: 12, clock: null, prints: 'now', swallows: 'now', heat: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
