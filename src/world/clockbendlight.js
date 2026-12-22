// CLOCKBEND, beauty pass "light and color": the place's near ground was one flat green and one flat grey. Here every tree, lamp, bench, box and wall foot gets a soft dark touch where it meets the ground,
// every tree a wide cool shade on the lawn on the side away from the sun (the key light stands north-west, so shade falls south-east), the paths under the trees get leaf shade with a warm sun patch beside
// it, and a few broad warm and cool washes break the lawn into lit rises and cool hollows. All of it is ONE merged mesh of soft fans (vertex alpha: dark or warm in the middle, clear at the edge) lying a
// hand above the ground: one draw call, a few hundred triangles, no light, no shadow map, no collider, nothing that moves (so reduced motion is the same still frame). Seeded by the plan's own trees,
// benches, lamps and walls (round two: wall and lamp shade halved, lamp fans 12-sided and small, no cool wash on the paving; hash01 only, no random number, no clock). LOW keeps every second decal, LITE none. Nothing is laid over the river or the pond.
import * as THREE from 'three';
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';
import { rockLevel } from './clockbendrock.js';
import { crownPlan } from './clockbendtrees.js';

/** @typedef {{ x: number, z: number, rx: number, rz: number, yaw: number, hex: number, a: number, n: number, strip?: boolean }} Fan */

export const LIGHT_Y = 0.075; // a hand above the paving (0.03) and the pebbles (0.06), under a cat's paw
export const MAX_TRIANGLES = 500;
const SHADE = 0x23331f, COOL = 0x2e4a52, WARM = 0xffe7a8, LEAF = 0x2f4426, CONTACT = 0x161d14;
const SUN_DX = 0.83, SUN_DZ = 0.56; // the way shade falls: away from the key light at (-36, 15, -24)
const _c = new THREE.Color();

/** The nearest way off the path from (x, z), a unit vector (the gradient of the gap to the paths), or null in the middle of nowhere. */
function towardPath(/** @type {number} */ x, /** @type {number} */ z) {
  const e = 0.4, gx = P.pathGap(x + e, z) - P.pathGap(x - e, z), gz = P.pathGap(x, z + e) - P.pathGap(x, z - e), l = Math.hypot(gx, gz);
  return l < 1e-6 ? null : { x: -gx / l, z: -gz / l };
}

/** Every fan of the pass, pure and seeded: the plan's trees, lamps, benches, boxes, the stop, the tower, the keep and the walls. */
export function lightPlan() {
  /** @type {Fan[]} */ const out = [];
  const fan = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ hex, /** @type {number} */ a, n = 8) => { out.push({ x, z, rx, rz, yaw, hex, a, n }); };
  for (const t of crownPlan().plane.concat(crownPlan().poplar)) {
    const s = t.scale / 1.3;
    fan(t.x + SUN_DX * 0.9 * s, t.z + SUN_DZ * 0.9 * s, 2.7 * s, 2.1 * s, Math.atan2(SUN_DX, SUN_DZ), SHADE, 0.55, 8); // the crown's cool shade on the lawn
    fan(t.x, t.z, 1.15 * s, 1.15 * s, 0, CONTACT, 0.62, 6); // the dark touch round the trunk's foot
    const g = P.pathGap(t.x, t.z), dir = g < 5 ? towardPath(t.x, t.z) : null;
    if (dir) { // the path under a tree near it: a leaf shade on the paving and a sun patch beside it
      const yaw = Math.atan2(dir.x, dir.z), px = t.x + dir.x * (g + 0.9), pz = t.z + dir.z * (g + 0.9);
      fan(px, pz, 1.5 + 0.3 * hash01(t.x, t.z, 61), 1.3, yaw + 1.2, LEAF, 0.32, 6);
      fan(px + dir.z * 1.9, pz - dir.x * 1.9, 1.0, 0.8, yaw + 0.5, WARM, 0.34, 6);
    }
  }
  for (const l of P.LAMPS) fan(l.x, l.z, 0.5, 0.5, 0, CONTACT, 0.28, 12);
  for (const b of P.parkBenches()) { fan(b.x + 0.25, b.z + 0.2, 1.35, 0.6, b.yaw, CONTACT, 0.42, 6); }
  for (const b of P.BUS_BOXES) fan(b.x + 0.2, b.z + 0.2, 0.9, 0.9, 0, CONTACT, 0.42, 6);
  fan(P.BUS_STOP.x + 0.5, P.BUS_STOP.z + 0.4, 2.4, 1.5, 0, SHADE, 0.28, 8); // under the glass roof
  fan(P.TOWER.x + 0.8, P.TOWER.z + 0.6, 3.6, 3.2, 0, CONTACT, 0.38, 10);
  fan(P.KEEP.x + 0.8, P.KEEP.z + 0.6, 3.2, 3.0, 0, CONTACT, 0.36, 10);
  for (const [ax, az, bx, bz] of P.RIVER_WALL) { // a strip at the wall's foot on the walk's side: darkest at the stone, clear a stride out (two triangles each)
    const side = az > 0 ? 1 : -1, x0 = Math.min(ax, bx), x1 = Math.max(ax, bx);
    out.push({ x: x0, z: az + side * P.WALL_T, rx: x1 - x0, rz: side * 1.1, yaw: 0, hex: CONTACT, a: 0.25, n: 2, strip: true });
  }
  const wash = [[-33, -16, 8, WARM, 0.28], [-20, -25, 8, COOL, 0.22], [-6, -22, 9, WARM, 0.28], [9, -26, 7, COOL, 0.22], [-34, -33, 7, COOL, 0.22], [12, -20, 8, WARM, 0.26]];
  for (const [x, z, r, hex, a] of wash) fan(x, z, r, r * 0.7, hash01(x, z, 7) * 3, hex, a, 6); // broad lit rises and cool hollows on the lawns
  for (const [x, hex, a] of [[-27, WARM, 0.26], [14, WARM, 0.26]]) fan(x, 12.6, 8, 2.6, 0, hex, a, 6); // the embankment's paving: sun pools and cool stretches along the walk
  return out;
}

export const fanTriangles = (/** @type {Fan} */ f) => f.n;

/** The fans a tier draws: all (high), every second one (low), none (lite). */
export function fansFor(/** @type {number} */ level) {
  if (level >= 1) return lightPlan();
  if (level <= 0) return [];
  let seen = 0, kept = 0; // LOW: every fan that keeps the kept triangles at or under half of those seen, so the half is spread over the whole place
  return lightPlan().filter((f) => { seen += f.n; if (kept + f.n <= seen / 2) { kept += f.n; return true; } return false; });
}

/** One mesh of the given fans, or null when there are none. Vertex colours carry alpha; nothing is drawn over water. */
export function buildLight(/** @type {Fan[]} */ fans) {
  if (!fans.length) return null;
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const wet = (/** @type {number} */ x, /** @type {number} */ z) => P.WATERS.some((w) => x > w.minX - 0.4 && x < w.maxX + 0.4 && z > w.minZ - 0.4 && z < w.maxZ + 0.4 && !(P.FORESHORE.minX <= x && x <= P.FORESHORE.maxX && z >= P.FORESHORE.minZ));
  for (const f of fans) {
    _c.setHex(f.hex);
    if (f.strip) { // a quad: the near edge (z) at the fan's alpha, the far edge (z + rz) clear
      const b0 = pos.length / 3, near = wet(f.x + f.rx / 2, f.z) ? 0 : f.a;
      pos.push(f.x, LIGHT_Y, f.z, f.x + f.rx, LIGHT_Y, f.z, f.x + f.rx, LIGHT_Y, f.z + f.rz, f.x, LIGHT_Y, f.z + f.rz);
      col.push(_c.r, _c.g, _c.b, near, _c.r, _c.g, _c.b, near, _c.r, _c.g, _c.b, 0, _c.r, _c.g, _c.b, 0);
      idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); // (the material draws both faces: the strip is seen from above whichever way it winds)
      continue;
    }
    const base = pos.length / 3, c = Math.cos(f.yaw), s = Math.sin(f.yaw);
    pos.push(f.x, LIGHT_Y, f.z); col.push(_c.r, _c.g, _c.b, wet(f.x, f.z) ? 0 : f.a);
    for (let i = 0; i < f.n; i++) {
      const th = (i / f.n) * Math.PI * 2, lx = Math.cos(th) * f.rx, lz = Math.sin(th) * f.rz;
      const x = f.x + lx * c + lz * s, z = f.z - lx * s + lz * c;
      pos.push(x, LIGHT_Y, z); col.push(_c.r, _c.g, _c.b, 0);
      idx.push(base, base + 1 + ((i + 1) % f.n), base + 1 + i);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.forceSinglePass = true; // one draw, not a back pass and a front pass
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'clockbend-light';
  mesh.renderOrder = 2; mesh.castShadow = false; mesh.receiveShadow = false;
  return mesh;
}

/** Adds the pass to `scene` for the quality the world was built at. */
export function drawLight(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ quality) {
  const mesh = buildLight(fansFor(rockLevel(quality)));
  if (mesh) scene.add(mesh);
}
