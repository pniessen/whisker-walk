// =============================================================================
// ANDEAN TERRACES (beauty pass: wild animals): THE WILD ANIMALS' LIVE LAYER. Three vizcachas sitting on the wall feet, five lizards basking, three frogs on the pool's bank: three InstancedMeshes (one draw each), the same shapes
// every walk (terraceswildplan.js: seeded, clear of paths and colliders). They idle (breathing, a glance, push-ups, a hop) and answer the cat calmly: a vizcacha rises tall to look at her and sinks low when she is close, a lizard
// bobs faster, a frog hops to the water's edge. Nothing runs, nothing chases, nothing is a collider or a light. Clock-driven (dt arrives in update). Reduced motion holds one pleasant still frame; LOW draws about half; LITE draws none.
// Lazy: made by the life stage (terracesstagelife.js), beside the llama family.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as W from './terraceswildplan.js';
import { vizcachaGeometry, lizardGeometry, frogGeometry } from './terraceswildshapes.js';

const KINDS = Object.freeze(/** @type {const} */ (['viscacha', 'lizard', 'frog']));
const half = (/** @type {number} */ n) => Math.ceil(n / 2);

/** @param {{ scene: THREE.Object3D, tier?: { name?: string, shadows?: boolean, rung?: number } | null, reducedMotion?: boolean }} ctx */
export function createTerracesWild({ scene, tier = null, reducedMotion = false }) {
  const lite = tier?.name === 'lite';
  const low = !!tier && (tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3);
  const still = reducedMotion, group = new THREE.Group();
  group.name = 'terraces:wild';
  const none = { update() {}, dispose() {}, group, cost: () => ({ draws: 0, triangles: 0, count: 0 }), state: () => ({ count: 0 }) };
  if (lite) return none; // the lowest tier draws none of it
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  const geos = { viscacha: vizcachaGeometry(true), lizard: lizardGeometry(), frog: frogGeometry() };
  /** The creatures of each kind that are drawn (the low tiers draw every other one, so half). */
  const list = Object.fromEntries(KINDS.map((k) => [k, W.CREATURES.filter((c) => c.kind === k).filter((_c, i) => !low || i % 2 === 0)]));
  const meshes = Object.fromEntries(KINDS.map((k) => {
    const im = new THREE.InstancedMesh(geos[k], mat, Math.max(1, list[k].length));
    im.count = list[k].length;
    im.name = `terraces:wild-${k}`; im.frustumCulled = false; im.castShadow = k === 'viscacha'; im.receiveShadow = false;
    Object.assign(im.userData, { noMerge: true, noContactShadow: true, ...(k === 'viscacha' ? {} : { noCast: true }) });
    list[k].forEach((c, i) => im.setColorAt(i, new THREE.Color(c.tint)));
    group.add(im);
    return [k, im];
  }));
  const frogK = list.frog.map(() => 0); // 0 at the bank, 1 at the water's edge
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(1, 0, 0);
  let T = 0;
  const catAt = { x: 0, z: 26 };

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (!still) T += Math.min(dt, 0.1);
    if (cat) { catAt.x = cat.x; catAt.z = cat.z; }
    const t = still ? 0 : T;
    const dist = (/** @type {{ x: number, z: number }} */ c) => (still ? 99 : Math.hypot(catAt.x - c.x, catAt.z - c.z));
    list.viscacha.forEach((c, i) => {
      const d = dist(c), p = W.viscachaPose(t, c.phase, d);
      const toCat = !still && d < W.WILD.alertRange ? Math.atan2(catAt.x - c.x, catAt.z - c.z) : c.yaw; // (it turns to look at her, within the wall's side: the pose below keeps it half-turned at most)
      let turn = c.yaw + Math.max(-1.0, Math.min(1.0, Math.atan2(Math.sin(toCat - c.yaw), Math.cos(toCat - c.yaw)))) + p.turn;
      if (still) turn = c.yaw;
      q.setFromAxisAngle(up, turn);
      m4.compose(pos.set(c.x, c.y, c.z), q, sc.set(p.sxz, p.sy, p.sxz).multiplyScalar(W.WILD.size.viscacha));
      meshes.viscacha.setMatrixAt(i, m4);
    });
    list.lizard.forEach((c, i) => {
      const d = dist(c), p = W.lizardPose(t, c.phase, d);
      q.setFromAxisAngle(up, c.yaw + (still ? 0 : p.sway)).multiply(new THREE.Quaternion().setFromAxisAngle(right, -(still ? 0 : p.lift)));
      m4.compose(pos.set(c.x, c.y, c.z), q, sc.setScalar(W.WILD.size.lizard));
      meshes.lizard.setMatrixAt(i, m4);
    });
    list.frog.forEach((c, i) => {
      const d = dist(c), p = W.frogPose(t, c.phase, d, frogK[i], still ? 0 : Math.min(dt, 0.1));
      frogK[i] = still ? 0 : p.k;
      const f = frogK[i] * 0.3;
      q.setFromAxisAngle(up, c.yaw);
      m4.compose(pos.set(c.x + Math.sin(c.yaw) * f, c.y + (still ? 0 : p.arc), c.z + Math.cos(c.yaw) * f), q, sc.set(1, p.breathe, 1).multiplyScalar(W.WILD.size.frog));
      meshes.frog.setMatrixAt(i, m4);
    });
    for (const m of Object.values(meshes)) m.instanceMatrix.needsUpdate = true;
  }
  update(0, 0, undefined); // the first frame is already drawn

  const trisOf = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  return {
    update,
    group,
    /** Draws and triangles this layer adds to a frame (a test and the pull request's numbers read it). */
    cost: () => ({ draws: KINDS.filter((k) => list[k].length).length, triangles: Math.round(KINDS.reduce((n, k) => n + trisOf(geos[k]) * list[k].length, 0)), count: KINDS.reduce((n, k) => n + list[k].length, 0) }),
    /** Where each creature stands now (a test reads it). */
    state: () => ({ count: KINDS.reduce((n, k) => n + list[k].length, 0), frogK: [...frogK], at: KINDS.flatMap((k) => list[k].map((c, i) => { const e = new THREE.Matrix4(); meshes[k].getMatrixAt(i, e); return { kind: k, x: e.elements[12], y: e.elements[13], z: e.elements[14] }; })) }),
    dispose() {
      scene.remove(group);
      for (const g of Object.values(geos)) g.dispose();
      mat.dispose();
      for (const m of Object.values(meshes)) m.dispose();
    },
  };
}
