// DUNE OASIS, beauty pass "light and color" (round two): every palm, tent, rock, cairn, the awning and the gate's platform gets a soft shade on the ground on the side away from the key light (it stands north-west, so shade falls
// south-east). Round one painted orange over the sand; now the shade MULTIPLIES what is under it by a soft neutral-warm tone (at most 10% darker at the heart, nothing at the rim), so sand stays sand, a blue rug stays blue, and nothing greys or stains.
// The sun patches and the cream and apricot washes are gone. ALL of it is ONE mesh of 12-sided soft fans (one shared soft-edged round map: a firm middle, nothing at the edge; the vertex colour sets how strong), each
// vertex lifted a hand above the drawn sand's own height: one draw call, under 500 triangles, no light, no shadow map, no collider, nothing that moves (so reduced motion is the same still frame).
// Seeded by the plan's own palms, tents, rocks, cairns and gate (no random number, no clock). The fans are ordered so the first half spreads over the whole place: LOW draws that half (a draw range, the
// way dunesdress.js trims its dressing), LITE draws none. Nothing is drawn over the pool's water.
import * as THREE from 'three';
import * as P from './dunesplan.js';
import { meshY } from './dunesground.js';

/** @typedef {{ x: number, z: number, along: number, across: number, dx: number, dz: number, a: number }} Fan */

export const LIGHT_LIFT = 0.07; // a hand above the sand, under a cat's paw
export const MAX_TRIANGLES = 500;
export const SIDES = 12;
const TONE = [0.92, 0.91, 0.895]; // what the heart of a shade multiplies the ground by: a soft neutral-warm, 8-10% darker, blue a touch more than red
const STRONG = 0.24; // the plan's strongest fan
const SUN_DX = 0.83, SUN_DZ = 0.56; // the way shade falls: away from the key light at (-36, 15, -24)
const lin = (/** @type {number} */ w) => (w <= 0.04045 ? w / 12.92 : Math.pow((w + 0.055) / 1.055, 2.4)); // the screen's encoding undone, so a fan's heart darkens by exactly its share
/** The shared soft round map (its colour is the strength): full in the middle, a smooth fall to nothing at the rim. Made once (a plain data texture: no canvas). */
/** @type {THREE.DataTexture | null} */ let soft = null;
function softMap() {
  if (soft) return soft;
  const n = 64, px = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = Math.hypot((i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5) * 2, t = Math.min(1, Math.max(0, (r - 0.3) / 0.7)), k = 1 - t * t * (3 - 2 * t);
    px.set([Math.round(255 * k), Math.round(255 * k), Math.round(255 * k), 255], (j * n + i) * 4);
  }
  soft = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  soft.magFilter = THREE.LinearFilter; soft.minFilter = THREE.LinearFilter; soft.needsUpdate = true;
  return soft;
}

/** Every fan of the pass, pure and seeded, spread so that the even ones alone cover the whole place. */
export function lightPlan() {
  /** @type {Fan[]} */ const out = [];
  const fan = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ along, /** @type {number} */ across, /** @type {number} */ a, dx = SUN_DX, dz = SUN_DZ) => { out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, along, across, dx, dz, a }); };
  for (const p of P.PALMS) { // the crown's shade, long on the lee side, its middle a stride from the trunk so the foot sits in the dark
    fan(p.x + SUN_DX * 2.2, p.z + SUN_DZ * 2.2, 4.6, 2.8, 0.17);
  }
  for (const t of P.TENTS) fan(t.x + SUN_DX * t.r * 1.0, t.z + SUN_DZ * t.r * 1.0, t.r * 2.6, t.r * 1.6, 0.22);
  fan(P.AWNING.x + 0.7, P.AWNING.z + 0.5, P.AWNING.w * 0.62, P.AWNING.d * 0.7, 0.2, Math.cos(P.AWNING.yaw), Math.sin(P.AWNING.yaw)); // under the sunshade
  { const [ex, ez] = P.gateToWorld(4.7, 0.2), [sx, sz] = P.gateToWorld(3.9, 3.3); fan(ex, ez, 5.4, 3.3, 0.22); fan(sx, sz, 3.2, 2.2, 0.2); } // the platform's east end and its south-east corner
  for (const r of P.ROCKS) fan(r.x + SUN_DX * r.s * 0.8, r.z + SUN_DZ * r.s * 0.8, r.s * 3.0, r.s * 1.8, 0.24);
  for (const c of P.CAIRNS) fan(c.x + SUN_DX * 0.6, c.z + SUN_DZ * 0.6, 2.2, 1.4, 0.24);
  return [...out.filter((_, i) => i % 2 === 0), ...out.filter((_, i) => i % 2 === 1)];
}

/** The fans a tier draws: all (high), the first half (low), none (lite). */
export function fansFor(/** @type {'high' | 'low' | 'lite'} */ rung) {
  const all = lightPlan();
  return rung === 'lite' ? [] : rung === 'low' ? all.slice(0, Math.floor(all.length / 2)) : all;
}

/** One mesh of the given fans, or null when there are none. Vertex colours carry alpha; the pool's water gets none (the rim of a fan reaches the water only as far as its map has already faded). */
export function buildLight(/** @type {Fan[]} */ fans) {
  if (!fans.length) return null;
  const pos = /** @type {number[]} */ ([]), uv = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const at = (/** @type {number} */ x, /** @type {number} */ z) => { pos.push(x, meshY(x, z) + LIGHT_LIFT, z); };
  for (const f of fans) {
    const s = f.a / STRONG, cr = lin((1 - TONE[0]) * s), cg = lin((1 - TONE[1]) * s), cb = lin((1 - TONE[2]) * s);
    const base = pos.length / 3, px = -f.dz, pz = f.dx;
    at(f.x, f.z); uv.push(0.5, 0.5); col.push(cr, cg, cb, P.inPool(f.x, f.z, 0.3) ? 0 : f.a);
    for (let i = 0; i < SIDES; i++) {
      const th = (i / SIDES) * Math.PI * 2, u = Math.cos(th) * f.along, v = Math.sin(th) * f.across;
      const x = f.x + f.dx * u + px * v, z = f.z + f.dz * u + pz * v;
      at(x, z); uv.push(0.5 + 0.5 * Math.cos(th), 0.5 + 0.5 * Math.sin(th)); col.push(cr, cg, cb, P.inPool(x, z, 0.3) ? 0 : f.a);
      idx.push(base, base + 1 + ((i + 1) % SIDES), base + 1 + i);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ map: softMap(), vertexColors: true, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.forceSinglePass = true; // one draw, not a back pass and a front pass
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'dunes:light';
  mesh.renderOrder = 2; mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  return mesh;
}

/** Adds the pass (every fan; the life trims it for the rung). */
export function drawLight(/** @type {THREE.Scene} */ scene) {
  const mesh = buildLight(fansFor('high'));
  if (mesh) scene.add(mesh);
}

/** Trims the drawn pass for the rung with a draw range (no new draw); returns the triangles left. */
export function trimLight(/** @type {THREE.Object3D} */ scene, /** @type {'high' | 'low' | 'lite'} */ rung) {
  const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('dunes:light'));
  if (!m) return 0;
  const n = fansFor(rung).length * SIDES;
  m.geometry.setDrawRange(0, n * 3);
  m.visible = n > 0;
  return n;
}
