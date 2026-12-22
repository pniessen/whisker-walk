// DUNE OASIS, beauty pass "light and color": the near sand was one even gold, with nothing to say where the sun stands. Here every palm, tent, rock, cairn, the awning and the gate's platform gets a soft
// shade on the sand on the side away from the key light (it stands north-west, so shade falls south-east; the shade is a deeper sand-brown, never grey, and only a touch darker than the sand it lies on),
// and a few warm sun patches lie beside the palms, where the fronds let the light through. ALL of it is ONE mesh of 12-sided soft fans (one shared soft-edged round alpha map: a firm middle, clear at the edge; the vertex alpha sets how strong), each
// vertex lifted a hand above the drawn sand's own height: one draw call, under 500 triangles, no light, no shadow map, no collider, nothing that moves (so reduced motion is the same still frame).
// Seeded by the plan's own palms, tents, rocks, cairns and gate (no random number, no clock). The fans are ordered so the first half spreads over the whole place: LOW draws that half (a draw range, the
// way dunesdress.js trims its dressing), LITE draws none. Nothing is drawn over the pool's water.
import * as THREE from 'three';
import * as P from './dunesplan.js';
import { meshY } from './dunesground.js';

/** @typedef {{ x: number, z: number, along: number, across: number, dx: number, dz: number, hex: number, a: number }} Fan */

export const LIGHT_LIFT = 0.07; // a hand above the sand, under a cat's paw
export const MAX_TRIANGLES = 500;
export const SIDES = 12;
const SHADE = 0x9a5f2e, DEEP = 0x8a5228, SUN = 0xfff0c4, CREAM = 0xfff2cc, APRICOT = 0xc98348; // the sand's own hue, deeper; warm light
const SUN_DX = 0.83, SUN_DZ = 0.56; // the way shade falls: away from the key light at (-36, 15, -24)
const _c = new THREE.Color();
/** The shared soft round alpha map: full strength in the middle, a smooth fall to nothing at the rim. Made once (a plain data texture: no canvas). */
/** @type {THREE.DataTexture | null} */ let soft = null;
function softMap() {
  if (soft) return soft;
  const n = 64, px = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = Math.hypot((i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5) * 2, t = Math.min(1, Math.max(0, (r - 0.3) / 0.7)), k = 1 - t * t * (3 - 2 * t);
    px.set([255, 255, 255, Math.round(255 * k)], (j * n + i) * 4);
  }
  soft = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  soft.magFilter = THREE.LinearFilter; soft.minFilter = THREE.LinearFilter; soft.needsUpdate = true;
  return soft;
}
const unit = (/** @type {number} */ x, /** @type {number} */ z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };

/** Every fan of the pass, pure and seeded, spread so that the even ones alone cover the whole place. */
export function lightPlan() {
  /** @type {Fan[]} */ const out = [];
  const fan = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ along, /** @type {number} */ across, /** @type {number} */ hex, /** @type {number} */ a, dx = SUN_DX, dz = SUN_DZ) => { out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, along, across, dx, dz, hex, a }); };
  for (const p of P.PALMS) { // the crown's shade, long on the lee side, its middle a stride from the trunk so the foot sits in the dark
    fan(p.x + SUN_DX * 2.2, p.z + SUN_DZ * 2.2, 4.6, 2.8, SHADE, 0.17);
  }
  for (const t of P.TENTS) fan(t.x + SUN_DX * t.r * 1.0, t.z + SUN_DZ * t.r * 1.0, t.r * 2.6, t.r * 1.6, SHADE, 0.22);
  fan(P.AWNING.x + 0.7, P.AWNING.z + 0.5, P.AWNING.w * 0.62, P.AWNING.d * 0.7, DEEP, 0.2, Math.cos(P.AWNING.yaw), Math.sin(P.AWNING.yaw)); // under the sunshade
  { const [ex, ez] = P.gateToWorld(4.7, 0.2), [sx, sz] = P.gateToWorld(3.9, 3.3); fan(ex, ez, 5.4, 3.3, SHADE, 0.22); fan(sx, sz, 3.2, 2.2, SHADE, 0.2); } // the platform's east end and its south-east corner
  for (const r of P.ROCKS) fan(r.x + SUN_DX * r.s * 0.8, r.z + SUN_DZ * r.s * 0.8, r.s * 3.0, r.s * 1.8, SHADE, 0.24);
  for (const c of P.CAIRNS) fan(c.x + SUN_DX * 0.6, c.z + SUN_DZ * 0.6, 2.2, 1.4, SHADE, 0.24);
  // sun patches: warm light on the sand a stride up-sun of a palm (the court's pair, the camp's two, the lone palm and the pool's north-west shore), lying a little across the shade's own line
  for (const i of [9, 11, 12]) {
    const p = P.PALMS[i]; const [ax, az] = unit(-SUN_DX, SUN_DZ * 0.4);
    fan(p.x + ax * 3.6, p.z + az * 3.6, 2.8, 1.7, SUN, 0.2, ax, az);
  }
  // broad washes: the rises of the sand a little paler and sunnier, the hollows between them a deeper apricot (colour more than darkness, so a view keeps its brightness)
  for (const [x, z, a, b, hex, al, yaw] of [[-4, 13, 9, 5, CREAM, 0.26, 0.3], [13, -8, 9, 5, CREAM, 0.26, 0.3], [6, 5, 8, 5, APRICOT, 0.27, -0.3], [-17, 2, 8, 5, APRICOT, 0.27, 0.2]]) fan(x, z, a, b, hex, al, Math.cos(yaw), Math.sin(yaw));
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
    _c.setHex(f.hex);
    const base = pos.length / 3, px = -f.dz, pz = f.dx;
    at(f.x, f.z); uv.push(0.5, 0.5); col.push(_c.r, _c.g, _c.b, P.inPool(f.x, f.z, 0.3) ? 0 : f.a);
    for (let i = 0; i < SIDES; i++) {
      const th = (i / SIDES) * Math.PI * 2, u = Math.cos(th) * f.along, v = Math.sin(th) * f.across;
      const x = f.x + f.dx * u + px * v, z = f.z + f.dz * u + pz * v;
      at(x, z); uv.push(0.5 + 0.5 * Math.cos(th), 0.5 + 0.5 * Math.sin(th)); col.push(_c.r, _c.g, _c.b, P.inPool(x, z, 0.3) ? 0 : f.a);
      idx.push(base, base + 1 + ((i + 1) % SIDES), base + 1 + i);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ map: softMap(), vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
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
