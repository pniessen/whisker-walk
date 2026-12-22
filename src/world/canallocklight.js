// Canal Lock, beauty pass "light and color": how the morning sun falls on the near place. Three parts, none of them a light, a shadow map or a collider:
//   1. lawnLight: the meadow's own tint gets broad warm sunlit patches and cooler, deeper hollows (no triangles; canallock.js calls it from its ground tint).
//   2. bakeLight: the drawn pieces' vertex colours lean warm on the sides that face the sun (north-west) and cool on the shaded ones, brighter on tops and under-sides deeper, and the foot of every wall,
//      trunk and hedge gets a soft dark touch where it meets the ground (no triangles; colours only).
//   3. drawShade: ONE small mesh of soft, round, faint pools of shade (a 12-sided fan, dark in the middle and clear at the rim, laid just over the ground: small, so little to sort): a pool under every willow
//      thrown to the east-south-east (away from the sun), and a cool strip along the shaded foot of the cottage and of the lock. At most 500 triangles, one draw call.
// Seeded only (hash01, no random number, no clock): the same light every walk. Nothing moves, so reduced motion is the same still picture. Rungs: HIGH all of it; LOW about half the pools (every other willow, the long strips);
// LITE (no shadows, or rung 5 and below) none of the pools. The colour work is free (no geometry added), so it stays on every rung and the place never looks different in kind. Part of the lazy stage (canallockstageb.js).
import * as THREE from 'three';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { SUN_POSITION } from '../render/rig.js';
import { wearAmount } from './canallockwear.js';
import { lawnLight } from './canallocklawn.js';

const WARM = [1.07, 1.03, 0.93], COOL = [0.85, 0.92, 1.02]; // the lit side and the shaded side, multiplied into the colours of the drawn pieces: softer than the meadow's, so grey stone stays grey stone

const gy = (/** @type {number} */ x, /** @type {number} */ z) => G.CANALLOCK_GROUND.y(x, z);
const clamp01 = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
const SL = Math.hypot(...SUN_POSITION), SUN = /** @type {[number, number, number]} */ (SUN_POSITION.map((v) => v / SL));
const AWAY = Math.hypot(SUN[0], SUN[2]), TOX = -SUN[0] / AWAY, TOZ = -SUN[2] / AWAY; // the way a shadow is thrown on the ground

// ---- the colours of the drawn pieces ---------------------------------------------------------------------------------------------------------------------------------------------------------
const SKIP = new Set(['canallock:far', 'canallock:ditch', 'canallock:path', 'canallock:reedhead']); // the haze, the dark water, the packed earth
const LEAFY = new Set(['canallock:crown', 'canallock:hedge', 'canallock:whips', 'canallock:blossom', 'canallock:flower']);
const FOOTED = new Set(['canallock:stone', 'canallock:brick', 'canallock:bark', 'canallock:hedge', 'canallock:wood', 'canallock:woodDark', 'canallock:wear', 'canallock:black', 'canallock:white', 'canallock:slate', 'canallock:iron']);

/** Warm, cool, bright and deep: bakes the light into one merged mesh's vertex colours, in place. Returns how many vertices it touched. */
export function bakeMesh(/** @type {THREE.Mesh} */ mesh) {
  const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color;
  if (!pos || !nor || !col || SKIP.has(mesh.name)) return 0;
  const leafy = LEAFY.has(mesh.name), footed = FOOTED.has(mesh.name);
  for (let i = 0; i < pos.count; i++) {
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    const k = clamp01(0.5 + 0.62 * (nx * SUN[0] + ny * SUN[1] + nz * SUN[2]));
    let v = 1;
    if (leafy) v = ny > 0 ? 1 + 0.12 * ny : 0.84 + 0.16 * (1 + ny); // brighter tops, deeper hollows under the leaves
    else if (ny < -0.3) v = 0.85;
    if (footed && Math.abs(ny) < 0.7) { // the foot of a wall, trunk or hedge: a soft dark touch where it meets the ground
      const h = pos.getY(i) - gy(pos.getX(i), pos.getZ(i));
      if (h < 0.55) v *= 0.8 + 0.2 * clamp01(h / 0.55);
    }
    col.setXYZ(i, col.getX(i) * lerp(COOL[0], WARM[0], k) * v, col.getY(i) * lerp(COOL[1], WARM[1], k) * v, col.getZ(i) * lerp(COOL[2], WARM[2], k) * v);
  }
  col.needsUpdate = true;
  return pos.count;
}

/** Bakes every drawn piece of the place that is in `scene` (the names the kit gave them). */
export function bakeLight(/** @type {THREE.Scene} */ scene) {
  let n = 0;
  for (const o of scene.children) if (o.name.startsWith('canallock:') && /** @type {THREE.Mesh} */ (o).isMesh) n += bakeMesh(/** @type {THREE.Mesh} */ (o));
  for (const o of scene.children) if (o.name === 'pathTrail') n += lightTrail(/** @type {THREE.Mesh} */ (o));
  return n;
}

const _t = [1, 1, 1], _o = [1, 1, 1];
/** The packed-earth paths take the meadow's light too (sun patches and cooler stretches), a little softer than the grass. */
function lightTrail(/** @type {THREE.Mesh} */ mesh) {
  const pos = mesh.geometry.attributes.position, col = mesh.geometry.attributes.color;
  if (!pos || !col) return 0;
  for (let i = 0; i < pos.count; i++) {
    lawnLight(pos.getX(i), pos.getZ(i), _t, _o);
    col.setXYZ(i, col.getX(i) * lerp(1, _o[0], 0.8), col.getY(i) * lerp(1, _o[1], 0.8), col.getZ(i) * lerp(1, _o[2], 0.8));
  }
  col.needsUpdate = true;
  return pos.count;
}

// ---- the pools of shade ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
const SHADE = Object.freeze({ rgb: [0.05, 0.09, 0.1], lift: 0.04 }); // the shade: a cool deep green-grey, laid over the ground with an alpha that is strongest in the middle and nothing at the rim

/** The soft-shade material: a plain alpha blend (the mist fades a far pool out, the tone mapping treats it as it treats the ground). */
function shadeMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, forceSinglePass: true });
  m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
  return m;
}

/** @typedef {{ pos: number[], col: number[] }} Heap */
const pt = (/** @type {Heap} */ h, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => { // one corner: lifted just off the ground, `s` its alpha (0 nothing)
  h.pos.push(x, gy(x, z) + SHADE.lift, z);
  h.col.push(SHADE.rgb[0], SHADE.rgb[1], SHADE.rgb[2], s);
};
/** A round pool: a 12-sided fan, most opaque (`s`) in the middle, clear at the rim; 12 triangles. */
function pool(/** @type {Heap} */ h, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ r, /** @type {number} */ s) {
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2;
    pt(h, cx, cz, s); pt(h, cx + Math.cos(a1) * r, cz + Math.sin(a1) * r, 0); pt(h, cx + Math.cos(a0) * r, cz + Math.sin(a0) * r, 0); // wound to face up
  }
}
/** A strip along a wall's foot from (x0, z0) to (x1, z1), `w` wide on the side (ox, oz): dark at the wall, white at the far edge, fading out over the first and last `fade` of its length. 6 triangles. */
function strip(/** @type {Heap} */ h, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ ox, /** @type {number} */ oz, /** @type {number} */ w, /** @type {number} */ s) {
  const ax = [0, 0.18, 0.82, 1], sv = [0, s, s, 0];
  for (let i = 0; i < 3; i++) {
    const t0 = ax[i], t1 = ax[i + 1], ax0 = lerp(x0, x1, t0), az0 = lerp(z0, z1, t0), ax1 = lerp(x0, x1, t1), az1 = lerp(z0, z1, t1);
    const e = 0.14; // starts a hand's width out from the wall, on the ground, not on the wall's own top edge
    const q = [[ax0 + ox * e, az0 + oz * e, sv[i]], [ax1 + ox * e, az1 + oz * e, sv[i + 1]], [ax1 + ox * (w + e), az1 + oz * (w + e), 0], [ax0 + ox * (w + e), az0 + oz * (w + e), 0]];
    const flip = (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) < 0; // which way round faces up
    for (const idx of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) pt(h, q[idx][0], q[idx][1], q[idx][2]);
  }
}

/** The pools and strips of shade, as one mesh (or none: LITE). `tier` is the quality rung (canallockwear.js's wearAmount reads it). Returns the number of triangles it drew. */
export function drawShade(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ tier) {
  const amount = wearAmount(tier);
  if (amount <= 0) return 0;
  /** @type {Heap} */ const h = { pos: [], col: [] };
  P.willows().forEach((t, i) => { // under each willow: a pool thrown away from the sun, darkest at the trunk
    if (amount < 1 && i % 2) return;
    pool(h, t.x + TOX * 0.7 * t.s, t.z + TOZ * 0.7 * t.s, 1.55 * t.s, 0.5);
  });
  const C = P.COTTAGE, hx = C.w / 2, hz = C.d / 2; // the cottage: the east and south walls are away from the sun
  strip(h, C.x + hx, C.z - hz, C.x + hx, C.z + hz, 1, 0, 1.2, 0.5);
  if (amount >= 1) strip(h, C.x - hx, C.z + hz, C.x + hx, C.z + hz, 0, 1, 1.2, 0.5);
  if (amount >= 1) { // the lock's south face, and the shaded side of the terrace's lawn wall
    const L = G.BLOCK;
    strip(h, L.minX, L.maxZ, L.maxX, L.maxZ, 0, 1, 1.0, 0.42);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(h.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(h.col, 4));
  const mesh = new THREE.Mesh(g, shadeMaterial());
  mesh.name = 'canallock:shade';
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 2;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
  scene.add(mesh);
  return h.pos.length / 9;
}
