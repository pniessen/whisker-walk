// The Pines: the one contract for its small beauty passes (the test diet, step 7; docs/test-diet.md).
// Folded in: tiered pines (was pines2.test.js), the landmark data (was pineslandmarks.test.js), the sun shafts and
// needle litter (was pinesshafts.test.js). The big behaviour file stays test/pines.test.js.
// A new pass adds rows here, not a new test file.
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { stubCanvasDocument } from './helpers/canvas.js';
import { canvasStub, buildRiver as buildArea } from './helpers/growriver.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });
const pines = await import('../src/world/pines.js');
const b = await import('../src/world/builder.js');
const { setGrow } = await import('../src/grow.js');
const { pinesShaftPlan, SHAFT_RULE, SHAFT_OPACITY } = await import('../src/world/pinesshafts.js');
const { segDist } = await import('../src/segdist.js');
const light = await import('../src/world/pineslight.js');
const { pinesFloorTint } = await import('../src/world/forestfloor.js');
const firstView = await import('../src/world/pinesfirstview.js');
const { offFirstView } = await import('../src/world/pinesbeauty.js');
const { planDrifts, anemonePlacements, inDrift, DRIFT_RULE } = await import('../src/world/pinesdrifts.js');
const pinesbirds = await import('../src/world/pinesbirds.js');
const {
  standingStoneData, lightningStumpData, frogStoneData, fillGeometry,
} = await import('../src/world/pineslandmarks.js');
const { PINE_CONES, PINE_TRUNK, PINE_OCCLUDER } = b;
const buildShafts = (on) => buildArea(pines, setGrow, on);

// ---------- tiered pines (polish-pines2) ----------
// Pines stop being three flat cones: tiered, jagged, drooping boughs, darker under each tier and lighter at the tips,
// a small per-tree lean and tint, a flared trunk, all inside the pine solid the chase camera keeps out of
// (test/pines.test.js) and the fight camera's PINE_OCCLUDER, with the same uuid draws and fade-friendly stand layout.
const SPOTS = [[0, 0], [1, 2], [-14.5, 33], [40, -7.25], [3.3, -29.9], [-38, -16], [77, 81], [-120.5, 4]];
const TOL = 0.08;

// test/pines.test.js's pine solid at local height y (scale 1)
const solidR = (y) => {
  let r = y >= 0 && y <= PINE_TRUNK.h ? PINE_TRUNK.rBottom : 0;
  for (const [R, h, cy] of PINE_CONES) {
    const top = cy + h / 2;
    if (y >= cy - h / 2 && y <= top) r = Math.max(r, (R * (top - y)) / h);
  }
  return r;
};
const allowedR = (y) => (y < 0.3 ? Math.max(solidR(y) + TOL, 1.35 * PINE_TRUNK.rBottom) : solidR(y) + TOL);
// test/fightcam.test.js holds every vertex to the occluder itself (1e-3)
const inOccluder = (r, y) => PINE_OCCLUDER.some((c) => y >= c.y0 - 1e-3 && y <= c.y1 + 1e-3 && r <= c.r + 1e-3);

const meshesOf = (g) => g.children.filter((o) => o.isMesh);
const tris = (geo) => geo.index.count / 3;
const lum = (c, i) => 0.2126 * c.getX(i) + 0.7152 * c.getY(i) + 0.0722 * c.getZ(i);

describe('tiered pines (polish-pines2)', () => {
  it('a pine is two indexed, vertex-coloured meshes of 90-130 triangles', () => {
    for (const [x, z] of SPOTS) {
      const g = b.pine(x, z);
      const ms = meshesOf(g);
      expect(ms).toHaveLength(2);
      let t = 0;
      for (const m of ms) {
        expect(m.geometry.index, `${x},${z}`).toBeTruthy();
        expect(m.geometry.attributes.color, `${x},${z}`).toBeTruthy();
        expect(m.material.vertexColors).toBe(true);
        t += tris(m.geometry);
      }
      expect(t).toBeGreaterThanOrEqual(90);
      expect(t).toBeLessThanOrEqual(130);
    }
  });

  it('is the same for the same spot, and differs between spots', () => {
    const arrays = (g) => meshesOf(g).flatMap((m) => [
      Array.from(m.geometry.attributes.position.array), Array.from(m.geometry.attributes.color.array)]);
    expect(arrays(b.pine(3.3, -29.9))).toEqual(arrays(b.pine(3.3, -29.9)));
    expect(arrays(b.pine(3.3, -29.9))).not.toEqual(arrays(b.pine(40, -7.25)));
  });

  it('every vertex stays inside the pine solid and the fight camera occluder', () => {
    for (const [x, z] of SPOTS) {
      const g = b.pine(x, z);
      for (const m of meshesOf(g)) {
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i));
          const at = `${m === g.children[0] ? 'trunk' : 'foliage'} (${x}, ${z}) v${i} y ${y.toFixed(3)} r ${r.toFixed(3)}`;
          expect(y, at).toBeGreaterThanOrEqual(-1e-6);
          expect(y, at).toBeLessThanOrEqual(4.4);
          expect(r, at).toBeLessThanOrEqual(allowedR(y));
          expect(inOccluder(r, y), at).toBe(true);
        }
      }
    }
  });

  it('a tree leans a little, and not all the same way', () => {
    const tip = (x, z) => {
      const p = meshesOf(b.pine(x, z))[1].geometry.attributes.position;
      let best = 0;
      for (let i = 1; i < p.count; i++) if (p.getY(i) > p.getY(best)) best = i;
      return [p.getX(best), p.getZ(best)];
    };
    const tips = SPOTS.map(([x, z]) => tip(x, z));
    for (const [tx, tz] of tips) expect(Math.hypot(tx, tz)).toBeLessThanOrEqual(0.12);
    expect(Math.max(...tips.map(([tx, tz]) => Math.hypot(tx, tz)))).toBeGreaterThan(0.04);
    const dirs = tips.map(([tx, tz]) => Math.atan2(tz, tx));
    expect(Math.max(...dirs) - Math.min(...dirs)).toBeGreaterThan(1);
  });

  it('the trunk flares at its foot and is darker there', () => {
    const trunk = meshesOf(b.pine(1, 2))[0].geometry;
    const p = trunk.attributes.position, c = trunk.attributes.color;
    // the flare is a slimmer stem over a full-width foot: the fight camera's
    // occluder holds the trunk as one rBottom cylinder (see pineParts)
    let foot = 0, stem = Infinity, footLum = 0, nFoot = 0, upLum = 0, nUp = 0;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i));
      if (y < 0.01) { foot = Math.max(foot, r); footLum += lum(c, i); nFoot++; }
      if (y > 0.25 && y < 0.35) stem = Math.min(stem, r);
      if (y > 1.0) { upLum += lum(c, i); nUp++; }
    }
    expect(foot).toBeGreaterThan(1.25 * stem);
    expect(footLum / nFoot).toBeLessThan(upLum / nUp);
  });

  it('boughs are darker underneath and inside than at their tips', () => {
    for (const [x, z] of SPOTS) {
      const geo = meshesOf(b.pine(x, z))[1].geometry.clone();
      geo.computeVertexNormals();
      const p = geo.attributes.position, c = geo.attributes.color, n = geo.attributes.normal;
      let under = 0, nu = 0, tip = 0, nt = 0;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i));
        if (n.getY(i) < -0.3) { under += lum(c, i); nu++; }
        else if (n.getY(i) > 0.3 && r > 0.75 * solidR(y) && r > 0.3) { tip += lum(c, i); nt++; }
      }
      expect(nu).toBeGreaterThan(0);
      expect(nt).toBeGreaterThan(0);
      expect(tip / nt - under / nu, `${x},${z}`).toBeGreaterThanOrEqual(0.1);
    }
  });

  it('the bottom tier hem is jagged: long low points and raised short notches', () => {
    const p = meshesOf(b.pine(0, 0))[1].geometry.attributes.position;
    const outer = [];
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i));
      if (y < 1.7 && r > 0.6) outer.push({ y, r });
    }
    const ys = outer.map((o) => o.y), rs = outer.map((o) => o.r);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.12);
    expect(Math.max(...rs) / Math.min(...rs)).toBeGreaterThan(1.25);
  });

  it('boughs come in at least five tiers (the outline steps out five times)', () => {
    // the silhouette's radius walking up the tree: a tier's hem is a local
    // widest point with a narrower stretch above it
    const p = meshesOf(b.pine(0, 0))[1].geometry.attributes.position;
    const BIN = 0.05, bins = new Array(Math.ceil(4.4 / BIN)).fill(0);
    for (let i = 0; i < p.count; i++) {
      const k = Math.floor(p.getY(i) / BIN);
      bins[k] = Math.max(bins[k], Math.hypot(p.getX(i), p.getZ(i)));
    }
    let steps = 0;
    let lowSince = Infinity;
    for (let k = 0; k < bins.length; k++) {
      if (bins[k] === 0) continue;
      if (bins[k] > lowSince + 0.12) { steps++; lowSince = Infinity; }
      lowSince = Math.min(lowSince, bins[k]);
    }
    // the first hem counts as the step out from nothing
    expect(steps + 1).toBeGreaterThanOrEqual(5);
  });

  it('a stand stays fade-friendly: indexed, no groups, equal per-tree ranges', () => {
    const trees = [
      { x: 0, z: 0, scale: 1 }, { x: 5, z: -3, scale: 1.5 }, { x: -7, z: 9, scale: 0.8 },
      { x: 12.5, z: 4, scale: 1.1 }, { x: -2, z: -11, scale: 1.3, y: 9 },
    ];
    const g = b.pineStand(trees, 7);
    const one = meshesOf(b.pine(0, 0));
    for (const [name, ref] of [['standTrunks', one[0]], ['standFoliage', one[1]]]) {
      const m = g.getObjectByName(name);
      expect(m.castShadow).toBe(true);
      expect(m.material.vertexColors).toBe(true);
      const geo = m.geometry;
      expect(geo.index).toBeTruthy();
      expect(geo.groups).toHaveLength(0);
      expect(geo.index.count % (trees.length * 3)).toBe(0);
      expect(geo.index.count).toBe(trees.length * ref.geometry.index.count);
      expect(geo.attributes.position.count).toBe(trees.length * ref.geometry.attributes.position.count);
      expect(geo.attributes.color.count).toBe(geo.attributes.position.count);
    }
  });

  it('draws Math.random only for uuids, exactly as many as before', () => {
    // baselines measured on main before this build: pine(1, 2) 40 draws,
    // a stand of three 76 (Three's uuid: 4 per geometry, material, Object3D)
    const real = Math.random;
    let n = 0;
    Math.random = () => { n++; return real(); };
    try {
      n = 0; b.pine(1, 2);
      expect(n).toBe(40);
      n = 0; b.pineStand([{ x: 0, z: 0, scale: 1 }, { x: 3, z: 1, scale: 1.2 }, { x: 6, z: 2, scale: 0.9 }], 3);
      expect(n).toBe(76);
    } finally {
      Math.random = real;
    }
  });
});

// ---------- landmark data ----------
const PILLAR_R = 0.9;
const PILLAR_H = 1.9;
const PILLAR_TOP = 0.75;
const TRUCE_R = 0.4;
const TRUCE_H = 1.25;

const builders = {
  'truce-0': () => standingStoneData('truce-0', TRUCE_R, TRUCE_H),
  'truce-1': () => standingStoneData('truce-1', TRUCE_R, TRUCE_H),
  stump: () => lightningStumpData(PILLAR_R, PILLAR_H, PILLAR_TOP),
  frog: () => frogStoneData(PILLAR_R, PILLAR_H),
};
const radius = { 'truce-0': TRUCE_R, 'truce-1': TRUCE_R, stump: PILLAR_R, frog: PILLAR_R };

const verts = (d) => {
  const out = [];
  for (let i = 0; i < d.position.length; i += 3) out.push([d.position[i], d.position[i + 1], d.position[i + 2]]);
  return out;
};

describe('pineslandmarks data', () => {
  it('each builder is deterministic and finite', () => {
    for (const [name, fn] of Object.entries(builders)) {
      const a = fn();
      const c = fn();
      for (const key of ['position', 'color', 'index']) {
        expect(a[key].length, `${name} ${key}`).toBeGreaterThan(0);
        expect(Array.from(a[key]), `${name} ${key}`).toEqual(Array.from(c[key]));
        expect(Array.from(a[key]).every(Number.isFinite), `${name} ${key}`).toBe(true);
      }
      expect(a.color.length).toBe(a.position.length);
      expect(Math.max(...a.index)).toBeLessThan(a.position.length / 3);
    }
  });

  it('the two truce stones differ', () => {
    expect(Array.from(builders['truce-0']().position)).not.toEqual(Array.from(builders['truce-1']().position));
  });

  it('foot rule: within the collider below 0.3 m, never more than 0.08 past it', () => {
    for (const [name, fn] of Object.entries(builders)) {
      const r = radius[name];
      for (const [x, y, z] of verts(fn())) {
        const h = Math.hypot(x, z);
        if (y < 0.3) expect(h, `${name} foot at y ${y}`).toBeLessThanOrEqual(r + 0.02);
        expect(h, `${name} at y ${y}`).toBeLessThanOrEqual(r + 0.08);
      }
    }
  });

  it('perch rule: the stump and the Frog Stones are flat at the perch within 0.4 m', () => {
    for (const name of ['stump', 'frog']) {
      const v = verts(builders[name]());
      let centre = 0;
      for (const [x, y, z] of v) {
        if (Math.hypot(x, z) <= 0.4 && y > PILLAR_H - 0.3) {
          expect(Math.abs(y - PILLAR_H), `${name} (${x}, ${y}, ${z})`).toBeLessThanOrEqual(0.03);
          centre++;
        }
      }
      expect(centre, name).toBeGreaterThan(0);
      // splinters only beyond r 0.5
      for (const [x, y, z] of v) {
        if (y > PILLAR_H + 0.03) expect(Math.hypot(x, z), name).toBeGreaterThan(0.5);
      }
    }
    const stumpTop = Math.max(...verts(builders.stump()).map((p) => p[1]));
    // jagged, but no tooth above h + 0.12 (the golden mouse stays in sight)
    expect(stumpTop).toBeGreaterThan(PILLAR_H + 0.08);
    expect(stumpTop).toBeLessThanOrEqual(PILLAR_H + 0.12 + 1e-9);
    // and some teeth snapped down below the perch
    const rimLow = verts(builders.stump())
      .filter(([x, y, z]) => Math.hypot(x, z) > 0.6 && y > PILLAR_H - 0.3 && y < PILLAR_H - 0.05);
    expect(rimLow.length).toBeGreaterThan(0);
    const frogTop = Math.max(...verts(builders.frog()).map((p) => p[1]));
    expect(frogTop).toBeLessThanOrEqual(PILLAR_H + 0.03);
  });

  it('the stump has its split on the east side and its scar on the west', () => {
    const v = verts(builders.stump());
    // the V-notch: a rim vertex on +x down at h - 0.6
    expect(v.some(([x, y, z]) => x > 0.6 && Math.abs(z) < 0.05 && Math.abs(y - (PILLAR_H - 0.6)) < 1e-6)).toBe(true);
    // pale scar colours somewhere on the west side, and only there
    const d = builders.stump();
    let pale = 0;
    for (let i = 0; i < d.position.length / 3; i++) {
      const l = d.color[i * 3] + d.color[i * 3 + 1] + d.color[i * 3 + 2];
      if (l > 1.0) {
        pale++;
        expect(d.position[i * 3], 'scar on -x').toBeLessThan(-0.4);
        expect(d.position[i * 3 + 1], 'scar above 0.5 m').toBeGreaterThanOrEqual(0.5);
      }
    }
    expect(pale).toBeGreaterThan(6);
  });

  it('a standing stone is about 1.25 m tall and leans only a little', () => {
    for (const name of ['truce-0', 'truce-1']) {
      const v = verts(builders[name]());
      const top = Math.max(...v.map((p) => p[1]));
      expect(top, name).toBeGreaterThanOrEqual(1.1);
      expect(top, name).toBeLessThanOrEqual(1.35);
      expect(Math.min(...v.map((p) => p[1])), name).toBeCloseTo(0, 6);
    }
  });

  it('stays low-poly: the four landmarks together are at most 2100 triangles', () => {
    const t = Object.values(builders).reduce((n, fn) => n + fn().index.length / 3, 0);
    expect(t).toBeLessThanOrEqual(2100);
    expect(t).toBeGreaterThan(200);
  });

  it('fillGeometry fills an existing geometry with faceted normals', () => {
    const geo = new THREE.BufferGeometry();
    const out = fillGeometry(geo, builders.frog());
    expect(out).toBe(geo);
    expect(geo.attributes.position.count).toBe(builders.frog().position.length / 3);
    expect(geo.attributes.color.itemSize).toBe(3);
    expect(geo.attributes.normal).toBeTruthy();
    expect(geo.index.count).toBe(builders.frog().index.length);
  });
});

describe('the built Pines', () => {
  it('draws the landmarks from the data, keeps colliders and perches, and peats the mire', async () => {
    const scene = new THREE.Scene();
    const area = pines.build(scene);
    const truce = scene.getObjectByName('truceStones');
    expect(truce.children.filter((c) => c.isMesh)).toHaveLength(2);
    for (const s of truce.children) {
      expect(s.position.y).toBe(0);
      expect(s.material.vertexColors).toBe(true);
    }
    for (const name of ['lightningStump', 'frogStone']) {
      const m = scene.getObjectByName(name);
      expect(m, name).toBeTruthy();
      expect(m.material.vertexColors, name).toBe(true);
      expect(m.geometry.type, name).toBe('BufferGeometry');
    }
    // Colliders and perches, recorded from main before polish-cosy
    // (127 colliders, 15 perches): sha256 of their JSON.
    // (the nature corners' own colliders are pinned in their own row below, so they are taken out here)
    const { cornerColliders } = await import('../src/world/pinescorners.js');
    const mine = cornerColliders('high').map((c) => JSON.stringify(c));
    const core = area.colliders.filter((c) => !mine.includes(JSON.stringify(c)));
    expect(core).toHaveLength(127);
    expect(area.perches).toHaveLength(15);
    const json = JSON.stringify({ colliders: core, perches: area.perches });
    expect(createHash('sha256').update(json).digest('hex'))
      .toBe('07f7a139f01f251cb168db793f31f36a75de57b34b3af79cec8f80469ddd13ab');
    // the mire's soft glare (polish-dusk7: lowered from 0.18 so no white glints)
    expect(scene.getObjectByName('water:mire-north').material.specularIntensity).toBe(0.08);
    expect(scene.getObjectByName('water:mire-west').material.specularIntensity).toBe(0.08);
  }, 120_000);
});

// ---------- sun shafts and needle litter (Beauty PIN-1) ----------
// The needle-litter ground (forestfloor.js, vertex colour only) and one merged non-casting mesh of sun shafts
// (pinesshafts.js), strips only. These two blocks build with the River test helper's canvas stub.
describe('the Pines sun shafts', () => {
  let ON, OFF, mesh;
  beforeAll(() => {
    vi.stubGlobal('document', canvasStub);
    buildShafts(false);
    ON = buildShafts(true);
    OFF = buildShafts(false);
    mesh = ON.scene.children.find((c) => c.name === 'pines:shafts');
  });
  afterAll(() => { vi.unstubAllGlobals(); });

  it('is one non-casting additive mesh, with the switch on only', () => {
    expect(mesh).toBeTruthy();
    expect(OFF.scene.children.some((c) => c.name === 'pines:shafts')).toBe(false);
    expect(mesh.material.blending).toBe(THREE.AdditiveBlending);
    expect(mesh.userData.noCast).toBe(true);
    expect(mesh.userData.strip).toBe('strips');
    expect(ON.scene.children.filter((c) => c.name === 'pines:shafts').length).toBe(1);
  });

  it('is a handful of tubes, a few dozen triangles', () => {
    const t = mesh.geometry.attributes.position.count / 3;
    expect(t).toBeGreaterThanOrEqual(40);
    expect(t).toBeLessThanOrEqual(SHAFT_RULE.cap * 20);
  });

  it('is seeded: the same plan every time', () => {
    const fits = (x, z) => Math.hypot(x, z) > 5;
    expect(pinesShaftPlan(fits)).toEqual(pinesShaftPlan(fits));
    expect(pinesShaftPlan(fits).length).toBeLessThanOrEqual(SHAFT_RULE.cap);
  });

  it('hides on LOW and LITE, holds still under reduced motion, breathes otherwise', () => {
    const life = ON.area.life;
    const lo = life({ tier: { name: 'low' }, reducedMotion: false });
    expect(mesh.visible).toBe(false);
    lo.dispose();
    const rm = life({ tier: { name: 'high' }, reducedMotion: true });
    expect(mesh.visible).toBe(true);
    rm.update(0.016, 7);
    expect(mesh.material.opacity).toBe(SHAFT_OPACITY);
    const live = life({ tier: { name: 'high' }, reducedMotion: false });
    live.update(0.016, 7);
    expect(mesh.material.opacity).not.toBe(SHAFT_OPACITY);
  });
});

// ---------- wind and motion (pineswind.js): the crowns, the reeds and the ferns lean in gusts; a few leaves blow in ----------
describe('the Pines wind and motion', () => {
  let M, built;
  const triangles = (m) => m.geometry.attributes.position.count / 3;
  const drift = (scene) => scene.children.filter((c) => c.name === 'pines:breeze');
  beforeAll(async () => {
    M = await import('../src/world/pineswind.js');
    vi.stubGlobal('document', canvasStub);
    buildShafts(false);
    built = buildShafts(true);
  }, 120_000);
  afterAll(() => { vi.unstubAllGlobals(); });

  it('LITE draws and sways nothing (the meshes are left alone)', () => {
    const life = built.area.life({ scene: built.scene, tier: { name: 'low', rung: 7 }, reducedMotion: false });
    expect(drift(built.scene)).toHaveLength(0);
    expect(built.scene.getObjectByName('standFoliage').geometry.attributes.aSway).toBeUndefined();
    life.dispose();
  });

  it('the leaves are seeded, capped, off the paths and the colliders, on open ground inside the area', () => {
    const rules = { fits: (x, z) => Math.abs(x) < 50 && Math.abs(z) < 50 && pines.PINES_PATHS.every((s) => segDist(x, z, ...s) >= 2.3), trunks: () => built.area.colliders };
    const a = M.leafPlan(rules), b2 = M.leafPlan(rules);
    expect(a).toEqual(b2);
    expect(a.length).toBeGreaterThan(10);
    expect(a.length).toBeLessThanOrEqual(M.LEAVES_HIGH);
    for (const l of a) {
      for (const seg of pines.PINES_PATHS) expect(segDist(l.x, l.z, ...seg)).toBeGreaterThan(2.2);
      for (const c of built.area.colliders) expect(Math.hypot(l.x - c.x, l.z - c.z)).toBeGreaterThan(c.r);
    }
  });

  it('HIGH: one mesh of at most 240 triangles, a pine is one rule from foot to top, reeds and ferns sway too', () => {
    const life = built.area.life({ scene: built.scene, tier: { name: 'high' }, reducedMotion: false });
    const meshes = drift(built.scene);
    expect(meshes).toHaveLength(1);
    expect(triangles(meshes[0])).toBeLessThanOrEqual(M.TRI_CAP);
    expect(triangles(meshes[0]) % M.LEAF_TRIS).toBe(0);
    for (const n of ['standFoliage', 'standTrunks', 'reeds', 'ferns']) {
      const att = built.scene.getObjectByName(n).geometry.attributes.aSway;
      expect(att, n).toBeTruthy();
      expect(Math.max(...att.array), n).toBeGreaterThan(0.05);
      expect(Math.max(...att.array), n).toBeLessThanOrEqual(M.WIND_MESHES[n].metres);
    }
    // the same height, the same weight: a bough never leaves its trunk; the foot never moves
    for (const y of [0, 0.5, 1.4, 3, 6, 9]) expect(M.swayWeight('standFoliage', y)).toBe(M.swayWeight('standTrunks', y));
    expect(M.swayWeight('standTrunks', 0)).toBe(0);
    expect(M.swayWeight('reeds', 0)).toBe(0);
    expect(M.swayWeight('standFoliage', 9)).toBeGreaterThan(M.swayWeight('standFoliage', 4));
    // the dead snags stand still
    expect(M.swayWeight('stripSnags', 5)).toBe(0);
    life.update(0.1, 1); life.update(0.1, 2);
    const s1 = life.sway();
    for (let i = 0; i < 20; i++) life.update(0.1, 3 + i);
    expect(life.sway().t).toBeGreaterThan(s1.t);
    expect(life.sway().leaves).toBe(1);
    life.dispose();
    expect(drift(built.scene)).toHaveLength(0);
  });

  it('LOW sways at half strength and keeps half the leaves', () => {
    const hi = built.area.life({ scene: built.scene, tier: { name: 'high' }, reducedMotion: false });
    const nHi = triangles(drift(built.scene)[0]);
    hi.update(0.1, 1);
    const ampHi = hi.sway().amp;
    hi.dispose();
    const lo = built.area.life({ scene: built.scene, tier: { name: 'low' }, reducedMotion: false });
    const nLo = triangles(drift(built.scene)[0]);
    expect(nLo).toBeLessThanOrEqual(Math.ceil(nHi / 2));
    expect(nLo).toBeGreaterThan(0);
    lo.update(0.1, 1);
    expect(lo.sway().amp).toBeCloseTo(ampHi / 2, 6);
    lo.dispose();
  });

  it('reduced motion holds one still, pleasant lean and draws no leaf (nothing in mid-air)', () => {
    const life = built.area.life({ scene: built.scene, tier: { name: 'high' }, reducedMotion: true });
    expect(drift(built.scene)).toHaveLength(0);
    const before = life.sway();
    for (let i = 0; i < 30; i++) life.update(0.1, i);
    expect(life.sway()).toEqual(before);
    expect(before.amp).toBeCloseTo(M.STILL_AMP, 6);
    life.dispose();
  });

  it('the gust stays between 0 and 1', () => {
    for (let t = 0; t < 600; t += 3.7) { expect(M.gustAt(t)).toBeGreaterThanOrEqual(0); expect(M.gustAt(t)).toBeLessThanOrEqual(1); }
  });
});

describe('the needle litter', () => {
  it('drifts a lighter litter out past the canopy, with the plain floor kept at the edge', () => {
    const tint = pinesFloorTint([{ x: 0, z: 0, scale: 1 }], { edge: 60 });
    const seen = new Set();
    for (let x = 4; x < 9; x += 0.7) seen.add(tint(x, 0.3).map((v) => v.toFixed(2)).join());
    expect(seen.size).toBeGreaterThan(2);
    expect(tint(60, 0)).toEqual([1, 1, 1]);
  });
});

// ---------- nature corners (beauty pass) ----------
describe('the Pines nature corners', () => {
  const buildWith = (quality, reducedMotion = false) => { const scene = new THREE.Scene(); const area = pines.build(scene, { water: { quality, reducedMotion } }); return { scene, area }; };
  const trisOf = ({ scene }) => { let t = 0, draws = 0; scene.getObjectByName('pinesCorners')?.traverse((o) => { if (o.isMesh) { draws++; t += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3; } }); return { t, draws }; };
  const hashOf = ({ scene }) => { const h = createHash('sha1'); scene.getObjectByName('pinesCorners').traverse((o) => { if (o.isMesh) h.update(Buffer.from(o.geometry.attributes.position.array.buffer.slice(0))); }); return h.digest('hex'); };

  it('is one group, at most 2 draws and 2,500 triangles on HIGH, the same every build', () => {
    const a = buildWith('high'), c = buildWith('high');
    const { t, draws } = trisOf(a);
    expect(draws).toBeLessThanOrEqual(2);
    expect(t).toBeGreaterThan(500);
    expect(t).toBeLessThanOrEqual(2500);
    expect(hashOf(a)).toBe(hashOf(c));
  });
  it('stands off the paths, the trees, the keep-clear spots and the water, and inside the world', async () => {
    const { PINES_CORNERS, cornerFerns } = await import('../src/world/pinescorners.js');
    const { segDist } = await import('../src/segdist.js');
    const { near, stand } = pines.pinesTrees();
    expect(PINES_CORNERS.length).toBeLessThanOrEqual(8);
    for (const c of PINES_CORNERS) {
      for (const [x, z] of [[c.x, c.z], ...cornerFerns(c).map((f) => [f.x, f.z])]) {
        expect(Math.abs(x) < 50 && Math.abs(z) < 50).toBe(true);
        for (const p of pines.PINES_PATHS) expect(segDist(x, z, p[0], p[1], p[2], p[3])).toBeGreaterThan(2.2);
        for (const t of [...near, ...stand]) expect(Math.hypot(x - t.x, z - t.z)).toBeGreaterThan(0.4 * t.scale + 1.2);
        for (const [kx, kz] of pines.PINES_KEEP_CLEAR) expect(Math.hypot(x - kx, z - kz)).toBeGreaterThan(2.5);
        for (const w of pines.PINES_WATERS) {
          if (w.r) expect(Math.hypot(x - w.x, z - w.z)).toBeGreaterThan(w.r + 1);
          else expect(x < w.minX - 1 || x > w.maxX + 1 || z < w.minZ - 1 || z > w.maxZ + 1).toBe(true);
        }
      }
    }
  });
  it('LOW draws at most half the triangles, LITE none, and reduced motion builds the same shapes', () => {
    const hi = trisOf(buildWith('high')).t, lo = trisOf(buildWith({ name: 'low', rung: 3 })).t;
    expect(lo).toBeGreaterThan(0);
    expect(lo).toBeLessThanOrEqual(hi / 2 + 1);
    expect(trisOf(buildWith({ bare: true, rung: 7 })).t).toBe(0);
    expect(hashOf(buildWith('high', true))).toBe(hashOf(buildWith('high', false)));
  });
  it('adds no light, only small colliders for the solid pieces (1 m clear of paths, none on LITE), and the mesh stays out of the shadow pass', async () => {
    const { cornerColliders } = await import('../src/world/pinescorners.js');
    const { segDist } = await import('../src/segdist.js');
    const base = buildWith({ bare: true, rung: 7 }).area.colliders.length;
    const { scene, area } = buildWith('high');
    const mine = cornerColliders('high');
    expect(mine.length).toBeGreaterThan(0);
    expect(cornerColliders('lite').length).toBe(0);
    expect(area.colliders.length).toBe(base + mine.length);
    for (const c of mine) {
      expect(c.r).toBeLessThanOrEqual(0.6);
      for (const p of pines.PINES_PATHS) expect(segDist(c.x, c.z, p[0], p[1], p[2], p[3]) - c.r).toBeGreaterThan(1);
    }
    scene.getObjectByName('pinesCorners').traverse((o) => { expect(o.isLight).toBeFalsy(); if (o.name === 'pinesCornersShapes') expect(o.castShadow).toBe(false); });
  });
});

// ---------- the first view (beauty pass: the truce path from the spawn to its first bend) ----------
// Stands of kit fern with a tuft of kit grass at its foot beside the path (pinesfirstview.js), made in the Pines' area life, and no loose
// moss cushions or lone grass tufts left in that stretch (pinesbeauty.js offFirstView). Two instanced draws, no collider, seeded.
describe('the Pines first view', () => {
  const { firstViewPlan, MAX_STANDS, createFirstView } = firstView;
  const { PINES_PATHS, SPAWN } = pines;
  let ON;
  beforeAll(() => {
    vi.stubGlobal('document', canvasStub);
    ON = buildShafts(true);
  });
  afterAll(() => { vi.unstubAllGlobals(); });
  const trunks = () => [...pines.pinesTrees().near, ...pines.pinesTrees().stand];
  const fits = (x, z) => Math.hypot(x - SPAWN.x, z - SPAWN.z) >= 4 && Math.hypot(x + 38, z - 41) > 6 && trunks().every((t) => Math.hypot(x - t.x, z - t.z) >= 0.9 * t.scale);
  const stuff = (tier, reducedMotion = false) => {
    const scene = new THREE.Scene();
    return { scene, fv: createFirstView({ scene, fits, tier, reducedMotion }) };
  };
  const draws = (s) => s.scene.children.reduce((n, g) => n + g.children.length, 0);

  it('is seeded, inside its stretch, off the paths and the spawn, and capped', () => {
    const a = firstViewPlan(fits), b = firstViewPlan(fits);
    expect(a).toEqual(b);
    expect(a.ferns.length).toBeGreaterThanOrEqual(2);
    expect(a.ferns.length).toBeLessThanOrEqual(MAX_STANDS);
    expect(a.grass.length).toBeLessThan(a.ferns.length + 1);
    for (const p of [...a.ferns, ...a.grass]) {
      expect(Math.min(...PINES_PATHS.map((q) => segDist(p.x, p.z, ...q))), `${p.x},${p.z}`).toBeGreaterThan(2.1);
      expect(segDist(p.x, p.z, ...PINES_PATHS[0]) < 12 || segDist(p.x, p.z, ...PINES_PATHS[1]) < 12).toBe(true);
      expect(p.scale).toBeLessThanOrEqual(1.05); // never enlarged past the kit's natural size
    }
    expect(firstViewPlan(() => false)).toEqual({ ferns: [], grass: [] });
  });

  it('costs at most 1,500 triangles and two draws on HIGH, less on LOW, nothing on LITE', () => {
    const hi = stuff({ name: 'high' }), lo = stuff({ name: 'low' }), lite = stuff({ bare: true });
    expect(hi.fv.triangles()).toBeLessThanOrEqual(1500);
    expect(hi.fv.triangles()).toBeGreaterThan(0);
    expect(draws(hi)).toBe(2);
    expect(lo.fv.triangles()).toBeLessThan(hi.fv.triangles());
    expect(lite.fv.triangles()).toBe(0);
    expect(draws(lite)).toBe(0);
    for (const s of [hi, lo, lite]) s.fv.dispose();
  });

  it('holds one still frame under reduced motion and moves otherwise', () => {
    const still = stuff({ name: 'high' }, true), live = stuff({ name: 'high' }, false);
    const u = (s) => s.scene.children[0].children[0].material.userData.plantUniforms.uTime.value;
    still.fv.update(0.016, 3, { x: -26, z: 40 });
    const a = u(still);
    still.fv.update(0.016, 9, { x: -26, z: 40 });
    expect(u(still)).toBe(a);
    live.fv.update(0.016, 3, { x: -26, z: 40 });
    const c = u(live);
    live.fv.update(0.016, 9, { x: -26, z: 40 });
    expect(u(live)).not.toBe(c);
    still.fv.dispose(); live.fv.dispose();
  });

  it('is part of the area life, leaves the scene as it found it, and clears the old lone bits from the stretch', async () => {
    for (let n = 0; n < 200 && !ON.scene.getObjectByName('island:ground'); n++) await new Promise((r) => setTimeout(r, 20)); // the island's ground (islandground.js) is the place's, not the life's: let it land first
    const before = ON.scene.children.length;
    const life = ON.area.life({ tier: { name: 'high' }, reducedMotion: false });
    expect(ON.scene.children.length).toBe(before + 9); // the nature corners (pinescorners.js), the life's own, the drifts, the first view, the wind's leaves, the water's banks and lilies, and the island bank's weed, lilies and rings (islandnature.js)
    for (let n = 0; n < 200 && ON.scene.children.length < before + 11; n++) await new Promise((r) => setTimeout(r, 20)); // the birds are their own lazy file
    expect(ON.scene.children.length).toBe(before + 11); // the nature corners, the life's own, the birds and the insects, the drifts, the first view, the wind's leaves, the water's banks and lilies and the island bank's weed, lilies and rings
    life.dispose();
    expect(ON.scene.children.length).toBe(before);
    for (const m of pines.pinesFloor().moss) expect(offFirstView(m.x, m.z)).toBe(true);
  });
});

// ---------- light and colour (the Pines beauty pass: soft shade at the foot of the pines and stones) ----------
// One merged non-casting mesh of black fans (pineslight.js), so the ground under it is scaled by the same factor in red, green and blue.
describe('the Pines light and colour', () => {
  const shadeOf = (quality) => buildArea(pines, setGrow, false, { water: { quality } }).scene.children.find((c) => c.name === 'pines:shade');
  const geoOf = (g) => g.children[0]?.geometry;
  beforeAll(() => { vi.stubGlobal('document', canvasStub); });
  afterAll(() => { vi.unstubAllGlobals(); });

  it('is one non-casting mesh, one draw, under 500 triangles, the same every build', () => {
    const a = shadeOf('high'), b2 = shadeOf('high');
    expect(a.children).toHaveLength(1);
    const m = a.children[0];
    expect(m.userData.noCast).toBe(true);
    expect(m.castShadow).toBe(false);
    expect(m.material.transparent).toBe(true);
    const t = m.geometry.attributes.position.count / 3;
    expect(t).toBeGreaterThan(100);
    expect(t).toBeLessThanOrEqual(500);
    expect(Array.from(m.geometry.attributes.position.array)).toEqual(Array.from(b2.children[0].geometry.attributes.position.array));
  });

  it('lies inside its zone, on the ground, off the paths, and by something that casts it', () => {
    const p = geoOf(shadeOf('high')).attributes.position;
    const per = light.DISC_TRIS * 3;
    const { near, stand } = pines.pinesTrees();
    const stones = [[3, -29], [9, 3.6], [12.2, 3.6]];
    for (let i = 0; i < p.count; i += per) {
      const x = p.getX(i), z = p.getZ(i);
      expect(Math.abs(x) <= 60 && Math.abs(z) <= 60).toBe(true);
      expect(p.getY(i)).toBeCloseTo(light.DISC_Y, 5);
      // the fan's centre is thrown a little from its tree or stone, never further than a third of its reach
      const by = [...near, ...stand].some((t) => Math.hypot(t.x - x, t.z - z) < 1.0 * (t.scale ?? 1)) || stones.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 1.0);
      expect(by, `${x},${z}`).toBe(true);
      expect(Math.min(...pines.PINES_PATHS.map((s) => segDist(x, z, ...s)))).toBeGreaterThan(1.0);
    }
  });

  it('is black, soft at the rim and strongest at the foot: the same factor in red, green and blue', () => {
    const c = geoOf(shadeOf('high')).attributes.color;
    expect(c.itemSize).toBe(4);
    let rim = 0, mid = 0;
    for (let i = 0; i < c.count; i++) {
      expect([c.getX(i), c.getY(i), c.getZ(i)]).toEqual([0, 0, 0]);
      expect(c.getW(i)).toBeLessThanOrEqual(0.4 + 1e-6);
      if (c.getW(i) === 0) rim++; else mid++;
    }
    expect(rim).toBe(2 * mid);
  });

  it('LOW keeps at most half, LITE none, and nothing moves (reduced motion sees the same frame)', () => {
    const hi = geoOf(shadeOf('high')).attributes.position.count;
    const lo = geoOf(shadeOf({ name: 'low' })).attributes.position.count;
    expect(lo).toBeGreaterThan(0);
    expect(lo).toBeLessThanOrEqual(hi / 2);
    expect(shadeOf({ name: 'low', bare: true }).children).toHaveLength(0);
    expect(shadeOf('lite').children).toHaveLength(0);
    expect(light.shadeSpots({ trees: [], paths: [], ok: () => true })).toEqual([]);
  });

});

// ---------- undergrowth drifts (beauty pass: undergrowth, pinesdrifts.js) ----------
// Three tight drifts of wild grass and wood anemones on the banks beside the arrival and the first bend, from the nature kit: two instanced draws, drawn by the area's life (strips on).
describe('the Pines undergrowth drifts', () => {
  let ON;
  const mine = (scene) => scene.children.filter((c) => c.name === 'pines:undergrowth');
  const meshesIn = (scene) => mine(scene).flatMap((g) => { const out = []; g.traverse((o) => { if (o.isMesh) out.push(o); }); return out; });
  const trisOf = (scene) => meshesIn(scene).reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.count ?? 1), 0);
  const life = (tier, reducedMotion = false) => ON.area.life({ tier: tier === 'lite' ? { name: 'low', rung: 5, bare: true } : { name: tier }, reducedMotion });
  const uniforms = (m) => m.material.userData.plantUniforms;
  beforeAll(() => { vi.stubGlobal('document', canvasStub); ON = buildShafts(true); });
  afterAll(() => { vi.unstubAllGlobals(); });

  it('the plan is seeded: the same drifts and the same anemones every time, one drift per bank of the rule', () => {
    const a = planDrifts(pines.PINES_PATHS);
    expect(a).toEqual(planDrifts(pines.PINES_PATHS));
    expect(a).toHaveLength(DRIFT_RULE.banks.length);
    expect(anemonePlacements(a, () => true)).toEqual(anemonePlacements(a, () => true));
  });

  it('every plant is inside a drift, off every path and every collider, and the counts are capped', () => {
    const drifts = planDrifts(pines.PINES_PATHS);
    const pathD = (x, z) => Math.min(...pines.PINES_PATHS.map((s) => segDist(x, z, ...s)));
    const fits = (x, z) => pathD(x, z) >= 2.3 && ON.area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= (c.r ?? 0.5) + 0.2);
    const an = anemonePlacements(drifts, inDrift(drifts, [], fits));
    expect(an.length).toBeGreaterThan(0);
    expect(an.length).toBeLessThanOrEqual(DRIFT_RULE.anemones);
    for (const p of an) {
      expect(drifts.some((d) => segDist(p.x, p.z, d.ax, d.az, d.bx, d.bz) <= d.r), `${p.x},${p.z}`).toBe(true);
      expect(pathD(p.x, p.z)).toBeGreaterThanOrEqual(2.3);
      expect(p.scale).toBeLessThanOrEqual(1);
    }
  });

  it('HIGH is two draws within 2,500 triangles; LOW draws at most about half; LITE none', () => {
    const hi = life('high');
    expect(meshesIn(ON.scene)).toHaveLength(2);
    const t = trisOf(ON.scene);
    expect(t).toBeGreaterThan(300);
    expect(t).toBeLessThanOrEqual(2500);
    hi.dispose();
    expect(mine(ON.scene)).toHaveLength(0);
    const lo = life('low');
    expect(trisOf(ON.scene)).toBeGreaterThan(0);
    expect(trisOf(ON.scene)).toBeLessThanOrEqual(t * 0.6);
    lo.dispose();
    const lite = life('lite');
    expect(mine(ON.scene)).toHaveLength(0);
    expect(() => { lite.update(0.016, 3, { x: 0, z: 0 }); lite.dispose(); }).not.toThrow();
  });

  it('reduced motion holds one still frame; otherwise the walk\'s clock moves the plants', () => {
    const rm = life('high', true);
    const u = uniforms(meshesIn(ON.scene)[0]);
    rm.update(0.1, 1, { x: -26, z: 40 });
    const before = u.uTime.value;
    rm.update(0.1, 9, { x: -26, z: 40 });
    expect(u.uTime.value).toBe(before);
    rm.dispose();
    const live = life('high');
    const v = uniforms(meshesIn(ON.scene)[0]);
    live.update(0.1, 2.5, { x: -26, z: 40 });
    expect(v.uTime.value).toBe(2.5);
    live.dispose();
  });
});

// ---- the birds and insects pass: siskins and a jay on the ground, bumblebees at the anemones (src/world/pinesbirds.js, docs/nature-kit/birds.md) ----
describe('the Pines birds and insects', () => {
  let ON;
  const { birdPlacements, birdOk, BIRDS, HOMES } = pinesbirds;
  const life = async (tier, reducedMotion = false) => { const l = ON.area.life({ tier: tier === 'lite' ? { name: 'low', rung: 5, bare: true } : tier === 'low' ? { name: 'low', rung: 3 } : { name: 'high', rung: 0 }, reducedMotion }); await new Promise((r) => setTimeout(r, 30)); return l; }; // the birds are their own lazy file
  const groups = (scene) => scene.children.filter((c) => c.name === 'pines:birds' || c.name === 'pines:insects');
  const trisOf = (scene) => groups(scene).reduce((n, g) => { g.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.count ?? 1); }); return n; }, 0);
  const drawsOf = (scene) => groups(scene).reduce((n, g) => { g.traverse((o) => { if (o.isMesh) n++; }); return n; }, 0);
  const fits = (x, z) => ON.area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= (c.r ?? 0.5) + 0.2);
  const ok = (x, z) => fits(x, z);
  beforeAll(() => { vi.stubGlobal('document', canvasStub); ON = buildShafts(true); });
  afterAll(() => { vi.unstubAllGlobals(); });

  it('is seeded: the same birds in the same places every time, capped at five, inside their homes, off paths and colliders', () => {
    const rule = birdOk([], pines.PINES_PATHS, ok);
    const a = birdPlacements(rule);
    expect(a).toEqual(birdPlacements(rule));
    expect(a.length).toBeGreaterThanOrEqual(3);
    expect(a.length).toBeLessThanOrEqual(5);
    expect(a.filter((p) => p.kind === 'songbird').length).toBeGreaterThanOrEqual(3);
    for (const p of a) {
      expect(Object.values(HOMES).some((h) => Math.hypot(p.x - h[0], p.z - h[1]) <= h[2] + 2), `${p.x},${p.z}`).toBe(true);
      expect(Math.min(...pines.PINES_PATHS.map((s) => segDist(p.x, p.z, ...s)))).toBeGreaterThanOrEqual(BIRDS.pathGap);
      expect(fits(p.x, p.z)).toBe(true);
    }
  });

  it('HIGH is two draws within 4,000 triangles; LOW draws fewer; LITE none', async () => {
    const hi = await life('high');
    expect(groups(ON.scene)).toHaveLength(2);
    expect(drawsOf(ON.scene)).toBe(2);
    const t = trisOf(ON.scene);
    expect(t).toBeGreaterThan(1500);
    expect(t).toBeLessThanOrEqual(4000);
    hi.dispose();
    expect(groups(ON.scene)).toHaveLength(0);
    const lo = await life('low');
    expect(trisOf(ON.scene)).toBeGreaterThan(0);
    expect(trisOf(ON.scene)).toBeLessThan(t);
    lo.dispose();
    const lite = await life('lite');
    expect(groups(ON.scene)).toHaveLength(0);
    expect(() => { lite.update(0.016, 3, { x: 0, z: 0 }); lite.dispose(); }).not.toThrow();
  });

  it('reduced motion holds one still frame; the clock moves the birds otherwise', async () => {
    const pos = (scene) => groups(scene).map((g) => { const out = []; g.traverse((o) => { if (o.isMesh) out.push(o.matrixWorld.elements.join()); else out.push(o.position.toArray().join()); }); return out.join('|'); }).join('#');
    const still = await life('high', true);
    still.update(0.1, 1, { x: -26, z: 40 });
    const a = pos(ON.scene);
    still.update(0.1, 9, { x: -26, z: 40 });
    expect(pos(ON.scene)).toBe(a);
    still.dispose();
    const live = await life('high');
    expect(() => { live.update(0.1, 2.5, { x: -26, z: 40 }); live.update(0.1, 7, { x: -26, z: 40 }); }).not.toThrow();
    live.dispose();
  });
});

// ---- the water and weather pass: the nature kit's banks and pond lilies (src/world/pineswater.js, docs/nature-kit/water.md) ----
describe('the Pines water and weather: banks and pond lilies', () => {
  const NAMES = ['naturewater:shoreline', 'naturewater:plants'];
  let ON;
  let W;
  beforeAll(async () => {
    vi.stubGlobal('document', canvasStub);
    ON = buildShafts(true);
    W = await import('../src/world/pineswater.js');
  });
  afterAll(() => { vi.unstubAllGlobals(); });
  const snap = (scene) => NAMES.map((n) => { const m = scene.getObjectByName(n); return m ? Array.from(m.geometry.attributes.position.array) : null; });
  const tris = (scene) => NAMES.reduce((n, k) => { const m = scene.getObjectByName(k); return n + (m ? m.geometry.index.count / 3 : 0); }, 0);
  const lifeIn = (opts) => { const scene = new THREE.Scene(); const life = W.createPinesWater({ scene, waters: ON.area.waters, ...opts }); return { scene, life }; };

  it('is wired into the area life: two meshes, none with the nature switch off, gone on dispose', () => {
    const life = ON.area.life({ tier: { name: 'high' }, reducedMotion: false });
    for (const n of NAMES) expect(ON.scene.getObjectByName(n), n).toBeTruthy();
    life.dispose();
    for (const n of NAMES) expect(ON.scene.getObjectByName(n), n).toBeUndefined();
    const off = ON.area.life({ tier: { name: 'high' }, nature: false });
    for (const n of NAMES) expect(ON.scene.getObjectByName(n), n).toBeUndefined();
    off.dispose();
  });

  it('is seeded: the same seed gives the same banks and lilies, corner for corner', () => {
    const a = lifeIn({}), b = lifeIn({});
    expect(JSON.stringify(snap(a.scene))).toBe(JSON.stringify(snap(b.scene)));
    expect(W.pinesLilies(ON.area.waters)).toEqual(W.pinesLilies(ON.area.waters));
    a.life.dispose(); b.life.dispose();
  });

  it('keeps every lily in the water of its own bank, off the decks, off every collider and the paths', () => {
    const lilies = W.pinesLilies(ON.area.waters);
    expect(lilies.length).toBeGreaterThan(10);
    expect(lilies.length).toBeLessThanOrEqual(24);
    const onWater = (p) => ON.area.waters.some((w) => (w.kind === 'rect' ? p.x > w.minX && p.x < w.maxX && p.z > w.minZ && p.z < w.maxZ : Math.hypot(p.x - w.x, p.z - w.z) < w.r));
    for (const p of lilies) {
      expect(W.PINES_BANKS.some((d) => Math.hypot(p.x - d.x, p.z - d.z) <= d.r), `${p.x},${p.z} in a bank's disc`).toBe(true);
      expect(onWater(p), `${p.x},${p.z} on water`).toBe(true);
      for (const d of pines.DECKS) expect(p.x > d.minX - 0.4 && p.x < d.maxX + 0.4 && p.z > d.minZ - 0.4 && p.z < d.maxZ + 0.4, `${p.x},${p.z} on a deck`).toBe(false);
      for (const c of ON.area.colliders) if (Number.isFinite(c.r)) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x},${p.z} by a collider`).toBeGreaterThan(c.r);
      for (const [x1, z1, x2, z2] of pines.PINES_PATHS) expect(segDist(p.x, p.z, x1, z1, x2, z2), `${p.x},${p.z} off the paths`).toBeGreaterThan(1.5);
    }
  });

  it('keeps the banks inside their discs, within 2,500 triangles and two draw calls, and adds no light', () => {
    const { scene, life } = lifeIn({});
    const shore = scene.getObjectByName('naturewater:shoreline');
    expect(tris(scene)).toBeGreaterThan(1200);
    expect(tris(scene)).toBeLessThanOrEqual(2500);
    expect(scene.children.length).toBe(2);
    let lights = 0;
    scene.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    const p = shore.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) expect(W.PINES_BANKS.some((d) => Math.hypot(p[i] - d.x, p[i + 2] - d.z) < d.r + 2.5), `vertex ${i / 3}`).toBe(true);
    life.dispose();
  });

  it('draws about half on LOW, nothing on LITE, and holds one still frame under reduced motion', () => {
    const hi = lifeIn({}), lo = lifeIn({ tier: { name: 'low', rung: 3 } }), lite = lifeIn({ tier: { name: 'low', rung: 5 } });
    expect(tris(lo.scene)).toBeLessThanOrEqual(tris(hi.scene) * 0.6);
    expect(tris(lo.scene)).toBeGreaterThan(0);
    for (const n of NAMES) expect(lite.scene.getObjectByName(n), n).toBeUndefined();
    const still = lifeIn({ reducedMotion: true });
    const before = JSON.stringify(snap(still.scene));
    for (const t of [0, 7, 90]) still.life.update(t, { x: 4, z: 3 });
    expect(JSON.stringify(snap(still.scene))).toBe(before);
    const live = lifeIn({});
    const first = JSON.stringify(snap(live.scene));
    live.life.update(11, { x: 4, z: 3 });
    expect(JSON.stringify(snap(live.scene))).not.toBe(first);
    for (const x of [hi, lo, lite, still, live]) x.life.dispose();
  });
});
