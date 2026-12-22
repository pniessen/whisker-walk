// =============================================================================
// AURORA ICE BAY, beauty pass "first view": what a child sees in her first ten seconds, from the arrival to the first bend. The view had a bare white lawn, a trail with no edge,
// two lamp posts that ended in flat cream discs, and a wide empty ice sheet beyond the crossing. Two BUILT things, no plant (the kit has no shrub that reads on snow; see aurorabigplants.js):
//   * winter trail poles (as on the Icelandic and Norwegian winter trails): thin weathered wood stakes with an orange-red top, in pairs, down the arrival trail and on over the ice to the
//     lookout and the cave, so the eye is led in and the path never loses itself in the snow;
//   * a dark iron cap, a snow cap and a collar on each lamp, so the glowing globe reads as a lantern.
// One merged mesh, ONE draw call, no light, no collider (a pole is 9 cm wide). Seeded placement only (hash01 and the plan's numbers; no Math.random, no
// clock); nothing moves, so reduced motion holds the same still picture. LOW draws every other pole, LITE none. Every piece stands off the trails and every collider.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './auroraplan.js';
import { spruceSpots } from './auroraplantplan.js';
import { hash01 } from './hashmath.js';

export const FV = Object.freeze({ maxTris: 1500, poleH: 1.7, seed: 77 });
const WOOD = 0x5c4d3e, TIP = 0xd9502f, IRON = 0x2d3238, SNOW = 0xe6f0fb;

/** @typedef {{ kind: 'pole' | 'cap', x: number, z: number, low: boolean, yaw: number, lean?: number }} Piece */

const trees = () => spruceSpots();
/** True where a piece of this size may stand: off the trails, off every collider and trunk, off the groove's banks, inside the walk. */
function clear(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ pad) {
  if (x < P.AURORA_BOUNDS.minX + 2 || x > P.AURORA_BOUNDS.maxX - 2 || z < P.AURORA_BOUNDS.minZ + 2 || z > P.AURORA_BOUNDS.maxZ - 1) return false;
  if (P.pathGap(x, z) - r < pad) return false;
  if (P.slideGap(x, z) - r < 1) return false;
  if (P.auroraColliders().some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r + 0.3)) return false;
  return !trees().some((t) => Math.hypot(t.x - x, t.z - z) < 1.1 + 0.8 * t.scale + r);
}

/** The plan: every pole and lamp cap. */
export function firstViewPlan() {
  /** @type {Piece[]} */ const out = [];
  // trail poles, in pairs: down the arrival trail (the lamps stand at z 22), then over the ice to the lookout and the cave
  const rows = [[1.95, [30, 26.5, 18, 14.5, 11]], [1.7, [4.5, 0.5, -3.5, -7.5, -11.5, -15.5, -19.5]]];
  let n = 0;
  for (const [off, zs] of /** @type {[number, number[]][]} */ (rows)) {
    for (const z of zs) {
      for (const s of [-1, 1]) {
        const x = s * off + (hash01(z, s, FV.seed) - 0.5) * 0.12;
        if (!clear(x, z, 0.05, 0.3)) continue;
        out.push({ kind: 'pole', x, z, low: n++ % 2 === 0, yaw: hash01(x, z, FV.seed + 1) * 6.28, lean: (hash01(z, x, FV.seed + 2) - 0.5) * 0.08 });
      }
    }
  }
  // the lamps' caps (the glowing globe is the bay's own, aurorastageb.js)
  for (const k of P.LAMPS) out.push({ kind: 'cap', x: k.x, z: k.z, low: false, yaw: 0 });
  return Object.freeze(out.map((p) => Object.freeze(p)));
}

/** The pieces a tier draws: all, every other pole (and no cap) on the low rung, none on the bare one. */
export function firstViewFor(/** @type {readonly Piece[]} */ plan, /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (tier && (tier.bare === true || (tier.rung ?? 0) >= 7)) return [];
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return plan.filter((p) => p.low);
  return plan;
}

const _c = new THREE.Color();
/** A geometry as non-indexed position, normal and colour (one colour), so any two merge. */
function paint(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    _c.setHex(hex);
    col.set([_c.r, _c.g, _c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** A leaning pole: weathered wood with an orange-red top. */
function poleGeos(/** @type {Piece} */ p) {
  const H = FV.poleH, lean = p.lean ?? 0;
  const wood = new THREE.CylinderGeometry(0.036, 0.046, H, 5, 1, true).translate(0, H / 2 - 0.05, 0);
  const tip = new THREE.CylinderGeometry(0.047, 0.043, 0.3, 5, 1, false).translate(0, H - 0.2, 0);
  return [paint(wood, WOOD), paint(tip, TIP)].map((g) => g.rotateZ(lean).rotateY(p.yaw).translate(p.x, 0, p.z));
}

/** A lamp's iron cap with its snow, and the collar under the globe (the globe is 0.22 across, centred 2.75 up). */
function capGeos(/** @type {Piece} */ p) {
  return [
    paint(new THREE.ConeGeometry(0.3, 0.2, 8, 1, false).translate(0, 3.0, 0), IRON),
    paint(new THREE.ConeGeometry(0.16, 0.105, 8, 1, false).translate(0, 3.0625, 0), SNOW), // a cap on the iron cone, same slope, touching it all round
    paint(new THREE.CylinderGeometry(0.15, 0.1, 0.12, 8, 1, true).translate(0, 2.52, 0), IRON),
  ].map((g) => g.translate(p.x, 0, p.z));
}

/** Triangles of a set of pieces. */
export function firstViewTris(/** @type {readonly Piece[]} */ pieces) {
  return pieces.reduce((n, p) => n + (p.kind === 'pole' ? 10 + 10 + 5 : 8 + 8 + 16 + 8 + 16), 0);
}

/** The merged geometry of a set of pieces. */
export function firstViewGeometry(/** @type {readonly Piece[]} */ pieces) {
  return mergeGeometries(pieces.flatMap((p) => (p.kind === 'pole' ? poleGeos(p) : capGeos(p))));
}

/** Adds the mesh to the scene (none on the bare rung) and returns { mesh, dispose }. */
export function createFirstView(/** @type {{ scene: THREE.Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const pieces = firstViewFor(firstViewPlan(), ctx.tier);
  if (!pieces.length) return { mesh: null, dispose() {} };
  const material = litMaterial(0xffffff, { vertexColors: true, roughness: 0.85 });
  const mesh = new THREE.Mesh(firstViewGeometry(pieces), material);
  mesh.name = 'aurorafirstview:pieces';
  mesh.castShadow = false; // no shadow pass: a pole is 9 cm wide
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  ctx.scene.add(mesh);
  return {
    mesh,
    dispose() { ctx.scene.remove(mesh); mesh.geometry.dispose(); material.dispose(); },
  };
}
