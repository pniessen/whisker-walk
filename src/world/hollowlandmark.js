// Harvest Hollow beauty pass: the landmark (Burdock's burrow under the great oak) and the built things beside the path, in ONE merged mesh (hollow-lm:all), no collider, no light, no motion (reduced motion is the same still frame).
//   The burrow: a lumpy grass skin over the plain mound (patches of dry grass, moss on the shaded side, worn earth round the door), tufts of dry grass, two oak roots running up its flank, toadstools at its foot, and a round PLANK door
//   (boards of uneven width, iron straps, a knob) set on the mound's own slope, in a timber lining, so the doorway is whole instead of half buried; the fitted stones of the rock-and-bark pass sit round it (doorFrame()).
//   The oak: four limbs under the crown, a ragged fringe of small gold, orange and red leaf clusters, bracket fungi on the trunk and a rope swing with a plank seat. The scarecrow: patches, a rope belt, a hat band, straw at the cuffs.
// Part of the lazy stage: hollowstageb.js calls draw; the life hook calls thin() with the tier (LOW keeps about half, LITE only the plain door). Seeded only (hash01): no random number, no clock.
import * as THREE from 'three';
import * as P from './hollowplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

export const LM = Object.freeze({ tufts: 22, toadstools: 3, planks: 7, fringe: 12, limbs: 4, name: 'hollow-lm:all', skin: 'hollow-lm:skin' });
const MOUND_SQUASH = 0.72;
const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const GRASS_A = col(0x879a3a), GRASS_B = col(0xa8aa46), MOSS = col(0x5a7c2e), EARTH = col(0x7a5634), STRAW = col(0xc9b060), CLOVER = col(0x6c9a3c);

/** The door, on the mound's own slope: its centre, its tilt back from upright (radians) and its radius. A plane touching the dome at the centre lies outside it everywhere (the dome is convex). */
export function doorFrame() {
  const B = P.BURROW, yc = 0.6, a = B.r, b = MOUND_SQUASH * B.r;
  const rho = a * Math.sqrt(Math.max(0, 1 - (yc / b) ** 2)); // the dome's horizontal reach at that height
  const phi = Math.atan2(yc / (b * b), rho / (a * a)); // how far the surface is tilted back from upright
  return Object.freeze({ cx: B.x, cy: yc + 0.04 * Math.sin(phi), cz: B.z + rho + 0.04 * Math.cos(phi), phi, R: B.doorR });
}
/** A point in the door's plane: `px` to the right, `py` up the slope, `pn` out of it (metres). */
function onDoor(/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pn = 0) {
  const F = doorFrame(), s = Math.sin(F.phi), c = Math.cos(F.phi);
  return /** @type {[number, number, number]} */ ([F.cx + px, F.cy + py * c + pn * s, F.cz - py * s + pn * c]);
}
export { onDoor };

/** An indexed grid of positions and colours made into a smooth, non-indexed geometry with every attribute a merge needs. */
function finish(/** @type {number[]} */ pos, /** @type {number[]} */ colr, /** @type {number[]} */ idx, /** @type {number[] | null} */ uv = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const out = g.toNonIndexed();
  g.dispose();
  if (!uv) out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

/** A round limb or root: `pts` are [x, y, z] along it, `rad` the radius at each, `colorAt(k, i)` the colour of vertex i of ring k. */
function tube(/** @type {number[][]} */ pts, /** @type {number[]} */ rad, /** @type {number} */ sides, /** @type {(k: number, i: number) => THREE.Color} */ colorAt) {
  const /** @type {number[]} */ pos = [], /** @type {number[]} */ colr = [], /** @type {number[]} */ idx = [];
  pts.forEach((p, k) => {
    const q = pts[Math.min(k + 1, pts.length - 1)], o = pts[Math.max(k - 1, 0)];
    const t = new THREE.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
    const side = new THREE.Vector3().crossVectors(t, Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(side, t).normalize();
    for (let i = 0; i < sides; i++) {
      const th = (i / sides) * Math.PI * 2, wob = 1 + 0.08 * (hash01(i, k, Math.round(p[0] * 7 + p[2] * 3)) - 0.5);
      pos.push(p[0] + (side.x * Math.cos(th) + up.x * Math.sin(th)) * rad[k] * wob, p[1] + (side.y * Math.cos(th) + up.y * Math.sin(th)) * rad[k] * wob, p[2] + (side.z * Math.cos(th) + up.z * Math.sin(th)) * rad[k] * wob);
      const c = colorAt(k, i);
      colr.push(c.r, c.g, c.b);
    }
  });
  for (let k = 0; k < pts.length - 1; k++) for (let i = 0; i < sides; i++) {
    const a = k * sides + i, b = k * sides + ((i + 1) % sides), d = (k + 1) * sides + i, e = (k + 1) * sides + ((i + 1) % sides);
    idx.push(a, d, b, b, d, e);
  }
  return finish(pos, colr, idx);
}

const angDiff = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** A point on the mound at angle `a` (0 east, pi/2 south) and polar angle `psi` (0 the top, pi/2 the foot), local to the mound's middle; `d` metres out along its normal. */
function dome(/** @type {number} */ a, /** @type {number} */ psi, d = 0) {
  const r = P.BURROW.r, sp = Math.sin(psi), cp = Math.cos(psi);
  const x = r * sp * Math.cos(a), y = MOUND_SQUASH * r * cp, z = r * sp * Math.sin(a);
  const n = new THREE.Vector3(sp * Math.cos(a) / r, cp / (MOUND_SQUASH * r), sp * Math.sin(a) / r).normalize();
  return /** @type {[number, number, number]} */ ([x + n.x * d, y + n.y * d, z + n.z * d]);
}
/** The mound's height at world (x, z), 0 off it. */
function moundY(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.BURROW, rho = Math.hypot(x - B.x, z - B.z);
  return rho >= B.r ? 0 : MOUND_SQUASH * B.r * Math.sqrt(1 - (rho / B.r) ** 2);
}

/** The grass skin over the mound: a lumpy dome a hand outside the plain one (never inside it), flat where the door is, painted in patches (vertex colour) and in blades (the map). */
function moundSkin(/** @type {number} */ around, /** @type {number} */ rows) {
  const B = P.BURROW, /** @type {number[]} */ pos = [], /** @type {number[]} */ colr = [], /** @type {number[]} */ idx = [], /** @type {number[]} */ uv = [], c = new THREE.Color();
  const paint = (/** @type {number} */ a, /** @type {number} */ psi) => {
    const patch = 0.5 + 0.5 * Math.sin(a * 2.3 + 1.1) * Math.cos(psi * 3.1 + a);
    c.copy(GRASS_A).lerp(GRASS_B, Math.min(1, patch * 1.1 + 0.35 * hash01(Math.round(a * 8), Math.round(psi * 8), 601) - 0.15));
    c.lerp(STRAW, 0.6 * Math.max(0, Math.sin(a * 5 + psi * 4)) * (0.4 + hash01(Math.round(a * 9), Math.round(psi * 9), 602)));
    c.lerp(CLOVER, 0.45 * Math.max(0, Math.cos(a * 7 - psi * 6)));
    c.lerp(MOSS, Math.min(0.85, Math.max(0, -Math.sin(a)) * (0.45 + psi * 0.55))); // the shaded north
    const door = Math.max(0, 1 - angDiff(a, Math.PI / 2) / 0.9) * Math.max(0, (psi - 0.7) / 0.8); // worn earth round the door
    c.lerp(EARTH, Math.min(0.85, door * 1.1 + (psi > 1.5 ? 0.22 : 0)));
    c.multiplyScalar(0.88 + 0.2 * hash01(Math.round(a * 31), Math.round(psi * 31), 603));
    colr.push(c.r, c.g, c.b);
  };
  const lumpAt = (/** @type {number} */ a, /** @type {number} */ psi) => {
    const lump = 0.5 + 0.5 * Math.sin(a * 5 + psi * 7 + 1.3) * Math.cos(a * 3 - psi * 4);
    const nearDoor = psi > 0.8 ? Math.min(1, Math.max(0, (angDiff(a, Math.PI / 2) - 0.35) / 0.35)) : 1;
    return 0.03 + 0.08 * lump * nearDoor;
  };
  const W = around + 1; // one extra column, so the map does not smear across the seam
  for (let j = 0; j <= rows; j++) {
    const psi = (j / rows) * (Math.PI / 2);
    for (let i = 0; i < W; i++) {
      const a = ((i % around) / around) * Math.PI * 2, foot = j === rows;
      const p = dome(a, psi, foot ? 0.07 + 0.03 * hash01(i % around, 1, 604) : lumpAt(a, psi));
      pos.push(p[0], foot ? p[1] - 0.05 : p[1], p[2]);
      uv.push((i / around) * 5, psi * 2.4);
      paint(a, Math.max(psi, 0.2));
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < around; i++) {
    const a = j * W + i, b = a + 1, d = a + W, e = d + 1;
    if (j > 0) idx.push(a, b, d);
    idx.push(b, e, d);
  }
  const g = finish(pos, colr, idx, uv);
  g.translate(B.x, 0, B.z);
  return g;
}

let grassMap = /** @type {THREE.DataTexture | null} */ (null);
/** The mound's grass map (128 x 128, tiling, darken-only): short blades in two lengths, a few pale straw ones, clover specks and a little bare earth. Made from numbers, no canvas, no random. */
function grassTexture() {
  if (grassMap) return grassMap;
  const S = 128, d = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { const v = Math.round(255 * (0.8 + 0.1 * hash01(i % S, Math.floor(i / S), 720))); d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = Math.round(v * 0.9); d[i * 4 + 3] = 255; }
  const put = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ v, /** @type {number} */ tint) => { const i = ((y + S) % S * S + (x + S) % S) * 4; d[i] = Math.round(d[i] * v * tint); d[i + 1] = Math.round(d[i + 1] * v); d[i + 2] = Math.round(d[i + 2] * v * tint); };
  for (let k = 0; k < 330; k++) { // blades: a short bent stroke, dark at its root
    const x = Math.floor(hash01(k, 1, 721) * S), y = Math.floor(hash01(k, 2, 722) * S), len = 5 + Math.floor(hash01(k, 3, 723) * 9), bend = (hash01(k, 4, 724) - 0.5) * 0.5, pale = hash01(k, 5, 725) < 0.2;
    for (let t = 0; t < len; t++) { const f = t / len; put(Math.round(x + bend * t), y - t, pale ? 1 : 0.62 + 0.36 * f, pale ? 1.05 : 0.92); if (!pale && len > 9) put(Math.round(x + bend * t) + 1, y - t, 0.8 + 0.2 * f, 1); }
  }
  for (let k = 0; k < 70; k++) { const x = Math.floor(hash01(k, 6, 726) * S), y = Math.floor(hash01(k, 7, 727) * S); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0]]) put(x + dx, y + dy, 0.55, 0.9); } // clover shade
  const tex = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return (grassMap = tex);
}

/** Where the dry-grass tufts stand: on the mound's flank and round its foot, never in front of the door, off the paths. Local to nothing: world x, z, the ground height and the lean. */
export function tuftPlan() {
  const B = P.BURROW, out = /** @type {{ x: number, y: number, z: number, a: number, psi: number }[]} */ ([]);
  for (let tries = 0; out.length < LM.tufts && tries < 200; tries++) {
    const a = hash01(tries, 1, 610) * Math.PI * 2, psi = 0.3 + hash01(tries, 2, 611) * 1.2;
    if (angDiff(a, Math.PI / 2) < 0.8) continue;
    const p = dome(a, psi), x = B.x + p[0], z = B.z + p[2];
    if (P.pathGap(x, z) < 0.5) continue;
    out.push({ x: Math.round(x * 100) / 100, y: Math.round(p[1] * 100) / 100, z: Math.round(z * 100) / 100, a, psi });
  }
  return out;
}

/** The toadstools at the mound's foot (off the paths, clear of the step), seeded. */
export function toadPlan() {
  const B = P.BURROW, out = /** @type {{ x: number, z: number, r: number }[]} */ ([]);
  for (let t = 0; t < 60 && out.length < LM.toadstools; t++) {
    const a = hash01(t, 3, 620) * Math.PI * 2, d = B.r + 0.15 + hash01(t, 4, 621) * 0.5;
    const x = B.x + Math.cos(a) * d, z = B.z + Math.sin(a) * d;
    if (P.pathGap(x, z) < 0.7 || Math.hypot(x - B.x, z - (B.z + B.r * 0.86 + 0.55)) < 1.3) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.6)) continue;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: 0.09 + hash01(t, 5, 622) * 0.05 });
  }
  return out;
}

const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);
const WOODS = [0x7a5430, 0x6c4a2c, 0x86603a, 0x5e4128, 0x8a7050];

/** @param {K.Kit} kit @param {K.Mats} M @param {number} level */
function drawTufts(kit, M, level) {
  const tones = [0xc9b060, 0xb8a850, 0x9aa844, 0xd2b866];
  tuftPlan().forEach((t, i) => {
    if (!keep(i, level)) return;
    for (let k = 0; k < 3; k++) {
      const h = 0.3 + 0.28 * hash01(i, k, 630), lean = 0.2 + 0.4 * hash01(i, k, 631), az = t.a + (hash01(i, k, 632) - 0.5) * 2.2;
      const g = new THREE.ConeGeometry(0.032, h, 3, 1, true);
      g.translate(0, h / 2, 0);
      kit.put('all', M.paint, K.paint(K.place(g, t.x + (k - 1) * 0.05, t.y - 0.03, t.z + (k % 2) * 0.05, { roll: -lean, yaw: -az }), tones[(i + k) % 4], hash01(i, k, 633) - 0.5));
    }
  });
}

/** @param {K.Kit} kit @param {K.Mats} M @param {number} level */
function drawToadstools(kit, M, level) {
  toadPlan().forEach((t, i) => {
    if (!keep(i, level)) return;
    const h = t.r * 2.2;
    kit.put('all', M.paint, K.paint(K.place(new THREE.CylinderGeometry(t.r * 0.28, t.r * 0.36, h, 5, 1, true), t.x, h / 2, t.z), 0xe8dcc0, 0));
    kit.put('all', M.paint, K.paint(K.place(new THREE.SphereGeometry(t.r, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2), t.x, h * 0.95, t.z, { sy: 0.8 }), 0xc23a2a, hash01(i, 1, 640) - 0.5));
    for (let s = 0; s < 2; s++) { // white spots on the cap
      const a = hash01(i, s, 641) * 6.28, pr = t.r * 0.62;
      kit.put('all', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(t.r * 0.18, 0), t.x + Math.cos(a) * pr, h * 0.95 + t.r * 0.52, t.z + Math.sin(a) * pr, { sy: 0.6 }), 0xf4ecd8, 0));
    }
  });
}

/** Two roots from the oak's foot across the grass and up the mound's west flank. */
function drawRoots(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ level) {
  const B = P.BURROW, O = P.GREAT_OAK;
  [[0.2, 1.5, 0.0], [0.75, 1.5, -0.55]].forEach(([dz0, psi, da], r) => {
    if (!keep(r, level) && r > 0) return;
    const a = Math.PI + da, end = dome(a, psi), ex = B.x + end[0], ez = B.z + end[2];
    const sx = O.x + 0.55, sz = O.z + dz0;
    const pts = [], rad = [];
    for (let k = 0; k <= 6; k++) {
      const u = k / 6, x = sx + (ex - sx) * u + Math.sin(u * 5 + r) * 0.25 * (1 - u), z = sz + (ez - sz) * u + Math.cos(u * 4 + r) * 0.2 * (1 - u), rr = 0.12 - 0.06 * u;
      pts.push([x, Math.max(moundY(x, z) + 0.01, 0.02) + rr * 0.05, z]);
      rad.push(rr);
    }
    kit.put('all', M.paint, tube(pts, rad, 5, (k, i) => col(0x6b4a2e).lerp(col(0x8a6a44), 0.5 * hash01(i, k, 650 + r)).lerp(MOSS, k > 3 ? 0.25 : 0)));
  });
}

/** The round plank door in its timber lining, with the plain disc behind it. */
function drawDoor(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ level) {
  const F = doorFrame(), R = F.R + 0.02, n = level >= 1 ? LM.planks : 4;
  const at = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pn, o = {}) => { const p = onDoor(px, py, pn); return K.place(g, p[0], p[1], p[2], { pitch: -F.phi, ...o }); };
  const lining = new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.5, 14, 1, true);
  const lp = onDoor(0, 0, -0.18);
  kit.put('all', M.paint, K.paint(K.place(lining, lp[0], lp[1], lp[2], { pitch: Math.PI / 2 - F.phi }), 0x4a3320, 0));
  kit.put('all', M.paint, K.paint(at(new THREE.CircleGeometry(R + 0.01, 14), 0, 0, 0.015), 0x1f140d, 0));
  const w = Array.from({ length: n }, (_, i) => 0.8 + 0.5 * hash01(i, n, 660)), sum = w.reduce((a, b) => a + b, 0);
  let x0 = -R;
  w.forEach((wi, i) => {
    const wd = (wi / sum) * 2 * R, xm = x0 + wd / 2, far = Math.max(Math.abs(x0), Math.abs(x0 + wd)), mid = Math.abs(xm) + (far - Math.abs(xm)) * 0.75;
    const hh = Math.max(0.2, 2 * Math.sqrt(Math.max(0, R * R - mid * mid)));
    kit.put('all', M.paint, K.paint(at(new THREE.BoxGeometry(wd - 0.015, hh, 0.06), xm, 0, 0.05), WOODS[Math.floor(hash01(i, n, 661) * WOODS.length)], hash01(i, 1, 662) - 0.5));
    x0 += wd;
  });
  if (level < 1) return;
  for (const py of [-0.3, 0.3]) { // iron straps across the boards, with a round head at the hinge end
    const half = Math.sqrt(R * R - py * py) * 0.93;
    kit.put('all', M.paint, K.paint(at(new THREE.BoxGeometry(half * 2, 0.07, 0.025), 0, py, 0.09), 0x2c2a28, 0));
    kit.put('all', M.paint, K.paint(at(new THREE.OctahedronGeometry(0.05, 0), -half, py, 0.09, { sz: 0.6 }), 0x2c2a28, 0));
  }
  kit.put('all', M.paint, K.paint(at(new THREE.IcosahedronGeometry(0.055, 0), 0.24, 0, 0.1), 0xb8893a, 0)); // a brass knob
}

/** The plain door (LITE): a dark disc and a timber ring, on the slope. */
function drawPlainDoor(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const F = doorFrame(), p = onDoor(0, 0, 0.03);
  kit.put('all', M.paint, K.paint(K.place(new THREE.CircleGeometry(F.R, 12), p[0], p[1], p[2], { pitch: -F.phi }), 0x1f140d, 0));
  kit.put('all', M.paint, K.paint(K.place(new THREE.TorusGeometry(F.R + 0.04, 0.07, 4, 12), p[0], p[1], p[2] + 0.01, { pitch: -F.phi }), 0x7a5430, 0));
}

/** The oak: limbs under the crown, the ragged leaf fringe, bracket fungi and the rope swing. */
function drawOak(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ level) {
  const O = P.GREAT_OAK, s = O.s, trunkR = (/** @type {number} */ h) => 0.8 - 0.05 * h;
  const bark = (/** @type {number} */ seed) => (/** @type {number} */ k, /** @type {number} */ i) => col(0x5e4128).lerp(col(0x8a6a44), 0.5 * hash01(i, k, seed)).lerp(MOSS, 0.12 * hash01(k, i, seed + 1));
  const dirs = [[0.9, 0.4], [-0.3, -0.95], [0.7, -0.7], [-0.9, 0.35]];
  dirs.slice(0, LM.limbs).forEach(([dx, dz], i) => {
    if (!keep(i, level)) return;
    const y0 = 4.2 + 0.45 * i, pts = [], rad = [];
    for (let k = 0; k < 4; k++) { const d = 0.4 + k * 1.15; pts.push([O.x + dx * d, y0 + k * (0.55 - 0.1 * i) + 0.05 * k * k, O.z + dz * d]); rad.push(0.3 - k * 0.06); }
    kit.put('all', M.paint, tube(pts, rad, 6, bark(670 + i)));
  });
  // the ragged fringe: small clusters half sunk in the underside of the crown's masses
  const masses = [[0, 3.1, 0, 1.55], [0.85, 2.55, 0.35, 1.05], [-0.8, 2.7, -0.5, 1.15], [0.2, 2.35, -0.95, 0.95], [-0.45, 2.4, 0.85, 1.0]].slice(0, 4);
  const tones = [0xd8782c, 0xc84c30, 0xeab640, 0xe0a830, 0xcf6a2a];
  for (let f = 0; f < LM.fringe; f++) {
    if (!keep(f, level)) continue;
    const m = masses[f % masses.length], a = hash01(f, 1, 680) * Math.PI * 2, rr = m[3] * s * 0.86;
    const cx = O.x + m[0] * s + Math.cos(a) * rr * 0.8, cy = m[1] * s - rr * (0.4 + 0.3 * hash01(f, 2, 681)), cz = O.z + m[2] * s + Math.sin(a) * rr * 0.8;
    kit.put('all', M.paint, K.paint(K.blob(cx, cy, cz, 0.45 + 0.35 * hash01(f, 3, 682), 690 + f, { detail: 0, squash: 0.85 }), tones[f % tones.length], hash01(f, 4, 683) * 2 - 1));
  }
  for (let b = 0; b < 3; b++) { // bracket fungi on the sunny south-east face, half sunk in the bark
    if (!keep(b, level)) continue;
    const h = 1.1 + b * 0.55, a = 0.5 + b * 0.55, R = trunkR(h) * 1.12;
    kit.put('all', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.26 - b * 0.03, 6, 3), O.x + Math.sin(a) * R, h, O.z + Math.cos(a) * R, { sy: 0.28, yaw: a }), b % 2 ? 0xe6d6a8 : 0xd29a46, 0));
  }
  if (level < 1) return;
  // the rope swing: a limb to the south, two ropes, a plank seat
  const d = new THREE.Vector2(-0.2, 1).normalize(), tip = [O.x + d.x * 2.9, 4.95, O.z + d.y * 2.9];
  const limb = [[O.x + d.x * 0.4, 4.2, O.z + d.y * 0.4], [O.x + d.x * 1.3, 4.45, O.z + d.y * 1.3], [O.x + d.x * 2.1, 4.75, O.z + d.y * 2.1], tip];
  kit.put('all', M.paint, tube(limb, [0.32, 0.26, 0.2, 0.13], 6, bark(700)));
  const seatY = 0.55;
  for (const off of [-0.25, 0.25]) {
    const x = tip[0] + d.x * (off - 0.25), z = tip[2] + d.y * (off - 0.25), top = 4.75 + (off + 0.25) * 0.4;
    kit.put('all', M.paint, tube([[x, top, z], [x, (top + seatY) / 2, z], [x, seatY, z]], [0.014, 0.014, 0.014], 4, () => col(0xb89a68)));
  }
  kit.put('all', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.6, 0.045, 0.2), tip[0] - d.x * 0.25, seatY - 0.02, tip[2] - d.y * 0.25, { yaw: Math.atan2(-d.y, d.x) }), 0x8a6a44, 0));
}

/** The scarecrow's patched coat, rope belt, hat band and straw at the cuffs (offsets turned with the figure). */
function drawScarecrow(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ level) {
  const { x, z, yaw } = P.SCARECROW, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const at = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ dx, /** @type {number} */ y, /** @type {number} */ dz) => K.place(g, x + dx * cs + dz * sn, y, z - dx * sn + dz * cs, { yaw });
  [[-0.14, 1.62, 0.16, 0.16, 0xd8a838], [0.12, 1.3, 0.18, 0.2, 0x8c4a3a], [-0.1, 1.2, 0.12, 0.12, 0x5c8a5a]].forEach(([dx, y, w, h, c], i) => {
    if (keep(i, level)) kit.put('all', M.paint, K.paint(at(new THREE.BoxGeometry(w, h, 0.02), dx, y, 0.16), c, 0));
  });
  kit.put('all', M.paint, K.paint(at(new THREE.BoxGeometry(0.58, 0.05, 0.34), 0, 1.07, 0), 0xb89a68, 0)); // the rope belt
  kit.put('all', M.paint, K.paint(at(new THREE.CylinderGeometry(0.265, 0.27, 0.07, 10), 0, 2.4, 0), 0xb8402c, 0)); // the hat band
  if (level < 1) return;
  for (let k = 0; k < 8; k++) { // straw out of the cuffs and the collar
    const side = k < 4 ? 1 : -1, g = new THREE.ConeGeometry(0.03, 0.22, 3, 1, true);
    g.translate(0, 0.11, 0);
    const o = at(g, side * (0.78 + 0.03 * (k % 4)), 1.69 + 0.04 * (k % 3) - 0.05, 0.05 * (k % 2 ? 1 : -1));
    kit.put('all', M.paint, K.paint(o, 0xe6cf8a, hash01(k, 1, 710) - 0.5));
  }
}

/** @param {number} level */
function make(level) {
  const M = K.hollowMaterials(), kit = K.createKit('hollow-lm');
  if (level <= 0) drawPlainDoor(kit, M);
  else {
    const gm = /** @type {THREE.MeshStandardMaterial} */ (M.paint).clone();
    gm.map = grassTexture(); // the blades: it multiplies the vertex colours
    kit.put('skin', gm, level >= 1 ? moundSkin(24, 8) : moundSkin(16, 5));
    drawTufts(kit, M, level);
    drawToadstools(kit, M, level);
    drawRoots(kit, M, level);
    drawDoor(kit, M, level);
    drawOak(kit, M, level);
    drawScarecrow(kit, M, level);
  }
  return kit.meshes().map((m) => { m.userData.noCast = true; m.castShadow = false; return m; });
}

/** Adds the landmark mesh to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene) { for (const m of make(1)) scene.add(m); }

/** The tier's share: LITE (bare) only the plain door, LOW about half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** Re-draws the mesh for the tier (the life hook calls it once, when the walk starts). */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === LM.name || o.name === LM.skin) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
