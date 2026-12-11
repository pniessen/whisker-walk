// Venice's waterside (stage b): the dark wet foot of each bank, the stone steps down into the water, the spiral-striped mooring poles and the soft reflections on the water.
// The reflections are one see-through mesh of wavering streaks, coloured from what stands over them, rippled in its vertex shader by a frame count (no clock; still under
// reduced motion). Cheap on purpose: no second render of the scene (an iPad 7 is graphics-bound). No Math.random.
import * as THREE from 'three';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';
import { PALE, GOLD, RED, WHITE, BLUE, box, paint } from './venicekit.js';

/** @typedef {import('./venicekit.js').Kit} Kit */

const wet = (/** @type {number} */ x, /** @type {number} */ z) => P.WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
/** A quay edge as a start, a direction along it, its length and the way the water lies. */
function edge(/** @type {readonly number[]} */ [x1, z1, x2, z2]) {
  const len = Math.hypot(x2 - x1, z2 - z1), ax = (x2 - x1) / len, az = (z2 - z1) / len;
  const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
  const s = wet(mx - az * 0.5, mz + ax * 0.5) ? 1 : -1;
  return { x1, z1, mx, mz, ax, az, len, nx: -az * s, nz: ax * s };
}

/** The wet foot of the banks, the water steps and the mooring poles. */
export function drawWaterEdge(/** @type {Kit} */ kit) {
  for (const e of P.QUAY_EDGES.map(edge)) {
    const flat = new THREE.PlaneGeometry(e.ax ? e.len : 0.34, e.ax ? 0.34 : e.len).rotateX(-Math.PI / 2);
    kit.put('trim', flat, 0x34503f, [e.mx + e.nx * 0.39, 0.034, e.mz + e.nz * 0.39]);
  }
  for (const [x, z, s] of P.STEPS) { // three broad steps, each lower and mossier than the last
    for (const [i, [h, hex]] of /** @type {const} */ ([[0.14, 0xe6dfd0], [0.09, 0xc4c1ab], [0.05, 0x869a85]]).entries()) {
      kit.put('bridges', box(2.6 - i * 0.2, h, 0.36), hex, [x, h / 2, z + s * (0.2 + i * 0.36)]);
    }
  }
  for (const [n, p] of P.POLES.entries()) { // tall, a little out of true, spiral-striped, with a gold cap
    const pole = new THREE.CylinderGeometry(0.11, 0.12, 2.2, 5, 9, true).toNonIndexed();
    const a = pole.attributes.position, col = new Float32Array(a.count * 3);
    const bands = [new THREE.Color(n % 3 === 1 ? BLUE : RED), new THREE.Color(WHITE)];
    for (let i = 0; i < a.count; i += 3) {
      const cx = (a.getX(i) + a.getX(i + 1) + a.getX(i + 2)) / 3, cz = (a.getZ(i) + a.getZ(i + 1) + a.getZ(i + 2)) / 3, cy = (a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3;
      const c = bands[Math.abs(Math.floor(cy * 2.5 + (Math.atan2(cz, cx) / (Math.PI * 2)) * 2 + 20)) % 2];
      for (let k = i; k < i + 3; k++) col.set([c.r, c.g, c.b], k * 3);
    }
    pole.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const lean = (hash01(p.x, p.z, 71) - 0.5) * 0.12;
    pole.translate(0, 1.1, 0).rotateZ(lean).translate(p.x, 0, p.z);
    kit.own('poles', pole);
    kit.own('poles', paint(new THREE.OctahedronGeometry(0.17).translate(0, 2.3, 0).rotateZ(lean).translate(p.x, 0, p.z), GOLD));
  }
}

/** One wavering streak from (x, z) the way (dx, dz): bright at the root, gone at the tip. Pushes positions and RGBA. */
function streak(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ dx, /** @type {number} */ dz,
  /** @type {number} */ len, /** @type {number} */ width, /** @type {number} */ hex, /** @type {number} */ alpha) {
  const c = new THREE.Color(hex), N = 4;
  const at = (/** @type {number} */ i, /** @type {number} */ side) => {
    const t = i / N, sway = Math.sin(t * 5 + x * 2 + z * 3) * 0.07 * t, half = (width / 2) * (1 - 0.6 * t);
    const u = sway + side * half;
    return [x + dx * len * t - dz * u, 0.037, z + dz * len * t + dx * u];
  };
  const push = (/** @type {number} */ i, /** @type {number} */ side) => {
    pos.push(...at(i, side));
    col.push(c.r, c.g, c.b, alpha * (1 - i / N));
  };
  for (let i = 0; i < N; i++) {
    push(i, -1); push(i, 1); push(i + 1, 1);
    push(i, -1); push(i + 1, 1); push(i + 1, -1);
  }
}

/** The colour of the building standing behind a point on a bank (within 10 m, looking away from the water) and how far back it is, or null. */
function behind(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ nx, /** @type {number} */ nz, /** @type {readonly { x: number, z: number, w: number, d: number, wall: number }[]} */ units) {
  for (let r = 0.5; r < 10; r += 0.7) {
    const u = units.find((h) => Math.abs(x - nx * r - h.x) < h.w / 2 && Math.abs(z - nz * r - h.z) < h.d / 2);
    if (u) return { wall: u.wall, away: r };
  }
  return null;
}

/** The reflections' streaks: under the banks, the old houses in the water, the poles, the boats and the landmarks. */
export function reflectionData() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const units = [...P.houseUnits(), { ...P.TOWER, w: P.TOWER.side, d: P.TOWER.side, wall: 0xc4735a }, { ...P.FRONT, wall: PALE }];
  for (const e of P.QUAY_EDGES.map(edge)) {
    for (let s = 0.6; s < e.len - 0.4; s += 1.05) {
      const k = hash01(e.x1 + e.ax * s, e.z1 + e.az * s, 81), along = s + (hash01(e.z1 + s, e.x1, 83) - 0.5) * 0.8; // never evenly spaced
      const x = e.x1 + e.ax * along, z = e.z1 + e.az * along;
      const seen = behind(x, z, e.nx, e.nz, units); // the further back the house, the fainter and shorter it lies on the water
      if (seen) streak(pos, col, x + e.nx * 0.55, z + e.nz * 0.55, e.nx, e.nz, 0.8 + k * k * 3, 0.3 + hash01(z, x, 84) * 0.6, seen.wall, 0.46 * (1 - seen.away / 14));
      else if (k < 0.4) streak(pos, col, x + e.nx * 0.55, z + e.nz * 0.55, e.nx, e.nz, 0.7 + k * 2, 0.35, PALE, 0.22);
    }
  }
  for (const p of P.PALAZZI) {
    const dx = Math.round(Math.sin(p.face)), dz = Math.round(Math.cos(p.face));
    const out = (dx ? p.w : p.d) / 2, wide = dx ? p.d : p.w;
    for (const u of [-0.3, 0, 0.3]) streak(pos, col, p.x + dx * out + dz * u * wide, p.z + dz * out + dx * u * wide, dx, dz, 2.2 + hash01(p.x + u, p.z, 82) * 1.2, wide * 0.24, p.wall, 0.65);
  }
  for (const p of P.POLES) streak(pos, col, p.x, p.z + 0.12, 0, 1, 1.3, 0.24, RED, 0.7);
  for (const b of P.BOATS) for (const u of [-1, 0, 1]) streak(pos, col, b.x + Math.cos(b.yaw) * u, b.z - Math.sin(b.yaw) * u + (b.yaw ? 0 : 0.45), b.yaw ? 1 : 0, b.yaw ? 0 : 1, 0.9, 0.6, 0x10151a, 0.55);
  for (let i = 0; i < 16; i++) { // the low sun's glitter, out on the lagoon
    const x = -22 + i * 2.9 + hash01(i, 1, 85) * 2, z = 31 + hash01(i, 2, 86) * 15;
    streak(pos, col, x, z, 1, 0, 1 + hash01(i, 3, 87) * 1.8, 0.16, 0xffd9a0, 0.75);
  }
  return { pos, col };
}

/** The reflections' one mesh. `still` (reduced motion): the streaks do not ripple. */
export function drawReflections(/** @type {THREE.Scene} */ scene, /** @type {boolean} */ still) {
  const { pos, col } = reflectionData();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.computeVertexNormals();
  // the streaks wind both ways round (their direction differs bank by bank), so both sides draw and every normal points up
  const up = g.attributes.normal;
  for (let i = 0; i < up.count; i++) up.setXYZ(i, 0, 1, 0);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  const time = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float uTime;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed.x += sin(uTime * 1.4 + position.z * 4.0 + position.x) * 0.07;
  transformed.z += sin(uTime * 1.1 + position.x * 3.0) * 0.05;`);
  };
  mat.customProgramCacheKey = () => 'venice-reflections';
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'venice:reflections';
  mesh.renderOrder = 1;
  if (!still) mesh.onBeforeRender = () => { time.value += 1 / 60; };
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  scene.add(mesh);
}
