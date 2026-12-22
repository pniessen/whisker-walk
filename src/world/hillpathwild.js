// The Long Hill, wild animals: THE DRIVER. Draws the hill's small wild animals (a Japanese toad, a skink with the young one's blue tail, a field mouse; plan and motion in hillpathwildplan.js, bodies in hillpathwildparts.js)
// as ONE instanced mesh per kind (three draw calls in all, none casting, no light, no texture). Part of the life (hillpathlife.js calls it); lazy with the stage, so nothing runs at start-up.
// LOW keeps half, LITE (and the bare rung) none. Reduced motion draws the one still frame and never steps. Reads no clock and no random number: the life's own dt is the clock.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { terrainY } from './hillpathground.js';
import * as W from './hillpathwildplan.js';
import { BODIES } from './hillpathwildparts.js';

const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

export function createHillpathWild(/** @type {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { shadows?: boolean, bare?: boolean, name?: string, rung?: number } | null }} */ ctx) {
  const still = !!ctx.reducedMotion, spots = W.wildSpots(), disposed = { v: false };
  /** @type {Record<string, W.WildState[]>} */
  const cast = { toad: [], skink: [], mouse: [] };
  for (const k of W.KINDS) cast[k] = spots.filter((s) => s.kind === k).slice(0, W.wildKeep(k, ctx.tier)).map((s) => W.wildState(s));
  const group = new THREE.Group();
  group.name = 'hillpath:wild';
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.85 });
  /** @type {{ kind: 'toad' | 'skink' | 'mouse', mesh: THREE.InstancedMesh, geo: THREE.BufferGeometry }[]} */
  const kinds = [];
  for (const k of W.KINDS) {
    if (!cast[k].length) continue;
    const geo = BODIES[k](), mesh = new THREE.InstancedMesh(geo, mat, cast[k].length);
    mesh.name = `hillpath:wild:${k}`;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false; // they move a little: a stale bounding sphere must never hide one
    Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
    group.add(mesh);
    kinds.push({ kind: k, mesh, geo });
  }
  if (kinds.length) ctx.scene.add(group);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  let frames = 0;
  function write() {
    for (const { kind, mesh } of kinds) {
      cast[kind].forEach((a, i) => {
        const p = a.pose, s = W.WILD_SCALE[kind];
        q.setFromAxisAngle(Y, p.yaw);
        q.multiply(qa.setFromAxisAngle(X, p.pitch));
        q.multiply(qa.setFromAxisAngle(Z, p.roll));
        m.compose(v.set(p.x, terrainY(p.x, p.z) + p.lift * s - 0.004, p.z), q, sc.set(s * p.sx, s * p.sy, s * p.sz));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  for (const k of W.KINDS) for (const a of cast[k]) W.restPose(a);
  write();

  return {
    group,
    /** Steps every animal on by dt seconds at clock T with the cat at `cat`. Under reduced motion it does nothing: the first frame stays. */
    update(/** @type {number} */ dt, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (still || disposed.v || !kinds.length) return;
      for (const { kind } of kinds) for (const a of cast[kind]) W.stepWild(a, Math.min(dt, 0.1), T, cat);
      frames++;
      write();
    },
    /** What is drawn (a test and the picture sheet read it). */
    state: () => ({ frames, kinds: Object.fromEntries(W.KINDS.map((k) => [k, cast[k].map((a) => ({ id: a.s.id, x: a.pose.x, z: a.pose.z, yaw: a.pose.yaw, pitch: a.pose.pitch, moving: a.goal !== 0 }))])) }),
    dispose() {
      if (disposed.v) return;
      disposed.v = true;
      ctx.scene.remove(group);
      for (const k of kinds) { k.geo.dispose(); k.mesh.dispose(); }
      mat.dispose();
    },
  };
}
