// Lighthouse Point, beauty pass 22: puffins, a seal pup, a far kite-surfer, a dawn mist. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { surfAt, puffinHour, pupHour, surfHour, mistHour, puffinWalk, pupWalk, surfWalk, mistWalk, D22 } from '../src/world/lighthousedetail22.js';
import { sst, hash } from '../src/world/lighthousemath.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const glowSum = (s) => Array.from(s.glow.geometry.attributes.aSize.array).reduce((q, v) => q + v, 0);
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 60, step = 0.5) => { const m = make({ clock: null, ...o }); const mx = { puffin: 0, pup: 0, surf: 0, mist: 0 }; const base = 0; for (let t = 0; t < secs; t += step) { m.s.update(step, t); mx.puffin = Math.max(mx.puffin, count(m.s, KIND.puffin)); mx.pup = Math.max(mx.pup, count(m.s, KIND.pup)); mx.surf = Math.max(mx.surf, count(m.s, KIND.surfer)); mx.mist = Math.max(mx.mist, live(m.s, 'glow')); } return { m, ...mx, base }; };
const WILD = { storm: 0.9, fog: 0, stars: 0 };
const FOG = { storm: 0, fog: 0.9, stars: 0 };

describe('the pure rules', () => {
  it('the shared helpers, the hours, the surfer crossing and the rare walks', () => {
    expect(sst(-1)).toBe(0); expect(sst(2)).toBe(1); expect(sst(0.5)).toBe(0.5); expect(hash(5)).toBe(hash(5)); expect(hash(5)).toBeLessThan(1);
    expect(puffinHour(12)).toBe(1); expect(puffinHour(23)).toBe(0); expect(pupHour(12)).toBe(1); expect(pupHour(8)).toBe(0); expect(surfHour(12)).toBe(1); expect(surfHour(20)).toBe(0); expect(mistHour(7)).toBe(1); expect(mistHour(13)).toBe(0); expect(mistHour(2)).toBe(0);
    expect(surfAt(0).e).toBe(0); expect(surfAt(0.5).e).toBe(1); expect(surfAt(1).e).toBe(0); expect(surfAt(0).z).toBeCloseTo(D22.surfZ, 5); expect(surfAt(1).z).toBeCloseTo(-D22.surfZ, 5);
    const n = { p: 0, q: 0, s: 0, m: 0 }; for (let i = 0; i < 600; i++) { if (puffinWalk(i)) n.p++; if (pupWalk(i)) n.q++; if (surfWalk(i)) n.s++; if (mistWalk(i)) n.m++; }
    expect(n.p).toBeGreaterThan(160); expect(n.p).toBeLessThan(240); expect(n.q).toBeGreaterThan(100); expect(n.q).toBeLessThan(140); expect(n.s).toBeGreaterThan(70); expect(n.s).toBeLessThan(130); expect(n.m).toBeGreaterThan(160); expect(n.m).toBeLessThan(240); expect(puffinWalk(null)).toBe(false);
    expect(new Set([KIND.puffin, KIND.pup, KIND.surfer, KIND.duel, KIND.postboat]).size).toBe(5);
  });
});

describe('the puffins', () => {
  it('two on the cliff lip by day in spring and summer; not at night, in a storm, in winter on a normal walk or in lite', () => {
    expect(run({ hour: 12, puffin: 'now' }, 10).puffin).toBe(2);
    expect(run({ hour: 23, puffin: 'now' }, 5).puffin).toBe(0); expect(run({ hour: 12, puffin: 'now', wx: WILD }, 5).puffin).toBe(0); expect(run({ hour: 12, puffin: 'now', lite: true }, 5).puffin).toBe(0); expect(run({ hour: 12, puffin: null, clock: 'off', season: 'winter' }, 5).puffin).toBe(0);
  });
});

describe('the seal pup', () => {
  it('lies on the rocks at low tide by day; not at high tide, at night, in a storm or in lite', () => {
    expect(run({ hour: 12, pup: 'now' }, 10).pup).toBe(1);
    expect(run({ hour: 12, pup: 'now', tide: 1 }, 5).pup).toBe(0); expect(run({ hour: 23, pup: 'now' }, 5).pup).toBe(0); expect(run({ hour: 12, pup: 'now', wx: WILD }, 5).pup).toBe(0); expect(run({ hour: 12, pup: 'now', lite: true }, 5).pup).toBe(0); expect(run({ hour: 12, pup: null, clock: 'off' }, 5).pup).toBe(0);
  });
});

describe('the kite-surfer', () => {
  it('crosses the far sea once and is gone; by day in a fair wind only', () => {
    expect(run({ hour: 12, surf: 'now' }, 120, 1).surf).toBe(1);
    const end = make({ hour: 12, clock: null, surf: 'now' }); end.s.update(0.5, 300); expect(count(end.s, KIND.surfer)).toBe(0); expect(end.s.state.surf).toBe(0);
    expect(run({ hour: 23, surf: 'now' }, 100, 1).surf).toBe(0); expect(run({ hour: 12, surf: 'now', wx: WILD }, 100, 1).surf).toBe(0); expect(run({ hour: 12, surf: 'now', wx: FOG }, 100, 1).surf).toBe(0); expect(run({ hour: 12, surf: 'now', lite: true }, 60, 1).surf).toBe(0); expect(run({ hour: 12, surf: null, clock: 'off' }, 60, 1).surf).toBe(0);
  });
});

describe('the dawn mist', () => {
  it('lies low over the bay at dawn; not at noon, in fog, in a storm or in lite; held still when reduced', () => {
    const quiet = run({ hour: 7, mist: null, clock: 'off' }, 30).mist; const n = run({ hour: 7, mist: 'now' }, 60).mist; expect(n).toBe(quiet + 3);
    expect(run({ hour: 13, mist: 'now' }, 40).mist).toBe(run({ hour: 13, mist: null, clock: 'off' }, 40).mist); expect(run({ hour: 7, mist: 'now', wx: FOG }, 40).mist).toBe(run({ hour: 7, mist: null, clock: 'off', wx: FOG }, 40).mist); expect(run({ hour: 7, mist: 'now', wx: WILD }, 40).mist).toBe(run({ hour: 7, mist: null, clock: 'off', wx: WILD }, 40).mist); expect(run({ hour: 7, mist: 'now', lite: true }, 40).mist).toBe(run({ hour: 7, mist: null, clock: 'off', lite: true }, 40).mist);
    const r = make({ hour: 7, mist: 'now', reducedMotion: true }); r.s.update(0.03, 1); const p = snap(r.s); r.s.update(0.03, 90); expect(snap(r.s)).toBe(p);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 17.9, 22]) { const ref = make({ hour, puffin: 'now', pup: 'now', surf: 'now', mist: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, puffin: 'now', pup: 'now', surf: 'now', mist: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', duel: 'now', post: 'now', aurora: 'now', puffin: 'now', pup: 'now', surf: 'now', mist: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 60; t += 1) m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    const { scene, s } = make({ hour: 12, clock: null, surf: 'now', pup: 'now', puffin: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
