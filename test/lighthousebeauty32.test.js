// Lighthouse Point, beauty pass 32: an owl on the cottage ridge at night (two cells: eyes open, eyes shut). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide, slots } from '../src/world/lighthousetide.js';
import { owlWalk, owlBlink, D32 } from '../src/world/lighthousedetail32.js';
import { KIND, atlasTex } from '../src/world/lighthousesprites.js';

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
let last = null;
globalThis.document ??= { createElement: () => { last = { width: 0, height: 0, getContext: ctx2d }; return last; } };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 1) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const owls = (s) => count(s, KIND.owl) + count(s, KIND.owlB);
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);

describe('the atlas and the slots', () => {
  it('two more cells in row two and one more pooled slot, counted by the tide module', () => {
    expect(KIND.owl).toBe(70); expect(KIND.owlB).toBe(71); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 6 * 64 && c[1] === 64)).toBe(true); expect(calls.some((c) => Array.isArray(c) && c[0] === 7 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D32.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk and the blink', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (owlWalk(i)) n++; expect(n).toBeGreaterThan(160); expect(n).toBeLessThan(240); expect(owlWalk(null)).toBe(false);
    expect(owlBlink(0.1)).toBe(true); expect(owlBlink(3)).toBe(false); expect(owlBlink(D32.blinkEvery + 0.1)).toBe(true); expect(owlBlink(-0.1)).toBe(false);
  });
});

describe('the owl', () => {
  it('one owl at night on a calm walk, in any season; not by day, in a storm or in lite', () => {
    const o = { hour: 23, owl: 'now' }; expect(owls(at(o, 3))).toBe(1); expect(owls(at({ ...o, hour: 2 }, 3))).toBe(1); expect(owls(at({ ...o, season: 'winter' }, 3))).toBe(1);
    expect(owls(at({ ...o, hour: 12 }, 3))).toBe(0); expect(owls(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }, 3))).toBe(0); expect(owls(at({ ...o, lite: true }, 3))).toBe(0);
    expect(owls(at({ hour: 23, clock: 'off' }, 3))).toBe(0);
  });
  it('sits on the cottage ridge and blinks: the shut cell for a moment, the open one the rest of the time', () => {
    const o = { hour: 23, owl: 'now' }; expect(count(at(o, 3), KIND.owl)).toBe(1); expect(count(at(o, D32.blinkEvery + 0.1), KIND.owlB)).toBe(1); expect(count(at(o, D32.blinkEvery + 1), KIND.owl)).toBe(1);
    const p = at(o, 3).solid.geometry.attributes.position.array; const z = at(o, 3).solid.geometry.attributes.aSize.array; const i = Array.from(z).findIndex((q, j) => q > 0 && at(o, 3).solid.geometry.attributes.aKind.array[j] === KIND.owl);
    expect(Math.abs(p[i * 3] - D32.x)).toBeLessThan(1e-4); expect(Math.abs(p[i * 3 + 1] - D32.y)).toBeLessThan(1e-4);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk keeps its eyes open and is the same at any system time', () => {
    for (const hour of [21, 23, 3]) { const o = { hour, owl: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, D32.blinkEvery + 0.1); const a = snap(ref.s); expect(count(ref.s, KIND.owl)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); const m = make(o); m.s.update(0.03, D32.blinkEvery + 0.1); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  it('stays inside its slots in every rung and frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 9, 21, 23]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, owl: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 100; t += 3.5) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 23, clock: null, owl: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
