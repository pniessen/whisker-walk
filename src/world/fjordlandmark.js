// FJORD HARBOUR: THE LANDMARK AND THE WALLS. One merged non-casting mesh (one draw call), no collider, no light, no words, no random draw (hash01 of the place):
//   the Great Fall: soft streaks painted into the sheet, each starting at its column's lip and swelling and thinning down to the foot, foam and boulders in the plunge pool;
//   the houses: eave boards, framed windows with shutters, rain stains under the sills, a window and lap boards on the end walls, a framed door with its stone step;
//   the boathouse: a framed door of planks with a brace and straps, a step, battens on the end walls; the jetty: boards of uneven length with seams and nails, rim boards, weed on the piles, rope round the bollards.
// A Nordic harbour's real look: a river falling over stepped gneiss ledges into a pool; clapboard cottages with painted shutters; tarred pile jetties greened at the waterline. Nothing moves; reduced motion shows the same frame.
// Everything sits on or against a drawn piece (a hair off its face), so no path, collider, perch or door moves. LOW keeps every other piece, LITE (bare, rung 7 or more) none.
// Part of the lazy stage (fjordstageb.js calls drawLandmark; its life slot calls settleLandmark): nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './fjordharbourplan.js';
import { createAcc, box, rockBarkLevel } from './fjordrock.js';

/** @typedef {ReturnType<typeof createAcc>} Acc */
/** @typedef {number[]} V3 */
export const CAP = 1500; // the triangle ceiling for the whole mesh (HIGH)

const h = (/** @type {number} */ i, /** @type {number} */ s) => hash01(i * 1.37 + 0.2, s * 0.71, 911 + s);
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
const shade = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();

/** A flat quad on a vertical plane: axis 'z' (the plane z = at, u runs along x) or 'x' (x = at, u runs along z); `s` is the side it faces. */
function fq(/** @type {Acc} */ A, /** @type {'x' | 'z'} */ axis, /** @type {number} */ at, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ hex, /** @type {number} */ s, u0b = u0, u1b = u1) {
  const p = (/** @type {number} */ u, /** @type {number} */ y) => /** @type {V3} */ (axis === 'z' ? [u, y, at] : [at, y, u]);
  A.quad(p(u0, y0), p(u1, y0), p(u1b, y1), p(u0b, y1), hex, axis === 'z' ? [0, 0, s] : [s, 0, 0]);
}
/** A frame of four bars `t` wide round the rectangle. */
function frame(/** @type {Acc} */ A, /** @type {'x' | 'z'} */ axis, /** @type {number} */ at, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ t, /** @type {number} */ hex, /** @type {number} */ s) {
  fq(A, axis, at, u0, u0 + t, y0, y1, hex, s); fq(A, axis, at, u1 - t, u1, y0, y1, hex, s);
  fq(A, axis, at, u0 + t, u1 - t, y1 - t, y1, hex, s); fq(A, axis, at, u0 + t, u1 - t, y0, y0 + t, hex, s);
}

/** A low squashed boulder (20 triangles) at (x, z) on the surface y, `r` wide. */
function boulder(/** @type {Acc} */ A, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ i, /** @type {number} */ hex) {
  const g = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(), p = g.attributes.position;
  const v = (/** @type {number} */ k) => { const j = 0.78 + 0.44 * h(i * 13 + Math.round((p.getX(k) + 2) * 7 + (p.getY(k) + 2) * 31 + (p.getZ(k) + 2) * 57), 5); return [x + p.getX(k) * r * j, y + Math.max(0, p.getY(k)) * r * 0.62 * j, z + p.getZ(k) * r * 0.85 * j]; };
  for (let t = 0; t < p.count; t += 3) {
    const a = v(t), b = v(t + 1), c = v(t + 2), top = (a[1] + b[1] + c[1]) / 3 - y > r * 0.3;
    A.tri(a, b, c, top ? shade(hex, 1.3) : shade(hex, 0.8 + 0.3 * h(i + t, 6)), [(a[0] + b[0] + c[0]) / 3 - x, (a[1] + b[1] + c[1]) / 3 - y + 0.2, (a[2] + b[2] + c[2]) / 3 - z]);
  }
  g.dispose();
}

// ---- the Great Fall ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The height of the sheet's lip at `x`: fjordwall.js's fall() hangs one column per 1.6 m, each shorter by 0.4 m for every column from the middle. */
export function lipAt(/** @type {number} */ x) {
  const w = P.GREAT_FALL.wide, cols = Math.max(3, Math.round(w / 1.6)), i = Math.min(cols - 1, Math.max(0, Math.floor(((x + w / 2) / w) * cols)));
  return P.EDGES.wallHeightMax - Math.abs(i - (cols - 1) / 2) * 0.4;
}
function greatFall(/** @type {Acc} */ A, /** @type {() => boolean} */ ok) {
  const zf = P.FJORDHARBOUR_BOUNDS.minZ - 0.3, fh = P.GREAT_FALL.wide / 2, cols = Math.max(3, Math.round(P.GREAT_FALL.wide / 1.6)), cw = P.GREAT_FALL.wide / cols; // zf: the head's wall face
  // soft streaks painted into the sheet: each starts at its column's own lip (a hair under it, never above), a thread at the top, swelling into a plume, thinning to the foot; the colour steps from the sheet's own white or pale blue toward a bluer or whiter tone and back, so no edge is hard
  const SHEET = [0xf4f8fb, 0xcfe4f0], TONE = [0xffffff, 0x86a9c2, 0xffffff, 0x7c9fb8], N = 5;
  for (let c = 0; c < cols; c++) for (let m = 0; m < (c % 4 ? 1 : 2); m++) {
    if (!ok()) continue;
    const k = c * 2 + m, cx = -fh + cw * (c + 0.5) + (m ? 0.3 : -0.25) * (h(k, 35) - 0.2), wmax = lerp(0.5, 0.95, h(k, 36)), lean = (h(k, 38) - 0.5) * 0.5;
    const top = lipAt(cx) - 0.12, foot = lerp(0.4, 3.2, h(k, 39)), tone = TONE[(c + m) % 4], base = SHEET[(c + m) % 2], len = top - foot;
    for (let j = 0; j < N; j++) {
      const t0 = j / N, t1 = (j + 1) / N, wd = (/** @type {number} */ t) => wmax * (0.18 + 0.82 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95))) * (t > 0.7 ? 1 - (t - 0.7) * 0.9 : 1);
      const x0 = cx + lean * t0, x1 = cx + lean * t1, w0 = wd(t0), w1 = wd(t1), mix = Math.sin(Math.PI * (t0 + t1) / 2) * 0.85 + 0.1;
      const hex = new THREE.Color(base).lerp(new THREE.Color(tone), mix).getHex();
      fq(A, 'z', zf + 0.25, x1 - w1 / 2, x1 + w1 / 2, top - len * t1, top - len * t0, hex, 1, x0 - w0 / 2, x0 + w0 / 2);
    }
  }
  // the plunge pool: foam in broken patches on the water, boulders the water breaks on
  for (let i = 0; i < 9; i++) {
    if (!ok()) continue;
    const cx = lerp(-10.5, 10.5, (i + 0.5 * h(i, 28)) / 9), cz = -66.4 + h(i, 29) * 2.6, r = lerp(1.2, 2.3, h(i, 30)), hex = i % 2 ? 0xe9f2f6 : 0xc9e0ec, n = 7;
    for (let j = 0; j < n; j++) {
      const a0 = (j / n) * Math.PI * 2, a1 = ((j + 1) / n) * Math.PI * 2, q0 = 0.8 + 0.4 * h(i * 7 + j, 31), q1 = 0.8 + 0.4 * h(i * 7 + j + 1, 31);
      A.tri([cx, 0.078, cz], [cx + Math.cos(a0) * r * q0, 0.078, cz + Math.sin(a0) * r * q0 * 0.45], [cx + Math.cos(a1) * r * q1, 0.078, cz + Math.sin(a1) * r * q1 * 0.45], hex, [0, 1, 0]);
    }
  }
  for (let i = 0; i < 5; i++) if (ok()) boulder(A, lerp(-9, 9, (i + 0.4 * h(i, 32)) / 5), 0.03, -65.2 + h(i, 33) * 1.6, lerp(0.8, 1.3, h(i, 34)), i, 0x4a525e);
}

// ---- the houses ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function houses(/** @type {Acc} */ A, /** @type {() => boolean} */ ok) {
  const PAINT = /** @type {Record<string, number>} */ ({ ochre: 0xd6a54a, paleblue: 0x8fb0d4, barnred: 0xa94a3c, palegreen: 0x9cc08a });
  P.HOUSES.forEach((hs, i) => {
    const body = PAINT[hs.colour] ?? 0xd6c8a8, hw = hs.w / 2, trim = 0xe3d8bd, stain = shade(body, 0.74), shut = [0x3f5f56, 0x6a4a3c, 0x2f4660, 0x5a3a36][i % 4], glass = 0x34455f;
    for (const [axis, sgn] of /** @type {const} */ ([['z', -1], ['z', 1], ['x', -1], ['x', 1]])) if (ok()) { // an eave board along each wall's top, a hair proud
      const at = (axis === 'z' ? hs.z : hs.x) + sgn * (hw + 0.045), c = axis === 'z' ? hs.x : hs.z;
      fq(A, axis, at, c - hw - 0.05, c + hw + 0.05, 2.72, 2.99, shade(trim, 0.92), sgn);
    }
    for (const s of [-1, 1]) { // the long faces: the windows' frames, a shutter on the outer side, a stain under each sill
      const at = hs.z + s * (hw + 0.065);
      for (const dx of [-0.25, 0.25]) {
        if (!ok()) continue;
        const cx = hs.x + dx * hs.w, o = dx < 0 ? -1 : 1;
        frame(A, 'z', at, cx - 0.43, cx + 0.43, 1.3, 2.2, 0.08, trim, s);
        fq(A, 'z', at, cx + o * 0.43, cx + o * 0.77, 1.3, 2.2, shut, s);
        for (const y of [1.55, 1.8, 2.05]) fq(A, 'z', at + s * 0.004, cx + o * 0.43, cx + o * 0.77, y, y + 0.03, shade(shut, 0.6), s);
        for (const [o2, len] of [[-0.2, 0.55], [0.12, 0.38]]) fq(A, 'z', hs.z + s * (hw + 0.05), cx + o2 - 0.022, cx + o2 + 0.022, 1.22 - len, 1.22, stain, s, cx + o2 - 0.03, cx + o2 + 0.03);
      }
    }
    { // the door on the south face: frame, lintel, panels, a handle, the stone step
      if (ok()) {
        const at = hs.z + hs.w / 2 + 0.085;
        frame(A, 'z', at, hs.x - 0.58, hs.x + 0.58, 0, 1.92, 0.09, trim, 1);
        fq(A, 'z', at + 0.004, hs.x - 0.38, hs.x - 0.04, 0.2, 0.8, shade(0x4a3a30, 0.7), 1); fq(A, 'z', at + 0.004, hs.x + 0.04, hs.x + 0.38, 0.2, 0.8, shade(0x4a3a30, 0.7), 1);
        fq(A, 'z', at + 0.004, hs.x - 0.38, hs.x - 0.04, 0.95, 1.55, shade(0x4a3a30, 0.7), 1); fq(A, 'z', at + 0.004, hs.x + 0.04, hs.x + 0.38, 0.95, 1.55, shade(0x4a3a30, 0.7), 1);
        fq(A, 'z', at + 0.01, hs.x + 0.3, hs.x + 0.37, 0.86, 0.94, 0xc9a24a, 1);
        box(A, hs.x - 0.8, 0, hs.z + hw + 0.1, hs.x + 0.8, 0.14, hs.z + hw + 0.62, 0x8d8f94, 0xa4a6aa);
      }
    }
    for (const s of [-1, 1]) { // the end walls (east and west): lap boards, a window with its frame and shutters, a stain under the sill
      if (!ok()) continue;
      const at = hs.x + s * (hw + 0.04);
      for (let k = 0; k < 5; k++) { const y = 0.9 + k * 0.45; fq(A, 'x', at, hs.z - hw + 0.1, hs.z + hw - 0.1, y, y + 0.06, shade(body, 0.66), s); }
      frame(A, 'x', at + s * 0.02, hs.z - 0.45, hs.z + 0.45, 1.3, 2.2, 0.08, trim, s);
      fq(A, 'x', at + s * 0.015, hs.z - 0.37, hs.z + 0.37, 1.38, 2.12, glass, s);
      fq(A, 'x', at + s * 0.025, hs.z - 0.02, hs.z + 0.02, 1.38, 2.12, trim, s);
      fq(A, 'x', at + s * 0.025, hs.z - 0.37, hs.z + 0.37, 1.73, 1.77, trim, s);
      fq(A, 'x', at + s * 0.02, hs.z - 0.45, hs.z + 0.45, 1.2, 1.3, shade(trim, 0.85), s);
      for (const [o2, len] of [[-0.18, 0.5], [0.14, 0.34]]) fq(A, 'x', at + s * 0.02, hs.z + o2 - 0.022, hs.z + o2 + 0.022, 1.2 - len, 1.2, stain, s, hs.z + o2 - 0.03, hs.z + o2 + 0.03);
    }
  });
}

// ---- the boathouse -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function boathouse(/** @type {Acc} */ A, /** @type {() => boolean} */ ok) {
  const B = P.BOATHOUSE, hw = B.w / 2, hd = B.d / 2, at = B.x + hw + 0.1, wood = 0x5a362c, trim = 0xcfc4a8;
  if (ok()) {
    frame(A, 'x', at, B.z - 1.36, B.z + 1.36, 0, 2.36, 0.16, trim, 1);
    for (let k = 1; k < 8; k++) fq(A, 'x', at + 0.005, B.z - 1.2 + k * 0.3, B.z - 1.2 + k * 0.3 + 0.035, 0.05, 2.2, 0x14100e, 1); // the plank joints
    fq(A, 'x', at + 0.012, B.z - 1.15, B.z + 1.15, 0.5, 0.64, wood, 1); fq(A, 'x', at + 0.012, B.z - 1.15, B.z + 1.15, 1.6, 1.74, wood, 1); // the two straps
    fq(A, 'x', at + 0.014, B.z - 1.1, B.z - 0.85, 0.6, 1.7, wood, 1, B.z + 0.85, B.z + 1.1); // the brace, corner to corner
    box(A, B.x + hw + 0.1, 0, B.z - 1.5, B.x + hw + 0.75, 0.13, B.z + 1.5, 0x75746d, 0x8b8a82);
  }
  for (const s of [-1, 1]) { // battens on the two end walls (the east one either side of the door)
    if (!ok()) continue;
    const atx = B.x + s * (hw + 0.04);
    if (s < 0) for (let z = B.z - hd + 0.4; z < B.z + hd - 0.3; z += 0.75) fq(A, 'x', atx, z, z + 0.1, 0.45, 3.0, wood, s);
    else for (const sg of [-1, 1]) for (let z = hd - 0.2; z > 1.55; z -= 0.6) fq(A, 'x', atx, B.z + sg * z, B.z + sg * (z - 0.1), 0.45, 3.0, wood, s);
  }
}

// ---- the jetty ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function jetty(/** @type {Acc} */ A, /** @type {() => boolean} */ ok) {
  const J = P.JETTY, w = 2.4, z0 = J.z + 2, z1 = J.z - 3.4, top = 0.132;
  let n = 0;
  for (let z = z0; z > z1; z -= 0.45, n++) { // the boards: two lengths a board, each its own weathering, a dark seam where they meet, two nails at each end
    if (!ok()) continue;
    const xs = J.x + (h(n, 41) - 0.5) * 1.3, tone = (/** @type {number} */ k) => shade(h(n * 2 + k, 42) < 0.35 ? 0x9c8a70 : 0x8a6a48, 0.82 + 0.3 * h(n * 2 + k, 43));
    A.quad([J.x - w / 2, top, z - 0.38], [xs - 0.02, top, z - 0.38], [xs - 0.02, top, z - 0.02], [J.x - w / 2, top, z - 0.02], tone(0), [0, 1, 0]);
    A.quad([xs + 0.02, top, z - 0.38], [J.x + w / 2, top, z - 0.38], [J.x + w / 2, top, z - 0.02], [xs + 0.02, top, z - 0.02], tone(1), [0, 1, 0]);
    A.quad([xs - 0.012, top - 0.004, z - 0.4], [xs + 0.012, top - 0.004, z - 0.4], [xs + 0.012, top - 0.004, z], [xs - 0.012, top - 0.004, z], 0x4a3a2c, [0, 1, 0]);
    for (const nx of [J.x - w / 2 + 0.12, J.x + w / 2 - 0.12]) A.quad([nx - 0.02, top + 0.004, z - 0.24], [nx + 0.02, top + 0.004, z - 0.24], [nx + 0.02, top + 0.004, z - 0.2], [nx - 0.02, top + 0.004, z - 0.2], 0x3a2e26, [0, 1, 0]);
  }
  for (const s of [-1, 1]) if (ok()) box(A, s < 0 ? J.x - w / 2 - 0.1 : J.x + w / 2, 0, z1 + 0.05, s < 0 ? J.x - w / 2 : J.x + w / 2 + 0.1, 0.135, z0 - 0.05, 0x4a382a, 0x5e4a38); // the rim boards
  for (const s of [-1, 1]) for (let z = z0 - 0.3; z > z1; z -= 2) { // the weed line on each pile
    if (!ok()) continue;
    const g = new THREE.CylinderGeometry(0.135, 0.15, 0.2, 6, 1, true).toNonIndexed(), p = g.attributes.position, px = J.x + s * (w / 2 - 0.1);
    for (let t = 0; t < p.count; t += 3) { const a = [p.getX(t) + px, p.getY(t) + 0.1, p.getZ(t) + z], b = [p.getX(t + 1) + px, p.getY(t + 1) + 0.1, p.getZ(t + 1) + z], c = [p.getX(t + 2) + px, p.getY(t + 2) + 0.1, p.getZ(t + 2) + z]; A.tri(a, b, c, 0x5c6a42, [(a[0] + b[0] + c[0]) / 3 - px, 0, (a[2] + b[2] + c[2]) / 3 - z]); }
    g.dispose();
  }
  for (const s of [-1, 1]) for (const [y, hex] of /** @type {const} */ ([[0.3, 0xc8b58a], [0.4, 0xb4a176]])) { // the rope coiled on each bollard
    if (!ok()) continue;
    const g = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 8, 1, true).toNonIndexed(), p = g.attributes.position, px = J.x + s * (w / 2 - 0.2), pz = z1 + 0.5;
    for (let t = 0; t < p.count; t += 3) { const a = [p.getX(t) + px, p.getY(t) + y, p.getZ(t) + pz], b = [p.getX(t + 1) + px, p.getY(t + 1) + y, p.getZ(t + 1) + pz], c = [p.getX(t + 2) + px, p.getY(t + 2) + y, p.getZ(t + 2) + pz]; A.tri(a, b, c, hex, [(a[0] + b[0] + c[0]) / 3 - px, 0, (a[2] + b[2] + c[2]) / 3 - pz]); }
    g.dispose();
  }
}

/** The triangle counts of the last geometry made, by group (a test and the picture sheet read it). */
export const counts = { fall: 0, houses: 0, boathouse: 0, jetty: 0 };

/** Everything as one merged geometry (position, normal, uv, colour). `level` 'high' every piece, 'low' every other piece, 'lite' none. */
export function landmarkGeometry(level = 'high') {
  const A = createAcc(), geo = new THREE.BufferGeometry();
  if (level === 'lite') return geo;
  let n = 0;
  const ok = () => level !== 'low' || n++ % 2 === 0;
  greatFall(A, ok); counts.fall = A.count();
  houses(A, ok); counts.houses = A.count() - counts.fall;
  boathouse(A, ok); counts.boathouse = A.count() - counts.fall - counts.houses;
  jetty(A, ok); counts.jetty = A.count() - counts.fall - counts.houses - counts.boathouse;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((A.pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  return geo;
}

/** Draws the place's mesh (every piece, HIGH) into the scene: the stage's draw calls it, so the scene's shape is fixed before any life exists. */
export function drawLandmark(/** @type {THREE.Scene} */ scene) {
  const mesh = new THREE.Mesh(landmarkGeometry('high'), litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 }));
  mesh.name = 'fjord:landmark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  return mesh;
}

/** Settles the mesh to the tier the life is made for: LOW swaps in the half set, LITE takes the mesh out. Returns the life unchanged. */
/** @template T @param {T} life @param {{ scene?: THREE.Scene, tier?: Parameters<typeof rockBarkLevel>[0] } | undefined} ctx @returns {T} */
export function settleLandmark(life, ctx) {
  const level = rockBarkLevel(ctx?.tier), mesh = /** @type {THREE.Mesh | undefined} */ (ctx?.scene?.getObjectByName('fjord:landmark'));
  if (!mesh || level === 'high') return life;
  if (level === 'lite') {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    /** @type {THREE.Material} */ (mesh.material).dispose();
  } else {
    mesh.geometry.dispose();
    mesh.geometry = landmarkGeometry('low');
  }
  return life;
}
