// DUNE OASIS: THE CAMELS' PRINTS. A double row of soft round prints, a shade darker than the sand, along each camel's line from its sunny spot to its shade (dunescamel.js CAMELS).
// Flat, static, one merged non-casting mesh (the stage's own 'prints' bucket), no collider, no light, no random number (hash01 of the print's own place). The stage draw has no tier, so it draws them all;
// the life (which has the tier) trims the SAME mesh with a draw range: LOW shows every other step (half), LITE none (hidden). Reduced motion changes nothing: nothing here moves.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { CAMELS } from './dunescamel.js';
import { meshY } from './dunesground.js';
import { litMaterial } from '../render/materials.js';

export const PRINT = Object.freeze({ stride: 0.8, half: 0.4, margin: 1.0, rx: 0.2, rz: 0.27, sides: 6, lift: 0.05, crest: 0.29, color: 0xa87e4a, max: 90 });
export const PRINT_TRIS = PRINT.sides; // a fan: one triangle a side

/** The highest corner of a print at `s`, above the world's floor. */
function topY(/** @type {{ x: number, z: number, yaw: number }} */ s) {
  const cs = Math.cos(s.yaw); const sn = Math.sin(s.yaw);
  let top = meshY(s.x, s.z);
  for (let k = 0; k < PRINT.sides; k++) {
    const a = (k / PRINT.sides) * Math.PI * 2; const lx = Math.cos(a) * PRINT.rx; const lz = Math.sin(a) * PRINT.rz;
    top = Math.max(top, meshY(s.x + lx * cs + lz * sn, s.z - lx * sn + lz * cs));
  }
  return top + PRINT.lift;
}

/** Where the prints are: {x, z, yaw, step}. Each camel's line is walked from `margin` m past home to `margin` m short of the shade, one pair (left foot, right foot, offset half a stride) a step.
 * Ordered the even steps first, then the odd, so the first half of the list is every second step of every line. Pure. */
export function printSpots() {
  /** @type {{ x: number, z: number, yaw: number, step: number }[]} */ const out = [];
  for (const c of CAMELS) {
    const dx = (c.shade.x - c.home.x) / c.len; const dz = (c.shade.z - c.home.z) / c.len;
    const n = Math.floor((c.len - 2 * PRINT.margin) / PRINT.stride);
    for (let i = 0; i <= n; i++) {
      for (const side of [-1, 1]) {
        const along = PRINT.margin + i * PRINT.stride + (side > 0 ? PRINT.stride / 2 : 0);
        if (along > c.len - PRINT.margin) continue;
        const lat = side * PRINT.half + (hash01(c.home.x + i, c.home.z, side) - 0.5) * 0.06;
        out.push({ x: c.home.x + dx * along - dz * lat, z: c.home.z + dz * along + dx * lat, yaw: Math.atan2(dx, dz) + (hash01(i, side, c.home.x) - 0.5) * 0.3, step: i });
      }
    }
  }
  const low = out.filter((s) => topY(s) < PRINT.crest); // (a print on a high crest would read as a 0.3 m-tall piece to the solid-prop scan: the wind keeps the crests bare)
  const spots = [...low.filter((s) => s.step % 2 === 0), ...low.filter((s) => s.step % 2 === 1)];
  return spots.slice(0, PRINT.max);
}

/** The prints' geometry: each a flat six-sided oval whose corners follow the sand (meshY) so none floats or sinks. Non-indexed, painted one colour. */
export function printGeometry(/** @type {ReturnType<typeof printSpots>} */ spots = printSpots()) {
  const pos = /** @type {number[]} */ ([]);
  for (const s of spots) {
    const cs = Math.cos(s.yaw); const sn = Math.sin(s.yaw);
    const at = (/** @type {number} */ lx, /** @type {number} */ lz) => { const x = s.x + lx * cs + lz * sn; const z = s.z - lx * sn + lz * cs; return [x, meshY(x, z) + PRINT.lift, z]; };
    const ring = [];
    for (let k = 0; k < PRINT.sides; k++) { const a = (k / PRINT.sides) * Math.PI * 2; ring.push(at(Math.cos(a) * PRINT.rx, Math.sin(a) * PRINT.rz)); }
    const mid = at(0, 0);
    for (let k = 0; k < PRINT.sides; k++) pos.push(...mid, ...ring[(k + 1) % PRINT.sides], ...ring[k]); // (counter-clockwise from above)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return K.paint(g, PRINT.color);
}

/** The prints into the kit's own bucket: flat, no shadow cast, wins the depth contest with the sand under it. */
export function drawPrints(/** @type {K.Kit} */ kit) {
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.97 });
  Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  kit.put('prints', mat, printGeometry(), { noCast: true });
}

/** How many prints (of `total`) each rung shows: all, every other step, none. */
export function printsShown(/** @type {number} */ total, /** @type {'high' | 'low' | 'lite'} */ rung) { return rung === 'lite' ? 0 : rung === 'low' ? Math.ceil(total / 2) : total; }

/** Trims the drawn prints for the rung (the same mesh: no new draw). Nothing to do if the stage has not drawn them into this scene. */
export function trimPrints(/** @type {THREE.Object3D} */ scene, /** @type {'high' | 'low' | 'lite'} */ rung) {
  const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('dunes:prints'));
  if (!m) return 0;
  const total = m.geometry.attributes.position.count / (PRINT_TRIS * 3);
  const n = printsShown(total, rung);
  m.geometry.setDrawRange(0, n * PRINT_TRIS * 3);
  m.visible = n > 0;
  return n;
}
