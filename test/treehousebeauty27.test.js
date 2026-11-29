// The Treehouse, beauty pass 27: the nook Points are clamped to the GPU's point-size limit; a tandem pair of dragonflies; a dusk owlet that flaps, hops down and flies back up.
// Every case sets its hour and date through ctx (never the system clock), so it is the same at any hour, in any time zone, in December.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { measureWithLife } = await import('./helpers/lifebudget.js');
const { loadTreehouseStages } = await import('../src/world/treehousestages.js');
await loadTreehouseStages();
const { build } = await import('../src/world/treehouse.js');
const F = await import('../src/world/treehousefest.js');
const N = await import('../src/world/treehousenook.js');
const { weightsOf } = await import('../src/world/treehouseseason.js');

const dot = () => new THREE.Texture();
const JUN = new Date(2026, 5, 15, 12, 0);
const mk = (rung, still, sd, hour = 22) => {
  const scene = new THREE.Scene();
  const fest = F.createFest({ scene, audio: null, ground: { y: () => 0 }, now: JUN, hour, doc: document }, { rung, reducedMotion: still, season: weightsOf(F.SEASON_NAMES[sd]), dotTexture: dot, voice: { chime: () => {}, bird: () => {}, squirrel: () => {}, tap: () => {}, tok: () => {}, rustle: () => {}, rope: () => {}, glow: () => {} }, busy: () => false });
  return { scene, fest };
};
const art = (m) => m.scene.getObjectByName('treehouse:nookart');
const slot = (m, i) => { const g = art(m).geometry.attributes; return { y: g.position.array[i * 3 + 1], a: g.color.array[i * 4 + 3], cell: g.aCell.array[i], x: g.position.array[i * 3], z: g.position.array[i * 3 + 2] }; };
const WALK = { x: 0, y: 0, z: 25 };
const scan = (m, slotI, t1, step = 0.1, at = WALK) => { const o = { seen: 0, cells: new Set(), xs: [], ys: [] }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); const s = slot(m, slotI); if (s.a > 0.5) { o.seen++; o.cells.add(s.cell); o.xs.push(s.x); o.ys.push(s.y); } } return o; };

const seen = (m, i0, c, t1, step, at = WALK, pick = null) => { const o = { n: 0, cells: new Set(), max: 0 }; for (let t = 0; t < t1; t += step) { m.fest.update(t, step, at); let any = 0; for (let i = i0; i < i0 + c; i++) { const s = slot(m, i); if (s.a > 0.5) { any++; o.cells.add(s.cell); } } if (any) o.n++; o.max = Math.max(o.max, any); } return o; };

for (const when of [new Date(2026, 5, 15, 12, 0), new Date(2026, 5, 15, 22, 0), new Date(2026, 11, 24, 22, 0)]) describe(`treehouse beauty pass 27 (system clock ${when.toString().slice(0, 21)})`, () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); });
  afterEach(() => vi.useRealTimers());

  it('adds no triangle, mesh or caster; forty-two slots over forty cells', () => {
    const r = measureWithLife(build); expect(r.whole.meshes).toBe(23); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBe(60413);
    const m = mk('high', false, 1, 12.5); expect(art(m).geometry.attributes.aCell.count).toBe(N.ART.slots); expect(N.ART.cells).toBeGreaterThan(N.ART.cardinal); expect(N.ART.pair).toBe(40); expect(N.ART.owlet).toBe(41); expect(m.scene.children.length).toBe(5);
    expect(art(m).material.map.isDataTexture).toBeFalsy(); expect(art(m).material.blending).toBe(THREE.NormalBlending);
  });

  it('the nook Points shader clamps its point size to the GPU limit and falls back safely', () => {
    const m = mk('high', false, 1, 12.5); const mat = art(m).material;
    const run = (rend) => { const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>\nvoid main() {\ngl_PointSize = size;\n#include <logdepthbuf_vertex>\n}', fragmentShader: '#include <common>\n#include <map_particle_fragment>' }; mat.onBeforeCompile(sh, rend); return sh; };
    const gl = { ALIASED_POINT_SIZE_RANGE: 1, getParameter: () => [1, 63] }; const a = run({ getContext: () => gl });
    expect(a.uniforms.uPtMax.value).toBe(63); expect(a.vertexShader).toMatch(/uniform float uPtMax;/); expect(a.vertexShader).toMatch(/gl_PointSize = clamp\( gl_PointSize, 1\.0, uPtMax \);\n#include <logdepthbuf_vertex>/);
    expect(a.vertexShader.indexOf('uniform float uPtMax')).toBeLessThan(a.vertexShader.indexOf('void main'));
    expect(run({ getContext: () => ({ getParameter: () => { throw new Error('lost'); } }) }).uniforms.uPtMax.value).toBe(64);
    expect(run({ getContext: () => ({ getParameter: () => null }) }).uniforms.uPtMax.value).toBe(64); expect(run(undefined).uniforms.uPtMax.value).toBe(64);
    expect(mat.customProgramCacheKey()).toBe('nookart2row-clamp');
  });

  it('a tandem pair of dragonflies loops by day in summer and autumn (cell 37), none in spring, winter, at night or in reduced motion', () => {
    const o = scan(mk('high', false, 1, 12.5), N.ART.pair, 3000, 0.25); expect(o.seen).toBeGreaterThan(30); expect([...o.cells]).toEqual([37]); expect(Math.max(...o.xs) - Math.min(...o.xs)).toBeGreaterThan(2);
    expect(scan(mk('high', false, 2, 12.5), N.ART.pair, 3000, 0.25).seen).toBeGreaterThan(0);
    for (const sd of [0, 3]) expect(scan(mk('high', false, sd, 12.5), N.ART.pair, 3000, 0.25).seen, `season ${sd}`).toBe(0);
    expect(scan(mk('high', false, 1, 23.5), N.ART.pair, 3000, 0.25).seen).toBe(0); expect(scan(mk('high', true, 1, 12.5), N.ART.pair, 600, 0.25).seen).toBe(0);
  });

  it('an owlet on the oak flaps, hops to the ground and flies back (cells 38, 39), only at dusk and night in spring and summer', () => {
    const m = mk('high', false, 1, 22); const ys = []; const cells = new Set(); let seenN = 0;
    for (let t = 0; t < 4000; t += 0.25) { m.fest.update(t, 0.25, WALK); const s = slot(m, N.ART.owlet); if (s.a > 0.5) { seenN++; cells.add(s.cell); ys.push(s.y); } }
    expect(seenN).toBeGreaterThan(40); expect(cells.has(38)).toBe(true); expect(cells.has(39)).toBe(true); expect([...cells].every((c) => c === 38 || c === 39)).toBe(true); expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(2.5);
    expect(scan(mk('high', false, 0, 21), N.ART.owlet, 4000, 0.25).seen).toBeGreaterThan(0);
    for (const sd of [2, 3]) expect(scan(mk('high', false, sd, 22), N.ART.owlet, 4000, 0.25).seen, `season ${sd}`).toBe(0);
    expect(scan(mk('high', false, 1, 12.5), N.ART.owlet, 4000, 0.25).seen).toBe(0); expect(scan(mk('high', true, 1, 22), N.ART.owlet, 600, 0.25).seen).toBe(0);
  });

  it('keeps its words honest, reads no clock, no DataTexture, no playTune, no literal Math.random', () => {
    for (const f of ['treehousenook.js', 'treehousefest.js']) {
      const src = readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
      for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase(), f).not.toContain(w);
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(\)\.get|DataTexture|playTune/);
    }
  });
});
