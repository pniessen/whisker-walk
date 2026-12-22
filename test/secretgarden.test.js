import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { DEN_SPOTS, DEN_CAMERA_WEDGE, clearsCamera } from '../src/den.js';
import { CATALOG, createProgression } from '../src/progression.js';
import { AREA_LOADERS, AREA_ENTRY_MODULES } from '../src/world/areas.js';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();
const { build: buildDen, DEN_FIXTURES } = await import('../src/world/den.js');
const { build: buildGarden, createGardenLife, GARDEN_COLLIDERS, GARDEN_SPAWN, GARDEN_FLAP, GARDEN_BOUNDS, GARDEN_CAMERA_WEDGE, GARDEN_HOP, GARDEN_HOMES, hideawayCats, hideawayPlan } = await import('../src/world/garden.js');
const { createGardenTrees, GARDEN_TREE_PLAN } = await import('../src/world/gardentrees.js');
const { DEN_FLAP, DEN_IVY, DEN_HOP, inFlap } = await import('../src/world/denflap.js');

const CAT_RADIUS = 0.35;
const STEP = 0.25;

function walkable(area) {
  const { minX, maxX, minZ, maxZ } = area.bounds;
  const nx = Math.round((maxX - minX) / STEP) + 1;
  const nz = Math.round((maxZ - minZ) / STEP) + 1;
  const at = (i, j) => i * nz + j;
  const open = new Uint8Array(nx * nz);
  const seen = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = minX + i * STEP, z = minZ + j * STEP;
    open[at(i, j)] = area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_RADIUS) ? 1 : 0;
  }
  const si = Math.round((area.spawn.x - minX) / STEP);
  const sj = Math.round((area.spawn.z - minZ) / STEP);
  const stack = [];
  if (open[at(si, sj)]) { seen[at(si, sj)] = 1; stack.push([si, sj]); }
  while (stack.length) {
    const [i, j] = stack.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, c = j + dj;
      if (a < 0 || c < 0 || a >= nx || c >= nz) continue;
      if (open[at(a, c)] && !seen[at(a, c)]) { seen[at(a, c)] = 1; stack.push([a, c]); }
    }
  }
  return {
    spawnOpen: open[at(si, sj)] === 1,
    open: open.reduce((s, v) => s + v, 0),
    joined: seen.reduce((s, v) => s + v, 0),
    reaches(x, z, range) {
      const span = Math.ceil(range / STEP);
      const ci = Math.round((x - minX) / STEP), cj = Math.round((z - minZ) / STEP);
      for (let i = ci - span; i <= ci + span; i++) for (let j = cj - span; j <= cj + span; j++) {
        if (i < 0 || j < 0 || i >= nx || j >= nz || !seen[at(i, j)]) continue;
        if (Math.hypot(minX + i * STEP - x, minZ + j * STEP - z) <= range) return true;
      }
      return false;
    },
  };
}

describe('the den\'s hidden flap', () => {
  const allDressers = Object.fromEntries(DEN_SPOTS.map((s) => [s.id, 'dresser']));
  for (const [name, placed] of [['empty', {}], ['every anchor holding the widest piece', allDressers]]) {
    it(`can be reached from the spawn with ${name}`, () => {
      const den = buildDen(new THREE.Scene(), { placed });
      const nav = walkable(den);
      expect(nav.spawnOpen).toBe(true);
      // she must be able to stand inside the flap's circle (the cat stops at |x| 8)
      expect(nav.reaches(DEN_FLAP.x, DEN_FLAP.z, DEN_FLAP.r - 0.02)).toBe(true);
      // and every anchor spot is still approachable (the ivy pot took nothing away)
      for (const spot of DEN_SPOTS) expect(nav.reaches(spot.x, spot.z, 1.4), spot.id).toBe(true);
    });
  }
  it('is behind an ivy pot that is a solid circle, short and clear of the camera wedge', () => {
    const den = buildDen(new THREE.Scene(), {});
    expect(den.colliders.some((c) => c.x === DEN_IVY.x && c.z === DEN_IVY.z && c.r === DEN_IVY.r)).toBe(true);
    const fx = DEN_FIXTURES.find((f) => f.id === 'ivy-flap');
    expect(fx).toBeTruthy();
    expect(clearsCamera(fx.x, fx.z, DEN_IVY.r, fx.h)).toBe(true);
    expect(Math.abs(DEN_FLAP.x - DEN_CAMERA_WEDGE.halfWidth)).toBeGreaterThan(0);
  });
  it('is not noticed from across the room, and the den still builds the same room around it', () => {
    const scene = new THREE.Scene();
    const den = buildDen(scene, {});
    const life = den.life({ reducedMotion: true, hop: () => { throw new Error('no hop from the spawn'); } });
    life.update(0.016, 1, { x: den.spawn.x, z: den.spawn.z });
    const glow = scene.children.find((c) => c.isMesh && c.material.transparent && c.geometry.parameters?.radius === 0.05);
    expect(glow.visible).toBe(false); // hidden until she is near
    life.update(0.5, 1, { x: -7.6, z: -1.7 });
    life.update(0.5, 2, { x: -7.6, z: -1.7 });
    expect(glow.visible).toBe(true); // a tiny glow hints it when she is close
  });
});

describe('the Secret Garden', () => {
  const scene = new THREE.Scene();
  const garden = buildGarden(scene, {});
  const nav = walkable(garden);

  it('is a lazy place with its own entry chunk, and is on no list or map', () => {
    expect(Object.hasOwn(AREA_LOADERS, 'garden')).toBe(true);
    expect(AREA_ENTRY_MODULES.garden).toEqual(['src/world/garden.js']);
    expect(Object.hasOwn(CATALOG.areas, 'garden')).toBe(false);
    const p = createProgression({ getItem: () => null, setItem() {} });
    expect(Object.hasOwn(p.state.walks, 'garden')).toBe(false);
    expect(p.state.unlocked.areas).not.toContain('garden');
  });

  it('has a standable landing and ground that joins it to every corner', () => {
    expect(nav.spawnOpen).toBe(true);
    expect(nav.joined / nav.open).toBeGreaterThan(0.97);
    const { minX, maxX, minZ, maxZ } = GARDEN_BOUNDS;
    for (const [x, z] of [[minX + 0.5, minZ + 0.5], [maxX - 0.5, minZ + 0.5], [minX + 0.5, maxZ - 0.5], [maxX - 0.5, maxZ - 0.5], [0, minZ + 1], [0, 0 + 2.2]]) {
      expect(nav.reaches(x, z, 0.8), `${x},${z}`).toBe(true);
    }
  });

  it('has its flap reachable, well away from the landing, and the landing is not inside it', () => {
    expect(nav.reaches(GARDEN_FLAP.x, GARDEN_FLAP.z, GARDEN_FLAP.r - 0.02)).toBe(true);
    expect(inFlap(GARDEN_FLAP, GARDEN_SPAWN.x, GARDEN_SPAWN.z)).toBe(false);
    expect(inFlap(DEN_FLAP, GARDEN_HOP.arrive.x, GARDEN_HOP.arrive.z)).toBe(false);
    expect(inFlap(GARDEN_FLAP, DEN_HOP.arrive.x, DEN_HOP.arrive.z)).toBe(false);
  });

  it('keeps the camera\'s volume behind the landing low (nothing taller than the rule)', () => {
    const w = GARDEN_CAMERA_WEDGE;
    const lo = Math.max(GARDEN_SPAWN.x - w.halfWidth, -9.5), hi = GARDEN_SPAWN.x + w.halfWidth; // (the tall west wall is beside her, not behind the camera)
    const box = new THREE.Box3();
    const tall = [];
    for (const child of scene.children) {
      child.traverse((o) => {
        if (!o.isMesh) return;
        box.setFromObject(o);
        const overlaps = box.max.x >= lo && box.min.x <= hi && box.max.z >= w.minZ && box.min.z <= 10.5;
        if (overlaps && box.max.y > w.maxH) tall.push(`${o.geometry.type}@${box.min.x.toFixed(1)},${box.min.z.toFixed(1)} h${box.max.y.toFixed(2)}`);
      });
    }
    expect(tall).toEqual([]);
    for (const c of GARDEN_COLLIDERS) expect(c.z < w.minZ || c.x < lo || c.x > hi, `collider ${c.x},${c.z}`).toBe(true);
  });

  it('draws no water body and no puddles (the fountain is a flat disc)', () => {
    expect(garden.puddles).toEqual([]);
    expect(garden.waters).toBeUndefined();
  });

  it('has dusk fireflies only at dusk, and sparkles all day', () => {
    const count = (dusk) => { const sc = new THREE.Scene(); const life = createGardenLife({ scene: sc, dusk, reducedMotion: true }); const n = sc.children.length; life.dispose(); return n; };
    expect(count(false)).toBe(1);
    expect(count(true)).toBe(2);
  });
});

describe('her other cats in the hideaway', () => {
  const state = (over = {}) => ({
    equipped: { cat: 'tabby', custom: 'mine1' },
    customCats: [
      { id: 'mine1', name: 'Pip', personality: 'napper', look: { coat: 'cream' } },
      { id: 'mine2', name: 'Mochi', personality: 'chaser', look: { coat: 'black' } },
    ],
    unlocked: { cats: ['tabby', 'siamese', 'persian', 'hagrid'] },
    ...over,
  });
  it('shows the cats she owns and not the one she walks', () => {
    const names = hideawayCats(state(), CATALOG).map((c) => c.name);
    expect(names).toContain('Mochi');
    expect(names).not.toContain('Pip');
    expect(names).toContain('Tabby'); // a ready-made cat she has, not walked while a made cat is
    expect(names).not.toContain('Hagrid'); // the chicken stays out
    expect(hideawayCats(state({ equipped: { cat: 'siamese', custom: null } }), CATALOG).map((c) => c.name)).not.toContain('Siamese');
  });
  it('never shows a cat she does not own, and never more than the garden has homes for', () => {
    const many = state({ unlocked: { cats: Object.keys(CATALOG.cats) } });
    expect(hideawayCats(many, CATALOG).length).toBeLessThanOrEqual(GARDEN_HOMES.length);
    expect(hideawayCats(state({ unlocked: { cats: [] }, customCats: [] }), CATALOG)).toEqual([]);
    expect(hideawayCats(state({ unlocked: { cats: ['tabby'] }, customCats: [], equipped: { cat: 'tabby', custom: null } }), CATALOG)).toEqual([]);
  });
  it('gives each cat a home and a rest, the same for the same day', () => {
    const cats = hideawayCats(state(), CATALOG);
    const a = hideawayPlan(cats, '2026-12-06');
    expect(a.map((c) => c.name)).toEqual(cats.map((c) => c.name));
    expect(hideawayPlan(cats, '2026-12-06')).toEqual(a);
    for (const c of a) expect(['nap', 'groom', 'knocked']).toContain(c.moment.act);
  });
  it('the garden hands them to the walk (areaData.hideaway) as the den cats\' own shape', () => {
    const g = buildGarden(new THREE.Scene(), {});
    const plan = g.hideaway(state(), CATALOG, '2026-12-06');
    expect(plan.length).toBeGreaterThan(0);
    for (const c of plan) expect(c).toMatchObject({ name: expect.any(String), breed: expect.any(String), home: { x: expect.any(Number), z: expect.any(Number) }, moment: { spot: 'home' } });
    expect(plan.find((c) => c.name === 'Mochi').look).toMatchObject({ coat: 'black' });
  });
});

const { makeGardenUndergrowth, okAt, undergrowthPlacements, bluebellPlacements, UNDERGROWTH_SPEC } = await import('../src/world/gardenundergrowth.js');

describe('the garden undergrowth (the nature kit, gardenundergrowth.js)', () => {
  const positions = (/** @type {{ object: THREE.Object3D }} */ u) => { const out = []; u.object.traverse((m) => { if (/** @type {THREE.Mesh} */ (m).isMesh) out.push(Float32Array.from(/** @type {THREE.Mesh} */ (m).geometry.attributes.position.array)); }); return out; };
  it('is the same for the same seed, and stays inside the pass budget (2,500 triangles net, 2 new draws)', () => {
    const a = makeGardenUndergrowth(1, {}), b = makeGardenUndergrowth(1, {});
    expect(positions(a)).toEqual(positions(b));
    const s = inspect(a.object);
    expect(s.tris).toBeLessThanOrEqual(UNDERGROWTH_SPEC.triCap);
    expect(s.draws).toBeLessThanOrEqual(UNDERGROWTH_SPEC.draws);
    expect(a.triangles).toBeLessThanOrEqual(UNDERGROWTH_SPEC.triCap);
    a.dispose(); b.dispose();
  });
  it('grows only in the two clumps by the arrival walk (wall foot, bed west edge), off the paths, the fountain, the beds and the round things', () => {
    const tufts = undergrowthPlacements();
    expect(tufts.length).toBeGreaterThan(10);
    for (const p of tufts) expect(okAt(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    // the tufts gather at the west wall foot (x about -9.5) and at the bed's west edge (x about -6.3), between the flap and the bed, not in open lawn
    for (const p of tufts) expect(p.x < -5.9 && p.z > 2 && p.z < 4.3, `${p.x},${p.z}`).toBe(true);
    for (const p of bluebellPlacements()) {
      expect(Math.abs(p.x) >= 1.9 && Math.abs(p.z) >= 1.9, 'off the paths').toBe(true);
      expect(Math.hypot(p.x, p.z) >= 3.8, 'off the fountain').toBe(true);
    }
    // the things the garden already has stay bare of tufts
    for (const [x, z] of [[-4.2, -2.8], [4.2, 3.0], [0, 0], [0, -5.5], [5.6, 5.4], [-7, -6.6], [6.6, -6.6], [-9, 5.5], [-7, 5.5], [0.5, 4]]) expect(okAt(x, z), `${x},${z}`).toBe(false);
  });
  it('LOW draws about half the tufts and three bluebells, LITE nothing, and reduced motion holds one steady frame', () => {
    const hi = inspect(makeGardenUndergrowth(1, {}).object).tris, low = inspect(makeGardenUndergrowth(0.5, {}).object).tris;
    expect(low).toBeLessThanOrEqual(Math.ceil(hi * 0.55));
    expect(inspect(makeGardenUndergrowth(0, {}).object)).toEqual({ tris: 0, draws: 0 });
    const still = makeGardenUndergrowth(1, { reducedMotion: true }), first = positions(still);
    still.update(1); still.update(9.7);
    expect(positions(still)).toEqual(first);
    still.dispose();
  });
});

const { makeGardenWater } = await import('../src/world/gardenwater.js');
const { buildFountain } = await import('../src/world/gardenfountain.js');
const { inspect } = await import('../src/world/naturewatercore.js');

describe('the fountain\'s water and weather (the nature kit, gardenwater.js)', () => {
  const AT = { x: 0, z: 0, r: 1.3 };
  const make = (o = {}) => makeGardenWater({ seed: 0x6a2d, ...AT, reducedMotion: false, tier: 'high', ...o });
  const positions = (w) => { const out = []; w.object.traverse((m) => { if (m.isMesh) out.push(Float32Array.from(m.geometry.attributes.position.array)); }); return out; };
  it('is the same for the same seed, and stays inside the pass budget (2,500 triangles net, 2 new draws)', () => {
    const a = make(), b = make();
    a.update(4.2); b.update(4.2);
    expect(positions(a)).toEqual(positions(b));
    const stone = inspect(buildFountain(1.3)), water = inspect(a.object);
    expect(stone.tris + water.tris - 190).toBeLessThanOrEqual(2500); // (the old fountain it replaces drew about 190)
    expect(water.draws).toBe(2);
    a.dispose(); b.dispose();
  });
  it('plays only over the basin and the paving round it, and the damp band stays under the water\'s height', () => {
    const w = make();
    w.update(3.3);
    w.object.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    w.object.traverse((m) => { // (the kit's rings are drawn in a scaled holder: look at where they land in the world)
      if (!m.isMesh) return;
      const a = m.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld);
        expect(Math.hypot(v.x - AT.x, v.z - AT.z), 'reach').toBeLessThan(2.45);
        expect(v.y, 'height').toBeLessThan(2.6);
      }
    });
    let damp = 0;
    w.object.traverse((m) => { if (m.isMesh && m.name === 'garden:water') { const a = m.geometry.attributes.position.array; for (let i = 0; i < 51; i++) damp = Math.max(damp, a[i * 3 + 1]); } }); // (the first vertices are the damp band)
    expect(damp).toBeLessThan(0.43); // under the basin's water
    w.dispose();
  });
  it('LOW draws about half, LITE nothing, and reduced motion holds one steady frame', () => {
    const hi = inspect(make().object).tris, low = inspect(make({ tier: 'low' }).object).tris;
    expect(low).toBeLessThanOrEqual(Math.ceil(hi * 0.55));
    expect(inspect(make({ tier: 'lite' }).object)).toEqual({ tris: 0, draws: 0 });
    const still = make({ reducedMotion: true }), first = positions(still);
    still.update(1); still.update(9.7);
    expect(positions(still)).toEqual(first);
    for (const arr of first) for (const v of arr) expect(Number.isFinite(v)).toBe(true);
  });
  it('is carried by the walk\'s life only when the walk hands over a tier, and is freed again', () => {
    const sc = new THREE.Scene();
    const life = createGardenLife({ scene: sc, tier: { name: 'high' }, reducedMotion: true, dusk: false });
    expect(sc.children.map((c) => c.name).sort()).toEqual(['garden:undergrowth', 'garden:water-group']); // the water and the undergrowth; the old sparkles' squares are gone where the water plays
    life.update(0.016, 2, { x: 0, z: 6 });
    life.dispose();
    expect(sc.children.length).toBe(0);
  });
  it('rebuilds the fountain as two meshes (stone, water) and leaves its collider alone', () => {
    const g = buildFountain(1.3);
    expect(g.children.map((c) => c.name)).toEqual(['garden:fountain-stone', 'garden:fountain-water']);
    expect(GARDEN_COLLIDERS[0]).toMatchObject({ x: 0, z: 0, r: 1.3 });
  });
});

// ---- the far view and the air (beauty pass): src/world/gardenfar.js ---------------------------------------------------------------------------------------------------------------------------
describe('The Secret Garden: the far view and the air (beauty pass)', async () => {
  const { readSource } = await import('./helpers/readsrc.js');
  const F = await import('../src/world/gardenfar.js');
  const mkFar = (opts = {}) => {
    const sc = new THREE.Scene();
    const a = buildGarden(sc);
    const life = a.life({ reducedMotion: false, ...opts });
    return { sc, life, area: a };
  };
  const tris = (o) => { const g = o.geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const far = (sc) => ['garden:far-ridges', 'garden:far-clouds'].map((n) => sc.getObjectByName(n)).filter(Boolean);
  const sig = (sc) => far(sc).map((o) => Array.from(o.geometry.attributes.position.array.slice(0, 600)).join(',')).join('|');

  it('draws the same ridges, copses and clouds every time (seeded), in two merged meshes, within the triangle budget', () => {
    const a = mkFar(), b = mkFar();
    expect(sig(a.sc)).toBe(sig(b.sc));
    expect(far(a.sc)).toHaveLength(2);
    expect(far(a.sc).reduce((s, o) => s + tris(o), 0)).toBeLessThanOrEqual(2500);
    expect(a.life.far.ridges).toBe(F.RIDGES.length);
    for (const o of far(a.sc)) { expect(o.castShadow).toBe(false); expect(o.material.map ?? null).toBeNull(); expect(o.userData.noCast).toBe(true); expect(o.userData.noContactShadow).toBe(true); }
    a.life.dispose(); b.life.dispose();
  });
  it('keeps every ridge, copse and cloud far outside the walls (so off the paths and colliders), and the gate keeps its sky', () => {
    const { sc, life } = mkFar();
    for (const o of far(sc)) {
      const p = o.geometry.attributes.position;
      let m = Infinity;
      for (let i = 0; i < p.count; i++) m = Math.min(m, Math.hypot(p.getX(i), p.getZ(i)));
      expect(m, o.name).toBeGreaterThan(80);
    }
    for (const h of F.RIDGES) expect(F.crestAt(h, 0), 'low to the north').toBeLessThanOrEqual(h.lo);
    for (const h of F.RIDGES) for (const c of F.copsePlan(h)) expect(Math.abs(Math.sin(c.a / 2)), 'no copse right behind the gate').toBeGreaterThan(0.1);
    expect(F.RIDGES.reduce((n, h) => n + F.copsePlan(h).length, 0)).toBeLessThanOrEqual(30);
    life.dispose();
  });
  it('is capped by the tier: LOW draws at most half, LITE (bare or rung 7) none', () => {
    const full = mkFar(), low = mkFar({ tier: { name: 'low', rung: 3 } }), lite = mkFar({ tier: { bare: true, rung: 7 } });
    const sum = (x) => far(x.sc).reduce((s, o) => s + tris(o), 0);
    expect(sum(low)).toBeLessThanOrEqual(sum(full) / 2 + 1);
    expect(sum(low)).toBeGreaterThan(0);
    expect(far(lite.sc)).toHaveLength(0);
    expect(lite.life.far.level).toBe('lite');
    for (const x of [full, low, lite]) x.life.dispose();
  });
  it('holds one steady frame under reduced motion, and drifts the clouds and their shadows with the clock otherwise', () => {
    const still = mkFar({ reducedMotion: true }), live = mkFar();
    const t0 = still.life.far.t, s0 = live.life.far.t;
    for (let i = 0; i < 60; i++) { still.life.update(1 / 30, i / 30, undefined); live.life.update(1 / 30, i / 30, undefined); }
    expect(still.life.far.t).toBe(t0);
    expect(still.life.far.spin).toBe(0);
    expect(live.life.far.t).toBeGreaterThan(s0);
    expect(live.life.far.spin).toBeGreaterThan(0);
    still.life.dispose(); live.life.dispose();
  });
  it('puts the cloud shadow on the lawn and the flat paths only, and the shadow averages out to the plain lawn', () => {
    const { life } = mkFar();
    expect(life.far.shaded).toBeGreaterThan(0);
    life.dispose();
    expect(F.SHADE.cool.every((v, i) => v < F.SHADE.lit[i])).toBe(true);
    for (let i = 0; i < 3; i++) expect(0.35 * F.SHADE.cool[i] + 0.65 * F.SHADE.lit[i]).toBeGreaterThan(0.97);
  });
  it('keeps the respect rules: plain colours, no text, no light, nothing glowing, no clock or random number in the drawing', () => {
    expect(readSource('src/world/gardenfar.js')).not.toMatch(/canvas|CanvasTexture|fillText|TextGeometry|Math\.random\(|Date\.now\(|performance\.now\(|PointLight|emissive|sacred/i);
    const { sc, life } = mkFar();
    sc.traverse((o) => expect(o.isLight, o.name).toBeFalsy());
    life.dispose();
  });
});

// Beauty pass "big plants" (gardentrees.js): every tree of the garden is the nature kit's. (This world has no garden.contract.test.js; its own test file takes the rows.)
describe('the Secret Garden: big plants (the kit trees)', () => {
  const PLAN = [...GARDEN_TREE_PLAN.west, ...GARDEN_TREE_PLAN.east, ...GARDEN_TREE_PLAN.poplar];
  const drawn = (tier, reducedMotion = false) => { const scene = new THREE.Scene(), trees = createGardenTrees({ scene, tier, reducedMotion }); return { scene, trees }; };
  const crowns = (scene) => { const out = []; scene.traverse((o) => { if (o.isInstancedMesh && o.name.startsWith('natureplant:') && !o.name.endsWith(':shadow')) out.push(o); }); return out; };
  const uTime = (scene) => crowns(scene)[0].material.userData.plantUniforms.uTime.value;

  it('draws the same trees for the same plan, in three instanced draws, with no light and nothing in the way', () => {
    const a = drawn('high'), b = drawn('high');
    const mats = (w) => crowns(w.scene).map((m) => Array.from(m.instanceMatrix.array));
    expect(mats(a)).toEqual(mats(b));
    expect(crowns(a.scene).length).toBe(3);
    expect(a.trees.stats().calls).toBe(5); // three crowns and two draws of apples
    a.scene.traverse((o) => { expect(o.isLight).toBeFalsy(); });
    expect(PLAN.length).toBeLessThanOrEqual(20);
    for (const m of crowns(a.scene)) expect(m.castShadow).toBe(false);
  });
  it('keeps the apple trees on their old circles, and every other tree outside the walls, off the landing, the paths and her homes', () => {
    const apples = [GARDEN_TREE_PLAN.west[0], ...GARDEN_TREE_PLAN.east.slice(0, 2)];
    for (const t of apples) expect(GARDEN_COLLIDERS.some((c) => Math.hypot(c.x - t.x, c.z - t.z) < 0.05 && c.r >= 0.4), `apple ${t.x},${t.z}`).toBe(true);
    const { minX, maxX, minZ, maxZ } = GARDEN_BOUNDS;
    for (const t of PLAN.filter((p) => !apples.includes(p))) {
      expect(t.x < minX - 0.3 || t.x > maxX + 0.3 || t.z < minZ - 0.3 || t.z > maxZ + 0.3, `outside the bounds ${t.x},${t.z}`).toBe(true); // nothing the cat can reach needs a collider
      expect(t.scale).toBeLessThanOrEqual(1); // never above the kit's natural size
    }
    for (const t of PLAN) {
      expect(Math.hypot(t.x - GARDEN_SPAWN.x, t.z - GARDEN_SPAWN.z)).toBeGreaterThan(3);
      for (const h of GARDEN_HOMES) expect(Math.hypot(t.x - h.x, t.z - h.z), `home ${h.id}`).toBeGreaterThan(1.4);
      const onPath = Math.abs(t.x) < 0.8 && Math.abs(t.z) < 9.9 || Math.abs(t.z) < 0.8 && Math.abs(t.x) < 9.9;
      expect(onPath, `path ${t.x},${t.z}`).toBe(false);
    }
    // nothing near the camera's volume behind the landing
    const w = GARDEN_CAMERA_WEDGE;
    for (const t of PLAN) expect(t.z < w.minZ || Math.abs(t.x - GARDEN_SPAWN.x) > w.halfWidth + 1.5 || t.z > 10.3, `wedge ${t.x},${t.z}`).toBe(true);
  });
  it('hangs small apples on the three apple trees only, each inside the crown\'s reach, fewer on LOW and none on LITE', () => {
    const count = (tier) => { const { scene } = drawn(tier); let n = 0; scene.traverse((o) => { if (o.name === 'garden:apples') n += o.count; }); return n; };
    const hi = count('high'), lo = count('low');
    expect(hi).toBeGreaterThanOrEqual(12); expect(hi).toBeLessThanOrEqual(30);
    expect(lo).toBeGreaterThan(0); expect(lo).toBeLessThanOrEqual(hi / 2 + 3); expect(count('lite')).toBe(0);
    const { scene } = drawn('high'), ms = []; scene.traverse((o) => { if (o.name === 'garden:apples') ms.push(o); });
    const v = new THREE.Matrix4(), trees = [GARDEN_TREE_PLAN.west[0], ...GARDEN_TREE_PLAN.east.slice(0, 2)];
    for (const m of ms) for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, v); const p = new THREE.Vector3().setFromMatrixPosition(v);
      const near = trees.some((t) => Math.hypot(p.x - t.x, p.z - t.z) < 2.6 * t.scale);
      expect(near, 'apple ' + i).toBe(true); expect(p.y).toBeGreaterThan(1.6); expect(p.y).toBeLessThan(3.6);
    }
  });
  it('keeps to its triangle cap, LOW at most half and LITE small, every tree crowned on every setting', () => {
    const hi = drawn('high'), lo = drawn('low'), lite = drawn('lite');
    expect(hi.trees.stats().triangles).toBeLessThanOrEqual(9200); // 7800 for the crowns, plus the apples (round two)
    expect(lo.trees.stats().triangles).toBeLessThanOrEqual(hi.trees.stats().triangles / 2);
    expect(lite.trees.stats().triangles).toBeLessThanOrEqual(PLAN.length * 48);
    for (const w of [hi, lo, lite]) expect(crowns(w.scene).reduce((n, m) => n + m.count, 0)).toBe(PLAN.length); // keep: 'all': no tree is bare or missing
  });
  it('moves with the walk\'s clock, holds one still frame under reduced motion, and adds no collider', async () => {
    const live = buildGarden(new THREE.Scene(), { water: { quality: 'high', reducedMotion: false } });
    const sc = new THREE.Scene(), g = buildGarden(sc, { water: { quality: 'high', reducedMotion: false } });
    await g.treesReady;
    const l = g.life({ scene: sc, reducedMotion: false });
    l.update(0.1, 2, { x: 0, z: 4 }); l.update(0.1, 9, { x: 1, z: 4 });
    expect(uTime(sc)).toBe(9);
    l.dispose();
    const sc2 = new THREE.Scene(), g2 = buildGarden(sc2, { water: { quality: 'high', reducedMotion: true } });
    await g2.treesReady;
    const h = g2.life({ scene: sc2, reducedMotion: true });
    h.update(0.1, 2, { x: 0, z: 4 });
    const still = uTime(sc2);
    h.update(0.1, 9, { x: 1, z: 4 });
    expect(uTime(sc2)).toBe(still);
    expect(g2.colliders.length).toBe(live.colliders.length);
    expect(g2.colliders).toEqual(GARDEN_COLLIDERS.map((c) => ({ ...c })));
    h.dispose();
    expect(crowns(sc2)).toEqual([]);
  });
});

// ---- the rock and bark beauty pass (src/world/gardenrockbark.js): weathering painted on the walls, trees, gate, fountain and beds -----------------------------------------------------------------
describe('The Secret Garden: rock and bark (beauty pass)', () => {
  const tris = (g) => (g.attributes.position?.count ?? 0) / 3;
  const lifeOf = (tier, rm = true) => { const s = new THREE.Scene(); const life = buildGarden(s, {}).life({ scene: s, reducedMotion: rm, tier }); return { s, life }; };
  const rockbarks = (s) => { const out = []; s.traverse((o) => { if (o.name === 'garden:rockbark') out.push(o); }); return out; };
  let R;
  const load = async () => (R ??= await import('../src/world/gardenrockbark.js'));
  it('draws HIGH in full, LOW at most half, LITE none, the same every time, within 2,500 triangles', async () => {
    const M = await load();
    expect(M.rockBarkLevel(null)).toBe('high');
    expect(M.rockBarkLevel({ name: 'low' })).toBe('low');
    expect(M.rockBarkLevel({ shadows: false })).toBe('low');
    expect(M.rockBarkLevel({ rung: 3 })).toBe('low');
    expect(M.rockBarkLevel({ bare: true })).toBe('lite');
    expect(M.rockBarkLevel({ rung: 7 })).toBe('lite');
    const hi = M.rockBarkGeometry(M.rockBarkPlan('high')), lo = M.rockBarkGeometry(M.rockBarkPlan('low')), lite = M.rockBarkGeometry(M.rockBarkPlan('lite'));
    expect(tris(hi)).toBeGreaterThan(800);
    expect(tris(hi)).toBeLessThanOrEqual(2500);
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) / 2 + 1);
    expect(tris(lite)).toBe(0);
    expect(M.rockBarkPlan('high')).toEqual(M.rockBarkPlan('high'));
    expect(Array.from(M.rockBarkGeometry(M.rockBarkPlan('high')).attributes.position.array).join()).toBe(Array.from(hi.attributes.position.array).join());
    const p = M.rockBarkPlan('high');
    for (const [k, cap] of [['stones', 50], ['piers', 8], ['beds', 4]]) expect(p[k].length, k).toBeLessThanOrEqual(cap);
    // round two: no painted marks on the brick, the trunks or the basin
    for (const k of ['moss', 'streaks', 'lichen', 'wash', 'foot', 'trees', 'fountain']) expect(p[k], k).toBeUndefined();
  });
  it('stays inside the garden and off the walkable ground: the wall work is beyond her bounds, the trunk sleeves hug their trees, the beds and fountain are painted where they stand', async () => {
    const M = await load();
    const g = M.rockBarkGeometry(M.rockBarkPlan('high')), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      expect(Math.abs(x) <= 10.3 && Math.abs(z) <= 10.3 && y >= -0.06 && y <= 3.6, 'vertex ' + i + ' inside the walls').toBe(true);
      if (Math.abs(x) > 9.1 || Math.abs(z) > 9.1) continue; // the wall foot, outside the cat's bounds
      expect(GARDEN_COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) <= c.r + 0.2) || (Math.abs(x) <= 6.6 && y < 0.3) || y < 0.12, 'vertex ' + i + ' on a solid thing or flat on the ground').toBe(true);
    }
    for (const f of ['N', 'W', 'E']) for (const m of M.rockBarkPlan('high').stones.filter((q) => q.f === f)) expect(M.FACES[f].skip(m.u, 0.2)).toBe(false);
  });
  it('is one non-casting mesh with no light and no new collider, nothing at LITE, and frees what it made', () => {
    const hi = lifeOf(null), lo = lifeOf({ name: 'low' }), lite = lifeOf({ bare: true });
    expect(rockbarks(hi.s)).toHaveLength(1);
    expect(rockbarks(lo.s)).toHaveLength(1);
    expect(rockbarks(lite.s)).toHaveLength(0);
    expect(rockbarks(hi.s)[0].castShadow).toBe(false);
    expect(rockbarks(hi.s)[0].material.vertexColors).toBe(true);
    let lights = 0; hi.s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(buildGarden(new THREE.Scene(), {}).colliders).toEqual(GARDEN_COLLIDERS);
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); }
    expect(rockbarks(hi.s)).toHaveLength(0);
  });
  it('holds the same frame under reduced motion and when the clock runs, and uses no random draw or clock', () => {
    const frame = (rm) => {
      const { s, life } = lifeOf(null, rm);
      const a = Array.from(rockbarks(s)[0].geometry.attributes.position.array).join();
      for (let i = 0; i < 20; i++) life.update(0.1, i, { x: 0, z: 9 });
      const b = Array.from(rockbarks(s)[0].geometry.attributes.position.array).join();
      life.dispose();
      return [a, b];
    };
    const [a, b] = frame(true), [c, d] = frame(false);
    for (const x of [b, c, d]) expect(x).toBe(a);
    expect(readSource('src/world/gardenrockbark.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|fillText/);
  });
});
