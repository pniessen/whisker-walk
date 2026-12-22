// TULIP POLDER: THE DRAWN LAND (slice 1). The dyke and its ramps, the striped tulip fields, the ditches, the canal's bank steps and reeds, the worn paths and the fences. Painted one colour each
// (vertex colours) and merged by bucket (hollowkit.js). No canvas, no Math.random: every number is polderplan.js's (or tulippolderplan.js's); the little jitter is hash01 of a piece's own place,
// so the polder is the same every walk.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import * as P from './polderplan.js';

const L = P.LOOK;
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material }} Mats */
export function polderMaterials() {
  return { paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 }) };
}
export const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
export const flat = (/** @type {number} */ w, /** @type {number} */ d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);

/** A flat quad from (x0, z0) to (x1, z1), `w` wide, at height `y`. */
export function quad(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ w, /** @type {number} */ y) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  return place(flat(w, len), (x0 + x1) / 2, y, (z0 + z1) / 2, { yaw: Math.atan2(x1 - x0, z1 - z0) });
}
/** A prism along x with the profile `pts` ([x, y] pairs) extruded over z from z0 to z1. */
function prism(/** @type {number[][]} */ pts, /** @type {number} */ z0, /** @type {number} */ z1) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false });
  g.translate(0, 0, z0);
  return g;
}

/** The dyke: one mound the length of the west edge (a flat top, a steep river side, a gentler field side), its top path, the white rail on the river side of the top, and the two ramps. */
export function drawDyke(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const D = P.DYKE, B = P.POLDER_BOUNDS, hw = D.topPathW / 2;
  kit.put('dyke', M.paint, paint(prism([[D.minX - 0.6, 0.6], [D.topX - hw - 0.1, D.topY - 0.05], [D.topX + hw + 0.1, D.topY - 0.05], [D.maxX, -0.05], [D.minX - 0.6, -0.05]], B.minZ, B.maxZ), L.dyke), { noCast: true });
  kit.put('top', M.paint, paint(quad(D.topX, B.minZ, D.topX, B.maxZ, D.topPathW - 0.2, D.topY + 0.012), L.path), { noCast: true });
  const rx = D.topX - hw - 0.12;
  for (let z = B.minZ; z <= B.maxZ + 1e-6; z += 2.5) kit.put('rail', M.paint, paint(place(box(0.1, 1.0, 0.1), rx, D.topY + 0.5, z), 0xf4f1e8), { noCast: true });
  for (const y of [0.55, 0.95]) kit.put('rail', M.paint, paint(place(box(0.06, 0.07, B.maxZ - B.minZ), rx, D.topY + y, 0), 0xf4f1e8), { noCast: true });
  for (const r of D.ramps) { // each ramp: an embankment under a sloped path quad, narrower than its own strip by a hand's width so the verge reads
    const x1 = r.fromX, x0 = r.toX;
    kit.put('dyke', M.paint, paint(prism([[x1, -0.05], [x0, r.rise - 0.05], [x0, -0.05]], r.z - r.w / 2, r.z + r.w / 2), L.dyke), { noCast: true });
    const hw2 = r.w / 2 - 0.2, y = r.rise, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([x1, 0.012, r.z - hw2, x1, 0.012, r.z + hw2, x0, y + 0.012, r.z - hw2, x0, y + 0.012, r.z + hw2], 3));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    g.computeVertexNormals();
    kit.put('top', M.paint, paint(g, L.path), { noCast: true });
  }
}

/** The four fields: a soil bed each, and on it the rows (a green leaf strip and a low ridge in the row's tulip colour, which is what shows beyond the near ring; the tulips themselves are the nature kit's, see tulipPlacements), a band of three rows of each stripe colour in turn. */
export function drawFields(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const f of P.FIELDS) {
    kit.put('soil', M.paint, paint(place(flat(f.maxX - f.minX, f.maxZ - f.minZ), (f.minX + f.maxX) / 2, 0.012, (f.minZ + f.maxZ) / 2), 0x5b4533, hash01(f.minX, f.minZ, 1) - 0.5), { noCast: true });
    for (const row of P.fieldRows(f)) {
      kit.put('leaf', M.paint, paint(place(flat(row.x1 - row.x0, 0.46), (row.x0 + row.x1) / 2, 0.03, row.z), 0x4f8a45, hash01(row.z, f.minX, 2) - 0.5), { noCast: true });
      const n = Math.max(1, Math.round((row.x1 - row.x0) / 7)), seg = (row.x1 - row.x0) / n;
      for (let i = 0; i < n; i++) { // the far colour: a low ridge in the row's colour (the near tulips stand in it)
        const cx = row.x0 + (i + 0.5) * seg, j = hash01(cx, row.z, 3);
        kit.put('heads', M.paint, paint(place(new THREE.CylinderGeometry(0.075, 0.075, seg * 0.98, 4, 1).rotateZ(Math.PI / 2), cx, 0.07 + 0.02 * j, row.z), L.tulips[/** @type {keyof typeof L.tulips} */ (row.colour)], (j - 0.5) * 1.2 - 0.3), { noCast: true });
      }
    }
  }
}

/** Where every tulip stands: along each row about every 0.34 m (nudged by hash01 of its own place), in the row's colour: the same places and colours the old ridge had, now one flower each (nature kit, makeFlowers). */
export function tulipPlacements() {
  /** @type {{ x: number, z: number, yaw: number, scale: number, colour: number }[]} */
  const out = [];
  for (const f of P.FIELDS) {
    for (const row of P.fieldRows(f)) {
      const colour = L.tulips[/** @type {keyof typeof L.tulips} */ (row.colour)];
      for (let x = row.x0 + 0.15; x < row.x1 - 0.1; x += 0.34) {
        const j = hash01(x, row.z, 4), k = hash01(row.z, x, 5);
        out.push({ x: x + (j - 0.5) * 0.12, z: row.z + (k - 0.5) * 0.14, yaw: j * 6.283, scale: 0.78 + k * 0.3, colour });
      }
    }
  }
  return out;
}

/** The ditches and their dark banks: painted pieces on the soil (the sixteen rings are not water meshes, so the place keeps its draw count), with the canal's bank steps (stone slabs a hand under the water). */
export function drawDitches(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const w of P.WATERS) {
    if (w.id === 'canal' || w.id === 'river') continue;
    const cx = (w.minX + w.maxX) / 2, cz = (w.minZ + w.maxZ) / 2;
    kit.put('bank', M.paint, paint(place(flat(w.maxX - w.minX + 0.3, w.maxZ - w.minZ + 0.3), cx, 0.02, cz), 0x6a5a3c, 0.3), { noCast: true });
    kit.put('water', M.paint, paint(place(flat(w.maxX - w.minX, w.maxZ - w.minZ), cx, 0.035, cz), L.water), { noCast: true });
  }
  for (const s of P.BANK_STEPS) kit.put('step', M.paint, paint(place(box(1.4, 0.1, 0.9), s.x - 0.35, 0.02, s.z), 0xb9b4a4, hash01(s.x, s.z, 5) - 0.5), { noCast: true });
}

/** Reed clumps along both canal banks (three thin cones each), clear of the bridge, the quay, the jetty and the bank steps. */
export function drawReeds(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const C = P.CANAL;
  const clear = (/** @type {number} */ z) => ![P.LIFT_BRIDGE.z, P.QUAY.z, P.NORTH_LANDING.z, ...P.BANK_STEPS.map((s) => s.z)].some((q) => Math.abs(z - q) < 2.6);
  for (let z = C.minZ + 2; z < C.maxZ - 1; z += 3.1) {
    if (!clear(z)) continue;
    for (const side of [C.minX + 0.4, C.maxX - 0.4]) {
      const zz = z + (hash01(side, z, 6) - 0.5) * 1.4;
      for (let k = 0; k < 3; k++) {
        const h = 0.9 + hash01(side, zz, 10 + k) * 0.7, dx = (k - 1) * 0.16, dz = (hash01(zz, side, 20 + k) - 0.5) * 0.3;
        kit.put('reeds', M.paint, paint(place(new THREE.ConeGeometry(0.05, h, 4), side + dx, h / 2, zz + dz), 0x6f8f4e, hash01(zz, k, 30) - 0.5), { noCast: true });
      }
    }
  }
}

/** The worn paths: short quads (half a metre) along every segment at the ground's height, skipped over water (its bridges are drawn) and over the ramps (their own path). */
export function drawPaths(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ y: (x: number, z: number) => number }} */ ground) {
  const STEP = 0.5;
  for (const g of P.PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / STEP));
      for (let i = 0; i < n; i++) {
        const x0 = ax + ((bx - ax) * i) / n, z0 = az + ((bz - az) * i) / n, x1 = ax + ((bx - ax) * (i + 1)) / n, z1 = az + ((bz - az) * (i + 1)) / n, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        if (ground.y(mx, mz) > 0.05 || P.inWater(mx, mz) || (P.WATERS.some((w) => mx > w.minX && mx < w.maxX && mz > w.minZ && mz < w.maxZ))) continue;
        kit.put('path', M.paint, paint(quad(x0, z0, x1, z1, g.w + 0.04, 0.026), L.path), { noCast: true });
      }
      for (const [x, z] of [[ax, az], [bx, bz]]) { // a round end at each joint
        if (ground.y(x, z) > 0.05 || P.WATERS.some((w) => x > w.minX - 0.4 && x < w.maxX + 0.4 && z > w.minZ - 0.4 && z < w.maxZ + 0.4)) continue;
        kit.put('path', M.paint, paint(place(new THREE.CircleGeometry(g.w / 2, 12).rotateX(-Math.PI / 2), x, 0.026, z), L.path), { noCast: true });
      }
    }
  }
}

/** A low post-and-rail fence along the south, north and east edges (a drawn line, never a wall), just outside the tree rows. */
export function drawFences(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.POLDER_BOUNDS;
  /** @type {number[][]} */
  const runs = [[B.minX + 0.8, B.maxZ - 0.8, B.maxX - 0.8, B.maxZ - 0.8], [B.minX + 0.8, B.minZ + 0.8, B.maxX - 0.8, B.minZ + 0.8], [B.maxX - 0.8, B.minZ + 0.8, B.maxX - 0.8, B.maxZ - 0.8]];
  for (const [x0, z0, x1, z1] of runs) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 3), yaw = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i <= n; i++) kit.put('fence', M.paint, paint(place(box(0.1, 1.0, 0.1), x0 + ((x1 - x0) * i) / n, 0.5, z0 + ((z1 - z0) * i) / n), 0x8a7a62), { noCast: true });
    for (const y of [0.52, 0.85]) kit.put('fence', M.paint, paint(place(box(0.04, 0.04, len), (x0 + x1) / 2, y, (z0 + z1) / 2, { yaw }), 0xb5a88c), { noCast: true });
  }
}
