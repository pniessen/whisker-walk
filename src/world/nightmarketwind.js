// =============================================================================
// THE NIGHT MARKET'S BREEZE: a gentle evening wind through the lanes, in three parts and no new light or collider. (1) The paper lanterns on their strings, under the awnings, on the lantern tree and the gate
// swing from their cords (the lantern field's own instanced mesh; the cords, posts and arches stay still). (2) Every stall's awning cloth and its valance lift at the front edge, the back edge staying on its
// back posts (the stalls bucket's vertex shader, `aCloth`: 0 at the posts and the back edge, 1 at the front edge; the posts and counters never move). (3) A few real leaves (plane-tree leaves, 14 cm, painted
// unlit) are blown over the roofs, tumble down into a lane, lie on the paving, and are scooted on along it by a gust. The gust is ONE pure wave (`gust`) that travels along the wind's direction, so the
// lanterns, the cloth and the steam's lean all lean together. Clock-driven by the life's T; reduced motion: nothing moves and every leaf lies on the ground; LOW half, LITE none. No random number, no clock read.
// =============================================================================
import * as THREE from 'three';
import * as P from './nightmarketplan.js';
import { hash01 } from './hashmath.js';
import { washStrength } from './nightmarketwash.js';

/** The wind blows toward +x and a little +z (a unit vector). */
export const WIND = Object.freeze({ x: 0.94, z: 0.34 });
const K1 = 0.18, W1 = 0.55, K2 = 0.07, W2 = 0.23; // two slow waves: ~35 m and ~90 m long, a gust every ~11 s
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** How strong the breeze is at (x, z) at time t, 0 (a lull) .. 1 (a gust): a wave that travels along the wind. Pure. */
export function gust(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ t) {
  const s = x * WIND.x + z * WIND.z;
  return clamp01(0.5 + 0.34 * Math.sin(s * K1 - t * W1) + 0.2 * Math.sin(s * K2 - t * W2 + 1.3));
}
/** The walk second the wind holds under reduced motion (with `still` the strength is 0 anyway). */
export const WIND_STILL_T = 1.9;
/** How far the wind moves things: 0 for LITE, half for LOW, 1 otherwise (the washing's own rule). */
export const windStrength = washStrength;

// ---- (1) the lanterns ------------------------------------------------------------------------------------------------------------------------
/** The most a lantern swings, in radians: a lean with the gust and a swing about it. */
export const LANTERN_SWING = Object.freeze({ lean: 0.22, swing: 0.2, across: 0.1 });
/** True for a lantern that hangs (from a cord, an awning, the tree or the gate): the goods on a stall's counter stay put. */
export const hangs = (/** @type {number} */ y) => y > 2;
/** A lantern's two angles (along the wind, across it) for a lantern at (x, z) with phase `ph`, at time t, strength k. Pure. */
export function lanternAngles(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ph, /** @type {number} */ t, /** @type {number} */ k, /** @type {{ along: number, across: number }} */ out) {
  const g = gust(x, z, t), L = LANTERN_SWING;
  out.along = k * (L.lean * g + L.swing * (0.3 + g) * Math.sin(t * 1.9 + ph));
  out.across = k * L.across * (0.3 + g) * Math.sin(t * 1.4 + ph * 1.7);
  return out;
}

/** Makes the lantern field sway: reads the instanced mesh's matrices once, rewrites them per call (no allocation). Returns `{ update(t, k), count }`. */
export function createLanternSway(/** @type {THREE.InstancedMesh} */ mesh) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'XYZ'), v = new THREE.Vector3(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), qq = new THREE.Quaternion();
  const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(WIND.x, WIND.z)), qyInv = qy.clone().invert(); // the wind's frame: +z along the wind
  /** @type {{ i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, drop: number, ph: number }[]} */
  const list = [];
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m); m.decompose(pos, qq, scl);
    if (hangs(pos.y)) list.push({ i, x: pos.x, y: pos.y, z: pos.z, sx: scl.x, sy: scl.y, sz: scl.z, drop: scl.y + 0.08, ph: hash01(pos.x, pos.z, 11) * Math.PI * 2 }); // pivot: just over the lantern's top, at its cord
  }
  const ang = { along: 0, across: 0 }, scale = new THREE.Vector3();
  return {
    count: list.length,
    update(/** @type {number} */ t, /** @type {number} */ k) {
      for (const l of list) {
        lanternAngles(l.x, l.z, l.ph, t, k, ang);
        e.set(ang.along, 0, ang.across); // a turn about x (along the wind, in the wind's frame) and about z (across it)
        q.copy(qy).multiply(qq.setFromEuler(e)).multiply(qyInv);
        v.set(0, -l.drop, 0).applyQuaternion(q); // the body hangs under the pivot (x, y + drop, z), which never moves
        pos.set(l.x + v.x, l.y + l.drop + v.y, l.z + v.z);
        mesh.setMatrixAt(l.i, m.compose(pos, q, scale.set(l.sx, l.sy, l.sz)));
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---- (2) the awning cloth ----------------------------------------------------------------------------------------------------------------------
/** How far an awning's front edge lifts in a full gust, in metres. */
export const CLOTH_LIFT = 0.14;
const AW = { y: 2.55, pitch: 0.12, halfW: 0.9, halfD: 0.8 }; // drawStalls: the awning is 1.7 x 1.5, tilted toward the lane (front lower); its valance (0.4 deep) hangs on the front edge
/** How freely the point (x, y, z) of the 'stalls' bucket moves: 0 for posts, counters and goods and the awning's back edge, up to 1 at its front edge and on the valance. */
export function clothWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  for (const s of P.STALLS) {
    const dx = x - s.x, dz = z - s.z;
    if (Math.abs(dx) > 1.3 || Math.abs(dz) > 1.3) continue;
    const [fx, fz] = s.side === 'N' ? [0, 1] : s.side === 'S' ? [0, -1] : s.side === 'W' ? [1, 0] : [-1, 0], c = fz, sn = fx; // as drawStalls: yaw = atan2(fx, fz)
    const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    if (Math.abs(lx) > AW.halfW) continue;
    if (lz > 0.5 && lz < 1.05 && y > 2.0 && y < 2.2) return 1; // the valance: it hangs on the front edge, so it moves as the front edge does
    if (lz < -AW.halfD || lz > AW.halfD) continue;
    if (Math.abs(y - (AW.y - AW.pitch * lz)) > 0.045) continue; // the awning's own faces, not the posts that stand under it
    const u = clamp01((lz + 0.75) / 1.5);
    return u * u * (3 - 2 * u);
  }
  return 0;
}

/** Gives `mesh` (the 'stalls' bucket) its cloth: the `aCloth` attribute and its own patched copy of the material. Returns the uniforms the life drives (`userData.cloth`), or null when nothing is weighted. */
export function addClothSway(/** @type {THREE.Mesh} */ mesh) {
  const pos = mesh.geometry.attributes.position, w = new Float32Array(pos.count);
  let any = false;
  for (let i = 0; i < pos.count; i++) { w[i] = clothWeight(pos.getX(i), pos.getY(i), pos.getZ(i)); if (w[i] > 0) any = true; }
  if (!any) return null;
  mesh.geometry.setAttribute('aCloth', new THREE.BufferAttribute(w, 1));
  const uniforms = { uWindT: { value: WIND_STILL_T }, uWindAmp: { value: 0 } };
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCloth;\nuniform float uWindT;\nuniform float uWindAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float s = transformed.x * ${WIND.x.toFixed(2)} + transformed.z * ${WIND.z.toFixed(2)};
  float g = clamp(0.5 + 0.34 * sin(s * ${K1} - uWindT * ${W1}) + 0.2 * sin(s * ${K2} - uWindT * ${W2} + 1.3), 0.0, 1.0);
  transformed.y += aCloth * uWindAmp * (0.25 + 0.75 * g) * (0.65 + 0.35 * sin(uWindT * 2.7 + s * 1.9));
}`);
  };
  mat.customProgramCacheKey = () => 'nightmarket-cloth';
  mesh.material = mat;
  mesh.userData.cloth = uniforms;
  return uniforms;
}

// ---- (3) the leaves ------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ axis: 'x' | 'z', c: number, lo: number, hi: number, half: number }} Lane */
/** The lanes the leaves come down in: the main lane, the gate lane, the tea alley and the steam lane (all level, all open); each blows toward +x or +z, with the wind. `half` keeps them off the walls. */
export const LEAF_LANES = /** @type {readonly Lane[]} */ (Object.freeze([
  Object.freeze({ axis: 'x', c: 6, lo: -31, hi: 31, half: 1.2 }), Object.freeze({ axis: 'z', c: 0, lo: 8, hi: 25, half: 1 }),
  Object.freeze({ axis: 'z', c: 16, lo: -16, hi: 4, half: 0.9 }), Object.freeze({ axis: 'z', c: -14, lo: -24, hi: 4, half: 1 }),
]));
/** The leaves: a plane-tree leaf is about 14 cm long. */
export const LEAF = Object.freeze({ count: 24, len: 0.14, wid: 0.09 });
const LEAF_COLOURS = [0xc8832e, 0xb4552a, 0xc9a43a, 0xa86a2a];
/** Which lane each leaf comes down in: half of them in the main lane (where she walks most), the rest in the others. */
const LANE_OF = [0, 0, 1, 0, 2, 0, 3, 1, 0, 2, 0, 1, 3, 0, 1, 2, 0, 3, 1, 0, 2, 0, 3, 1];
/** How many leaves a strength draws: all, half (LOW), none (LITE). */
export const leafCount = (/** @type {number} */ k) => (k <= 0 ? 0 : k < 1 ? Math.ceil(LEAF.count / 2) : LEAF.count);

/** @typedef {{ x: number, y: number, z: number, rx: number, ry: number, rz: number, s: number }} LeafPose */
/** Where leaf i is at time t: a pure function. It is blown high over the roofs, tumbles down into its lane, lies on the paving, is scooted on by a gust, and goes. `still` (reduced motion) is the lying frame, always on the ground. */
export function leafPose(/** @type {number} */ i, /** @type {number} */ t, /** @type {boolean} */ still, /** @type {LeafPose} */ out) {
  const lane = LEAF_LANES[LANE_OF[i % LANE_OF.length]], h = (/** @type {number} */ n) => hash01(i, 3.7, n);
  const F = 8 + 4 * h(1), rest = 3 + 4 * h(2), Sc = 2.4 + 1.2 * h(3), gap = 1 + 2 * h(4), cycle = F + rest + Sc + gap;
  const len = lane.hi - lane.lo, scoot = 2.2, vx = Math.min(1.1 + 0.5 * h(8), (len * 0.8 - scoot) / F);
  const s0 = lane.lo + (len - vx * F - scoot) * h(5), l0 = (h(6) - 0.5) * 2 * lane.half * 0.8, top = 2.7 + 0.9 * h(9);
  const spin0 = h(10) * Math.PI * 2, ph = h(11) * 6.28;
  const u = still ? F + rest * 0.5 : (t + cycle * h(7)) % cycle;
  let s = s0, lat = l0, y = 0.04, rx = 0, rz = 0, ry = spin0 + F * 0.9, k = 1;
  if (u < F) { // the fall: blown over the roofs, tumbling, easing down to the stones
    const f = u / F, tum = (1 - f) * (1 - f);
    s = s0 + vx * u; lat = l0 + 0.4 * Math.sin(u * 0.9 + ph) * (1 - f * 0.5); y = 0.04 + top * Math.pow(1 - f, 1.7);
    rx = 1.0 * Math.sin(u * 2.4 + ph) * tum; rz = 1.0 * Math.sin(u * 1.9 + ph * 1.3) * tum; ry = spin0 + u * 0.9; k = clamp01(u / 0.6);
  } else if (u >= F + rest) { // a gust scoots it along the stones, a hop or two, then it goes
    const w = (u - F - rest) / Sc;
    s = s0 + vx * F + scoot * w * w * (3 - 2 * w); y = 0.04 + 0.1 * Math.pow(Math.sin(w * Math.PI * 2.5), 2) * (w < 1 ? 1 : 0);
    rx = 0.7 * Math.sin(w * Math.PI * 2.5); ry = spin0 + F * 0.9 + w * 2.2; k = w < 1 ? clamp01((1 - w) / 0.15) : 0;
    s = u >= F + rest + Sc ? s0 + vx * F + scoot : s;
  } else s = s0 + vx * F;
  lat = Math.max(-lane.half, Math.min(lane.half, lat));
  out.x = lane.axis === 'x' ? s : lane.c + lat; out.z = lane.axis === 'x' ? lane.c + lat : s;
  out.y = y; out.rx = rx; out.ry = ry; out.rz = rz; out.s = k * (0.9 + 0.17 * h(12));
  return out;
}

/** The leaf's shape: a plane-tree leaf lying in the xz plane (long along z, normal up), a raised midrib, five stations, 16 triangles; vertex colour darker at the midrib. */
export function leafGeometry() {
  const st = [[-0.5, 0], [-0.3, 0.62], [-0.02, 1], [0.26, 0.7], [0.5, 0]], pos = [], col = [], idx = [];
  for (const [z, w] of st) { // per station: the midrib, the left edge, the right edge
    const half = (w * LEAF.wid) / 2, zz = z * LEAF.len;
    pos.push(0, 0.006, zz, -half, 0, zz - 0.004 * w, half, 0, zz - 0.004 * w);
    col.push(0.72, 0.72, 0.72, 1, 1, 1, 1, 1, 1);
  }
  for (let k = 0; k < st.length - 1; k++) { const a = k * 3, b = a + 3; idx.push(a, a + 1, b + 1, a, b + 1, b, a, b, b + 2, a, b + 2, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** The leaves: ONE instanced mesh (unlit, double-sided, so never black from below), `n` leaves, under `parent`. Returns `{ mesh, update(t, yAt, still) }`, or null for none. */
export function createLeaves(/** @type {THREE.Object3D} */ parent, /** @type {number} */ n, /** @type {boolean} */ still) {
  if (n <= 0) return null;
  const geo = leafGeometry(), mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(geo, mat, n), c = new THREE.Color();
  for (let i = 0; i < n; i++) mesh.setColorAt(i, c.setHex(LEAF_COLOURS[i % LEAF_COLOURS.length]));
  Object.assign(mesh, { name: 'nightmarket:leaves', castShadow: false, receiveShadow: false, frustumCulled: false });
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  parent.add(mesh);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 };
  const update = (/** @type {number} */ t, /** @type {(x: number, z: number) => number} */ yAt) => {
    for (let i = 0; i < n; i++) {
      leafPose(i, t, still, pose);
      e.set(pose.rx, pose.ry, pose.rz, 'YXZ'); q.setFromEuler(e);
      mesh.setMatrixAt(i, m.compose(p.set(pose.x, yAt(pose.x, pose.z) + pose.y, pose.z), q, sc.setScalar(pose.s)));
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  return { mesh, update, dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); mesh.dispose(); } };
}

// ---- the whole breeze, for the life -------------------------------------------------------------------------------------------------------------
/** The steam's lean: a puff at height y over its base leans downwind. Writes the shift into `out`. */
export function steamLean(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y, /** @type {number} */ t, /** @type {number} */ k, /** @type {{ x: number, z: number }} */ out) {
  const d = Math.max(0, y - 1.25) * 0.55 * gust(x, z, t) * k;
  out.x = WIND.x * d; out.z = WIND.z * d;
  return out;
}

/** The breeze for a life: `update(T)` moves the lanterns, the cloth and the leaves; `lean(...)` is the steam's. Everything holds still under reduced motion (the leaves lying), LOW half, LITE none. */
export function createNightmarketWind(/** @type {{ scene: THREE.Scene, group: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null, yAt: (x: number, z: number) => number }} */ ctx) {
  const still = !!ctx.reducedMotion, k = windStrength(ctx.tier), moves = k > 0 && !still;
  const lanterns = moves ? (() => { const l = ctx.scene.getObjectByName('nightmarket:lanterns'); return l instanceof THREE.InstancedMesh ? createLanternSway(l) : null; })() : null;
  const stalls = ctx.scene.getObjectByName('nightmarket:stalls');
  const cloth = moves && stalls instanceof THREE.Mesh ? addClothSway(stalls) : null;
  const leaves = createLeaves(ctx.group, leafCount(k), still);
  const sh = { x: 0, z: 0 };
  /** @type {number} */
  let lastT = WIND_STILL_T;
  return {
    lanterns, cloth, leaves,
    strength: k,
    lean: (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y) => (moves ? steamLean(x, z, y, lastT, k, sh) : (sh.x = sh.z = 0, sh)),
    update(/** @type {number} */ T) {
      lastT = T;
      lanterns?.update(T, k);
      if (cloth) { cloth.uWindT.value = T; cloth.uWindAmp.value = k * CLOTH_LIFT; }
      leaves?.update(T, ctx.yAt);
    },
    dispose() { leaves?.dispose(); },
  };
}

