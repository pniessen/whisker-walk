// Rock Canyon: wind and motion. A wadi is never still: the old broadleaf trees and the oleanders lean in slow gusts that travel up the canyon (the kit's own wind, turned up a little here), a few tall
// tufts of dry steppe grass (the pale, stiff kind that grows in wall-foot cracks and gravel beside a wadi's path) nod beside the way, and now and then a leaf lets go of the two old trees and drifts down
// on the breeze to lie in the dust. Three real-sized things: grass about 0.9 m, a leaf 13 cm. The grass is one instanced kit mesh, the leaves one small mesh moved by the clock (no per-frame garbage).
// Seeded only (a stream and hash01); every tuft stands on the floor, off the paths, the spring, the channel, the colliders and the story's spots. Reduced motion: the grass and crowns hold the kit's one still
// frame and the leaves are not shown at all (nothing hangs in the air). LOW draws about half, a LITE tier none. Part of the lazy stage (canyonlife.js owns it).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { WIND_DIR } from '../render/grass.js';
import { createMesher, rgb, lerp3, stream, byHeight, arc } from './natureplantgeo.js';
import { assemble } from './natureplantbase.js';
import { mulberry32 } from '../rng.js';
import * as P from './canyonplan.js';
import { channelGap } from './canyonsoil.js';
import { PLANTS } from './canyonplants.js';
import { GLINT_SPOTS, RIM, DOOR, SHELF, JAR_SPOT, JAR_DOWN, LAMP } from '../placestory/canyon/spots.js';

export const CANYON_WIND = Object.freeze({ seed: 0x71d, tufts: 8, leaves: 8, maxTris: 500, grassScale: 1.5, blades: 14, crownBoost: 1.6, shrubBoost: 1.8, leafLen: 0.13 });
const STRAW = [0xcdbf86, 0xb9ab72, 0xd6c999];
const LEAF = [0x8aa24a, 0x9bab4e, 0xb59a45, 0xa8873c]; // olive green, with a few turned to gold
const SPOTS = [...GLINT_SPOTS, RIM, DOOR, SHELF, JAR_SPOT, JAR_DOWN, LAMP];
const STILL_T = 7.3;
const boosted = new WeakSet(); // the uniform sets already turned up (a rebuilt life never doubles it)
const inRect = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z, pad = 0) => x >= r.minX - pad && x <= r.maxX + pad && z >= r.minZ - pad && z <= r.maxZ + pad;

/** Whether a tuft may stand at (x, z): on the floor (not the stair or the terrace), clear of the paths, the spring, the channel, the colliders, the trees and the story's spots. */
export function tuftRoom(/** @type {number} */ x, /** @type {number} */ z) {
  if (!P.onFloor(x, z) || inRect(P.STAIR_RECT, x, z, 1) || inRect(P.TERRACE, x, z, 1)) return false;
  if (P.pathGap(x, z) < 1.1) return false;
  if (Math.hypot(x - P.SPRING.x, z - P.SPRING.z) < P.SPRING.r + 1.2 || channelGap(x, z) < 1) return false;
  for (const c of P.canyonColliders()) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.6) return false;
  for (const s of SPOTS) if (Math.hypot(x - s.x, z - s.z) < 1.8) return false;
  for (const t of PLANTS.trees) if (Math.hypot(x - t.x, z - t.z) < 1.5) return false;
  return true;
}

/** The tufts: one per slice of the floor's length, the first seeded point in the slice that has room and sits in the shelter of a wall (a wadi's grass grows where the cracks hold damp). Pure. */
export function tuftPlan() {
  const rnd = mulberry32(CANYON_WIND.seed), n = CANYON_WIND.tufts, x0 = P.CANYON_BOUNDS.minX + 3, x1 = 24, out = /** @type {{ x: number, y: number, z: number, scale: number, yaw: number }[]} */ ([]);
  for (let k = 0; k < n; k++) {
    const a = x0 + ((x1 - x0) * k) / n, b = x0 + ((x1 - x0) * (k + 1)) / n;
    for (let i = 0; i < 600; i++) {
      const x = a + rnd() * (b - a), z = P.CANYON_BOUNDS.minZ + rnd() * (P.CANYON_BOUNDS.maxZ - P.CANYON_BOUNDS.minZ), s = CANYON_WIND.grassScale * (0.85 + rnd() * 0.3), yaw = rnd() * 6.283;
      if (!tuftRoom(x, z) || P.pathGap(x, z) > 2.8) continue;
      out.push({ x: Math.round(x * 100) / 100, y: P.relief(x, z) - 0.03, z: Math.round(z * 100) / 100, scale: s, yaw });
      break;
    }
  }
  return out;
}

/** The leaves: each lets go at a height under one of the two crowns and drifts downwind to the ground; `period` seconds a round, `phase` where in it the walk starts. Pure. */
export function leafPlan() {
  const rnd = mulberry32(CANYON_WIND.seed + 7);
  return Array.from({ length: CANYON_WIND.leaves }, (_, i) => {
    const t = PLANTS.trees[i % PLANTS.trees.length], big = t.scale / 1.75;
    return { x: t.x + (rnd() - 0.5) * 2.2 * big, z: t.z + (rnd() - 0.5) * 2.2 * big, top: 2.2 + rnd() * 1.4 * big, period: 16 + rnd() * 10, phase: rnd(), spin: 0.8 + rnd() * 1.4, drift: 0.7 + rnd() * 0.8, colour: LEAF[i % LEAF.length], yaw: rnd() * 6.283 };
  });
}

/** One stiff tuft of steppe grass (scale 1 about 0.7 m): eight tapering blades fanned from one root, each two bends (four triangles), pale at the tip. The kit's own wind bends it by height. */
function tuftGeometry() {
  const rnd = stream(CANYON_WIND.seed), m = createMesher(), n = CANYON_WIND.blades, base = rgb(0x8d8350, 1), tip = rgb(0xe3d9a4, 1);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 * 1.618 + rnd() * 0.5, h = 0.5 + rnd() * 0.28, lean = h * (0.3 + rnd() * 0.5), r = 0.02 + rnd() * 0.05, dx = Math.cos(a), dz = Math.sin(a);
    m.ribbon(arc(h, lean, dx, dz, 3, dx * r, dz * r), (t) => 0.085 * (1 - t * t * 0.96) + 0.002, [-dz, dx], lerp3(base, tip, 0.1), tip, byHeight(h * 0.95), 0);
  }
  return m.build();
}

/** One leaf, folded along its midrib (four triangles), 13 cm long, lying flat in the x-z plane. */
function leafGeometry() {
  const L = CANYON_WIND.leafLen, W = L * 0.34, f = 0.012;
  const v = [[0, 0, L / 2], [W / 2, f, 0], [0, 0, -L / 2], [-W / 2, f, 0], [0, -f * 0.2, 0]];
  const tri = [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]];
  const pos = new Float32Array(tri.length * 9);
  tri.forEach((t, i) => t.forEach((k, j) => pos.set(v[k], i * 9 + j * 3)));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** The kit's tier name for the life's tier. */
function tierOf(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (!tier) return 'high';
  if (tier.bare === true || tier.name === 'lite' || (tier.rung ?? 0) >= 5) return 'lite';
  return tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/**
 * The wind pass in `scene` (null on a LITE tier). `plants` is canyonplants.js's result: its crowns and oleanders get a stronger lean (the kit's own wind uniform, same shader; not under reduced motion, which keeps
 * the kit's still frame).
 */
export function createCanyonWind(/** @type {{ scene: THREE.Object3D, plants?: { parts?: { object: THREE.Object3D }[] } | null, tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} */ ctx) {
  const quality = tierOf(ctx.tier);
  if (quality === 'lite') return null;
  const still = !!ctx.reducedMotion, low = quality === 'low';
  const tufts = tuftPlan().filter((_, i) => !low || i % 2 === 0);
  const grass = assemble({ placements: tufts, colours: STRAW, seed: CANYON_WIND.seed, tier: quality, reducedMotion: still, kind: 'dry-grass', geometry: tuftGeometry(), amp: 0.22, push: 0.14, reach: 0.7 });
  grass.object.name = 'canyon:dry-grass';
  ctx.scene.add(grass.object);
  if (!still) { // crowns and oleanders lean further in a gust (the same uniform the kit drives)
    const boost = [CANYON_WIND.crownBoost, CANYON_WIND.shrubBoost];
    (ctx.plants?.parts ?? []).forEach((p, i) => p.object.traverse((o) => {
      const u = /** @type {{ uAmp: { value: number } } | undefined} */ (/** @type {{ material?: { userData?: { plantUniforms?: { uAmp: { value: number } } } } }} */ (o).material?.userData?.plantUniforms);
      if (u && !boosted.has(u)) { boosted.add(u); u.uAmp.value *= low ? 1 + (boost[i] - 1) * 0.6 : boost[i]; }
    }));
  }
  // The drifting leaves: moved by the clock, never shown under reduced motion.
  const plan = leafPlan().filter((_, i) => !low || i % 2 === 0);
  /** @type {THREE.InstancedMesh | null} */ let leaves = null;
  /** @type {THREE.BufferGeometry | null} */ let geo = null;
  /** @type {THREE.Material | null} */ let mat = null;
  const dummy = new THREE.Object3D(), tmp = new THREE.Color();
  if (!still) {
    geo = leafGeometry();
    mat = litMaterial(0xffffff, { roughness: 0.85, side: THREE.DoubleSide });
    leaves = new THREE.InstancedMesh(geo, mat, plan.length);
    leaves.name = 'canyon:drift-leaves';
    leaves.castShadow = false; leaves.receiveShadow = false; leaves.frustumCulled = false;
    Object.assign(leaves.userData, { noMerge: true, noCast: true, noContactShadow: true });
    plan.forEach((l, i) => leaves?.setColorAt(i, tmp.setHex(l.colour)));
    ctx.scene.add(leaves);
  }
  function place(/** @type {number} */ t) {
    if (!leaves) return;
    plan.forEach((l, i) => {
      const u = (t / l.period + l.phase) % 1, fall = 0.82; // 82% of a round in the air, the rest lying on the ground
      const k = Math.min(1, u / fall), gy = P.relief(l.x, l.z) + 0.02, air = u < fall;
      const sway = Math.sin(t * 0.9 * l.spin + i * 2.1) * 0.5 * (1 - k * 0.5), dist = l.drift * k * 2.4; // metres downwind from where it let go
      if (air) {
        dummy.position.set(l.x + WIND_DIR[0] * dist + sway * 0.6, gy + l.top * (1 - k) ** 1.15, l.z + WIND_DIR[1] * dist - sway * 0.3);
        dummy.rotation.set(Math.sin(t * l.spin + i) * 0.9 * (1 - k * k), l.yaw + t * l.spin * 0.7, Math.cos(t * l.spin * 0.8 + i * 1.3) * 0.9 * (1 - k * k));
      } else {
        const sink = u > 0.985 ? (u - 0.985) / 0.015 : 0; // the last moment: it settles into the dust
        dummy.position.set(l.x + WIND_DIR[0] * l.drift * 2.4, gy - sink * 0.04, l.z + WIND_DIR[1] * l.drift * 2.4);
        dummy.rotation.set(0, l.yaw, 0.04);
      }
      dummy.updateMatrix();
      leaves?.setMatrixAt(i, dummy.matrix);
    });
    if (leaves) leaves.instanceMatrix.needsUpdate = true;
  }
  place(STILL_T);
  const triangles = grass.stats.count * grass.stats.trianglesEach + (leaves ? plan.length * 4 : 0);
  return {
    grass, leaves, tufts, plan, triangles, drawCalls: grass.stats.draws + (leaves ? 1 : 0),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { grass.update(t, cat); place(t); },
    dispose() {
      grass.dispose(); ctx.scene.remove(grass.object);
      if (leaves) { ctx.scene.remove(leaves); leaves.dispose(); }
      geo?.dispose(); mat?.dispose();
    },
  };
}
