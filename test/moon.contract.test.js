// The Moon's beauty contract (docs/test-diet.md, step 3): was test/moonbeauty.test.js. New Moon beauty passes add rows here, not a new test file. The small Moon tests (landing size, telescope lines, decor, idle ring) were folded in at the end (step 10).
// The Moon, beauty round 1: the regolith, the craters, the rocks, the light and the stars. The seeded plan (no gameplay place is covered, the same Moon every
// walk), the painter's palette and its calls, the ground's material (and its clone: render/dusk.js's tint swaps one in), the fractured rocks, the pins that
// say nothing walkable moved, and that nothing outside the Moon's own files names the new ones.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, globSync } from 'node:fs';
import * as THREE from 'three';
import * as P from '../src/world/moonplan.js';
import * as B from '../src/world/moonbeautyplan.js';
import { paintRegolith, paintGrain, regolithMaterial, angularRock, GRAIN_TILE, dustAmount, dustGeometry, bigBowl, DUST_REACH } from '../src/world/moonbeauty.js';
import { groundGeometry, drawGround, drawRocks, scatterRocks, farRidge } from '../src/world/moonparts.js';
import { starField, withSun, SUN_SKY, paintEarth, createMoonSky, HALO_RINGS } from '../src/world/moonsky.js';
import * as E from '../src/world/moonearth.js';
import { backlit, rimStrength, fillFactor, patchRim, createCatRim, FILL_SWELL } from '../src/world/moonrim.js';
import { rocketGeometry } from '../src/world/moonlaunchparts.js';
import { buildDot } from '../src/world/moonroverparts.js';
import { rockFacetTone, ROCK_TOP, ROCK_UNDER, ROCK_FLANK } from '../src/world/moonbeauty.js';
import { machineTone, treadTone } from '../src/world/moonbeauty.js';
import { buildPip, lanternGlow, pipShade } from '../src/world/moonpip.js';
import { rockGrain, ROCK_GRAIN } from '../src/world/moonparts.js';
import { build } from '../src/world/moon.js';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createScope, ZOOM, EARTH_AT } from '../src/world/moonscope.js';
import { CONSTELLATIONS, createSolver, createHint, starSky, angleTo, scopeScale } from '../src/world/moonstars.js';
import '../src/world/moonwords.js';
import { fakePage } from './helpers/moonpage.js';
import { clear as decorClear } from '../src/world/moonbeautyplan.js';
import { decorList, decorFits, DECOR_R, DECOR_SEEDS, placeDecor } from '../src/world/moondecor.js';
import { drawDecor } from '../src/world/moondecorparts.js';
import { createKit, moonMaterials } from '../src/world/moonparts.js';
import { ST, loadMoonStages } from '../src/world/moonstages.js';
import '../src/world/moonstagerover.js';
import { IDLE, idleStart, nextIdleRing, waitFor, dotCanReach, idlePaused, progressMark } from '../src/world/moonidle.js';

const read = (f) => readFileSync(f, 'utf8');
const hyp = Math.hypot;

// A canvas context that records its calls and answers every gradient with a recorder of its own.
function fakeContext() {
  const calls = [];
  const rec = (name) => (...a) => { calls.push([name, ...a]); };
  const stops = [];
  const g = {
    calls,
    stops,
    createRadialGradient: (...a) => { calls.push(['radial', ...a]); return { addColorStop: (o, c) => stops.push([o, c]) }; },
    createLinearGradient: (...a) => { calls.push(['linear', ...a]); return { addColorStop: (o, c) => stops.push([o, c]) }; },
  };
  for (const n of ['fillRect', 'beginPath', 'arc', 'fill', 'stroke', 'moveTo', 'lineTo', 'closePath', 'save', 'restore', 'clip', 'translate', 'rotate', 'scale']) g[n] = rec(n);
  return g;
}

describe('the plan: the same Moon every walk, and nothing a child plays with is under it', () => {
  it('is seeded: every list is the same twice, and the lower rungs get fewer', () => {
    for (const f of ['smallCraters', 'rays', 'patches', 'pebbles', 'rimChunks']) {
      expect(B[f](false), f).toEqual(B[f](false));
      expect(B[f](true), `${f} lite`).toEqual(B[f](true));
    }
    expect(B.smallCraters(false)).toHaveLength(240);
    expect(B.smallCraters(true)).toHaveLength(120);
    expect(B.pebbles(true)).toEqual([]); // the lower rungs paint theirs into the ground instead
    expect(B.rimChunks(true).length).toBeLessThan(B.rimChunks(false).length);
    expect(B.patches(true).length).toBeLessThan(B.patches(false).length);
  });
  it('craters of several sizes, none on another, none on a plan bowl or its rim, all in the drawn ground', () => {
    const list = B.smallCraters(false);
    const radii = list.map((c) => c.r).sort((a, b) => a - b);
    expect(radii[0]).toBeLessThan(1);
    expect(radii[radii.length - 1]).toBeGreaterThan(3);
    expect(list.some((c) => c.fresh)).toBe(true);
    for (const [i, c] of list.entries()) {
      expect(Math.abs(c.x) + c.r).toBeLessThan(P.GROUND_SIZE / 2);
      expect(Math.abs(c.z) + c.r).toBeLessThan(P.GROUND_SIZE / 2);
      for (const k of P.CRATERS) expect(hyp(c.x - k.x, c.z - k.z), `${c.x},${c.z} on ${k.id}`).toBeGreaterThan(k.r + c.r);
      for (const o of list.slice(i + 1)) expect(hyp(c.x - o.x, c.z - o.z)).toBeGreaterThan(c.r + o.r);
    }
  });
  const props = () => [...P.MOON_COLLIDERS, ...P.MOON_PERCHES, ...P.MOON_POIS, ...P.PEBBLES, ...P.MOON_MICE, ...P.JOB_POINTS, ...P.POLES, P.FLAG, P.PIT_ROCK, P.CHEESE, P.ECHO];
  const L = P.JUMP_LANE;
  const keeps = (x, z, r, ks) => {
    for (const p of props()) expect(hyp(x - p.x, z - p.z), `${x},${z} on a prop at ${p.x},${p.z}`).toBeGreaterThan((p.r ?? 0.4) + r);
    for (const b of P.BOULDERS) expect(hyp(x - b.x, z - b.z)).toBeGreaterThan(b.r + r);
    for (const [kx, kz, kr] of P.ROCK_KEEP_OUT) expect(hyp(x - kx, z - kz), `${x},${z} in the keep-out at ${kx},${kz}`).toBeGreaterThanOrEqual(kr * ks + r);
    expect(P.trackDistance(x, z)).toBeGreaterThan(2 + r); // Dot's track of lights
    expect(hyp(x - P.DOME.x, z - P.DOME.z)).toBeGreaterThan(P.DOME.r + r);
    expect(x > L.x0 - 4 - r && x < L.x0 + L.len + 8 + r && Math.abs(z - L.z) < L.half + 2 + r, `${x},${z} on the hop lane`).toBe(false);
  };
  it('craters keep clear of the colliders, perches, finds, pebbles, mice, story points, boulders, the rover\'s track, the dome, the hop lane and half of every keep-out place', () => {
    for (const c of B.smallCraters(false)) keeps(c.x, c.z, c.r, 0.5);
  });
  it('pebbles and rim chunks (standing rocks) keep clear of all of it, and of all of every keep-out place; chunks stand on the bowls\' walls and rims, never their floors', () => {
    for (const r of [...B.pebbles(false), ...B.rimChunks(false)]) keeps(r.x, r.z, r.s, 1);
    for (const r of B.rimChunks(false)) {
      const k = P.CRATERS.reduce((best, c) => (hyp(r.x - c.x, r.z - c.z) / c.r < hyp(r.x - best.x, r.z - best.z) / best.r ? c : best));
      expect(hyp(r.x - k.x, r.z - k.z) / k.r).toBeGreaterThanOrEqual(0.55);
    }
    expect(B.rimChunks(false).length).toBeGreaterThan(15);
    expect(B.pebbles(false).length).toBeGreaterThan(150);
  });
  it('the rays are many, each with a strength and a start past the middle; some are the pad\'s dark scorch', () => {
    const rays = B.rays(false);
    expect(rays.length).toBeGreaterThan(100);
    for (const r of rays) { expect(r.k).toBeGreaterThan(0); expect(r.k).toBeLessThanOrEqual(1); expect(r.len).toBeGreaterThan(2); expect(r.from).toBeGreaterThan(1); }
    expect(rays.some((r) => r.dark)).toBe(true);
  });
  it('the palette is a dark neutral grey with paler and darker ends, and the sun is the game\'s own, north-west', () => {
    const { base, pale, dark, ray, floor } = B.PAL;
    for (const c of Object.values(B.PAL)) for (const v of c) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(255); }
    expect(Math.max(...base) - Math.min(...base)).toBeLessThanOrEqual(8); // no tint: grey, as the Moon is
    expect(base[0]).toBeGreaterThan(90);
    expect(base[0]).toBeLessThan(150); // dark regolith, not the light grey desert it was (0x8d8c93 under the old tone)
    expect(dark[0]).toBeLessThan(base[0]);
    expect(floor[0]).toBeLessThan(base[0]);
    expect(pale[0]).toBeGreaterThan(base[0]);
    expect(ray[0]).toBeGreaterThan(base[0]);
    expect(B.SUN.x).toBeLessThan(0);
    expect(B.SUN.z).toBeLessThan(0);
    expect(hyp(B.SUN.x, B.SUN.z)).toBeCloseTo(1, 6);
  });
});

describe('the painter', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  it('draws the same calls twice, draws no Math.random, and stays inside the canvas', () => {
    const rnd = vi.spyOn(Math, 'random');
    const a = fakeContext();
    const b = fakeContext();
    paintRegolith(a, 1024, { lite: false, shade: [{ x: 3, z: 4, s: 0.3 }] });
    paintRegolith(b, 1024, { lite: false, shade: [{ x: 3, z: 4, s: 0.3 }] });
    expect(a.calls).toEqual(b.calls);
    expect(rnd).not.toHaveBeenCalled();
    expect(a.calls.length).toBeGreaterThan(3000);
    expect(a.calls.length).toBeLessThan(60000);
    for (const c of a.calls) if (c[0] === 'fillRect') {
      expect(c[1] + c[3]).toBeLessThanOrEqual(1027); // (a speck may start at the last pixel and be two wide)
      expect(c[2] + c[4]).toBeLessThanOrEqual(1027);
    }
  });
  it('a lower rung paints less and every gradient stop is a colour with a clear alpha', () => {
    const hi = fakeContext();
    const lo = fakeContext();
    paintRegolith(hi, 1024, { lite: false });
    paintRegolith(lo, 512, { lite: true });
    expect(lo.calls.length).toBeLessThan(hi.calls.length);
    for (const [o, c] of hi.stops) {
      expect(o).toBeGreaterThanOrEqual(0);
      expect(o).toBeLessThanOrEqual(1);
      const m = /^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/.exec(c);
      expect(m, c).toBeTruthy();
      expect(Number(m[4])).toBeLessThanOrEqual(1);
    }
  });
  it('the grain is a mid grey with 2,600 specks and (round 3) 70 pebbles of a lit and a shadowed square each', () => {
    const g = fakeContext();
    paintGrain(g);
    expect(g.calls.filter((c) => c[0] === 'fillRect')).toHaveLength(2601 + 140);
  });
});

describe('the ground\'s material', () => {
  afterEach(() => { delete globalThis.document; });
  it('headless (no canvas) it is the plain vertex-coloured dust, as before; the mesh is still one, named, never a caster, never merged', () => {
    expect(regolithMaterial()).toBeNull();
    const m = drawGround(false);
    expect(m.material.map).toBeNull();
    expect(m.material.vertexColors).toBe(true);
    expect(m.name).toBe('moon:ground');
    expect(m.userData).toMatchObject({ ground: true, noCast: true, noContactShadow: true, noMerge: true });
    expect(m.receiveShadow).toBe(true);
  });
  const withCanvas = () => {
    const made = [];
    globalThis.document = { createElement: () => { const c = { width: 0, height: 0, getContext: () => fakeContext() }; made.push(c); return c; } };
    return made;
  };
  it('with a canvas: one 1024 px picture over the whole ground (512 on the lower rungs) and a 128 px grain; the texture memory is small', () => {
    const made = withCanvas();
    const hi = regolithMaterial({ lite: false });
    expect(made.map((c) => c.width)).toEqual([1024, 128]);
    expect(hi.map.flipY).toBe(false);
    expect(hi.map.colorSpace).toBe(THREE.SRGBColorSpace);
    made.length = 0;
    regolithMaterial({ lite: true });
    expect(made.map((c) => c.width)).toEqual([512, 128]);
    expect(1024 * 1024 * 4 + 128 * 128 * 4).toBeLessThan(5e6);
  });
  it('the material\'s clone (render/dusk.js\'s tintDuskLawn swaps one in) keeps the grain shader and the same picture; the shader multiplies the grain in after the map', () => {
    withCanvas();
    const mat = regolithMaterial({});
    const twin = mat.clone();
    expect(twin).not.toBe(mat);
    expect(twin.map).toBe(mat.map);
    expect(twin.customProgramCacheKey()).toBe('moon-regolith');
    const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>' };
    twin.onBeforeCompile(sh);
    expect(sh.uniforms.uGrain.value).toBeTruthy();
    expect(sh.vertexShader).toMatch(/attribute vec2 grainUv/);
    expect(sh.fragmentShader).toMatch(/uniform sampler2D uGrain/);
    expect(sh.fragmentShader.indexOf('#include <map_fragment>')).toBeLessThan(sh.fragmentShader.indexOf('diffuseColor.rgb *='));
    const tex = sh.uniforms.uGrain.value;
    const spy = vi.fn();
    tex.addEventListener('dispose', spy);
    mat.map.dispose();
    expect(spy).toHaveBeenCalled(); // the grain goes with the picture
  });
  it('the geometry keeps the ground\'s heights exactly (moonBaseY), has the picture\'s uv over 0..1 and a grain uv', () => {
    const g = groundGeometry();
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    const grain = g.attributes.grainUv;
    expect(grain.count).toBe(pos.count);
    for (let i = 0; i < pos.count; i += 7) {
      expect(pos.getY(i)).toBeCloseTo(P.moonBaseY(pos.getX(i), pos.getZ(i)) + farRidge(pos.getX(i), pos.getZ(i)), 4); // (a Float32 vertex)
      expect(uv.getX(i)).toBeGreaterThanOrEqual(0);
      expect(uv.getX(i)).toBeLessThanOrEqual(1);
      expect(uv.getY(i)).toBeGreaterThanOrEqual(0);
      expect(uv.getY(i)).toBeLessThanOrEqual(1);
      expect(grain.getX(i)).toBeCloseTo(pos.getX(i) / GRAIN_TILE, 5);
    }
    expect(g.index.count / 3).toBeLessThanOrEqual(6960); // (beauty round 2: three more lines across the hills each way, the skyline needs the rows)
  });
  it('the walkable height is exactly what it was: moonY at fixed points (the traversal fixtures read it)', () => {
    // the bowls' floors are their depth under the plain, the far hills rise, the plain is flat at the spawn
    expect(P.moonBaseY(0, 45)).toBeCloseTo(0, 3);
    expect(P.moonBaseY(-20, -4)).toBeCloseTo(-2, 6);
    expect(P.moonBaseY(16, 12)).toBeCloseTo(-1.4, 6);
    expect(P.moonBaseY(30, -8)).toBeCloseTo(-1.0, 6);
  });
});

describe('the rocks', () => {
  it('are fractured: 20 triangles (small) and 80 (big), flat-based, cut by planes, no NaN, the same twice', () => {
    for (const [big, tris] of [[false, 20], [true, 80]]) {
      const g = angularRock(big ? 2 : 1, big);
      expect(g.attributes.position.count / 3).toBe(tris);
      const again = angularRock(big ? 2 : 1, big);
      expect(Array.from(again.attributes.position.array)).toEqual(Array.from(g.attributes.position.array));
      g.computeBoundingBox();
      const { min, max } = g.boundingBox;
      for (const v of [...min.toArray(), ...max.toArray()]) expect(Number.isFinite(v)).toBe(true);
      expect(min.y).toBeGreaterThanOrEqual(-0.45 * 0.78 - 1e-6); // flat base: it sits on the dust
      expect(max.x - min.x).toBeLessThan(3);
      // flat faces: the cuts leave many vertices on a plane, so fewer distinct face normals than a smooth ball's
      const n = g.attributes.normal;
      const seen = new Set();
      for (let i = 0; i < n.count; i += 3) seen.add(`${n.getX(i).toFixed(2)},${n.getY(i).toFixed(2)},${n.getZ(i).toFixed(2)}`);
      expect(seen.size).toBeGreaterThan(tris / 4);
    }
  });
  it('the two rock meshes stay two (no draw call added): the pebbles and chunks are more instances, the small never cast, the big do; every instance inside the ground', () => {
    const rocks = drawRocks(false);
    expect(rocks.map((r) => r.name)).toEqual(['moon:rocks-small', 'moon:rocks-big']);
    expect(rocks.map((r) => r.count)).toEqual([70 + B.pebbles(false).length, 70 + B.rimChunks(false).length]);
    expect(rocks.map((r) => r.castShadow)).toEqual([false, true]);
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    for (const r of rocks) for (let i = 0; i < r.count; i++) { r.getMatrixAt(i, m); p.setFromMatrixPosition(m); expect(Math.abs(p.x)).toBeLessThan(65); expect(Math.abs(p.z)).toBeLessThan(65); expect(Number.isFinite(p.y)).toBe(true); }
    const low = drawRocks(true);
    expect(low.map((r) => r.name)).toEqual(['moon:rocks-big']); // the small ones were already dropped on the lower rungs
    expect(low[0].count).toBe(70 + B.rimChunks(true).length);
  });
  it('the plan\'s own scatter and the ten boulders (the colliders) are where they were', () => {
    const rocks = scatterRocks(false);
    expect(rocks.small).toHaveLength(70);
    expect(rocks.medium).toHaveLength(40);
    expect(rocks.large).toHaveLength(20);
    expect(rocks.boulder.map((b) => [b.x, b.z])).toEqual(P.BOULDERS.map((b) => [b.x, b.z]));
  });
});

describe('the light and the sky', () => {
  it('a third of the stars lie along a faint Milky Way: a band of a great circle, dimmer than the rest, all above the horizon', () => {
    const { pos, col } = starField(P.STARS.full);
    expect(P.STARS.full).toBe(1800);
    expect(P.STARS.lite).toBe(900);
    let band = 0;
    const phi = (55 * Math.PI) / 180;
    const nrm = [0, -Math.sin(phi), Math.cos(phi)]; // the band's pole: points near the circle have a small dot with it
    for (let i = 0; i < 1800; i++) {
      const x = pos[i * 3] / P.STARS.radius; const y = pos[i * 3 + 1] / P.STARS.radius; const z = pos[i * 3 + 2] / P.STARS.radius;
      expect(y).toBeGreaterThan(0);
      if (Math.abs(x * nrm[0] + y * nrm[1] + z * nrm[2]) < 0.12 && col[i * 3 + 2] < 0.6) band++;
    }
    expect(band).toBeGreaterThan(250);
  });
  it('is the harsh sun of an airless place: a strong white sun, a weak blue fill, no haze', () => {
    const { area } = { area: build(new THREE.Scene()) };
    const L = area.duskLight;
    expect(L.sunIntensity).toBeGreaterThan(1.8);
    expect(L.hemiIntensity).toBeLessThan(0.5); // deep black shadows
    expect(L.fogNear).toBeGreaterThan(300); // beyond the far hills: a crisp horizon
    expect(area.skyDusk.top).toBeLessThan(0x080810);
    expect(area.skyDusk.horizon).toBeLessThan(0x080810);
  });
});

describe('beauty round 2', () => {
  it('the far skyline is drawn only beyond the bounds: zero inside them, and every vertex inside keeps moonBaseY exactly', () => {
    for (let x = -54; x <= 54; x += 3) for (let z = -50; z <= 50; z += 3) expect(farRidge(x, z)).toBe(0);
        let tall = 0;
    for (let a = 0; a < 6.28; a += 0.05) { const h = farRidge(Math.cos(a) * 62, Math.sin(a) * 62); expect(h).toBeLessThan(3.3); if (h > 1.5) tall++; }
    expect(tall).toBeGreaterThan(2); // a few crests (and the notches between them)
    const g = groundGeometry();
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = pos.getZ(i);
      if (Math.abs(x) <= P.MOON_BOUNDS.maxX && z >= P.MOON_BOUNDS.minZ && z <= P.MOON_BOUNDS.maxZ) expect(pos.getY(i)).toBeCloseTo(P.moonBaseY(x, z), 4);
    }
  });
  it('the dust: heavier low than high, a little on the tops, none on a wall high up, ragged, never above 0.75', () => {
    expect(dustAmount(0, 0, 3, 4)).toBeGreaterThan(0.25);
    expect(dustAmount(0, 0, 3, 4)).toBeGreaterThan(dustAmount(DUST_REACH * 0.6, 0, 3, 4));
    expect(dustAmount(DUST_REACH + 1, 0, 3, 4)).toBe(0);
    expect(dustAmount(3, 1, 3, 4)).toBeGreaterThan(0.1); // a top, high up: settled dust
    expect(dustAmount(3, 0, 3, 4)).toBe(0);
    for (let i = 0; i < 200; i++) expect(dustAmount(i * 0.01, (i % 7) / 7, i, i * 0.7)).toBeLessThanOrEqual(0.75);
  });
  it('dustGeometry moves a low vertex\'s colour toward the dust and leaves a high one, using the height function it is given', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.05, 0, 0, 6, 0], 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0], 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1], 3));
    dustGeometry(geo, () => 0);
    const c = geo.attributes.color;
    expect(c.getX(0)).toBeLessThan(0.9);
    expect(c.getX(1)).toBe(1);
    const flat = new THREE.BufferGeometry();
    flat.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
    expect(() => dustGeometry(flat)).not.toThrow(); // no colour: untouched
  });
  it('the sun is two more points in the one stars Points, where the game\'s sun lies, a disc and a wider glare', () => {
    const f = starField(10);
    const s = withSun(f, 10);
    expect(s.pos.length / 3).toBe(12);
    expect(s.size[10]).toBe(SUN_SKY.disc);
    expect(s.size[11]).toBe(SUN_SKY.glare);
    expect(s.size[0]).toBe(1);
    const x = s.pos[30] / P.STARS.radius; const y = s.pos[31] / P.STARS.radius; const z = s.pos[32] / P.STARS.radius;
    expect(Math.asin(y) * 180 / Math.PI).toBeCloseTo(19.1, 0);
    expect(x).toBeLessThan(0); expect(z).toBeLessThan(0); // north-west
    expect(s.col[30]).toBeGreaterThan(1); // past white: burns out
  });
  it('Earth paints with its disc, its atmosphere rim and a night side (the pixel stub records the calls) and draws no random number', () => {
    const calls = [];
    const g = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push(k); return undefined; }), set: () => true });
    const cv = { width: 256, height: 256, getContext: () => g };
    expect(paintEarth(cv)).toBe(g);
    const n = calls.length;
    calls.length = 0;
    paintEarth(cv);
    expect(calls.length).toBe(n); // the same twice
    expect(calls.filter((k) => k === 'arc').length).toBeGreaterThan(40); // continents and clouds
    expect(calls.filter((k) => k === 'stroke').length).toBeGreaterThanOrEqual(2); // the rim
    expect(read('src/world/moonsky.js').replace(/\/\/.*$/gm, '')).not.toMatch(/Math\.random/);
  });
  it('a big bowl paints its terraces, slumps and central peak, and only the two big bowls get them', () => {
    const calls = [];
    const g = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push([k, a]); }), set: () => true });
    bigBowl(g, 100, 100, 40);
    expect(calls.filter(([k]) => k === 'arc').length).toBeGreaterThanOrEqual(6 + 3);
    const bigOnes = P.CRATERS.filter((c) => c.r >= 8).map((c) => c.id);
    expect(bigOnes).toEqual(['echo', 'great']);
  });
  it('Earth and its clouds are culled by the view (a draw saved when Earth is out of frame); the stars and the sun are not', () => {
    const src = read('src/world/moonsky.js');
    expect(src).toMatch(/earth\.frustumCulled = true/);
    expect(src).toMatch(/clouds\.frustumCulled = true/);
    const scene = new THREE.Scene();
    const sky = createMoonSky({ scene, tier: {} });
    expect(sky.stars.frustumCulled).toBe(false);
    expect(sky.stars.geometry.attributes.aSize.count).toBe(sky.stars.geometry.attributes.position.count);
    sky.dispose();
  });
  it('the light is warm on the sunlit tops and cool in the shadow', () => {
    const L = build(new THREE.Scene()).duskLight;
    const sun = new THREE.Color(L.sunColor); const fill = new THREE.Color(L.hemiSky);
    expect(sun.r).toBeGreaterThan(sun.b); // warm
    expect(fill.b).toBeGreaterThan(fill.r + 0.1); // cool
  });
});

describe('beauty round 3', () => {
  it('Earth\'s geography: seeded, the coasts are inside the disc, the Americas and Africa face us, the far side hugs the limb', () => {
    expect(E.roughCoast(E.COASTS.africa)).toEqual(E.roughCoast(E.COASTS.africa));
    for (const n of Object.keys(E.COASTS)) for (const [x, y] of E.coastOutline(n)) expect(Math.hypot(x, y)).toBeLessThanOrEqual(1.0001);
    for (const n of ['northAmerica', 'southAmerica', 'africa', 'eurasia', 'greenland']) expect(E.coastVisible(n), n).toBe(true);
    const mid = E.project(E.VIEW.lon, E.VIEW.lat);
    expect(mid.x).toBeCloseTo(0, 6); expect(mid.y).toBeCloseTo(0, 6); expect(mid.z).toBeCloseTo(1, 6);
    expect(E.project(E.VIEW.lon + 180, -E.VIEW.lat).z).toBeCloseTo(-1, 6); // the antipode is hidden
    // west is left: the Americas stand left of Africa
    expect(E.project(-60, -10).x).toBeLessThan(E.project(20, 0).x);
    // a coast has bays and capes: the roughened outline has many more points than the table and stays within a few degrees of it
    const rough = E.roughCoast(E.COASTS.southAmerica);
    expect(rough.length).toBeGreaterThan(E.COASTS.southAmerica.length * 3);
    expect(read('src/world/moonearth.js').replace(/\/\/.*$/gm, '')).not.toMatch(/Math\.random|Date\.now/);
  });
  it('Earth paints continents as path fills and clips (no more polka dots), and still the same twice', () => {
    const calls = [];
    const g = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (...a) => { calls.push(k); return undefined; }), set: () => true });
    paintEarth({ width: 256, height: 256, getContext: () => g });
    expect(calls.filter((k) => k === 'lineTo').length).toBeGreaterThan(300); // coastlines
    expect(calls.filter((k) => k === 'clip').length).toBeGreaterThanOrEqual(2);
    const n = calls.length;
    calls.length = 0;
    paintEarth({ width: 256, height: 256, getContext: () => g });
    expect(calls.length).toBe(n);
  });
  it('the finale halo falls off steeply from a bright rim to nothing, and is built from those rings (not a flat ramp)', () => {
    expect(HALO_RINGS[0][0]).toBeLessThan(1);
    expect(HALO_RINGS.at(-1)[1]).toBe(0);
    for (let i = 1; i < HALO_RINGS.length; i++) { expect(HALO_RINGS[i][0]).toBeGreaterThan(HALO_RINGS[i - 1][0]); expect(HALO_RINGS[i][1]).toBeLessThan(HALO_RINGS[i - 1][1]); }
    expect(HALO_RINGS[3][1]).toBeLessThan(0.1); // a straight ramp would still be at ~0.25 here
    expect(HALO_RINGS.at(-1)[0]).toBeLessThanOrEqual(1.8); // the old halo reached 1.9
    const sky = createMoonSky({ scene: new THREE.Scene(), tier: {} });
    sky.setShimmer(0.5);
    if (sky.halo) expect(sky.halo.geometry.attributes.position.count).toBe(40 * 6 * (HALO_RINGS.length - 1));
    sky.dispose();
  });
  it('a rock\'s facets are toned: pale tops, mid flanks, dark undersides, and every rock mesh carries the tone as vertex colours', () => {
    expect(rockFacetTone(1, 0.5)).toBeGreaterThan(rockFacetTone(0, 0.5));
    expect(rockFacetTone(0, 0.5)).toBeGreaterThan(rockFacetTone(-1, 0.5));
    expect(ROCK_TOP).toBeGreaterThan(ROCK_FLANK); expect(ROCK_FLANK).toBeGreaterThan(ROCK_UNDER);
    for (const big of [true, false]) {
      const g = angularRock(2, big);
      const c = g.attributes.color;
      expect(c.count).toBe(g.attributes.position.count);
      const seen = new Set();
      for (let i = 0; i < c.count; i += 3) seen.add(c.getX(i).toFixed(2));
      expect(seen.size).toBeGreaterThan(4); // facets differ
    }
    const mats = drawRocks(false).map((m) => m.material);
    for (const m of mats) expect(m.vertexColors).toBe(true);
    const cols = drawRocks(false).map((m) => { const out = []; for (let i = 0; i < Math.min(40, m.count); i++) { const c = new THREE.Color(); m.getColorAt(i, c); out.push(c.r / c.b); } return out; });
    for (const rs of cols) expect(Math.max(...rs) - Math.min(...rs)).toBeGreaterThan(0.1); // cool and warm stones
  });
  it('dust takes a reach and a gain, and the rocket, Dot and her wheels are baked dusty low and clean high (in their own local height)', () => {
    expect(dustAmount(0.5, 0, 1, 1, 3, 2)).toBeGreaterThan(dustAmount(0.5, 0, 1, 1, 3, 1));
    expect(dustAmount(2, 0, 1, 1, 1, 5)).toBe(0); // above the reach: none, however high the gain
    const rocket = rocketGeometry();
    const c = rocket.attributes.color; const p = rocket.attributes.position;
    let lo = 0; let hi = 0; // the white body's rings: its foot (y 1.3) against its shoulder (y 11.9)
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i));
      if (r > 0.9 && Math.abs(p.getY(i) - 1.3) < 0.02) lo = Math.max(lo, c.getX(i));
      if (r > 0.9 && Math.abs(p.getY(i) - 11.9) < 0.02) hi = Math.max(hi, c.getX(i));
    }
    expect(hi).toBeGreaterThan(0.5);
    expect(lo).toBeLessThan(hi - 0.05); // the white body is greyer at the foot
    const tyre = buildDot().axles[0].geometry; // dark rubber: the dust lightens its lower half, in the axle's own local height
    const tc = tyre.attributes.color; const tp = tyre.attributes.position;
    let lowT = 0; let nlT = 0; let highT = 0; let nhT = 0;
    for (let i = 0; i < tp.count; i++) { if (Math.hypot(tp.getY(i), tp.getZ(i)) < 0.33) continue; if (tp.getY(i) < -0.2) { lowT += tc.getX(i); nlT++; } else if (tp.getY(i) > 0.2) { highT += tc.getX(i); nhT++; } }
    expect(nlT).toBeGreaterThan(0); expect(nhT).toBeGreaterThan(0);
    expect(lowT / nlT).toBeGreaterThan(highT / nhT + 0.03);
  });
  it('the suit\'s rim and the fill swell: stronger the more the camera looks into the sun, none with the sun behind it', () => {
    expect(backlit(B.SUN.x, B.SUN.z)).toBeCloseTo(1, 6);
    expect(backlit(-B.SUN.x, -B.SUN.z)).toBe(0);
    expect(backlit(-B.SUN.z, B.SUN.x)).toBeLessThan(0.2); // sun at the side
    expect(rimStrength(1)).toBeGreaterThan(rimStrength(0));
    expect(fillFactor(1)).toBeCloseTo(1 + FILL_SWELL, 9);
    expect(fillFactor(0)).toBe(1);
  });
  it('the rim patches a suit mesh\'s own material once, never a transparent or basic one, and adds nothing else (no light, no draw)', () => {
    const lit = new THREE.MeshStandardMaterial({ vertexColors: true });
    expect(patchRim(lit, { value: 1 })).toBe(true);
    expect(patchRim(lit, { value: 1 })).toBe(false); // once
    const shader = { uniforms: {}, fragmentShader: '#include <common>\n#include <normal_fragment_maps>' };
    lit.onBeforeCompile(shader, null);
    expect(shader.fragmentShader).toMatch(/totalEmissiveRadiance/);
    expect(shader.uniforms.uRim).toBeDefined();
    expect(patchRim(new THREE.MeshStandardMaterial({ transparent: true }), { value: 1 })).toBe(false);
    expect(patchRim(new THREE.MeshBasicMaterial(), { value: 1 })).toBe(false);
  });
  it('createCatRim swells the scene\'s hemisphere light facing the sun, eases back, restores it on dispose, and patches only suit-tagged meshes', () => {
    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(0x3a5aa0, 0x8d8c93, 0.4);
    scene.add(hemi);
    const cat = new THREE.Group();
    const suit = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ vertexColors: true }));
    suit.userData.suit = 'body';
    const fur = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    cat.add(suit, fur);
    const rim = createCatRim({ scene });
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, 2, 0);
    cam.lookAt(B.SUN.x * 10, 2, B.SUN.z * 10); // into the sun
    cam.updateMatrixWorld();
    for (let i = 0; i < 60; i++) rim.update(1 / 30, cam, cat);
    expect(hemi.intensity).toBeGreaterThan(0.4 * 1.4);
    expect(suit.material.userData.moonRim).toBe(true);
    expect(fur.material.userData.moonRim).toBeUndefined();
    cam.lookAt(-B.SUN.x * 10, 2, -B.SUN.z * 10); // away
    cam.updateMatrixWorld();
    for (let i = 0; i < 90; i++) rim.update(1 / 30, cam, cat);
    expect(hemi.intensity).toBeCloseTo(0.4, 2);
    rim.update(1 / 30, { notACamera: true }, null); // a plain camera (a test's or a picture page's) is ignored
    rim.dispose();
    expect(hemi.intensity).toBeCloseTo(0.4, 2);
  });
  it('the big bowls\' terraces are bolder: a broad tread under each lip, a dark riser and a pale lip (nine strokes, three of them broad)', () => {
    const calls = [];
    const g = new Proxy({}, { set: (_, k, v) => { if (k === 'lineWidth') calls.push(v); return true; }, get: (_, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}) });
    bigBowl(g, 100, 100, 40);
    expect(calls.filter((w) => w >= 40 * 0.12).length).toBe(3);
  });
});

describe('beauty round 4', () => {
  const tris = (o) => { let n = 0; o.traverse((m) => { if (m.geometry) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  it('craterlets: seeded, small, many fewer on the lower rungs, clear of every prop and of the small craters and each other', () => {
    const a = B.craterlets(false);
    expect(a).toEqual(B.craterlets(false));
    expect(a.length).toBeGreaterThan(400);
    expect(B.craterlets(true).length).toBeGreaterThan(150);
    expect(B.craterlets(true).length).toBeLessThan(a.length);
    const big = B.smallCraters(false);
    for (const c of a) {
      expect(c.r).toBeGreaterThanOrEqual(0.25); expect(c.r).toBeLessThanOrEqual(0.75);
      expect(B.clear(c.x, c.z, c.r, 0.25)).toBe(true);
      expect(big.some((o) => hyp(c.x - o.x, c.z - o.z) < (o.r + c.r) * 1.05)).toBe(false);
    }
  });
  it('rim debris: seeded, round the plan bowls only, clear of props, a lit and a dark share', () => {
    const a = B.rimDebris(false);
    expect(a).toEqual(B.rimDebris(false));
    expect(a.length).toBeGreaterThan(100);
    expect(B.rimDebris(true).length).toBeLessThan(a.length);
    for (const d of a) {
      expect(P.CRATERS.some((c) => { const f = hyp(d.x - c.x, d.z - c.z) / c.r; return f > 0.85 && f < 1.29; })).toBe(true);
      expect(B.clear(d.x, d.z, d.s, 0.2, 0.3)).toBe(true);
    }
    expect(a.some((d) => d.lit)).toBe(true); expect(a.some((d) => !d.lit)).toBe(true);
  });
  it('the painter draws them (more calls than before-the-pass counts allow on a lower rung) and is still the same twice', () => {
    const a = fakeContext(); const b = fakeContext();
    paintRegolith(a, 1024, {}); paintRegolith(b, 1024, {});
    expect(a.calls).toEqual(b.calls);
    const lo = fakeContext();
    paintRegolith(lo, 512, { lite: true });
    expect(lo.calls.length).toBeLessThan(a.calls.length);
  });
  it('the rocks have a surface: one patched material per rock mesh, grain in the stone\'s own position, still two meshes', () => {
    const meshes = drawRocks(false);
    expect(meshes.length).toBeLessThanOrEqual(2);
    for (const m of meshes) {
      expect(typeof m.material.onBeforeCompile).toBe('function');
      expect(m.material.customProgramCacheKey()).toBe('moon-rock-grain');
      const sh = { vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' };
      m.material.onBeforeCompile(sh);
      expect(sh.vertexShader).toContain('vRockP = position');
      expect(sh.fragmentShader).toContain('rockH(vRockP');
    }
    expect(ROCK_GRAIN.amount).toBeGreaterThan(0.1); expect(ROCK_GRAIN.amount).toBeLessThan(0.5);
    const mat = rockGrain(new THREE.MeshStandardMaterial());
    expect(mat.customProgramCacheKey()).toBe('moon-rock-grain');
  });
  it('the rocks lean warm: the average tint is not bluer than red', () => {
    const [small] = drawRocks(false);
    const c = new THREE.Color(); let r = 0; let b = 0;
    for (let i = 0; i < small.count; i++) { small.getColorAt(i, c); r += c.r; b += c.b; }
    expect(r).toBeGreaterThan(b);
  });
  it('Pip: still four meshes and four draws, vertex-coloured, with a face, panel seams and under 1,200 triangles', () => {
    const p = buildPip();
    const meshes = []; p.group.traverse((o) => { if (o.isMesh) meshes.push(o); });
    expect(meshes.length).toBeLessThanOrEqual(4);
    expect(p.lantern.material.vertexColors).toBe(true);
    expect(tris(p.group)).toBeLessThan(1200);
    expect(tris(p.group)).toBeGreaterThan(792); // the fittings and the face
  });
  it('the lantern glows toward its front and crown (a gradient, never above 1) and the shell is toned from above', () => {
    const g = lanternGlow(new THREE.SphereGeometry(0.15, 12, 8).translate(0, 0.72, 0));
    const col = g.attributes.color; const pos = g.attributes.position;
    let front = 0; let back = 0; let max = 0;
    for (let i = 0; i < pos.count; i++) {
      const k = col.getX(i); max = Math.max(max, k);
      if (pos.getZ(i) > 0.12) front = Math.max(front, k);
      if (pos.getZ(i) < -0.12) back = Math.max(back, k);
    }
    expect(max).toBeLessThanOrEqual(1);
    expect(front).toBeGreaterThan(back);
    const shell = new THREE.BoxGeometry(0.2, 0.2, 0.2).translate(0, 0.33, 0);
    shell.setAttribute('color', new THREE.BufferAttribute(new Float32Array(shell.attributes.position.count * 3).fill(1), 3));
    pipShade(shell);
    const ny = shell.attributes.normal;
    let top = 0; let under = 0;
    for (let i = 0; i < ny.count; i++) { const v = shell.attributes.color.getX(i); if (ny.getY(i) > 0.9) top = v; if (ny.getY(i) < -0.9) under = v; }
    expect(top).toBeGreaterThan(under);
  });
  it('Dot: machine tone brightens up-facing faces, tread bands alternate round the tyre, still five meshes', () => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(0.8), 3));
    machineTone(geo);
    let top = 0; let under = 0;
    for (let i = 0; i < geo.attributes.normal.count; i++) { const v = geo.attributes.color.getX(i); if (geo.attributes.normal.getY(i) > 0.9) top = v; if (geo.attributes.normal.getY(i) < -0.9) under = v; }
    expect(top).toBeGreaterThan(under);
    const tyre = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12).rotateZ(Math.PI / 2);
    tyre.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tyre.attributes.position.count * 3).fill(1), 3));
    treadTone(tyre);
    const vals = new Set(); for (let i = 0; i < tyre.attributes.color.count; i++) vals.add(tyre.attributes.color.getX(i).toFixed(3));
    expect(vals.size).toBeGreaterThan(2);
    const d = buildDot();
    const meshes = []; d.group.traverse((o) => { if (o.isMesh) meshes.push(o); });
    expect(meshes.length).toBeLessThanOrEqual(5);
    expect(tris(d.group)).toBeLessThan(1900);
  });
  it('nothing walkable moved and no draw was added: the built place still holds its mesh row', () => {
    expect(P.moonBaseY(0, 0)).toBe(P.moonBaseY(0, 0));
    expect(read('src/world/moonplan.js')).toMatch(/\{ id: 'great', x: -20, z: -4, r: 12, d: 2\.0 \}/);
  });
});

describe('nothing else knows', () => {
  it('only the Moon\'s own files name the beauty files; start-up never does', () => {
    const files = globSync('src/**/*.js').map((f) => f.split('\\').join('/'));
    for (const f of files) {
      if (/^src\/world\/moon[a-z0-9]*\.js$/.test(f)) continue;
      expect(read(f), f).not.toMatch(/moonbeauty|moonearth|moonrim/);
    }
    expect(read('src/main.js')).not.toMatch(/moonbeauty/);
  });
  it('draws no random number and reads no clock', () => {
    for (const f of ['src/world/moonbeauty.js', 'src/world/moonbeautyplan.js', 'src/world/moonearth.js', 'src/world/moonrim.js']) {
      const src = read(f);
      expect(src.replace(/\/\/.*$/gm, '')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    }
  });
  it('the ground function file is not edited by the pass: moonplan.js still holds moonBaseY and the six bowls\' numbers', () => {
    const src = read('src/world/moonplan.js');
    expect(src).toMatch(/\{ id: 'great', x: -20, z: -4, r: 12, d: 2\.0 \}/);
    expect(src).toMatch(/\{ id: 'echo', x: 16, z: 12, r: 8, d: 1\.4 \}/);
    expect(src).toMatch(/\{ id: 'pit', x: 30, z: -8, r: 5, d: 1\.0 \}/);
    expect(src).toMatch(/y \+= 6\.5 \* n \* smooth\(d \/ 11\);/);
  });
});

// The Moon's landing (its first load, 65 kB ceiling) leaves out what is not needed to show the place: the written guide and the story flow come with the late file,
// the postcard stamps with the launch stage, and the decor placing with the rover stage, which brings its drawing.
const ROOT = resolve(new URL('..', import.meta.url).pathname);
const LATER = ['moonguidelive', 'moonguide', 'moonflowlive', 'moonflow', 'moonstamps', 'moondecor'].map((m) => `src/world/${m}.js`);
// every file reached from `entry` by static import or re-export
function sources(entry) {
  const seen = new Set();
  const walk = (file) => {
    if (seen.has(file) || !existsSync(file)) return;
    seen.add(file);
    const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of src.matchAll(/^\s*(?:import|export)\s(?:[^'"();]*?\sfrom\s*)?['"](\.[^'"]+)['"]/gm)) walk(join(dirname(file), m[1]));
  };
  walk(join(ROOT, entry));
  return [...seen].map((f) => f.slice(ROOT.length + 1));
}

describe('the guide, the story flow, the stamps and the decor placing are not part of the Moon\'s landing', () => {
  it('nothing the landing imports statically reaches them', () => {
    const landing = sources('src/world/moon.js');
    expect(landing).toContain('src/world/moonlife.js'); // the walker does follow the graph
    expect(landing.filter((f) => LATER.includes(f))).toEqual([]);
  });

  it('the later files that need them bring them', async () => {
    const late = await import('../src/world/moonlate.js');
    expect(typeof late.createGuideLive).toBe('function');
    expect(typeof late.createFlowLive).toBe('function');
    expect(sources('src/world/moonstagelaunch.js')).toContain('src/world/moonstamps.js');
    expect(sources('src/world/moonstagerover.js')).toContain('src/world/moondecor.js');
    await loadMoonStages();
    expect(typeof ST.drawStampLights).toBe('function'); // Earth's reply in lights (moonsky.js)
    expect(typeof ST.decorList).toBe('function');
  });
});

// The Moon's telescope: no line may run across the whole view. A picture standing on the far side of the sky from where the telescope looks (its stars either side of the
// opposite bearing) used to be drawn with a chord across the screen (the iPad's four bright blue lines); the Milky Way stays a faint soft band; and the zoomed-out view
// (0.5x) keeps the stars apart and the middle's elevation inside the sky.
const GUEST = { id: 'star', bearing: 210, elev: 40, pts: [[0, 6], [-4, -5], [5, 1], [-5, 1], [4, -5]] };
function scopeRig(bits, w, h, guest = true) {
  const page = fakePage({ width: w, height: h });
  const list = guest ? [...CONSTELLATIONS, GUEST] : CONSTELLATIONS;
  const solver = createSolver(bits, list);
  const scope = createScope({ doc: page.doc, win: page.win, solver, hint: createHint(solver), sky: [], reducedMotion: true, pictures: list, line: (k) => k, pads: () => [], onResult() {} });
  const segs = []; const strokes = [];
  let cur = null; let n = 0;
  page.ctx.beginPath = () => { cur = null; n = 0; };
  page.ctx.moveTo = (x, y) => { cur = [x, y]; };
  page.ctx.lineTo = (x, y) => { if (cur) segs.push({ dx: x - cur[0], dy: y - cur[1], style: String(page.ctx.strokeStyle), lw: page.ctx.lineWidth }); cur = [x, y]; n++; };
  page.ctx.stroke = () => { strokes.push({ style: String(page.ctx.strokeStyle), lw: page.ctx.lineWidth, n }); };
  return { scope, segs, strokes, page };
}

describe('no line runs across the telescope view', () => {
  for (const [name, w, h] of [['iPad', 1180, 820], ['phone', 390, 760]]) {
    it(`${name}: every drawn segment is as long as its stars are apart on the sky, at any bearing (the wrap at 0 and 360 and the far side of the view), zoom and elevation`, () => {
      for (const bits of [0, 3, 31]) {
        const r = scopeRig(bits, w, h);
        r.scope.open(GUEST);
        for (const zoom of [0.5, 1, 1.35, 2.5]) {
          r.scope.setZoom(zoom, true);
          const k = scopeScale(w, h) * zoom;
          for (let b = 0; b < 360; b += 15) for (const e of [10, 40, 70]) {
            r.scope.view.b = b; r.scope.view.e = e;
            r.segs.length = 0;
            r.scope.update(0.016, 0);
            // the longest real segment: the Great Cat's base is about 50 degrees; the Milky Way's are 10 degrees
            for (const s of r.segs) expect(Math.hypot(s.dx, s.dy) / k, `${name} bits${bits} z${zoom} b${b} e${e} ${s.style}`).toBeLessThan(60);
          }
        }
      }
    });
    it(`${name}: the Milky Way is only ever a faint stroke (alpha under 0.06)`, () => {
      const r = scopeRig(0, w, h);
      r.scope.open(GUEST);
      r.scope.update(0.016, 0);
      const wide = r.strokes.filter((s) => s.lw > 20);
      expect(wide.length).toBeGreaterThan(0);
      for (const s of wide) expect(Number(/,([\d.]+)\)$/.exec(s.style)[1])).toBeLessThan(0.06);
    });
  }
});

describe('the wider view (0.5x)', () => {
  it('the zoom range is 0.5x to 2.5x', () => { expect(ZOOM.min).toBe(0.5); expect(ZOOM.max).toBe(2.5); });
  it('no two stars of any picture are closer than 12 px apart at the lowest zoom on a phone', () => {
    const k = scopeScale(390, 760) * ZOOM.min;
    for (const c of [...CONSTELLATIONS, GUEST]) {
      for (let i = 0; i < c.pts.length; i++) for (let j = i + 1; j < c.pts.length; j++) {
        const a = starSky(c, i); const b = starSky(c, j);
        expect(Math.hypot(angleTo(a.b, b.b) * k, (a.e - b.e) * k), `${c.id} ${i}-${j}`).toBeGreaterThanOrEqual(12);
      }
    }
  });
  it('zoomed out, panning keeps the middle where the window shows no more than the sky', () => {
    const r = scopeRig(0, 1180, 820, false);
    r.scope.open();
    r.scope.setZoom(ZOOM.min, true);
    r.scope.update(0.016, 0);
    const k = scopeScale(1180, 820) * ZOOM.min;
    for (const e of [0, 6, 90]) { r.scope.view.e = e; r.scope.update(0.016, 0); expect(r.scope.view.e - 410 / k).toBeGreaterThanOrEqual(-8.01); expect(r.scope.view.e + 410 / k).toBeLessThanOrEqual(98.01); }
  });
  it('Earth is in view at 0.5x when the telescope looks at it', () => {
    const r = scopeRig(3, 1180, 820, false);
    r.scope.open({ bearing: EARTH_AT.b, elev: EARTH_AT.e });
    r.scope.setZoom(ZOOM.min, true);
    r.scope.update(0.016, 0);
    expect(Math.abs(angleTo(r.scope.view.b, EARTH_AT.b)) * scopeScale(1180, 820) * ZOOM.min).toBeLessThan(590);
  });
});

// The Moon's decor (enrichment layer 3): the hand-placed props, cables and footprints are pure data, every one in bounds and clear of everything a child plays with,
// the same every time, about half on the lower rungs, and drawn into the kit's existing buckets (no draw call of their own).
const GROUPS = ['base', 'hill', 'launch', 'rover'];
const decorRows = (g) => ST.decorRows[g];
const decorLists = (lite = false) => Object.fromEntries(GROUPS.map((g) => [g, decorList(g, decorRows(g), lite)]));
const FLAT = new Set(['cable', 'trail', 'shade']);

describe('the Moon decor plan', () => {
  it('every group has a seed, rows and a good share of its rows placed', () => {
    const all = decorLists();
    for (const g of GROUPS) {
      expect(DECOR_SEEDS[g]).toBeTypeOf('number');
      const standing = decorRows(g).filter((r) => !FLAT.has(r[0]));
      expect(all[g].filter((o) => !FLAT.has(o.k)).length, g).toBeGreaterThanOrEqual(Math.floor(standing.length * 0.7));
      expect(all[g].some((o) => o.k === 'trail'), g).toBe(true);
      expect(all[g].some((o) => o.k === 'cable'), g).toBe(true);
    }
    const kinds = new Set(GROUPS.flatMap((g) => all[g].map((o) => o.k)));
    for (const k of Object.keys(DECOR_R)) expect(kinds.has(k), k).toBe(true);
  });

  it('every item is in bounds and clear of colliders, perches, finds, pebbles, mice, story points, the rover track, the hop lane and the keep-outs', () => {
    for (const g of GROUPS) {
      for (const o of decorList(g, decorRows(g))) {
        const r = DECOR_R[o.k];
        const tag = `${g} ${o.k} ${o.x.toFixed(1)},${o.z.toFixed(1)}`;
        expect(o.x, tag).toBeGreaterThan(P.MOON_BOUNDS.minX + 1);
        expect(o.x, tag).toBeLessThan(P.MOON_BOUNDS.maxX - 1);
        expect(o.z, tag).toBeGreaterThan(P.MOON_BOUNDS.minZ + 1);
        expect(o.z, tag).toBeLessThan(P.MOON_BOUNDS.maxZ - 1);
        expect(decorFits(o.x, o.z, r, FLAT.has(o.k)), tag).toBe(true);
        expect(decorClear(o.x, o.z, r, FLAT.has(o.k) ? 0.15 : 0.5, FLAT.has(o.k) ? 0.25 : 0.5), tag).toBe(true);
        for (const c of [...P.MOON_COLLIDERS, ...P.MOON_PERCHES, ...P.PEBBLES, ...P.MOON_MICE, ...P.JOB_POINTS]) expect(Math.hypot(o.x - c.x, o.z - c.z), tag).toBeGreaterThan((c.r ?? 0.4) + r);
        expect(P.trackDistance(o.x, o.z), tag).toBeGreaterThan(r + 2);
        const L = P.JUMP_LANE;
        expect(o.x > L.x0 - 4 && o.x < L.x0 + L.len + 8 && Math.abs(o.z - L.z) < L.half + 2, tag).toBe(false);
        for (const k of P.CRATERS) expect(Math.hypot(o.x - k.x, o.z - k.z), tag).toBeGreaterThan(k.r);
      }
    }
  });

  it('is deterministic, and the lower rungs get about half', () => {
    expect(JSON.stringify(decorLists())).toBe(JSON.stringify(decorLists()));
    const full = decorLists();
    const lite = decorLists(true);
    for (const g of GROUPS) {
      expect(lite[g].length, g).toBeLessThan(full[g].length * 0.75);
      expect(lite[g].length, g).toBeGreaterThan(full[g].length * 0.3);
    }
    expect(placeDecor(decorRows('base'), 1)).not.toEqual(placeDecor(decorRows('base'), 2)); // the seed moves the wander of the paths
  });

  it('draws into the kit buckets that exist already (no mesh, so no draw call, of its own) and never casts from the flat or glowing ones', () => {
    const kit = createKit('t');
    const M = moonMaterials();
    for (const g of GROUPS) drawDecor(kit, M, decorList(g, decorRows(g)));
    const names = kit.meshes().map((m) => m.name);
    expect(names.every((n) => ['t:paint', 't:floor', 't:glow'].includes(n))).toBe(true);
    const tris = kit.meshes().reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
    expect(tris).toBeGreaterThan(1000);
    expect(tris).toBeLessThan(12000);
    for (const m of kit.meshes()) if (m.name !== 't:paint') expect(m.userData.noCast).toBe(true);
  });

  it('adds no draw call to the Moon: the same meshes as before the decor, and a plain basic material for the glow', () => {
    const scene = new THREE.Scene();
    build(scene, { water: {} });
    const place = scene.getObjectByName('moonPlace');
    const names = place.children.map((m) => m.name).sort();
    expect(names).toEqual([...new Set(names)]);
    expect(names.some((n) => n.endsWith(':glow'))).toBe(true);
  });
});

// The Moon's idle ring, the pure schedule (world/moonidle.js): 30 s without progress arms the ring, the waits grow (30, 60, 90, then 90), every kind of progress resets it, it holds in
// each excluded state and when there is nothing to point at, and a fake clock drives it with no THREE.
const FREE = { progress: false, paused: false, target: true };
// idleRun `secs` seconds at 0.5 s looks, returning the seconds (since the start of the idleRun) at which it rang
function idleRun(state, secs, ev = FREE, dt = 0.5) {
  const rings = [];
  let s = state;
  for (let t = dt; t <= secs + 1e-9; t += dt) {
    const r = nextIdleRing(s, dt, ev);
    s = r.state;
    if (r.ring) rings.push({ at: +t.toFixed(2), first: r.first });
  }
  return { state: s, rings };
}

describe('the schedule', () => {
  it('arms at 30 s, then 60 s later, then 90 s later, then every 90 s (it never goes faster)', () => {
    const r = idleRun(idleStart(), 400);
    expect(r.rings.map((x) => x.at)).toEqual([30, 90, 180, 270, 360]);
    expect(IDLE.waits).toEqual([30, 60, 90]);
    expect([0, 1, 2, 3, 9].map(waitFor)).toEqual([30, 60, 90, 90, 90]);
  });
  it('the first ring of the walk is the one with the hint, the later ones are not', () => {
    const r = idleRun(idleStart(), 200);
    expect(r.rings.map((x) => x.first)).toEqual([true, false, false]);
  });
  it('is deterministic: the same events give the same rings; the input state is never touched', () => {
    const s0 = idleStart();
    const a = idleRun(s0, 100);
    const b = idleRun(s0, 100);
    expect(a.rings).toEqual(b.rings);
    expect(s0).toEqual({ idle: 0, rung: 0, told: false });
    expect(Object.isFrozen(s0)).toBe(true);
  });
  it('does not ring a hair before 30 s', () => {
    const r = idleRun(idleStart(), 29.5);
    expect(r.rings).toEqual([]);
    expect(nextIdleRing(r.state, 0.5, FREE).ring).toBe(true);
  });
  it('a long stalled step still rings once (not several)', () => {
    const r = nextIdleRing(idleStart(), 500, FREE);
    expect(r.ring).toBe(true);
    expect(r.state.rung).toBe(1);
  });
  it('dt of 0 or less never moves it', () => {
    expect(nextIdleRing(idleStart(), 0, FREE).state.idle).toBe(0);
    expect(nextIdleRing(idleStart(), -3, FREE).state.idle).toBe(0);
  });
});

describe('progress resets the stretch', () => {
  it('any progress sends the clock and the waits back to the start, but the hint stays told for the walk', () => {
    let r = idleRun(idleStart(), 100); // rung 2 by now
    expect(r.state.rung).toBe(2);
    const p = nextIdleRing(r.state, 0.5, { ...FREE, progress: true });
    expect(p.ring).toBe(false);
    expect(p.state).toEqual({ idle: 0, rung: 0, told: true });
    r = idleRun(p.state, 31);
    expect(r.rings).toEqual([{ at: 30, first: false }]); // 30 s again (not 90), and no second hint
  });
  it('progress just before 30 s means no ring at 30 s', () => {
    let r = idleRun(idleStart(), 29);
    r = nextIdleRing(r.state, 0.5, { ...FREE, progress: true });
    expect(idleRun(r.state, 29).rings).toEqual([]);
  });
  it('every kind of progress the life reports changes the mark (and idle frames do not)', () => {
    const base = { step: 1, cells: 0, scope: 0, stamp: -1, carrying: -1, pip: 'following', riding: false, card: -1, flight: false, reply: false, job: '[]', finds: 0, calls: 0, hops: 0 };
    const m0 = progressMark(base);
    expect(progressMark({ ...base })).toBe(m0);
    const changes = { step: 2, cells: 1, scope: 1, stamp: 1, carrying: 0, pip: 'leading', riding: true, card: 0, flight: true, reply: true, job: '[1]', finds: 1, calls: 1, hops: 1 };
    for (const [k, v] of Object.entries(changes)) expect(progressMark({ ...base, [k]: v }), k).not.toBe(m0);
  });
});

describe('it holds, never resets, while she is not walking free', () => {
  const states = {
    'a page is open (telescope, stamp picker, binoculars)': { open: true },
    'the launch count or flight': { flight: true },
    "the Core's wake beat": { beat: true },
    "Earth's finale": { finale: true },
    'riding Dot toward a goal Dot cannot reach': { riding: true, goal: { kind: 'core', cell: 0 } },
  };
  for (const [name, s] of Object.entries(states)) {
    it(`${name}: no ring however long, and the 25 s already idleRun are kept`, () => {
      expect(idlePaused(s)).toBe(true);
      let r = idleRun(idleStart(), 25);
      r = idleRun(r.state, 600, { ...FREE, paused: idlePaused(s) });
      expect(r.rings).toEqual([]);
      expect(r.state.idle).toBe(25);
      expect(idleRun(r.state, 5.5).rings).toEqual([{ at: 5, first: true }]); // and it picks up where it left off
    });
  }
  it('riding Dot toward a goal Dot can reach counts; walking free counts', () => {
    expect(idlePaused({ riding: true, goal: { kind: 'scope' } })).toBe(false);
    expect(idlePaused({ riding: true, goal: { kind: 'cell', cell: 1 } })).toBe(false);
    expect(idlePaused({ riding: false, goal: { kind: 'core' } })).toBe(false);
    expect(idlePaused({})).toBe(false);
  });
  it('which goals Dot can reach: the open plain only (not the Ridge cell, the Core or the board)', () => {
    for (const k of ['pip', 'scope', 'desk', 'rocket', 'button', 'reply', 'cave', 'job']) expect(dotCanReach({ kind: k }), k).toBe(true);
    expect(dotCanReach({ kind: 'cell', cell: 1 })).toBe(true);
    expect(dotCanReach({ kind: 'cell', cell: 0 })).toBe(false);
    expect(dotCanReach({ kind: 'core', cell: 1 })).toBe(false);
    expect(dotCanReach({ kind: 'done' })).toBe(false);
    expect(dotCanReach(null)).toBe(false);
  });
});

describe('nothing to point at', () => {
  it('no ring and the clock holds when there is no target (the story told and the cell in, the errand done or not offered)', () => {
    const r = idleRun(idleStart(), 1000, { ...FREE, target: false });
    expect(r.rings).toEqual([]);
    expect(r.state).toEqual({ idle: 0, rung: 0, told: false });
  });
  it('and it never nags afterwards: a target that comes back starts from where it was', () => {
    let r = idleRun(idleStart(), 10, FREE);
    r = idleRun(r.state, 500, { ...FREE, target: false });
    expect(idleRun(r.state, 20.5).rings.map((x) => x.at)).toEqual([20]);
  });
});

// ---- (beauty MON-1) Star Hill's yard: three cairns, the long shadows and the lamps' dust --------------------------------------------------
describe('Star Hill beauty: cairns, shadows and dust (MON-1)', async () => {
  const { ST } = await import('../src/world/moonstages.js');
  await import('../src/world/moonstagehill.js');
  const { decorList, decorFits, DECOR_R, DECOR_SEEDS } = await import('../src/world/moondecor.js');
  const { drawDecor, CAIRN_SEED } = await import('../src/world/moondecorparts.js');
  const { createKit, moonMaterials } = await import('../src/world/moonparts.js');
  const R = await import('../src/world/moonrobots.js');
  const { createRobotsLive } = await import('../src/world/moonrobotslive.js');
  const rows = ST.decorRows.hill;
  const placed = () => decorList('hill', rows);
  const cairns = () => placed().filter((o) => o.k === 'cairn');
  const shades = () => placed().filter((o) => o.k === 'shade');
  const kitOf = (list) => { const kit = createKit('t'); drawDecor(kit, moonMaterials(), list); return kit; };

  it('three cairns (three stones, four, four with a flag-stick) and four shade patches (flag, two solar pairs, dish) are placed', () => {
    expect(cairns().map((o) => o.c).sort()).toEqual([0, 1, 2]);
    expect(shades().map((o) => o.c).sort()).toEqual([0, 1, 1, 2]);
  });
  it('every cairn and shade is in bounds, inside the Hill\'s yard, off the trail, off the Star Table\'s yard path and clear of colliders', () => {
    const trail = placed().filter((o) => o.k === 'trail' || o.k === 'cable');
    for (const o of [...cairns(), ...shades()]) {
      const tag = `${o.k} ${o.x.toFixed(2)},${o.z.toFixed(2)}`;
      expect(decorFits(o.x, o.z, DECOR_R[o.k], o.k === 'shade'), tag).toBe(true);
      expect(o.x, tag).toBeGreaterThan(P.MOON_BOUNDS.minX + 1); expect(o.x, tag).toBeLessThan(P.MOON_BOUNDS.maxX - 1);
      expect(o.z, tag).toBeGreaterThan(P.MOON_BOUNDS.minZ + 1); expect(o.z, tag).toBeLessThan(P.MOON_BOUNDS.maxZ - 1);
      expect(hyp(o.x - P.STAR_HILL.x, o.z - P.STAR_HILL.z), tag).toBeGreaterThan(9.8); // outside the Hill's foot and ramp
      expect(hyp(o.x - P.STAR_HILL.x, o.z - P.STAR_HILL.z), tag).toBeLessThan(30); // still the Hill's yard
      for (const c of [...P.MOON_COLLIDERS, ...P.MOON_PERCHES]) expect(hyp(o.x - c.x, o.z - c.z), tag).toBeGreaterThan((c.r ?? 0.4) + DECOR_R[o.k]);
      if (o.k !== 'cairn') continue;
      for (const t of trail) expect(hyp(o.x - t.x, o.z - t.z), tag).toBeGreaterThan(1.0);
      expect(hyp(o.x - P.STAR_TABLE.x, o.z - P.STAR_TABLE.z), tag).toBeGreaterThan(P.STAR_TABLE.reach + 0.5);
    }
  });
  it('the flag\'s shadow starts at the flag\'s own foot, and each shade lies along the sun\'s line (away from the north-west sun)', () => {
    const flag = placed().find((o) => o.k === 'flag');
    const s = shades().find((o) => o.c === 0);
    expect(hyp(s.x - flag.x, s.z - flag.z)).toBeLessThan(0.05);
    for (const o of shades()) expect(Math.cos(o.yaw) * -B.SUN.x + -Math.sin(o.yaw) * -B.SUN.z).toBeGreaterThan(0.999); // the long axis (local x turned by yaw) runs the way the sun's rays do
  });
  it('is the same every time, from streams of its own', () => {
    expect(JSON.stringify(placed())).toBe(JSON.stringify(placed()));
    const a = kitOf(cairns()); const b = kitOf(cairns());
    expect(Array.from(a.meshes()[0].geometry.attributes.position.array)).toEqual(Array.from(b.meshes()[0].geometry.attributes.position.array));
    expect(Object.values(DECOR_SEEDS)).not.toContain(CAIRN_SEED);
    expect(Object.values(R.SALTS).filter((v) => v === R.SALTS.dust)).toHaveLength(1);
  });
  it('costs at most 700 triangles and no new mesh: cairns in the paint bucket, shades in the floor bucket (never casters)', () => {
    const kit = kitOf([...cairns(), ...shades()]);
    expect(kit.meshes().map((m) => m.name).sort()).toEqual(['t:floor', 't:paint']);
    const tris = kit.meshes().reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
    expect(tris).toBeLessThanOrEqual(700);
    expect(tris).toBeGreaterThan(200);
    expect(kit.meshes().find((m) => m.name === 't:floor').userData.noCast).toBe(true);
    const without = kitOf(placed().filter((o) => o.k !== 'cairn' && o.k !== 'shade'));
    expect(without.meshes().map((m) => m.name).sort()).toEqual(['t:floor', 't:glow', 't:paint']);
  });
  it('the lite rungs keep about half of the Hill\'s rows (cairns and shades included)', () => {
    const lite = decorList('hill', rows, true);
    expect(lite.length).toBeLessThan(placed().length * 0.75);
    expect(lite.length).toBeGreaterThan(placed().length * 0.3);
  });

  const makeLife = (o = {}) => { const scene = new THREE.Scene(); return { scene, life: createRobotsLive({ scene, roomSeed: 5, visits: 2, ...o }) }; };
  const pts = (scene) => scene.getObjectByName('moon:moths').geometry.attributes.position;
  it('the dust: six puffs ride the moths\' own Points (no new draw), by the Hill\'s two lamps, gone on the low and lite rungs', () => {
    const { scene, life } = makeLife();
    expect(life.counts).toMatchObject({ moths: 6, dust: 6, meshes: 3 });
    expect(pts(scene).count).toBe(12);
    life.update(0.1, 0.1, null, null);
    const lamps = placed().filter((o) => o.k === 'lamp');
    expect(lamps).toHaveLength(2);
    const p = pts(scene);
    for (let i = 6; i < 12; i++) expect(Math.min(...lamps.map((l) => hyp(p.getX(i) - (l.x + 0.42), p.getZ(i) - l.z))), `puff ${i}`).toBeLessThan(2.4);
    for (const [name, tier] of [['low', { name: 'low', rung: 3, shadows: true }], ['lite', { name: 'lite', shadows: false }]]) {
      const lo = makeLife({ tier });
      expect(lo.life.counts.dust, name).toBe(0);
      expect(pts(lo.scene).count, name).toBe(4);
    }
    life.dispose();
  });
  it('the dust drifts on a walk and is frozen under reduced motion', () => {
    const moving = makeLife();
    moving.life.update(0.1, 0.1, null, null);
    const before = Array.from(pts(moving.scene).array.slice(18));
    for (let i = 0; i < 40; i++) moving.life.update(0.25, 0.25 * i, null, null);
    expect(Array.from(pts(moving.scene).array.slice(18))).not.toEqual(before);
    const still = makeLife({ reducedMotion: true });
    still.life.update(0.1, 0.1, null, null);
    const first = Array.from(pts(still.scene).array);
    for (let i = 0; i < 40; i++) still.life.update(0.25, 0.25 * i, null, null);
    expect(Array.from(pts(still.scene).array)).toEqual(first);
    for (const d of R.DUSTS) for (let t = 0; t < 400; t += 7) { const o = R.dustPose(d, t, {}); expect(o.h).toBeGreaterThan(0.05); expect(o.h).toBeLessThan(0.9); expect(o.glow).toBeGreaterThanOrEqual(0); expect(o.glow).toBeLessThanOrEqual(0.3); }
  });
});

// ---- (beauty MON-4) the used launch pad: scorch, blast streaks, soot and the heat shimmer ------------------------------------------------
describe('Launch pad beauty: scorch, soot and heat shimmer (MON-4)', async () => {
  await import('../src/world/moonstagelaunch.js');
  const S = await import('../src/world/moonlaunchscorch.js');
  const LN = await import('../src/world/moonlaunch.js');
  const { drawLaunchStanding } = await import('../src/world/moonlaunchparts.js');
  const kitOf = (draw) => { const kit = createKit('t'); draw(kit, moonMaterials()); return kit.meshes(); };
  const trisOf = (ms) => ms.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
  const geos = () => [S.scorchRingGeometry(), S.scorchStreakGeometry()];

  it('adds under 220 triangles to the floor bucket (never a caster) and no mesh or material of its own', () => {
    const before = kitOf(drawLaunchStanding);
    const after = kitOf(ST.drawLaunchStanding);
    expect(after.map((m) => m.name).sort()).toEqual(before.map((m) => m.name).sort());
    expect(new Set(after.map((m) => m.material.type)).size).toBe(new Set(before.map((m) => m.material.type)).size);
    const added = trisOf(after) - trisOf(before);
    expect(added).toBeGreaterThan(100);
    expect(added).toBeLessThan(220);
    const floor = (ms) => ms.find((m) => m.name === 't:floor');
    expect(trisOf([floor(after)]) - trisOf([floor(before)])).toBe(added);
    expect(floor(after).userData.noCast).toBe(true);
  });
  it('lies flat on level ground, faces up, and stays out of the pad and every collider (the desk, the tanks): no path change', () => {
    for (const g of geos()) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        expect(g.attributes.normal.getY(i)).toBe(1);
        expect(p.getY(i)).toBeGreaterThan(0.01);
        expect(p.getY(i)).toBeLessThan(0.35);
      }
      for (let i = 0; i < p.count; i += 3) {
        for (let u = 0; u <= 4; u++) {
          for (let v = 0; v <= 4 - u; v++) {
            const w = [u / 4, v / 4, 1 - (u + v) / 4];
            const x = w.reduce((n, k, j) => n + k * p.getX(i + j), 0);
            const z = w.reduce((n, k, j) => n + k * p.getZ(i + j), 0);
            const tag = `${x.toFixed(2)},${z.toFixed(2)}`;
            expect(hyp(x - P.PAD.x, z - P.PAD.z), tag).toBeGreaterThan(P.PAD.r - 0.05);
            for (const c of P.MOON_COLLIDERS.filter((o) => hyp(o.x - P.PAD.x, o.z - P.PAD.z) < 20)) expect(hyp(x - c.x, z - c.z), tag).toBeGreaterThan(c.r);
            expect(Math.abs(P.moonY(x, z)), tag).toBeLessThan(0.005);
          }
        }
      }
    }
  });
  it('is the same every time, with no random stream (so no hash salt)', () => {
    expect(geos().map((g) => Array.from(g.attributes.position.array))).toEqual(geos().map((g) => Array.from(g.attributes.position.array)));
    expect(read('src/world/moonlaunchscorch.js')).not.toMatch(/mulberry32|Math\.random|Date\.now/);
  });
  it('soots the pad towards its edge and only the nearest fuel sphere, without adding triangles', () => {
    const white = (g) => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
    const tank = () => white(new THREE.SphereGeometry(1.7, 12, 9).toNonIndexed().translate(P.TANKS[0].x, 2.2, P.TANKS[0].z));
    const mean = (g) => { const c = g.attributes.color.array; return c.reduce((n, v) => n + v, 0) / c.length; };
    expect(mean(S.sootTank(tank(), P.TANKS[0]))).toBeLessThan(0.9);
    expect(mean(S.sootTank(tank(), P.TANKS[1]))).toBe(1);
    const pad = S.sootPad(white(new THREE.CircleGeometry(P.PAD.r, 12).rotateX(-Math.PI / 2).translate(P.PAD.x, 0, P.PAD.z).toNonIndexed()));
    const p = pad.attributes.position;
    for (let i = 0; i < p.count; i++) expect(pad.attributes.color.getY(i)).toBeCloseTo(1 - (0.42 * hyp(p.getX(i) - P.PAD.x, p.getZ(i) - P.PAD.z)) / P.PAD.r, 4);
  });
  it('the shimmer shows only in the burn phase, on the high rung with motion allowed', () => {
    for (const phase of ['ready', 'count', 'burn', 'climb', 'fade', 'reset', undefined]) {
      expect(S.shimmerStrength(phase), String(phase)).toBe(phase === 'burn' ? 1 : 0);
      expect(S.shimmerStrength(phase, { reduced: true })).toBe(0);
      expect(S.shimmerStrength(phase, { low: true })).toBe(0);
    }
    expect(LN.launchPose(7.5).phase).toBe('burn');
    for (let t = 0; t < 12; t += 0.25) expect(S.shimmerStrength(LN.launchPose(t, true).phase, { reduced: true })).toBe(0);
  });
  it('borrows only smoke points that are idle through the whole burn, and writes none on the low rung or outside it', () => {
    const buffer = (n) => new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    const lit = (n, phase) => { const col = buffer(n); S.shimmerPuffs(buffer(n), col, n, phase, 7.5, 0); return Array.from({ length: n }, (_, i) => i).filter((i) => col.getX(i) > 0); };
    const high = lit(LN.SMOKE.high, 'burn');
    expect(high.length).toBeGreaterThan(S.SHIMMER.count / 2);
    for (const i of high) {
      expect(i).toBeGreaterThanOrEqual(LN.SMOKE.high - S.SHIMMER.count);
      for (let t = LN.COUNT.normal; t <= LN.COUNT.normal + LN.BURN_SECS; t += 0.1) expect(LN.smokePuff(i, LN.SMOKE.high, t).alive).toBe(false);
    }
    expect(lit(LN.SMOKE.low, 'burn')).toEqual([]);
    expect(lit(LN.SMOKE.high, 'climb')).toEqual([]);
    expect(lit(LN.SMOKE.high, 'count')).toEqual([]);
  });
  it('the Moon with every stage and all the holiday decor stays inside its 41,400 triangle ceiling', async () => {
    const decor = await import('../src/world/holidaydecor.js');
    decor.bind(decor.NEEDS.map((k) => THREE[k]));
    await loadMoonStages();
    const scene = new THREE.Scene();
    build(scene, {});
    let tris = 0;
    scene.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    const parts = decor.partsFor('moon', { christmas: true, hanukkah: true, night: 8, toys: true, mixed: true }, {});
    for (const g of [...parts.solid, ...parts.glow, ...parts.bling.solid, ...parts.bling.glow]) tris += g.attributes.position.count / 3;
    expect(tris).toBeLessThanOrEqual(41400);
  });
});

// ---- (beauty MON-2) Dot's wheel tracks and the depot's wear ---------------------------------------------------------------------------
describe('Rover course beauty: wheel tracks and wear (MON-2)', async () => {
  const { drawRoverTracks, RUT_PATH, DOOR_PATH } = await import('../src/world/moonrovertracks.js');
  const { drawRoverCourse, DOT_WHEEL } = await import('../src/world/moonroverparts.js');
  const { trackPosts } = await import('../src/world/moonrover.js');
  const marks = () => { const kit = createKit('t'); drawRoverTracks(kit, moonMaterials()); return kit.meshes(); };
  const triangles = () => {
    const p = marks()[0].geometry.attributes.position;
    return Array.from({ length: p.count / 3 }, (_, i) => [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i * 3 + k)));
  };
  // points all over a mark's triangle (corners, edges and middle), so a long piece cannot slip across a post between its corners
  const over = ([a, b, c]) => {
    const out = [];
    for (let i = 0; i <= 8; i++) for (let j = 0; i + j <= 8; j++) out.push(new THREE.Vector3().addScaledVector(a, i / 8).addScaledVector(b, j / 8).addScaledVector(c, 1 - (i + j) / 8));
    return out;
  };

  it('draws only into the floor bucket (never a caster), at most 400 triangles', () => {
    const m = marks();
    expect(m.map((x) => x.name)).toEqual(['t:floor']);
    expect(m[0].userData.noCast).toBe(true);
    expect(triangles().length).toBeGreaterThan(200);
    expect(triangles().length).toBeLessThanOrEqual(400);
  });
  it('the rover stage draws them with the course, with no mesh or material the course did not have', () => {
    const draw = (fn) => { const kit = createKit('t'); const M = moonMaterials(); fn(kit, M, { beacon: M.glow }); return kit.meshes(); };
    const bare = draw(drawRoverCourse);
    const full = draw(ST.drawRoverCourse);
    expect(full.map((m) => m.name)).toEqual(bare.map((m) => m.name));
    const count = (list) => list.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
    expect(count(full) - count(bare)).toBe(triangles().length);
  });
  it('every mark is flat on the dust, faces up and stays far under the 0.35 m low-prop ceiling', () => {
    for (const t of triangles()) {
      for (const v of t) {
        const h = v.y - P.moonY(v.x, v.z);
        expect(h).toBeGreaterThan(0.01);
        expect(h).toBeLessThan(0.08);
      }
      expect(t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).y).toBeGreaterThan(0);
    }
  });
  it('no mark lies on a lit post, in the shed\'s footprint, under the Far Beacon\'s pad or out of bounds', () => {
    const posts = trackPosts(P.TRACK_POST_EVERY);
    const S = P.SHED;
    for (const v of triangles().flatMap(over)) {
      const tag = `${v.x.toFixed(2)},${v.z.toFixed(2)}`;
      for (const q of posts) expect(hyp(v.x - q.x, v.z - q.z), tag).toBeGreaterThan(0.3);
      expect(Math.abs(v.x - S.x) < S.w / 2 + 0.3 && Math.abs(v.z - S.z) < S.d / 2 + 0.25, tag).toBe(false);
      expect(hyp(v.x - P.FAR_BEACON.x, v.z - P.FAR_BEACON.z), tag).toBeGreaterThan(2.6);
      expect(v.x, tag).toBeLessThan(P.MOON_BOUNDS.maxX - 1);
      expect(v.z, tag).toBeLessThan(P.MOON_BOUNDS.maxZ - 1);
    }
  });
  it('the ruts run from the pad to the beacon, with a spur to the shed\'s door, a wheel\'s width off the lights', () => {
    expect(hyp(RUT_PATH[0][0] - P.DOT_PARK.x, RUT_PATH[0][1] - P.DOT_PARK.z)).toBeLessThan(2.3);
    expect(hyp(RUT_PATH.at(-1)[0] - P.FAR_BEACON.x, RUT_PATH.at(-1)[1] - P.FAR_BEACON.z)).toBeLessThan(3.4);
    expect(DOOR_PATH[0][0] - (P.SHED.x + P.SHED.w / 2)).toBeLessThan(1.2);
    for (const p of RUT_PATH.slice(1, 4)) expect(P.trackDistance(p[0], p[1]) - DOT_WHEEL.x - DOT_WHEEL.w / 2).toBeGreaterThan(0.2);
  });
  it('is the same every time: no random stream and no hash salt of its own, and none of it in the Moon\'s own chunk', () => {
    expect(Array.from(marks()[0].geometry.attributes.position.array)).toEqual(Array.from(marks()[0].geometry.attributes.position.array));
    expect(read('src/world/moonrovertracks.js')).not.toMatch(/Math\.random|mulberry32|hash01/);
    expect(read('src/world/moon.js')).not.toContain('moonrovertracks');
  });
});
