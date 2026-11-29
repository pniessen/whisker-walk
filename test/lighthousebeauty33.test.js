// Lighthouse Point, beauty pass 33: a snail on the lawn by day (one atlas cell). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide, slots } from '../src/world/lighthousetide.js';
import { snailWalk, snailHour, snailAt, snailSpot, D33 } from '../src/world/lighthousedetail33.js';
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

describe('the atlas and the slots', () => {
  it('one more cell in row two and one more pooled slot, counted by the tide module', () => {
    expect(KIND.snail).toBe(72); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 8 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D33.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours, the crawl', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (snailWalk(i)) n++; expect(n).toBeGreaterThan(110); expect(n).toBeLessThan(190); expect(snailWalk(null)).toBe(false);
    expect(snailHour(12)).toBe(1); expect(snailHour(2)).toBe(0); expect(snailHour(23)).toBe(0);
    expect(snailAt(0).e).toBe(0); expect(snailAt(150).e).toBe(1); expect(snailAt(150).k).toBeCloseTo(0.5, 6); expect(snailAt(D33.round + 150).k).toBeCloseTo(0.5, 6);
    const a = snailSpot(0); const b = snailSpot(1); expect(Math.hypot(b.x - a.x, b.z - a.z) / D33.round).toBeLessThan(0.05); // slow: well under a step a second
  });
});

describe('the snail', () => {
  it('one snail by day on a calm walk; not at night, in a storm, in the cold months or in lite', () => {
    const o = { hour: 12, snail: 'now' }; expect(count(at(o), KIND.snail)).toBe(1); expect(count(at({ ...o, hour: 8 }), KIND.snail)).toBe(1);
    expect(count(at({ ...o, hour: 23 }), KIND.snail)).toBe(0); expect(count(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }), KIND.snail)).toBe(0);
    expect(count(at({ ...o, lite: true }), KIND.snail)).toBe(0); expect(count(at({ ...o, season: 'winter' }), KIND.snail)).toBe(0); expect(count(at({ hour: 12, clock: 'off' }), KIND.snail)).toBe(0);
  });
  it('moves slowly along the lawn', () => {
    const o = { hour: 12, snail: 'now' }; const px = (t) => { const s = at(o, t); const i = Array.from(s.solid.geometry.attributes.aKind.array).findIndex((q, j) => q === KIND.snail && s.solid.geometry.attributes.aSize.array[j] > 0); return s.solid.geometry.attributes.position.array[i * 3]; };
    const d = Math.abs(px(100) - px(110)); expect(d).toBeGreaterThan(0.01); expect(d).toBeLessThan(0.5);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk rests midway and is the same at any system time', () => {
    for (const hour of [8, 12, 17]) { const o = { hour, snail: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 5); const a = snap(ref.s); expect(count(ref.s, KIND.snail)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); const m = make(o); m.s.update(0.03, 200); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  it('stays inside its slots in every rung and frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 9, 12, 21]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, snail: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 400; t += 17) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 12, clock: null, snail: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
