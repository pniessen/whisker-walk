// =============================================================================
// AURORA ICE BAY, beauty pass "water and weather": the open sea at the north edge of the bay. In a polar night the first ice to form on open sea water is "pancake ice": round plates
// with raised rims, from a hand to a few metres across, that knock together in the swell and pack thickest against the older ice, thinning out to open water (the design's coast is the
// sub-arctic one, northern Norway and Iceland; the floes were already there). Before the pass the sea was a flat black sheet with a dead-straight edge and ten white discs.
// Two draw calls, no light, no collider, nothing in the walk's reach (the sea starts past the north edge, z -32.6, where the bay ends):
//   1. the kit's makeShoreline (docs/nature-kit/water.md) along the ice edge: the damp, darker ice at the waterline and short broken wisps of slush (a synthetic `sea` record stands for the water;
//      the world's own `waters` stay empty, so no wading, no splash and no collider change; a cover record clips off the three outlines that are not the ice edge);
//   2. pancake ice, which the kit cannot make: one InstancedMesh of 12-sided plates, each with a raised rim and a dipped middle, packed in clusters that thin out northward, bobbing and turning
//      a little with the swell. Seeded only: the walk's clock drives the motion (a pure function of t); reduced motion holds one still frame.
// The plan (waterPlan) is pure data; createWaterWeather turns it into the meshes. LOW draws half the plates and half the shore samples; LITE (the bare rung) draws nothing.
// =============================================================================

import * as THREE from 'three';
import { makeShoreline } from './naturewatershore.js';
import { mulberry32 } from '../rng.js';
import * as P from './auroraplan.js';

export const AW = Object.freeze({ maxTris: 2500, seed: 53, plates: 56, edge: 34, plateTris: 30, zone: Object.freeze({ minX: -40, maxX: 40, minZ: -62, maxZ: -33.0 }), shoreHalf: 24 });
const SIDES = 10;
const STILL_T = 3.1;

/** The synthetic water records the shoreline reads: the sea in front of the ice edge, and a cover that clips off its far and side outlines (only `sea` is drawn). */
export const seaWaters = () => [
  { kind: 'rect', id: 'sea', minX: -AW.shoreHalf, maxX: AW.shoreHalf, minZ: -60, maxZ: P.SHORE_Z },
  { kind: 'rect', id: 'cover', minX: -90, maxX: 90, minZ: -120, maxZ: P.SHORE_Z - 0.5 },
];

/** @typedef {{ x: number, z: number, r: number, sx: number, sz: number, yaw: number, phase: number, tone: number }} Plate */

/** The plan: where each plate of pancake ice lies. Packed in clusters against the ice edge, thinner and smaller further out, never on a floe. */
export function waterPlan() {
  const rnd = mulberry32(AW.seed);
  /** @type {Plate[]} */ const plates = [];
  const free = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) =>
    P.FLOES.every((f) => Math.hypot(f.x - x, f.z - z) > f.r + r + 0.3) && plates.every((q) => Math.hypot(q.x - x, q.z - z) > q.r + r + 0.03);
  const Z = AW.zone;
  for (let tries = 0; plates.length < AW.plates && tries < 4000; tries++) {
    // depth into the sea: most plates close to the ice edge, a few strays far out (squared: the edge packs thick)
    const rim = plates.length < AW.edge, d = rim ? 0 : rnd() ** 1.8, z = rim ? Z.maxZ - 0.75 - rnd() * 3.4 : Z.maxZ - 4.5 - d * (Z.maxZ - Z.minZ - 5);
    // the cluster: the plates gather in uneven groups along the edge
    const x = Z.minX + 4 + (Z.maxX - Z.minX - 8) * rnd();
    const lump = 0.5 + 0.5 * Math.sin(x * 0.23 + 1.7) * Math.cos(x * 0.071);
    if (!rim && rnd() > 0.55 + 0.45 * lump) continue;
    const r = rim ? 0.55 + rnd() * 0.65 : (0.8 + rnd() * 1.0) * (1 + 0.7 * d);
    if (z - r < Z.minZ + 0.5 || z + r > Z.maxZ - 0.05 || !free(x, z, r)) continue;
    plates.push({ x, z, r, sx: 0.88 + rnd() * 0.24, sz: 0.88 + rnd() * 0.24, yaw: rnd() * 6.283, phase: rnd() * 6.283, tone: rnd() });
  }
  return { plates, waters: seaWaters() };
}

/** Triangles of a plan at HIGH (the shoreline's are counted by the kit when it is built). */
export const planTris = (/** @type {ReturnType<typeof waterPlan>} */ plan) => plan.plates.length * AW.plateTris;

/** One plate of unit radius: a ring of plate edge at the waterline, a raised rim, and a middle that dips (36 triangles), coloured in vertices: a wet grey foot, a pale rim, a bluer flat. */
function plateGeometry() {
  const rnd = mulberry32(AW.seed + 9);
  const outer = [], rim = [];
  for (let i = 0; i < SIDES; i++) {
    const a = (i / SIDES) * Math.PI * 2, wob = 1 + (rnd() - 0.5) * 0.14;
    outer.push([Math.cos(a) * wob, Math.sin(a) * wob]);
    rim.push([Math.cos(a) * wob * 0.84, Math.sin(a) * wob * 0.84]);
  }
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const foot = new THREE.Color(0x4f6b86), crest = new THREE.Color(0xdfeaf3), flat = new THREE.Color(0x7d9ab5);
  const tri = (/** @type {number[][]} */ pts, /** @type {THREE.Color[]} */ cs) => pts.forEach((p, k) => { pos.push(p[0], p[1], p[2]); col.push(cs[k].r, cs[k].g, cs[k].b); });
  for (let i = 0; i < SIDES; i++) {
    const j = (i + 1) % SIDES, a = outer[i], b = outer[j], c = rim[i], d = rim[j];
    const A = [a[0], -0.005, a[1]], B = [b[0], -0.005, b[1]], C = [c[0], 0.1, c[1]], D = [d[0], 0.1, d[1]], M = [0, 0.02, 0];
    tri([A, C, B], [foot, crest, foot]); // (wound to face up)
    tri([B, C, D], [foot, crest, crest]);
    tri([C, M, D], [crest, flat, crest]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Adds the pass to the scene. Returns { update(t, cat), dispose(), stats }. */
export function createWaterWeather(/** @type {{ scene: import('three').Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} */ ctx) {
  const plan = waterPlan(), tierObj = ctx.tier ?? undefined, still = !!ctx.reducedMotion;
  const t0 = tierObj?.bare || tierObj?.name === 'lite' || (tierObj?.rung ?? 0) >= 5 ? 'lite' : tierObj?.name === 'low' || (tierObj?.rung ?? 0) >= 3 ? 'low' : 'high';
  const stats = { plates: 0, draws: 0 };
  if (t0 === 'lite') return { stats, update() {}, dispose() {} };
  const shore = makeShoreline({ seed: AW.seed, tier: t0, reducedMotion: still, waters: plan.waters, ids: ['sea'], y: 0.02, ground: 0.014, water: P.LOOK.water, light: P.LOOK.hemiSky, foam: 0xd2e3f0, wet: 0x2f5f8f, strength: 0.9, width: 1.3, wetWidth: 1.0, minAcross: 0 });
  ctx.scene.add(shore.object);
  stats.draws++;
  // every second plate on LOW (evenly spread, so the packed edge thins instead of one side vanishing)
  const plates = t0 === 'low' ? plan.plates.filter((_, i) => i % 2 === 0) : plan.plates;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const geo = plateGeometry();
  const mesh = new THREE.InstancedMesh(geo, mat, plates.length);
  mesh.name = 'aurora:pancake-ice';
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const dummy = new THREE.Object3D();
  const frame = (/** @type {number} */ t) => {
    plates.forEach((p, i) => {
      const bob = Math.sin(t * 0.7 + p.phase) * 0.012, turn = Math.sin(t * 0.17 + p.phase * 1.7) * 0.05;
      dummy.position.set(p.x + Math.sin(t * 0.13 + p.phase) * 0.06, bob - 0.004, p.z + Math.cos(t * 0.11 + p.phase) * 0.05);
      dummy.rotation.set(Math.sin(t * 0.5 + p.phase * 2) * 0.012, p.yaw + turn, Math.cos(t * 0.45 + p.phase) * 0.012);
      dummy.scale.set(p.r * p.sx, 0.7 + 0.6 * p.tone, p.r * p.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  frame(STILL_T);
  mesh.computeBoundingSphere();
  mesh.frustumCulled = false;
  ctx.scene.add(mesh);
  stats.draws++; stats.plates = plates.length;
  return {
    stats,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat) { if (still) return; frame(t); shore.update(t, cat ?? undefined); },
    dispose() { shore.dispose(); ctx.scene.remove(mesh); mesh.dispose(); geo.dispose(); mat.dispose(); },
  };
}
