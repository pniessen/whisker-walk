// Himalayan Trail, the side stream's whole course (look pass two): it comes from a cleft in the face of leg 3 (a dark notch between two leaning rocks, a white fall down it,
// a foaming pool at its foot), winds down its bed with wet dark edges and bank stones, goes in under leg 2 and leg 1 through dark mouths in their rock (boulders at each
// side, white water where it comes out), and runs out beyond the foot of leg 1 into a choke of big boulders where it drops out of sight. All static and merged by bucket;
// the fall's moving sheet is the life's (himalayantrailgreen.js, at FALL). No random number: every wobble is a hash or a sine of where it is. Gorge floor only, nothing walked.
import * as THREE from 'three';
import * as P from './himalayantrailplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { streamSheet, streamEdges, waterRibbon, riffles } from './himalayantrailstream.js';

const S = P.STREAM, WY = P.PIT + 0.05;
const ROCK = 0x8a7a68, WET = 0x4a4038, DARK = 0x231d19, MOSS = 0x5e6a44;

/** The fall: a cleft in leg 3's north face, its lip just under the trail's edge, falling to the pool on the gorge floor (the life's makeFall reads this). */
export const FALL = Object.freeze({ x: -14, z: 3.48, y: WY, height: 6.9, width: 1.0 });
/** Where the stream comes out from under a leg (the z of the face it leaves), for the white water and the life's spray. */
export const OUTFLOWS = Object.freeze([11.85, 18.14]);
/** The run-out's end, in the boulder choke, where the water drops out of sight. */
export const SINK = Object.freeze({ x: -13.2, z: 27.6 });

/** A flat band over rows of { z, xa, xb } at height y, as one non-indexed geometry (for K.paint). */
function band(/** @type {{ z: number, xa: number, xb: number }[]} */ rows, /** @type {number} */ y) {
  /** @type {number[]} */ const pos = [];
  for (let k = 0; k < rows.length - 1; k++) {
    const a = rows[k], b = rows[k + 1];
    pos.push(a.xa, y, a.z, b.xa, y, b.z, a.xb, y, a.z, a.xb, y, a.z, b.xa, y, b.z, b.xb, y, b.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** A rock lump at (x, y, z), radius r, stretched (sy) and turned; painted. */
function lump(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number[]} */ [x, y, z, r], /** @type {number} */ salt, { sy = 1, hex = ROCK, detail = 0, squash = 0.7 } = {}) {
  const g = K.place(K.blob(0, 0, 0, r, salt, { detail, squash }), x, y, z, { sy, yaw: hash01(salt, 1, 301) * 6.28 });
  kit.put('rock', M.paint, K.paint(g, hex, hash01(salt, 2, 302) - 0.5));
}

/** The pool's rows: from the cleft's foot (narrow, under the fall) widening, then meeting the stream's own first row at its rectangle's edge. */
function poolRows() {
  const e = streamEdges(S, S.minZ), z0 = FALL.z - 0.1, n = 8;
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n, z = z0 + (S.minZ - z0) * t, bulge = Math.sin(Math.PI * Math.min(1, t * 1.25)) * 0.55;
    const c = FALL.x + (e.c - FALL.x) * t, hw = 0.6 + (Math.max(0.5, (e.x1 - e.x0) / 2) - 0.6) * t + bulge;
    return { z, x0: k === n ? e.x0 : c - hw, x1: k === n ? e.x1 : c + hw, c };
  });
}

/** The run-out's rows: from the stream's last row on, narrowing and bending to the choke. */
function runRows() {
  const e = streamEdges(S, S.maxZ), n = 10;
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n, z = S.maxZ + (SINK.z - S.maxZ) * t, c = e.c + (SINK.x - e.c) * t + 0.35 * Math.sin(t * Math.PI);
    const hw = (e.x1 - e.x0) / 2 + (0.55 - (e.x1 - e.x0) / 2) * t;
    return { z, x0: k === 0 ? e.x0 : c - hw, x1: k === 0 ? e.x1 : c + hw, c };
  });
}

/** The cleft's foot as { x, z, r } circles: the two leaning rocks and the dark notch between them stand on the gorge floor, so nothing (not even the 2D flood) may stand inside them. */
export function brookColliders() {
  return [{ x: FALL.x - 1.15, z: FALL.z + 0.05, r: 0.8 }, { x: FALL.x, z: FALL.z - 0.1, r: 0.55 }, { x: FALL.x + 1.15, z: FALL.z + 0.05, r: 0.8 }];
}

/** The cleft and the fall's still picture (so it reads on the lightest tier, which draws no moving fall): a dark notch, two leaning rocks, a pale streaked fall. */
function drawCleft(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const F = FALL, mid = F.y + F.height / 2;
  kit.put('dark', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.5, F.height + 0.4, 0.16), F.x, mid, F.z - 0.16), DARK, 0));
  for (const [side, salt] of [[-1, 11], [1, 12]]) {
    lump(kit, M, [F.x + side * 1.15, F.y + 1.9, F.z + 0.05, 0.9], salt, { sy: 2.4, hex: 0x7a6c5c, detail: 1, squash: 0.85 });
    lump(kit, M, [F.x + side * 1.05, F.y + 4.6, F.z - 0.05, 0.62], salt + 20, { sy: 1.9, hex: 0x857563, detail: 0 });
    kit.put('dark', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.28, F.height * 0.8, 0.06), F.x + side * 0.58, F.y + F.height * 0.42, F.z + 0.02), WET, 0)); // the wet rock down both sides
  }
  const g = new THREE.PlaneGeometry(F.width * 0.82, F.height, 4, 12).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = Math.round((p.getX(i) / F.width + 0.5) * 4), v = p.getY(i) / F.height + 0.5;
    c.setHex(0xdfeee9).lerp(new THREE.Color(0x7fb0aa), hash01(u, Math.round(v * 12), 303) * 0.55 * (1 - v * 0.4));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  g.computeVertexNormals();
  kit.put('water', M.paint, K.place(g, F.x, mid, F.z - 0.04), { noCast: true });
}

/** A dark mouth where the stream goes in under a leg, or comes out: a half-round of shadow in the leg's face, a boulder each side. `out` +1 on the side it leaves. */
function drawMouth(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number }} */ k, /** @type {number} */ salt) {
  const dx = k.x1 - k.x0, dz = k.z1 - k.z0, len = Math.hypot(dx, dz), t = (FALL.x - k.x0) / dx, cz = k.z0 + dz * t, yaw = Math.atan2(-dz / len, dx / len);
  for (const side of [-1, 1]) {
    const nx = (-dz / len) * side, nz = (dx / len) * side, off = k.width / 2 + 0.4, e = streamEdges(S, cz + nz * off);
    const x = e.c + nx * off, z = cz + nz * off, w = Math.max(0.9, (e.x1 - e.x0) / 2 + 0.25);
    kit.put('dark', M.paint, K.paint(K.place(new THREE.CircleGeometry(w, 12, 0, Math.PI), x, P.PIT, z, { yaw: yaw + (nz > 0 ? Math.PI : 0) }), DARK, 0));
    for (const s of [-1, 1]) lump(kit, M, [x + (dx / len) * s * (w + 0.55), P.PIT + 0.35, z + (dz / len) * s * (w + 0.55) + nz * 0.2, 0.72 + 0.25 * hash01(salt, side + s, 304)], salt + side * 3 + s, { detail: 1, squash: 0.8 });
  }
}

/** Stones along both banks (none at the crossings, where the legs' rock stands), a dark wet margin on each side, moss on a few. */
function drawBanks(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const under = (/** @type {number} */ z) => (z > 9.2 && z < 12.4) || (z > 15.5 && z < 18.7);
  /** @type {{ z: number, xa: number, xb: number }[][]} */ const wet = [[], []];
  const all = [...poolRows(), ...Array.from({ length: 33 }, (_, k) => { const z = S.minZ + ((S.maxZ - S.minZ) * k) / 32; return { z, ...streamEdges(S, z) }; }), ...runRows()];
  for (const r of all) { wet[0].push({ z: r.z, xa: r.x0 - 0.42, xb: r.x0 + 0.04 }); wet[1].push({ z: r.z, xa: r.x1 - 0.04, xb: r.x1 + 0.42 }); }
  for (const w of wet) kit.put('dark', M.paint, K.paint(band(w, P.PIT + 0.035), WET, 0));
  let i = 0;
  for (let z = FALL.z + 0.4; z < SINK.z - 1; z += 0.75 + 0.5 * hash01(Math.round(z * 4), 5, 305)) {
    if (under(z)) continue;
    const r = all.reduce((b, q) => (Math.abs(q.z - z) < Math.abs(b.z - z) ? q : b));
    for (const side of [0, 1]) {
      const h = hash01(i, side, 306), x = side ? r.x1 + 0.08 + 0.2 * h : r.x0 - 0.08 - 0.2 * h, s = 0.18 + 0.24 * hash01(i, side + 2, 307);
      lump(kit, M, [x, P.PIT + 0.06, z, s], 400 + i * 2 + side, { hex: h > 0.78 ? MOSS : h > 0.4 ? 0x9a8b78 : 0x7c6e5e, squash: 0.55 });
    }
    i++;
  }
}

/** The boulder choke at the run-out's end: big rocks heaped across the bed, a dark gap between them where the water goes down out of sight. */
function drawChoke(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  kit.put('dark', M.paint, K.paint(K.place(new THREE.CircleGeometry(0.75, 10), SINK.x, P.PIT + 0.06, SINK.z + 0.35, { pitch: -Math.PI / 2, sx: 1.4 }), DARK, 0));
  [[-2.0, 0.6, 1.7], [-0.3, 1.9, 1.5], [1.6, 0.9, 1.9], [3.2, 0.1, 1.3], [-3.4, -0.4, 1.2], [0.7, 3.4, 1.6], [-1.8, 3.0, 1.25]].forEach(([dx, dz, r], j) =>
    lump(kit, M, [SINK.x + dx, P.PIT + r * 0.45, SINK.z + dz, r], 500 + j, { detail: 1, squash: 0.78, hex: j % 3 ? ROCK : 0x76695a }));
}

/** The whole course, into the kit's buckets. */
export function drawBrook(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const [o2, o1] = OUTFLOWS;
  kit.put('water', M.paint, streamSheet(S, WY, [{ z: S.minZ, s: 0.55, reach: 1.2 }, { z: o2, s: 0.85, reach: 1.5 }, { z: o1, s: 0.85, reach: 1.5 }]), { noCast: true });
  kit.put('water', M.paint, waterRibbon(poolRows(), WY - 0.004, [], [{ z: FALL.z, s: 1, reach: 1.7 }]), { noCast: true });
  kit.put('water', M.paint, waterRibbon(runRows(), WY - 0.004, riffles({ minZ: S.maxZ, maxZ: SINK.z + 1 }), [{ z: SINK.z, s: 0.95, reach: 2.2 }]), { noCast: true });
  drawCleft(kit, M);
  const strips = P.trailStrips();
  drawMouth(kit, M, strips[4], 600); // leg 2
  drawMouth(kit, M, strips[2], 620); // leg 1
  drawBanks(kit, M);
  drawChoke(kit, M);
}
