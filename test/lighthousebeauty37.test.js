// Lighthouse Point, beauty pass 37: a ladybird on a grass blade by day (two atlas cells). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide, slots } from '../src/world/lighthousetide.js';
import { ladyWalk, ladyHour, ladyAt, D37 } from '../src/world/lighthousedetail37.js';
import { KIND, atlasTex } from '../src/world/lighthousesprites.js';

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: ctx2d }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 60) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);

const DR = [KIND.lady, KIND.ladyO];
const first = (s) => { const z = s.solid.geometry.attributes.aSize.array; const k = s.solid.geometry.attributes.aKind.array; return Array.from(k).findIndex((q, j) => DR.includes(q) && z[j] > 0); };
const nd = (s) => DR.reduce((a, k) => a + count(s, k), 0);
const y = (s) => s.solid.geometry.attributes.position.array[first(s) * 3 + 1];

describe('the atlas and the slots', () => {
  it('two more cells in row two and one more pooled slot', () => {
    expect(KIND.lady).toBe(85); expect(KIND.ladyO).toBe(86); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 21 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D37.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours and the climb', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (ladyWalk(i)) n++; expect(n).toBeGreaterThan(80); expect(n).toBeLessThan(160); expect(ladyWalk(null)).toBe(false);
    expect(ladyHour(12)).toBe(1); expect(ladyHour(2)).toBe(0); expect(ladyHour(21)).toBe(0);
    expect(ladyAt(0).u).toBe(0); expect(ladyAt(D37.climb + 2).u).toBe(1); expect(ladyAt(D37.climb + 2).open).toBe(true); expect(ladyAt(D37.climb + 0.5).open).toBe(false); expect(ladyAt(D37.cycle).u).toBe(0); expect(ladyAt(-3).u).toBeGreaterThanOrEqual(0);
  });
});

describe('the ladybird', () => {
  it('one by day on a calm walk; not at night, in a storm, in winter or in lite', () => {
    const o = { hour: 12, lady: 'now' }; expect(nd(at(o))).toBe(1); expect(nd(at({ ...o, hour: 9.5 }))).toBe(1);
    expect(nd(at({ ...o, hour: 2 }))).toBe(0); expect(nd(at({ ...o, hour: 21 }))).toBe(0); expect(nd(at({ ...o, season: 'winter' }))).toBe(0);
    expect(nd(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }))).toBe(0); expect(nd(at({ ...o, lite: true }))).toBe(0); expect(nd(at({ hour: 12, clock: 'off' }))).toBe(0);
  });
  it('climbs, opens its wing cases at the tip and comes down', () => {
    const o = { hour: 12, lady: 'now' }; expect(y(at(o, D37.climb + 2))).toBeGreaterThan(y(at(o, 0.2)) + 0.4);
    expect(count(at(o, D37.climb + 2), KIND.ladyO)).toBe(1); expect(count(at(o, 3), KIND.lady)).toBe(1); expect(y(at(o, D37.cycle - 0.5))).toBeLessThan(y(at(o, D37.climb + 2)) - 0.4);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk sits at the foot and is the same at any system time', () => {
    for (const hour of [9, 12, 16]) { const o = { hour, lady: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 5); const a = snap(ref.s); expect(nd(ref.s)).toBe(1); expect(count(ref.s, KIND.lady)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 6, 24, h, 0)); const m = make(o); m.s.update(0.03, 200); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  it('stays inside its slots in every rung and frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 12, 15, 21]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, lady: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 400; t += 17) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 12, clock: null, lady: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
