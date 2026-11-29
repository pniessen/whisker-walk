// Lighthouse Point, beauty pass 30: the atlas's second row (drawn shells, a duck), the clamp to the GPU's largest point, a duck hen and her ducklings. Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { duckWalk, duckHour, duckAt, duckSpot, D30 } from '../src/world/lighthousedetail30.js';
import { KIND, atlasTex, patchAtlas, pointMax } from '../src/world/lighthousesprites.js';

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true }); // (every other canvas call is a no-op)
let last = null;
globalThis.document ??= { createElement: () => { last = { width: 0, height: 0, getContext: ctx2d }; return last; } };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 1) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const dD = (a, b, t = 1) => count(at(a, t), KIND.duck) - count(at(b, t), KIND.duck);
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const off = { clock: 'off' };

describe('the atlas second row', () => {
  it('two rows of 64 cells; the new kinds sit in row two and are drawn there', () => {
    expect(KIND.scallop).toBe(64); expect(KIND.spiral).toBe(65); expect(KIND.duck).toBe(66); calls.length = 0; const t = atlasTex(); expect(last.height).toBe(128); expect(last.width).toBe(4096);
    expect(calls.some((c) => Array.isArray(c) && c[1] === 64 && c[0] === 0)).toBe(true); expect(calls.some((c) => Array.isArray(c) && c[1] === 0 && c[0] === 63 * 64)).toBe(true); t.dispose?.();
  });
  it('the shader picks column kind % 64, row kind >> 6 and clamps the point to the largest the GPU draws', () => {
    const m = new THREE.PointsMaterial(); patchAtlas(m); const sh = { uniforms: {}, vertexShader: 'void main() {\n gl_PointSize = size;\n#include <logdepthbuf_vertex>\n}', fragmentShader: 'void main() {\n#include <map_particle_fragment>\n}' };
    m.onBeforeCompile(sh, { getContext: () => ({ ALIASED_POINT_SIZE_RANGE: 1, getParameter: () => [1, 40] }) }); expect(sh.uniforms.uPtMax.value).toBe(40); expect(sh.vertexShader).toContain('clamp( gl_PointSize, 1.0, uPtMax )'); expect(sh.fragmentShader).toContain('mod( kc, 64.0 )'); expect(sh.fragmentShader).toContain('floor( kc / 64.0 )'); expect(sh.fragmentShader).toContain('/ 2.0'); expect(m.customProgramCacheKey()).toContain('2row');
  });
  it('the point limit falls back to a safe 64 when the context cannot be asked', () => {
    expect(pointMax(undefined)).toBe(64); expect(pointMax({ getContext: () => { throw new Error('lost'); } })).toBe(64); expect(pointMax({ getContext: () => ({ getParameter: () => null }) })).toBe(64); expect(pointMax({ getContext: () => ({ getParameter: () => [1, 0] }) })).toBe(64); expect(pointMax({ getContext: () => ({ getParameter: () => [1, 2047] }) })).toBe(2047);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours and the family', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (duckWalk(i)) n++; expect(n).toBeGreaterThan(80); expect(n).toBeLessThan(160); expect(duckWalk(null)).toBe(false); expect(duckWalk(undefined)).toBe(false);
    expect(duckHour(3)).toBe(0); expect(duckHour(9)).toBeGreaterThan(0.9); expect(duckHour(14)).toBe(0);
    expect(duckAt(0).e).toBe(0); expect(duckAt(30).e).toBe(1); expect(duckAt(D30.round + 30).e).toBe(duckAt(30).e); expect(duckAt(10).k).toBeLessThan(duckAt(40).k);
    for (let k = 0; k <= 1; k += 0.1) { const p = duckSpot(k); expect(Number.isFinite(p.x + p.z)).toBe(true); }
  });
});

describe('the ducks', () => {
  it('a hen and three ducklings on a calm low-tide morning; not at night, in a storm, at high tide or in lite', () => {
    const b = { hour: 9, duck: 'now' }; const z = { hour: 9, ...off }; expect(dD(b, z, 30)).toBe(4); expect(dD(b, z, 0)).toBe(0);
    expect(dD({ hour: 23, duck: 'now' }, { hour: 23, ...off }, 30)).toBe(0); expect(dD({ ...b, tide: 1 }, { ...z, tide: 1 }, 30)).toBe(0);
    const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(dD({ ...b, ...w }, { ...z, ...w }, 30)).toBe(0); expect(dD({ ...b, lite: true }, { ...z, lite: true }, 30)).toBe(0);
  });
  it('pass 29 shells are drawn cells now', () => {
    const b = { hour: 12, shells: 'now' }; const s = at(b, 60); expect(count(s, KIND.scallop)).toBe(3); expect(count(s, KIND.spiral)).toBe(3); expect(count(s, KIND.egg)).toBe(count(at({ hour: 12, ...off }, 60), KIND.egg));
  });
  it('a still walk is the same at any system time; still family stands in a line', () => {
    for (const hour of [3, 9, 12, 22]) { const o = { hour, duck: 'now', shells: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); const m = make(o); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
    expect(dD({ hour: 9, duck: 'now', reducedMotion: true }, { hour: 9, ...off, reducedMotion: true })).toBe(4);
  });
  it('stays inside its slots in every rung, never grows and frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 9, 12, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, duck: 'now', shells: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 70; t += 3.5) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(m.s.solid.geometry.attributes.aKind.count); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 9, clock: null, duck: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
