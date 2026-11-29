// Lighthouse Point, beauty pass 36: a frog on the lawn at dusk (four atlas cells). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide, slots } from '../src/world/lighthousetide.js';
import { frogWalk, frogHour, frogAt, D36 } from '../src/world/lighthousedetail36.js';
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

const DR = [KIND.frog, KIND.frogJ, KIND.frogL, KIND.frogJL];
const first = (s) => { const z = s.solid.geometry.attributes.aSize.array; const k = s.solid.geometry.attributes.aKind.array; return Array.from(k).findIndex((q, j) => DR.includes(q) && z[j] > 0); };
const nd = (s) => DR.reduce((a, k) => a + count(s, k), 0);

describe('the atlas and the slots', () => {
  it('four more cells in row two and one more pooled slot, counted by the tide module', () => {
    expect(KIND.frog).toBe(81); expect(KIND.frogJL).toBe(84); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 20 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D36.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours, the leaps and the throat', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (frogWalk(i)) n++; expect(n).toBeGreaterThan(110); expect(n).toBeLessThan(190); expect(frogWalk(null)).toBe(false);
    expect(frogHour(20)).toBe(1); expect(frogHour(12)).toBe(0); expect(frogHour(3)).toBe(0); expect(frogHour(23.5)).toBe(0);
    const h = frogAt(0.2); expect(h.h).toBe(0); expect(h.air).toBe(false); expect(h.x).toBe(D36.spots[0][0]); expect(frogAt(D36.leg - 0.2).air).toBe(true); expect(Math.abs(frogAt(1).pulse)).toBeGreaterThan(0.5);
    expect(frogAt(D36.leg - D36.leap / 2).h).toBeGreaterThan(0.99); expect(frogAt(D36.leg * 4 + 0.2).x).toBe(h.x); expect(frogAt(-30).z).toBeTypeOf('number');
  });
});

describe('the frog', () => {
  it('one by day on a calm walk in any season; not at night, in a storm or in lite', () => {
    const o = { hour: 20, frog: 'now' }; expect(nd(at(o))).toBe(1); expect(nd(at({ ...o, hour: 18.5 }))).toBe(1); expect(nd(at({ ...o, season: 'winter' }))).toBe(1);
    expect(nd(at({ ...o, hour: 12 }))).toBe(0); expect(nd(at({ ...o, hour: 3 }))).toBe(0); expect(nd(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }))).toBe(0);
    expect(nd(at({ ...o, lite: true }))).toBe(0); expect(nd(at({ hour: 20, clock: 'off' }))).toBe(0);
  });
  it('sits, leaps; it faces the way it goes', () => {
    const o = { hour: 20, frog: 'now' }; const x = (t) => { const s = at(o, t); return s.solid.geometry.attributes.position.array[first(s) * 3]; };
    expect(Math.abs(x(0.2) - x(0.8))).toBeLessThan(1e-6); expect(Math.abs(x(D36.leg - 0.8) - x(D36.leg - 0.2))).toBeGreaterThan(0.3);
    const kinds = new Set(); for (let t = 0; t < 9; t += 0.1) { const s = at(o, t); kinds.add(s.solid.geometry.attributes.aKind.array[first(s)]); } expect(kinds.size).toBe(2);
    const left = make({ ...o, clock: null }); left.s.update(0.03, 0.2, { cam: { x: 0, z: 0 } }); const right = make({ ...o, clock: null }); right.s.update(0.03, 0.2, { cam: { x: -9, z: 30 } });
    const sk = (m) => m.s.solid.geometry.attributes.aKind.array[first(m.s)]; expect(DR).toContain(sk(left)); expect(DR).toContain(sk(right)); expect(sk(left) < 83).not.toBe(sk(right) < 83);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk sits at its first spot and is the same at any system time', () => {
    for (const hour of [18, 20, 22]) { const o = { hour, frog: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 5); const a = snap(ref.s); expect(nd(ref.s)).toBe(1); expect(count(ref.s, KIND.frog)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 6, 24, h, 0)); const m = make(o); m.s.update(0.03, 200); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  it('stays inside its slots in every rung and frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 12, 19, 21]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, frog: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 400; t += 17) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 20, clock: null, frog: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
