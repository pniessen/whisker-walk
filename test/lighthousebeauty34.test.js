// Lighthouse Point, beauty pass 34: a dragonfly over the lawn by day (four atlas cells). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide, slots } from '../src/world/lighthousetide.js';
import { dragonWalk, dragonHour, dragonAt, D34 } from '../src/world/lighthousedetail34.js';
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

const DR = [KIND.dragon, KIND.dragonF, KIND.dragonL, KIND.dragonLF];
const first = (s) => { const z = s.solid.geometry.attributes.aSize.array; const k = s.solid.geometry.attributes.aKind.array; const i = Array.from(k).findIndex((q, j) => DR.includes(q) && z[j] > 0); return i; };
const nd = (s) => DR.reduce((a, k) => a + count(s, k), 0);

describe('the atlas and the slots', () => {
  it('four more cells in row two and one more pooled slot, counted by the tide module', () => {
    expect(KIND.dragon).toBe(73); expect(KIND.dragonLF).toBe(76); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 12 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D34.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours, the darts', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (dragonWalk(i)) n++; expect(n).toBeGreaterThan(160); expect(n).toBeLessThan(240); expect(dragonWalk(null)).toBe(false);
    expect(dragonHour(12)).toBe(1); expect(dragonHour(3)).toBe(0); expect(dragonHour(22)).toBe(0);
    const h = dragonAt(2); expect(h.d).toBe(0); expect(h.x).toBe(D34.spots[0][0]); const m = dragonAt(D34.leg - D34.dart / 2); expect(m.d).toBeGreaterThan(0.2); expect(m.d).toBeLessThan(0.8);
    expect(dragonAt(D34.leg * 4 + 2).x).toBe(h.x); expect(dragonAt(-30).z).toBeTypeOf('number');
  });
});

describe('the dragonfly', () => {
  it('one by day on a calm walk; not at night, in a storm, in the cold months or in lite', () => {
    const o = { hour: 12, dragon: 'now' }; expect(nd(at(o))).toBe(1); expect(nd(at({ ...o, hour: 10 }))).toBe(1);
    expect(nd(at({ ...o, hour: 23 }))).toBe(0); expect(nd(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }))).toBe(0);
    expect(nd(at({ ...o, lite: true }))).toBe(0); expect(nd(at({ ...o, season: 'winter' }))).toBe(0); expect(nd(at({ hour: 12, clock: 'off' }))).toBe(0);
  });
  it('hovers, then darts; its wings flicker; it faces the way it goes', () => {
    const o = { hour: 12, dragon: 'now' }; const x = (t) => { const s = at(o, t); return s.solid.geometry.attributes.position.array[first(s) * 3]; };
    expect(Math.abs(x(3) - x(4))).toBeLessThan(1e-6); expect(Math.abs(x(7.2) - x(7.9))).toBeGreaterThan(0.5);
    const kinds = new Set(); for (let t = 20; t < 21; t += 0.02) { const s = at(o, t); kinds.add(s.solid.geometry.attributes.aKind.array[first(s)]); } expect(kinds.size).toBe(2);
    const left = make({ ...o, clock: null }); left.s.update(0.03, 20, { cam: { x: 0, z: 0 } }); const right = make({ ...o, clock: null }); right.s.update(0.03, 20, { cam: { x: -9, z: 20 } });
    const sk = (m) => m.s.solid.geometry.attributes.aKind.array[first(m.s)]; expect(DR).toContain(sk(left)); expect(DR).toContain(sk(right)); expect(sk(left) < 75).not.toBe(sk(right) < 75);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk hovers at its first spot and is the same at any system time', () => {
    for (const hour of [10, 12, 16]) { const o = { hour, dragon: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 5); const a = snap(ref.s); expect(nd(ref.s)).toBe(1); expect(count(ref.s, KIND.dragon)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 6, 24, h, 0)); const m = make(o); m.s.update(0.03, 200); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  it('stays inside its slots in every rung and frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 9, 12, 21]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, dragon: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 400; t += 17) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 12, clock: null, dragon: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
