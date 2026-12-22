// ALPINE VILLAGE: WILD GROUND ANIMALS (beauty pass). Three alpine marmots (an adult pair with a pup at one burrow, one adult at another) and two mountain hares sitting at their forms: two InstancedMeshes (one draw each) plus one static mesh
// for the burrow mounds and the forms (three draws), no collider, no light, nothing casts. Where they are is alpinewildplan.js, their shapes are alpinewildgeo.js. They are driven by one clock: under reduced motion it stays at 0 and the cat is ignored,
// so every animal holds the same sitting frame. They only look at the cat, sit tall and let her pass; nothing flees, nothing is chased. LOW keeps one marmot and one hare, LITE (bare, rung 7+) none.
// Part of the lazy stage (alpinestageb.js wraps the life slot with addWild); nothing here runs at start-up. No random draw, no wall clock.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { woodpileLevel } from './alpinewoodpile.js';
import { slopeY } from './alpinevillageplan.js';
import { marmotGeometry, hareGeometry, homesGeometry } from './alpinewildgeo.js';
import { wildPlan, wildHomes, wildPose, newWildPose } from './alpinewildplan.js';
/** @typedef {ReturnType<typeof import('./alpinelife.js').createAlpineLife>} AlpineLife */

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const TINT = [0xffffff, 0xf3ece2, 0xe9e2d6]; // a faint fur tone for each animal, so no two are the same

/** Adds the wild animals to a life object (alpinelife.js's, maybe with the firewood on it): chains update and dispose, keeps every other member. */
export function addWild(/** @type {AlpineLife} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Parameters<typeof woodpileLevel>[0] } | undefined} */ ctx) {
  const level = woodpileLevel(ctx?.tier), plan = wildPlan(level), scene = ctx?.scene;
  if (!plan.length || !scene) return life;
  const still = !!ctx?.reducedMotion;
  const group = new THREE.Group();
  group.name = 'alpine:wild';
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 });
  const marmots = plan.filter((w) => w.kind === 'marmot'), hares = plan.filter((w) => w.kind === 'hare');
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {THREE.InstancedMesh[]} */ const metas = [];
  /** @param {string} name @param {THREE.BufferGeometry} geo @param {typeof plan} list */
  const herd = (name, geo, list) => {
    geos.push(geo);
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    mesh.name = name; mesh.count = list.length; mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
    list.forEach((_, i) => mesh.setColorAt(i, new THREE.Color(TINT[i % TINT.length])));
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    group.add(mesh); metas.push(mesh);
    return { mesh, list, poses: list.map(() => newWildPose()) };
  };
  const sets = [herd('alpine:wild:marmots', marmotGeometry(), marmots), herd('alpine:wild:hares', hareGeometry(), hares)];
  const homes = wildHomes().filter((h) => h.count > 0 && (level === 'high' || plan.some((w) => w.home.x === h.x && w.home.z === h.z)));
  const ground = homesGeometry(homes);
  const groundMesh = new THREE.Mesh(ground, mat);
  groundMesh.name = 'alpine:wild:homes'; groundMesh.castShadow = false; groundMesh.receiveShadow = true;
  Object.assign(groundMesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  group.add(groundMesh);
  scene.add(group);

  let T = 0, disposed = false;
  const pose = (/** @type {XZ | undefined} */ cat) => {
    for (const s of sets) {
      s.list.forEach((w, i) => {
        const p = wildPose(w, T, still ? undefined : cat, s.poses[i]);
        _e.set(p.lean, p.yaw, 0);
        _q.setFromEuler(_e);
        _p.set(p.x, slopeY(p.x, p.z) + p.lift - 0.01, p.z);
        _s.set(w.size, w.size * p.tall, w.size);
        s.mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
      });
      s.mesh.instanceMatrix.needsUpdate = true;
    }
  };
  /** @typedef {{ x: number, z: number }} XZ */
  pose(undefined);
  return {
    ...life,
    wild: { group, marmots: sets[0].mesh, hares: sets[1].mesh, ground: groundMesh, poses: () => sets.map((s) => s.poses.map((p) => ({ ...p }))) },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {XZ | undefined} */ cat) {
      life.update(dt, t, cat);
      if (disposed) return;
      if (!still) T += Math.min(dt, 0.1);
      pose(cat);
    },
    dispose() {
      life.dispose();
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos) g.dispose();
      for (const m of metas) m.dispose();
      ground.dispose();
      mat.dispose();
    },
  };
}
