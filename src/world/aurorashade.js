// =============================================================================
// AURORA ICE BAY, beauty pass "light and color": the soft touch of shade where things meet the snow. One lazy-stage file (aurorastaged.js
// calls createShade), ONE merged mesh, ONE draw call, no light, no shadow map, no collider. Every decal is a round fan of 12 rim points (12 triangles), deep blue at its middle and clear at its
// rim, so its edge is soft and it never reads as a patch. Biggest surfaces first:
//   * under every spruce of the two stands: a long blue shade thrown away from the low moon-sun (to the south-east, as the world's own sun does) and a darker contact at the trunk;
//   * at the foot of the edge ridge's snow boulders nearest the arrival, the colony's ledges, the cave's two feet, the bench and the lamp posts: a cool contact shade on the snow;
//   * the lookout deck's cool shade on its far side. (A faint green wash of the lights on the ice was tried and could not be seen, so it was left out.)
// Seeded placement only (the plan's own numbers and hash01; no Math.random, no clock); nothing moves, so reduced motion holds the same still picture. LOW draws every other decal, LITE none.
// A decal's centre is off every trail and every collider's middle (it lies on open snow beside the thing that casts it).
// =============================================================================

import * as THREE from 'three';
import * as P from './auroraplan.js';
import { spruceSpots } from './auroraplantplan.js';
import { hash01 } from './hashmath.js';

export const SH = Object.freeze({ maxTris: 500, sides: 12, y: 0.02 });
const SHADE = 0x0a1c44;
const TOWARD = Object.freeze({ x: 36 / Math.hypot(36, 24), z: 24 / Math.hypot(36, 24) }); // away from the sun (rig.js SUN_POSITION is -36, 15, -24)

/** @typedef {{ g: number, x: number, z: number, rx: number, rz: number, yaw: number, a: number }} Decal */

/** The plan: every decal, in groups of one (so the lower rung keeps every other one). */
export function shadePlan() {
  /** @type {Decal[]} */ const out = [];
  const put = (/** @type {Omit<Decal, 'g'>} */ d) => { if ((out.length + 1) * SH.sides <= SH.maxTris) out.push({ ...d, g: out.length }); };
  const yaw = Math.atan2(TOWARD.x, TOWARD.z);
  // spruce: a long shade thrown to the south-east, its middle under the crown
  for (const t of spruceSpots()) {
    const rx = 1.7 * t.scale + 0.7, rz = 0.95 * t.scale + 0.55;
    put({ x: t.x + TOWARD.x * rx * 0.4, z: t.z + TOWARD.z * rx * 0.4, rx, rz, yaw, a: 0.62 });
  }
  // the lookout deck stands proud of the snow: a cool shade on its sunless (south-east) side
  put({ x: P.LOOKOUT.x + TOWARD.x * 2.4, z: P.LOOKOUT.z + TOWARD.z * 2.4, rx: P.LOOKOUT.r + 1.6, rz: P.LOOKOUT.r * 0.8, yaw, a: 0.5 });
  // the edge ridge: a cool contact on the snow in front of the boulders nearest the arrival and the trails (the ones a child sees first)
  const ridge = P.ridge().filter((k) => k.z > 4);
  ridge.forEach((k) => {
    if (hash01(k.x, k.z, 301) < 0.35) return;
    const west = k.x < -29.5, east = k.x > 29.5, ix = west ? 1 : east ? -1 : 0, iz = west || east ? 0 : -1;
    const r = k.r * 0.95;
    put({ x: k.x + ix * r * 0.7 + TOWARD.x * 0.3, z: k.z + iz * r * 0.7 + TOWARD.z * 0.3, rx: r * 1.5, rz: r * 1.05, yaw: hash01(k.x, k.z, 302) * 3, a: 0.66 });
  });
  for (const k of P.LEDGES) put({ x: k.x + TOWARD.x * k.r * 0.5, z: k.z + TOWARD.z * k.r * 0.5, rx: k.r * 1.6 + 0.4, rz: k.r * 1.2 + 0.3, yaw, a: 0.62 });
  for (const k of P.LAMPS) put({ x: k.x + TOWARD.x * 0.9, z: k.z + TOWARD.z * 0.9, rx: 1.3, rz: 0.45, yaw, a: 0.55 });
  put({ x: P.BENCH.x + TOWARD.x * 0.8, z: P.BENCH.z + TOWARD.z * 0.8, rx: 1.5, rz: 0.9, yaw, a: 0.5 });
  for (const s of [-1, 1]) put({ x: P.CAVE.x + s * (P.CAVE.r + 0.2) + TOWARD.x * 1.1, z: P.CAVE.z + 1.1 + TOWARD.z * 0.5, rx: 2.1, rz: 1.5, yaw, a: 0.5 });
  return Object.freeze(out.map((d) => Object.freeze(d)));
}

/** The decals a tier draws: all, every other one on the low rung, none on the bare one. */
export function shadeFor(/** @type {readonly Decal[]} */ plan, /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (tier && (tier.bare === true || (tier.rung ?? 0) >= 7)) return [];
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return plan.filter((d) => d.g % 2 === 0);
  return plan;
}

export const shadeTris = (/** @type {readonly Decal[]} */ plan) => plan.length * SH.sides;

const _c = new THREE.Color();
/** Round fans with a soft rim, vertex colour with alpha, in one geometry. */
export function shadeGeometry(/** @type {readonly Decal[]} */ decals) {
  /** @type {number[]} */ const pos = [], col = [];
  for (const d of decals) {
    const cs = Math.cos(d.yaw), sn = Math.sin(d.yaw);
    _c.setHex(SHADE);
    /** @type {number[][]} */ const rim = [];
    for (let i = 0; i < SH.sides; i++) {
      const a = (i / SH.sides) * Math.PI * 2, wob = 0.94 + 0.12 * hash01(i, d.g, 311), lx = Math.cos(a) * d.rx * wob, lz = Math.sin(a) * d.rz * wob;
      rim.push([d.x + lx * sn + lz * cs, d.z + lx * cs - lz * sn]);
    }
    for (let i = 0; i < SH.sides; i++) {
      const p = rim[i], q = rim[(i + 1) % SH.sides];
      pos.push(d.x, SH.y, d.z, p[0], SH.y, p[1], q[0], SH.y, q[1]); // wound to face up (the yaw turn above mirrors, so this order)
      col.push(_c.r, _c.g, _c.b, d.a, _c.r, _c.g, _c.b, 0, _c.r, _c.g, _c.b, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

/** Adds the mesh to the scene (none on the bare rung) and returns { mesh, dispose }. */
export function createShade(/** @type {{ scene: THREE.Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const decals = shadeFor(shadePlan(), ctx.tier);
  if (!decals.length) return { mesh: null, dispose() {} };
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(shadeGeometry(decals), material);
  mesh.name = 'aurorashade:decals';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 1;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  ctx.scene.add(mesh);
  return {
    mesh,
    dispose() { ctx.scene.remove(mesh); mesh.geometry.dispose(); material.dispose(); },
  };
}
