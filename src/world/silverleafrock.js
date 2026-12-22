// SILVERLEAF, ROCK AND BARK (2 of 2): the stone of the east rock face (bedded limestone: each boulder two layers, a pale cap with lichen on it; the face itself stepped in ledges), the olive trunks (roots that
// flare into the ground, dark furrows down the bark), the boat's planks, the quay crates' slats and lichen on the fallen drums. Limestone, olive and lichen belong together on a dry coast like this one.
// Look only: no collider, no light, nothing moves. Same every walk (hash01 of a piece's place). The solid pieces go to the rock bucket (casts), the skin to the weather bucket (does not).
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './silverleafplan.js';
import { greeceY, surfaceY, QUAY_Y } from './silverleafheight.js';
import { keep, frame, quad, patch, ashlar, gradient, shade, jittered } from './silverleafweathkit.js';

/** @typedef {import('./silverleafweathkit.js').Sink} Sink */

/** A faceted rock block: an n-sided prism (radius rb at the foot, rt at the top, height h, stretched sx by sz, turned yaw) with its points pushed about by hash01, flat-shaded, no floor. */
export function rockPrism(/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ rb, /** @type {number} */ rt, /** @type {number} */ h, /** @type {number} */ seed, /** @type {number} */ hex, { n = 6, sx = 1, sz = 1, yaw = 0 } = {}) {
  const src = new THREE.CylinderGeometry(rt, rb, h, n, 1, false).toNonIndexed();
  const keepV = src.attributes.position.count - n * 3; // the floor's triangles are the last n: left off
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) { const a = src.attributes[name]; g.setAttribute(name, new THREE.BufferAttribute(a.array.slice(0, keepV * a.itemSize), a.itemSize)); }
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.round(x * 40) + seed, r = Math.round(z * 40);
    const k = 0.76 + 0.46 * hash01(q, r, seed + (y > 0 ? 1 : 2));
    p.setXYZ(i, x * k * sx, y + (y > 0 ? (hash01(q, r, seed + 3) - 0.4) * 0.3 * h : 0), z * k * sz);
  }
  if (yaw) g.rotateY(yaw);
  g.translate(cx, cy, cz);
  g.computeVertexNormals();
  return gradient(K.paint(g, hex), jittered(hex, hash01(cx, cz, seed + 4) - 0.5), shade(hex, 0.66), 0.85); // darker towards the foot, as a rock is where it has stood in damp
}
/** A flat ragged polygon lying on a surface (lichen). */
function flat(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ seed, seg = 5) {
  const g = new THREE.CircleGeometry(r, seg).toNonIndexed().rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getX(i) === 0 && p.getZ(i) === 0 ? 1 : 0.65 + 0.6 * hash01(Math.round(p.getX(i) * 30) + seed, Math.round(p.getZ(i) * 30), seed + 6); p.setXYZ(i, p.getX(i) * k, 0, p.getZ(i) * k); }
  return K.paint(g.translate(x, y, z), hex);
}
const LICHEN = [0xb9b061, 0xa9a88f, 0xcfa35c];

/** One east-face boulder in two layers of bedded limestone (a dark base, a paler cap set a little to one side) with lichen on the cap. x, y the old blob's place, r its radius. */
export function outcrop(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ seed) {
  const s = 100 + Math.round(seed), a = hash01(x, z, 81) * Math.PI * 2, base = y - 0.55;
  const out = [rockPrism(x, base + 0.4 * r, z, r * 1.0, r * 0.7, 0.8 * r, s, 0x8f877a, { n: 5, sx: 1.12, yaw: a })];
  const cx = x + Math.cos(a) * 0.14 * r, cz = z + Math.sin(a) * 0.14 * r, top = base + 0.8 * r + 0.02;
  out.push(rockPrism(cx, top + 0.19 * r, cz, r * 0.72, r * 0.58, 0.38 * r, s + 9, 0xb4ab97, { n: 4, sx: 1.2, yaw: a + 0.6 }));
  out.push(flat(cx - 0.12 * r, top + 0.4 * r, cz + 0.1 * r, 0.2 * r, LICHEN[Math.floor(hash01(x, z, 82) * 3)], s));
  return out;
}

/** The east rock face's strata: a skin of bedded limestone draped over the rise (seven bands of different stone, each pushed out a little by hash01 so the bands read as ledges), in pieces of about 4.6 m (LOW: 9 m). */
function cliff(/** @type {Sink} */ s) {
  const B = P.GREECE_BOUNDS, step = s.level === 'low' ? 11.2 : 5.6, n = Math.ceil(82 / step);
  const edges = [0, 0.1, 0.24, 0.37, 0.52, 0.66, 0.82, 1]; // the bands' edges as shares of the 16 m rise
  const bands = [0xc2b79d, 0x948a76, 0xd1c7ad, 0x867d6b, 0xb8ad94, 0xd6ccb2, 0x9d937f];
  const qOf = (/** @type {number} */ f) => 0.5 - Math.sin(Math.asin(1 - 2 * f) / 3); // where the smooth rise has reached the share f
  const grid = edges.map((f, j) => Array.from({ length: n + 1 }, (_, i) => {
    const x0 = B.maxX + 7 * qOf(f) , z = -41 + i * step + (hash01(i, j, 61) - 0.5) * step * 0.35, x = x0 + (hash01(i, j, 62) - 0.5) * 0.6 * (j > 0 && j < edges.length - 1 ? 1 : 0);
    const dy = (surfaceY(x + 0.1, z) - surfaceY(x - 0.1, z)) / 0.2, ln = Math.hypot(dy, 1), out = (0.1 + 0.42 * hash01(i, j, 63)) * (j > 0 && j < edges.length - 1 ? 1 : 0.1);
    return [x - dy / ln * out, surfaceY(x, z) + out / ln, z];
  }));
  const pos = [], col = [], c = new THREE.Color(), lo = new THREE.Color(), hi = new THREE.Color();
  for (let j = 0; j < edges.length - 1; j++) for (let i = 0; i < n; i++) {
    const t = 0.9 + 0.2 * hash01(i, j, 64), A = grid[j][i], Bq = grid[j][i + 1], C = grid[j + 1][i + 1], D = grid[j + 1][i];
    lo.setHex(bands[j]).multiplyScalar(0.8 * t); hi.setHex(bands[j]).multiplyScalar(1.06 * t);
    for (const [v, up] of /** @type {[number[], number][]} */ ([[A, 0], [Bq, 0], [C, 1], [A, 0], [C, 1], [D, 1]])) { pos.push(...v); c.copy(up ? hi : lo); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
  g.computeVertexNormals();
  s.pts.push({ x: B.maxX + 3, z: 0 });
  return [g];
}

/** The olive trunks: three roots flaring into the ground, two dark furrows down the bark. */
function olives(/** @type {Sink} */ s) {
  const out = /** @type {THREE.BufferGeometry[]} */ ([]);
  P.oliveTrees().forEach((t, i) => {
    if (!keep(s, i)) return;
    const y = greeceY(t.x, t.z), sc = t.s, lean = (hash01(t.x, t.z, 7) - 0.5) * 0.4, a0 = hash01(t.x, t.z, 90) * Math.PI * 2;
    s.pts.push({ x: t.x, z: t.z });
    for (let k = 0; k < (s.level === 'high' ? 4 : 3); k++) { // a root: a short, thick, blunt cone from the trunk's foot, its outer half sunk in the ground
      const g = new THREE.ConeGeometry(0.15 * sc, 0.5 * sc, 6, 1, true).translate(0, 0.25 * sc, 0).rotateZ(-(Math.PI / 2 + 0.4)).translate(0.04 * sc, 0, 0);
      out.push(K.paint(K.place(g, t.x, y + 0.15 * sc, t.z, { yaw: a0 + k * 1.57 + (hash01(t.x, k, 91) - 0.5) * 0.6 }), 0x73654f));
    }
    const k0 = Math.floor(hash01(t.x, t.z, 92) * 6), yb = -0.7 * sc, yt = 0.5 * sc, rAt = (/** @type {number} */ yy) => (0.24 - 0.1 * (yy + 0.75 * sc) / (1.5 * sc)) * sc; // trunk (a 6-sided cone): radius over the height
    for (const f of [0, 3]) { // a furrow lies on a flat face of the six: from the trunk's foot to about the first fork
      const th = (30 + 60 * ((k0 + f) % 6)) * Math.PI / 180, nx = Math.sin(th), nz = Math.cos(th), tx = Math.cos(th), tz = -Math.sin(th), hw = 0.025 * sc;
      const at = (/** @type {number} */ yy, /** @type {number} */ side) => { const d = rAt(yy) * 0.866 + 0.008; return [nx * d + tx * side * hw, yy, nz * d + tz * side * hw]; };
      const c = [at(yb, -1), at(yb, 1), at(yt, 1), at(yt, -1)].flat();
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...c.slice(0, 3), ...c.slice(3, 6), ...c.slice(6, 9), ...c.slice(0, 3), ...c.slice(6, 9), ...c.slice(9, 12)]), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2));
      g.computeVertexNormals();
      out.push(K.paint(K.place(g, t.x, y + 0.7 * sc, t.z, { roll: lean }), 0x4b4132));
    }
  });
  return out;
}

/** The boat's planks, the crates' slats and the lichen on the fallen drums, into the sink's skin. */
function wood(/** @type {Sink} */ s) {
  const { x, z } = P.BOAT, y = QUAY_Y - 0.12, plank = shade(0x8a6a46, 0.9);
  s.pts.push({ x, z: z - 0.1 });
  for (const sd of [-1, 1]) { // each flared side: three planks, a sun-bleached top strake
    const f = frame(s, x + sd * 0.88, y + 0.31, z - 0.1, 0);
    for (const [k, v] of [-0.29, -0.095, 0.1].entries()) {
      const g = K.paint(new THREE.PlaneGeometry(3.14, 0.18).rotateY(sd * Math.PI / 2).translate(sd * 0.054, v + 0.09, 0), shade(plank, [1.04, 0.94, 1.1][k]));
      s.w.push(K.place(g, f.x, f.y, f.z, { roll: sd * 0.12 }));
    }
    s.w.push(K.place(K.paint(new THREE.PlaneGeometry(3.14, 0.08).rotateY(sd * Math.PI / 2).translate(sd * 0.054, 0.26, 0), 0xb4a07c), f.x, f.y, f.z, { roll: sd * 0.12 }));
  }
  for (const [cx, cz] of P.QUAY_PROPS.crates) { // a crate of slats: three boards a side, a dark corner post at each corner
    const yaw = hash01(cx, cz, 4), body = jittered(0x9a7b52, hash01(cx, cz, 5) - 0.5), gy = greeceY(cx, cz);
    s.pts.push({ x: cx, z: cz });
    for (let side = 0; side < 4; side++) {
      const a = yaw + side * Math.PI / 2, f = frame(s, cx + Math.sin(a) * 0.428, gy, cz + Math.cos(a) * 0.428, a);
      for (const [k, v] of [0.005, 0.175, 0.345].entries()) quad(f, 0, v, 0.78, 0.15, 0.003, shade(body, [1.05, 0.92, 1.0][(k + side) % 3]), shade(body, [0.98, 0.88, 0.94][(k + side) % 3]));
      for (const u of [-0.405, 0.405]) quad(f, u, 0, 0.06, 0.5, 0.006, shade(body, 0.7));
    }
  }
  [[-40, -30, 0.4, 1.8, 0.3], [-37.2, -33.2, 0.8, 2.0, -0.6], [-31, -30, 1.2, 2.0, 1.1], [-27, -34, 0.8, 1.6, 0.2], [-42, -35, 0.4, 1.8, -0.3]].forEach(([dx, dz, h, len, yaw], i) => { // the five fallen drums: soil splashed up their lower side; the big ones lichen
    const R = h / 2 + 0.008, side = new THREE.CylinderGeometry(R, R, len * 0.96, 10, 1, true).rotateZ(Math.PI / 2);
    if (keep(s, i)) s.w.push(K.place(gradient(K.paint(side, 0xd4cdb8), jittered(0xd4cdb8, hash01(dx, dz, 12) - 0.5), 0x8f8a72, 0.5), dx, greeceY(dx, dz) + h / 2, dz, { yaw }));
    if (h < 0.8) return;
    for (let k = 0; k < 4; k++) {
      if (!keep(s, i * 4 + k)) continue;
      const a = (hash01(dx, k, 86) - 0.5) * len * 0.7, px = dx + Math.cos(yaw) * a, pz = dz - Math.sin(yaw) * a, gy = greeceY(dx, dz);
      s.w.push(flat(px, gy + h + 0.03, pz, 0.2 + 0.14 * hash01(dx, k, 87), k === 3 ? 0x8b8472 : LICHEN[(i + k) % 3], 300 + i * 4 + k, 6));
    }
  });
}

/** The Tumble Yard's broken wall: its three stumps' south faces laid in courses, with a little moss at the foot. */
function stumps(/** @type {Sink} */ s) {
  [[-33, 1.5, 1.2], [-31.2, 1.3, 0.75], [-29, 1.4, 1.0]].forEach(([x, w, h], i) => {
    const f = frame(s, x, greeceY(x, -36) - 0.3, -36 + 0.275, 0);
    s.pts.push({ x, z: -36 });
    ashlar(f, -w / 2 + 0.03, w / 2 - 0.03, 0, h + 0.3, 0.3, 0.62, 0.014, 0xd6cfbd, 340 + i, undefined, 0.13, 0.5);
    if (keep(s, i + 1)) patch(f, (hash01(x, 1, 88) - 0.5) * w * 0.6, 0.38, 0.14, 0.1, 5, 0.03, 0x7d8c58, 350 + i, 1.2);
  });
}

/** All the solid and skin pieces of the rock-and-bark pass that are not walls: pushes the skin into the sink and returns the solid geometries. */
export function buildRock(/** @type {Sink} */ s) {
  wood(s);
  stumps(s);
  return [...olives(s), ...cliff(s)];
}
