// Venice's first view (beauty pass: first view): what a child sees in the first ten seconds, from the jetty's head to the lane's first bend. Three things in real canal-town
// style, all against walls that are already solid: a lemon tree in a big terracotta pot on each side of the lane's mouth (potted citrus is the canal towns' own), Virginia creeper and
// ivy climbing the four corners of the two houses that frame the lane (deep green, a few russet leaves in the evening), and low pots of oleander and rosemary along the promenade's
// house fronts. They join the kit's existing buckets ('walls' for the clay, 'trim' for the leaves), so there is no new draw call. Still: nothing moves, so reduced motion is the same
// frame. Every number is hash01 of the piece's own place (no random draw, no time). LOW draws about half, LITE (detail 0) nothing.
import * as THREE from 'three';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';
import { WOOD } from './venicekit.js';

/** @typedef {import('./venicekit.js').Kit} Kit */
const CLAY = 0xb8613f, SOIL = 0x4a3524, LEAF = [0x3f7238, 0x59903f, 0x76a847, 0x92b650], RUSSET = [0xb8472c, 0xd0702f], LEMON = 0xf0d23c, PINK = 0xe6709a, WHITE = 0xf4efe4;
const MOUTH = 4.6; // the lane's mouth: the houses either side stand at |x| >= this

/** A leaf mass: a flattened rough ball. */
const blob = (/** @type {number} */ r, /** @type {number} */ sx = 1, /** @type {number} */ sy = 1, /** @type {number} */ sz = 1) => new THREE.IcosahedronGeometry(r, 0).scale(sx, sy, sz);

/** Where everything stands: pure numbers. `detail` is 1 (high), 0.5 (low) or 0 (lite). */
export function firstViewPlan(/** @type {number} */ detail) {
  if (detail <= 0) return { trees: [], vines: [], pots: [] };
  const lane = P.HOUSES.filter((h) => h.z > 10 && Math.abs(h.x) < 10 && Math.abs(Math.abs(h.x) - h.w / 2 - 4.6) < 0.2);
  const units = P.houseUnits();
  /** The height of the house unit standing at a corner (so the creeper stops under its cornice). */
  const heightAt = (/** @type {number} */ cx, /** @type {number} */ cz) => {
    const u = units.filter((q) => Math.abs(q.x - cx) <= q.w / 2 + 0.01 && Math.abs(q.z - cz) <= q.d / 2 + 0.01);
    return u.length ? Math.min(...u.map((q) => q.h)) : 4.5;
  };
  const trees = lane.map((h) => {
    const s = h.x < 0 ? 1 : -1; // towards the lane
    return { x: Math.round((h.x + s * (h.w / 2 + 0.38)) * 100) / 100, z: 19.3, side: s, wall: h.x + s * (h.w / 2) };
  });
  const vines = lane.flatMap((h) => {
    const s = h.x < 0 ? 1 : -1;
    const cx = h.x + s * (h.w / 2);
    return [h.z + h.d / 2, h.z - h.d / 2].map((cz) => ({ x: cx, z: cz, sx: s, sz: cz > h.z ? 1 : -1, top: heightAt(cx - s * 0.1, cz + (cz > h.z ? -0.1 : 0.1)) * 0.8 }));
  });
  const lamps = P.LAMPS;
  const row = P.HOUSES.filter((h) => h.z > 10 && Math.abs(h.x) < 18 && Math.abs(Math.abs(h.x) - h.w / 2 - MOUTH) > 0.2);
  const all = row.flatMap((h) => [-1, 1].map((s) => ({ x: Math.round((h.x + s * (h.w / 2 - 0.7)) * 100) / 100, z: Math.round((h.z + h.d / 2 + 0.4) * 100) / 100 })))
    .filter((p) => lamps.every((l) => Math.hypot(l.x - p.x, l.z - p.z) > 1.3) && Math.abs(p.x) > MOUTH + 0.9);
  const pots = all.filter((_, i) => detail >= 1 || i % 2 === 0);
  return {
    trees: trees.map((t) => ({ ...t })),
    vines: vines.map((v, i) => ({ ...v, n: detail >= 1 ? 9 : 4, i })),
    pots,
  };
}

/** One lemon tree in a clay pot: a short trunk, a crown of overlapping leaf masses, and a few lemons showing on the outside of it. */
function drawLemon(/** @type {Kit} */ kit, /** @type {{ x: number, z: number }} */ t, /** @type {boolean} */ low) {
  const { x, z } = t;
  kit.put('walls', new THREE.CylinderGeometry(0.36, 0.25, 0.55, 6, 1, true), CLAY, [x, 0.275, z]);
  kit.put('walls', new THREE.CylinderGeometry(0.4, 0.4, 0.07, 6), CLAY, [x, 0.55, z]); // the rolled rim
  kit.put('trim', new THREE.CircleGeometry(0.33, 5).rotateX(-Math.PI / 2), SOIL, [x, 0.59, z]);
  kit.put('trim', new THREE.CylinderGeometry(0.045, 0.07, 0.95, 5), WOOD, [x, 1.05, z]);
  for (let i = 0; i < (low ? 3 : 6); i++) {
    const a = hash01(x, z, 70 + i) * 6.283, r = i ? 0.38 : 0, y = 1.5 + (i ? (i % 3) * 0.28 : 0.5);
    kit.put('trim', blob(0.5 + hash01(x, z, 80 + i) * 0.14, 1, 0.82, 1), LEAF[(i + 1) % 3 + (i === 0 ? 1 : 0)], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], { yaw: a });
  }
  for (let i = 0; i < (low ? 2 : 5); i++) {
    const a = hash01(x, z, 90 + i) * 6.283, y = 1.25 + hash01(x, z, 100 + i) * 0.9;
    kit.put('trim', new THREE.OctahedronGeometry(0.075).scale(1, 1.3, 1), LEMON, [x + Math.cos(a) * 0.66, y, z + Math.sin(a) * 0.66], { yaw: a });
  }
}

/** A low clay pot of oleander (pink or white flowers) or rosemary. */
function drawShrub(/** @type {Kit} */ kit, /** @type {{ x: number, z: number }} */ p, /** @type {number} */ k) {
  const { x, z } = p;
  kit.put('walls', new THREE.CylinderGeometry(0.3, 0.2, 0.42, 5, 1, true), CLAY, [x, 0.21, z]);
  kit.put('trim', new THREE.CircleGeometry(0.27, 5).rotateX(-Math.PI / 2), SOIL, [x, 0.43, z]);
  for (let i = 0; i < 2; i++) kit.put('trim', blob(0.4 + i * 0.04, 1.15, 1.1, 1.05), LEAF[(k + i) % 3], [x + (i ? 0.16 : -0.14), 0.8 + i * 0.28, z + (i ? -0.04 : 0.04)], { yaw: k + i });
  if (k % 3 !== 2) for (let i = 0; i < 4; i++) kit.put('trim', new THREE.OctahedronGeometry(0.11), k % 3 ? WHITE : PINK, [x + (i - 1.5) * 0.2, 1.05 + (i % 2) * 0.22, z + 0.3]);
}

/** A sheet of creeper up one corner, on both faces of it: wall-hugging leaf masses (thin away from the wall), overlapping and wandering a little side to side, dark at the foot, lighter higher up, a few russet. */
function drawVine(/** @type {Kit} */ kit, /** @type {{ x: number, z: number, sx: number, sz: number, top: number, n: number, i: number }} */ v) {
  for (const face of [0, 1]) {
    for (let j = 0; j < v.n; j++) {
      const f = (j + hash01(v.x + face, v.z + j, 113) * 0.6) / v.n, y = 0.5 + f * (v.top - 0.9);
      const side = (hash01(v.x + j, v.z + face, 111) - 0.3) * 0.9; // along the face, mostly away from the corner
      const hx = hash01(v.x, v.z + j * 3 + face, 110), r = 0.3 + hx * 0.16 - f * 0.06;
      const colour = hash01(v.x + j, v.z + face, 112) < 0.2 ? RUSSET[(j + face) % 2] : LEAF[Math.min(3, Math.floor(f * 2.5 + hx * 1.5))];
      const geo = new THREE.OctahedronGeometry(r).scale(face ? 0.4 : 1.2, 1, face ? 1.2 : 0.4); // thin through the wall, broad along it
      const at = face ? [v.x + v.sx * 0.1, y, v.z - v.sz * side] : [v.x - v.sx * side, y, v.z + v.sz * 0.1];
      kit.put('trim', geo, colour, at, { yaw: (hx - 0.5) * 0.5, roll: (hx - 0.5) * 0.4 });
    }
  }
}

/** Draws the first view's plants into the kit. */
export function drawFirstView(/** @type {Kit} */ kit, /** @type {number} */ detail) {
  const plan = firstViewPlan(detail);
  for (const t of plan.trees) drawLemon(kit, t, detail < 1);
  for (const v of plan.vines) drawVine(kit, v);
  plan.pots.forEach((p, i) => drawShrub(kit, p, i));
}
