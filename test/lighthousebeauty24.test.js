// Lighthouse Point, beauty pass 24: a sailor mending a net, a diving tern, a bell buoy. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { sailorWalk, ternWalk, buoyWalk, ternAt, D24 } from '../src/world/lighthousedetail24.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 40, step = 0.5) => { const m = make({ clock: null, ...o }); const mx = { sailor: 0, tern: 0, buoy: 0, splash: 0, glow: 0 }; for (let t = 0; t < secs; t += step) { m.s.update(step, t); mx.sailor = Math.max(mx.sailor, count(m.s, KIND.sailor)); mx.tern = Math.max(mx.tern, count(m.s, KIND.tern)); mx.buoy = Math.max(mx.buoy, count(m.s, KIND.buoy)); mx.glow = Math.max(mx.glow, live(m.s, 'glow')); } return { m, ...mx }; };
const WILD = { storm: 0.9, fog: 0, stars: 0 };
const FOG = { storm: 0, fog: 0.9, stars: 0 };

describe('the pure rules', () => {
  it('the rare walks and the tern\'s round', () => {
    const n = { s: 0, t: 0, b: 0 }; for (let i = 0; i < 600; i++) { if (sailorWalk(i)) n.s++; if (ternWalk(i)) n.t++; if (buoyWalk(i)) n.b++; }
    expect(n.s).toBeGreaterThan(160); expect(n.s).toBeLessThan(240); expect(n.t).toBeGreaterThan(110); expect(n.t).toBeLessThan(200); expect(n.b).toBeGreaterThan(250); expect(n.b).toBeLessThan(350); expect(sailorWalk(null)).toBe(false);
    expect(ternAt(0).e).toBe(0); expect(ternAt(4.5).y).toBeGreaterThan(3); expect(ternAt(8.4).dive).toBe(0); expect(ternAt(9.2).y).toBeLessThan(1); expect(ternAt(10).splash).toBeGreaterThan(0.3); expect(ternAt(15).e).toBe(0); expect(ternAt(D24.round + 4.5).y).toBeCloseTo(ternAt(4.5).y, 6);
    for (let t = 0; t < 40; t += 0.1) { const a = ternAt(t); expect(a.e).toBeGreaterThanOrEqual(0); expect(a.e).toBeLessThanOrEqual(1); expect(a.splash).toBeGreaterThanOrEqual(0); expect(a.splash).toBeLessThanOrEqual(1); }
    expect(new Set([KIND.sailor, KIND.tern, KIND.buoy, KIND.cloud, KIND.swallow]).size).toBe(5);
  });
});

describe('the sailor', () => {
  it('on the bench by day; not at night, in a storm or in lite', () => {
    expect(run({ hour: 12, sailor: 'now' }, 10).sailor).toBe(1);
    expect(run({ hour: 23, sailor: 'now' }, 5).sailor).toBe(0); expect(run({ hour: 12, sailor: 'now', wx: WILD }, 5).sailor).toBe(0); expect(run({ hour: 12, sailor: 'now', lite: true }, 5).sailor).toBe(0); expect(run({ hour: 12, sailor: null, clock: 'off' }, 5).sailor).toBe(0);
  });
});

describe('the tern', () => {
  it('in the bay by day, and goes under in its plunge; not at night, in a storm, in fog, in winter (unforced) or in lite', () => {
    const r = run({ hour: 12, tern: 'now' }, 40, 0.25); expect(r.tern).toBe(1);
    const seen = []; const m = make({ hour: 12, clock: null, tern: 'now' }); const b = make({ hour: 12, clock: null, tern: null }); for (let t = 0; t < 16; t += 0.25) { m.s.update(0.25, t); b.s.update(0.25, t); seen.push(count(m.s, KIND.tern) + 10 * (count(m.s, KIND.dot) - count(b.s, KIND.dot))); } expect(seen.some((v) => v >= 10)).toBe(true); expect(seen.some((v) => v === 1)).toBe(true); expect(seen.some((v) => v === 0)).toBe(true);
    expect(run({ hour: 23, tern: 'now' }, 20).tern).toBe(0); expect(run({ hour: 12, tern: 'now', wx: WILD }, 20).tern).toBe(0); expect(run({ hour: 12, tern: 'now', wx: FOG }, 20).tern).toBe(0); expect(run({ hour: 12, tern: 'now', lite: true }, 20).tern).toBe(0); expect(run({ hour: 12, tern: null, clock: 'off', season: 'winter' }, 20).tern).toBe(0);
  });
});

describe('the buoy', () => {
  it('rides in the bay at any hour and in a storm, lamp from dusk; not in lite', () => {
    expect(run({ hour: 12, buoy: 'now' }, 10).buoy).toBe(1); expect(run({ hour: 23, buoy: 'now' }, 10).buoy).toBe(1); expect(run({ hour: 12, buoy: 'now', wx: WILD }, 10).buoy).toBe(1); expect(run({ hour: 12, buoy: 'now', lite: true }, 10).buoy).toBe(0);
    expect(run({ hour: 12, buoy: 'now' }, 10).glow).toBe(run({ hour: 12, buoy: null, clock: 'off' }, 10).glow); expect(run({ hour: 23, buoy: 'now' }, 10).glow).toBeGreaterThan(run({ hour: 23, buoy: null, clock: 'off' }, 10).glow);
    const a = make({ hour: 23, buoy: 'now', reducedMotion: true }); a.s.update(0.03, 1); const p = snap(a.s); a.s.update(0.03, 91); expect(snap(a.s)).toBe(p);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 17.9, 23]) { const ref = make({ hour, sailor: 'now', tern: 'now', buoy: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, sailor: 'now', tern: 'now', buoy: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 23]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', duel: 'now', post: 'now', aurora: 'now', puffin: 'now', pup: 'now', surf: 'now', mist: 'now', prints: 'now', swallows: 'now', heat: 'now', sailor: 'now', tern: 'now', buoy: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 60; t += 1) m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    const { scene, s } = make({ hour: 12, clock: null, sailor: 'now', tern: 'now', buoy: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
