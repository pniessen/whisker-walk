// PIRATE COVE: THE CLIFFS (the look pass). Layered stone: each cliff is a run of stacked oval slabs in alternating warm bands, every band set back from the
// one below so a grassy ledge shows on it, a grassy top, and a dark wet foot (taller and darker where the sea reaches). The west cliff has a cave mouth in
// its face, the far ring is lower layered crags, and a few cliff pines (the nature kit's conifer, static) stand on the tops and ledges. Everything sits on or
// behind the plan's cliff lines (the colliders are the plan's, unchanged).
import * as THREE from 'three';
import { paint, place, blob } from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './piratecoveplan.js';
import { makeTreeCrown } from './natureplantwoody.js';

/** @typedef {import('./hollowkit.js').Kit} Kit */

const BANDS = [0xb7a385, 0x9d8a6f, 0xc4b092, 0x8f7d64, 0xab9678]; // the strata, warm and alternating
const GRASS = [0x7c9a4a, 0x6d8c40, 0x88a654], WET = 0x4f4840, DAMP = 0x6c6253;

const MAX_PINES = 22; // a high-tier pine is about 272 triangles

/** One rough oval slab: a low 9-sided cylinder (fewer sides far off) whose rim wanders in and out (the same wander on its sides and caps, so it stays closed). */
function slab(/** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ h, /** @type {number} */ salt, sides = 9) {
  const g = new THREE.CylinderGeometry(1, 1, 1, sides, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 0.5) continue;
    const k = 0.9 + 0.18 * hash01(Math.round(Math.atan2(z, x) * 100), p.getY(i) > 0 ? 1 : 0, salt);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.scale(rx, h, rz);
  return g;
}

/**
 * A layered cliff run along a line from (x1, z1) to (x2, z2), its face toward `inX, inZ` (unit, into the cove): `tiers` bands stepping back, a grassy ledge on each,
 * a wet foot (from `wetFrom` it stands taller and darker, the sea's reach). Returns the pine spots on its top and ledges.
 */
function cliffRun(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M, /** @type {{ x1: number, z1: number, x2: number, z2: number, inX: number, inZ: number, tiers: number, salt: number, gap?: (s: number) => boolean, foot: (x: number, z: number) => boolean, wet: (x: number, z: number) => number }} */ c) {
  const len = Math.hypot(c.x2 - c.x1, c.z2 - c.z1), tx = (c.x2 - c.x1) / len, tz = (c.z2 - c.z1) / len, yaw = Math.atan2(c.inZ, -c.inX), n = Math.ceil(len / 3.4);
  /** @type {{ x: number, z: number, y: number }[]} */ const pines = [];
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * len, bx = c.x1 + tx * s, bz = c.z1 + tz * s, h0 = hash01(bx, bz, c.salt);
    const back = (/** @type {number} */ d) => [bx - c.inX * d, bz - c.inZ * d];
    let y = 0;
    const wet = c.wet(bx, bz), footH = 0.7 + wet * 1.3;
    if (!c.gap?.(s) && c.foot(bx, bz)) {
      const [fx, fz] = back(2.6);
      kit.put('rock', M, paint(place(slab(3, 2.3, footH, c.salt + i), fx, footH / 2 - 0.05, fz, { yaw }), wet > 0.5 ? WET : DAMP, h0 - 0.5));
      for (let r = 0; r < 3; r++) { // rubble at the foot
        const a = hash01(i, r, c.salt + 3) - 0.5, rr = 0.25 + hash01(r, i, c.salt + 4) * 0.35, [rx, rz] = back(0.1 - hash01(i, r + 7, c.salt) * 0.5);
        kit.put('rock', M, paint(place(blob(0, 0, 0, rr, c.salt + i * 3 + r, { detail: 0 }), rx + tx * a * 3, rr * 0.3, rz + tz * a * 3, { sy: 0.6 }), wet > 0.5 ? WET : DAMP));
      }
    }
    for (let k = 0; k < c.tiers; k++) {
      const th = 1.5 + hash01(i, k, c.salt + 1) * 0.45, set = 0.35 + k * 0.7 + hash01(k, i, c.salt + 2) * 0.25, rx = 3.2 - k * 0.2, [cx, cz] = back(set + rx);
      const yb = k === 0 ? 0 : y;
      kit.put('rock', M, paint(place(slab(rx, 2.35, th, c.salt + i * 7 + k), cx, yb + th / 2, cz, { yaw }), BANDS[(k + (i % 2)) % BANDS.length], h0 * 2 - 1));
      kit.put('rock', M, paint(place(slab(rx * 0.97, 2.3, 0.16, c.salt + i * 7 + k + 50), cx + c.inX * 0.06, yb + th + 0.05, cz + c.inZ * 0.06, { yaw }), GRASS[(i + k) % 3], h0 - 0.5));
      y = yb + th;
      if (hash01(i, k, c.salt + 9) > (k === c.tiers - 1 ? 0.45 : 0.86)) { const [px, pz] = back(set + (k === c.tiers - 1 ? 1.4 : 0.5)); pines.push({ x: px, z: pz, y }); }
    }
  }
  return pines;
}

/** The west cliff's cave mouth: a dark arch in its face at z 6, ringed with stones (decor: the plan's cliff colliders stand in front of it). */
function caveMouth(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M) {
  const x = P.CLIFFS[0].x1 - 0.1, z = 6, r = 1.9;
  kit.put('rock', M, paint(place(new THREE.CircleGeometry(r, 14, 0, Math.PI), x, 0, z, { yaw: Math.PI / 2 }), 0x1c1916));
  kit.put('rock', M, paint(place(new THREE.CircleGeometry(r * 0.7, 10, 0, Math.PI), x - 0.6, 0, z, { yaw: Math.PI / 2 }), 0x0f0d0c)); // deeper in, darker
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI, br = 0.42 + hash01(i, 3, 91) * 0.12;
    kit.put('rock', M, paint(place(blob(0, 0, 0, br, 90 + i, { detail: 0 }), x + 0.15, Math.sin(a) * (r + 0.25) + br * 0.3, z + Math.cos(a) * (r + 0.25)), BANDS[i % 2 ? 1 : 3], hash01(i, 1, 92) - 0.5));
  }
}

/** The far ring round the cove: lower layered crags (three bands and a grassy top), dark-footed where they stand in the sea. */
function farCrags(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M) {
  const far = [];
  for (let z = -52; z <= 40; z += 8) far.push([-47, z], [47, z]);
  for (let x = -40; x <= 40; x += 8) far.push([x, 40]);
  /** @type {{ x: number, z: number, y: number }[]} */ const pines = [];
  far.forEach(([fx, fz], i) => {
    const x = fx + (hash01(fx, fz, 9) - 0.5) * 3, z = fz + (hash01(fz, fx, 10) - 0.5) * 3, r = 4 + hash01(fx, fz, 11) * 3, yaw = hash01(i, 2, 12) * 6.28;
    let y = 0;
    if (z < P.WATERS[0].maxZ) { kit.put('rock', M, paint(place(slab(r * 1.05, r * 0.95, 1.6, 200 + i, 7), x, 0.6, z, { yaw }), WET)); y = 1.4; }
    for (let k = 0; k < 3; k++) {
      const th = 1.6 + hash01(i, k, 13) * 1.2, s = 1 - k * 0.2;
      kit.put('rock', M, paint(place(slab(r * s, r * s * 0.85, th, 210 + i * 5 + k, 7), x, y + th / 2, z, { yaw }), BANDS[(i + k) % BANDS.length], hash01(k, i, 14) * 2 - 1));
      y += th;
    }
    kit.put('rock', M, paint(place(slab(r * 0.58, r * 0.5, 0.2, 260 + i, 7), x, y + 0.08, z, { yaw }), GRASS[i % 3]));
    if (z > -20 && hash01(i, 5, 15) > 0.55) pines.push({ x, z, y });
  });
  return pines;
}

/** Draws the cliffs into the kit and adds the cliff pines (one nature-kit mesh) to the scene. */
export function drawCliffs(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M, /** @type {THREE.Object3D} */ scene) {
  const [w, se] = P.CLIFFS, z0 = P.WATERS[0].maxZ;
  const wet = (/** @type {number} */ _x, /** @type {number} */ z) => Math.max(0, Math.min(1, (z0 + 8 - z) / 8)); // the sea's reach: full at the waterline, gone 8 m up the beach
  const seLen = Math.hypot(se.x2 - se.x1, se.z2 - se.z1), seIn = { x: -(se.z2 - se.z1) / seLen, z: (se.x2 - se.x1) / seLen };
  const END = 2.4; // a foot reaches about 2.3 m along the line: none within this of the plan line's ends (past its end caps the cat walks the sand behind the line)
  const seAlong = (/** @type {number} */ x, /** @type {number} */ z) => ((x - se.x1) * (se.x2 - se.x1) + (z - se.z1) * (se.z2 - se.z1)) / seLen;
  const pines = [
    ...cliffRun(kit, M, { x1: w.x1, z1: z0 - 3, x2: w.x2, z2: w.z2 + 2, inX: 1, inZ: 0, tiers: 4, salt: 300, wet, gap: (s) => Math.abs(z0 - 3 + s - 6) < 2.6, foot: (_x, z) => z >= w.z1 + END && z <= w.z2 - END }),
    ...cliffRun(kit, M, { x1: se.x1 - (se.x2 - se.x1) * 0.1, z1: se.z1 - (se.z2 - se.z1) * 0.1, x2: se.x2, z2: se.z2 + 1, inX: seIn.x, inZ: seIn.z, tiers: 3, salt: 400, wet, foot: (x, z) => seAlong(x, z) >= END && seAlong(x, z) <= seLen - END }),
    ...farCrags(kit, M),
  ];
  caveMouth(kit, M);
  const step = pines.length / Math.min(pines.length, MAX_PINES); // an even pick across the runs, so the triangle budget holds
  const kept = Array.from({ length: Math.min(pines.length, MAX_PINES) }, (_, i) => pines[Math.floor(i * step)]);
  const trees = makeTreeCrown({ kind: 'conifer', placements: kept.map((p, i) => ({ x: p.x, z: p.z, y: p.y - 0.05, yaw: hash01(i, 1, 71) * 6.28, scale: 0.75 + hash01(i, 2, 72) * 0.45 })), colours: [0x2f5a3a, 0x3a6a42, 0x2a5236], trunk: 0x5a4532, seed: 17, reducedMotion: true });
  trees.object.name = 'piratecove:pines';
  scene.add(trees.object);
}
