// Lighthouse Point, beauty pass 31: the duck hen walks both ways and faces the way she goes (a mirrored cell), a hedgehog snuffles across the lawn. Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { hogWalk, hogHour, hogAt, hogSpot, facing, D31 } from '../src/world/lighthousedetail31.js';
import { duckAt, D30 } from '../src/world/lighthousedetail30.js';
import { KIND, atlasTex } from '../src/world/lighthousesprites.js';

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
let last = null;
globalThis.document ??= { createElement: () => { last = { width: 0, height: 0, getContext: ctx2d }; return last; } };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 1, v = null) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t, v); return m.s; };
const dH = (a, b, t = 1) => count(at(a, t), KIND.hog) + count(at(a, t), KIND.hogL) - count(at(b, t), KIND.hog) - count(at(b, t), KIND.hogL);
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const off = { clock: 'off' };

describe('the atlas', () => {
  it('three more cells in row two: the duck mirrored, a hedgehog and its mirror', () => {
    expect(KIND.duckL).toBe(67); expect(KIND.hog).toBe(68); expect(KIND.hogL).toBe(69); calls.length = 0; const t = atlasTex(); expect(last.height).toBe(128);
    expect(calls.some((c) => Array.isArray(c) && c[0] === 4 * 64 && c[1] === 64)).toBe(true); expect(calls.some((c) => Array.isArray(c) && c[0] === 5 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
  });
});

describe('the pure rules', () => {
  it('the walk, the hours, the path and the facing', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (hogWalk(i)) n++; expect(n).toBeGreaterThan(110); expect(n).toBeLessThan(190); expect(hogWalk(null)).toBe(false);
    expect(hogHour(12)).toBe(0); expect(hogHour(18.5)).toBeGreaterThan(0.9); expect(hogHour(6)).toBeGreaterThan(0.9); expect(hogHour(2)).toBe(0);
    expect(hogAt(0).e).toBe(0); expect(hogAt(22).e).toBe(1); expect(hogAt(D31.round + 22).e).toBe(hogAt(22).e); let still = 0; for (let t = 0; t < D31.round; t += 0.25) if (hogAt(t).s > 0.5) still++; expect(still).toBeGreaterThan(4);
    let prev = -1; for (let t = 0; t < D31.round; t += 0.5) { const k = hogAt(t).k; expect(k).toBeGreaterThanOrEqual(prev - 1e-9); prev = k; } for (let k = 0; k <= 1; k += 0.1) { const p = hogSpot(k); expect(Number.isFinite(p.x + p.z)).toBe(true); }
    expect(facing(null, 0, 0, 1, 0, 'r', 'l')).toBe('r'); expect(facing({ x: 0, z: -10 }, 0, 0, 1, 0, 'r', 'l')).toBe('l'); expect(facing({ x: 0, z: -10 }, 0, 0, -1, 0, 'r', 'l')).toBe('r'); expect(facing({ x: 0, z: 10 }, 0, 0, 1, 0, 'r', 'l')).toBe('r');
    expect(duckAt(0).n).toBe(0); expect(duckAt(D30.round + 1).n).toBe(1);
  });
});

describe('the hedgehog', () => {
  it('one hedgehog at dawn and dusk on a calm walk; not by day, in a storm, in winter or in lite', () => {
    const b = { hour: 18.5, hog: 'now' }; const z = { hour: 18.5, ...off }; expect(dH(b, z, 22)).toBe(1); expect(dH(b, z, 0)).toBe(0); expect(dH({ hour: 6, hog: 'now' }, { hour: 6, ...off }, 22)).toBe(1);
    expect(dH({ hour: 12, hog: 'now' }, { hour: 12, ...off }, 22)).toBe(0); const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(dH({ ...b, ...w }, { ...z, ...w }, 22)).toBe(0);
    expect(dH({ ...b, season: 'winter' }, { ...z, season: 'winter' }, 22)).toBe(0); expect(dH({ ...b, lite: true }, { ...z, lite: true }, 22)).toBe(0);
  });
  it('faces the way it goes on the screen: the right cell from one side of the lawn, the left from the other', () => {
    const o = { hour: 18.5, hog: 'now' }; const a = at(o, 22, { cam: { x: -8, z: 0 } }); const b = at(o, 22, { cam: { x: -8, z: 30 } });
    expect(count(a, KIND.hog) + count(b, KIND.hog)).toBe(1); expect(count(a, KIND.hogL) + count(b, KIND.hogL)).toBe(1); expect(count(at(o, 22), KIND.hog)).toBe(1);
  });
});

describe('the duck turns round', () => {
  it('on the odd round the hen walks back and the mirrored cell is drawn; the even round keeps the plain one', () => {
    const o = { hour: 9, duck: 'now' }; const cam = { cam: { x: 20, z: 20 } }; const even = at(o, 20, cam); const odd = at(o, D30.round + 20, cam);
    expect(count(even, KIND.duck) + count(even, KIND.duckL)).toBe(4); expect(count(odd, KIND.duck) + count(odd, KIND.duckL)).toBe(4);
    expect(count(even, KIND.duck)).not.toBe(count(even, KIND.duckL)); expect(count(even, KIND.duck)).toBe(count(odd, KIND.duckL)); expect(count(even, KIND.duckL)).toBe(count(odd, KIND.duck));
  });
});

describe('still, bounded and freed', () => {
  it('a still walk is the same at any system time', () => {
    for (const hour of [3, 6, 9, 18.5]) { const o = { hour, hog: 'now', duck: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); const m = make(o); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
    expect(dH({ hour: 18.5, hog: 'now', reducedMotion: true }, { hour: 18.5, ...off, reducedMotion: true })).toBe(1);
  });
  it('stays inside its slots in every rung and frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 6, 9, 18.5, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, hog: 'now', duck: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 100; t += 3.5) m.s.update(0.5, t, { cam: { x: 10, z: 10 } }); expect(m.s.solid.geometry.attributes.position.count).toBe(m.s.solid.geometry.attributes.aKind.count); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 18.5, clock: null, hog: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
