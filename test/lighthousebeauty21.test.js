// Lighthouse Point, beauty pass 21: crabs sparring, a postal boat, a rare aurora. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { postAt, dayHour, crabHour, auroraHour, duelWalk, postWalk, auroraWalk, D21 } from '../src/world/lighthousedetail21.js';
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
const run = (o, secs = 60, step = 0.5) => { const m = make({ clock: null, ...o }); let duel = 0; let post = 0; let aur = 0; for (let t = 0; t < secs; t += step) { m.s.update(step, t); duel = Math.max(duel, count(m.s, KIND.duel)); post = Math.max(post, count(m.s, KIND.postboat)); aur = Math.max(aur, glowSum(m.s)); } return { m, duel, post, aur }; };
const WILD = { storm: 0.9, fog: 0, stars: 0 };

describe('the pure rules', () => {
  it('the hours, the postal boat visit and the rare walks', () => {
    expect(dayHour(12)).toBe(1); expect(dayHour(22)).toBe(0); expect(crabHour(12)).toBe(1); expect(crabHour(23)).toBe(0); expect(auroraHour(23)).toBe(1); expect(auroraHour(2)).toBe(1); expect(auroraHour(12)).toBe(0);
    expect(postAt(0).x).toBeCloseTo(D21.farX, 5); expect(postAt(0.5).x).toBeCloseTo(D21.dockX, 5); expect(postAt(0.5).docked).toBe(1); expect(postAt(0).e).toBe(0); expect(postAt(1).x).toBeCloseTo(D21.farX, 5);
    let d = 0; let p = 0; let a = 0; for (let i = 0; i < 600; i++) { if (duelWalk(i)) d++; if (postWalk(i)) p++; if (auroraWalk(i)) a++; } expect(d).toBeGreaterThan(100); expect(d).toBeLessThan(200); expect(p).toBeGreaterThan(100); expect(p).toBeLessThan(200); expect(a).toBeGreaterThan(70); expect(a).toBeLessThan(130); expect(duelWalk(null)).toBe(false);
  });
});

describe('the crabs sparring', () => {
  it('two crabs claw to claw and a watcher at low tide by day; not at high tide, at night, in a storm or in lite', () => {
    const a = run({ hour: 12, duel: 'now' }, 20); expect(a.duel).toBe(1); expect(count(a.m.s, KIND.crab)).toBeGreaterThanOrEqual(1);
    expect(run({ hour: 12, duel: 'now', tide: 1 }, 5).duel).toBe(0); expect(run({ hour: 23, duel: 'now' }, 5).duel).toBe(0); expect(run({ hour: 12, duel: 'now', wx: WILD }, 5).duel).toBe(0); expect(run({ hour: 12, duel: 'now', lite: true }, 5).duel).toBe(0); expect(run({ hour: 12, duel: null, clock: 'off' }, 5).duel).toBe(0);
    expect(KIND.duel).toBeGreaterThan(40); expect(KIND.postboat).not.toBe(KIND.duel);
  });
});

describe('the postal boat', () => {
  it('comes in, lies at the edge and goes out again, by day on the rare walk only', () => {
    const a = run({ hour: 12, post: 'now' }, 120, 1); expect(a.post).toBe(1);
    const mid = make({ hour: 12, clock: null, post: 'now' }); mid.s.update(0.5, 1 + D21.postLen * 0.5); expect(count(mid.s, KIND.postboat)).toBe(1);
    const end = make({ hour: 12, clock: null, post: 'now' }); end.s.update(0.5, 300); expect(count(end.s, KIND.postboat)).toBe(0); expect(end.s.state.post).toBe(0);
    expect(run({ hour: 23, post: 'now' }, 120, 1).post).toBe(0); expect(run({ hour: 12, post: 'now', wx: WILD }, 120, 1).post).toBe(0); expect(run({ hour: 12, post: 'now', wx: { storm: 0, fog: 0.9, stars: 0 } }, 120, 1).post).toBe(0); expect(run({ hour: 12, post: 'now', lite: true }, 60, 1).post).toBe(0); expect(run({ hour: 12, post: null, clock: 'off' }, 60, 1).post).toBe(0);
  });
});

describe('the aurora', () => {
  it('hangs over the north sea on a clear night; not by day, in fog, in a storm or in lite; held still when reduced', () => {
    const n = run({ hour: 23, aurora: 'now' }, 60); const base = run({ hour: 23 , clock: 'off', aurora: null }, 60); expect(n.aur).toBeGreaterThan(base.aur + 4);
    expect(run({ hour: 12, aurora: 'now' }, 60).aur).toBeLessThanOrEqual(base.aur); expect(run({ hour: 23, aurora: 'now', wx: WILD }, 60).aur).toBeLessThan(n.aur - 4); expect(run({ hour: 23, aurora: 'now', wx: { storm: 0, fog: 0.9, stars: 0 } }, 60).aur).toBeLessThan(n.aur - 4); expect(run({ hour: 23, aurora: 'now', lite: true }, 60).aur).toBeLessThan(n.aur - 4);
    const r = make({ hour: 23, aurora: 'now', reducedMotion: true }); r.s.update(0.03, 1); const p = snap(r.s); r.s.update(0.03, 90); expect(snap(r.s)).toBe(p);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 17.9, 22]) { const ref = make({ hour, duel: 'now', post: 'now', aurora: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, duel: 'now', post: 'now', aurora: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', duel: 'now', post: 'now', aurora: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 60; t += 1) m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    const { scene, s } = make({ hour: 12, clock: null, post: 'now', duel: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
