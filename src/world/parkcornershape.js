// City Park nature corners: the shapes (parkcorners.js places them). Every shape is one closed or nearly closed surface with its colour PAINTED into its vertices:
// bark grain, moss on the upper and shaded faces, lichen, cut wood with its growth rings. Nothing here is a loose lump stuck on: a shelf fungus starts inside the wood it grows from,
// a mushroom stands on the stump's own surface, a snail sits on the top it was placed on. Pure geometry: no scene, no clock, no Math.random (noise3 and the callers' seeds only).
import * as THREE from 'three';
import { noise3 } from './rockrelief.js';
import { lin, smoothstep } from './dressing.js';

export const TAU = Math.PI * 2;
/** @typedef {[number, number, number]} V3 */
/** @param {readonly number[]} a @param {readonly number[]} b @param {number} t @returns {V3} */
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** @param {readonly number[]} a @param {number} k @returns {V3} */
export const shade = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/** The painted colours (linear). Moss is yellow-green and a shade darker than the lawn so it reads against it. */
export const TONE = {
  bark: lin(0x6c5139), barkLight: lin(0x8d6f4c), barkGrey: lin(0x74695a), barkDark: lin(0x3f2d20),
  moss: lin(0x6e9a34), mossLight: lin(0x94b84a), mossDeep: lin(0x4d7c2c), lichen: lin(0x9aa97a),
  sap: lin(0xd8bb8c), ring: lin(0xb48a58), heart: lin(0x80583a), core: lin(0x5e3f28),
  shelfTop: lin(0x6e4020), shelfMid: lin(0xa86a28), shelfRim: lin(0xe2cc98), shelfUnder: lin(0xe0d2ac),
  honey: lin(0xc9923e), honeyDark: lin(0x8c5c28), stalk: lin(0xe6d8b0),
  shellA: lin(0x9c6c3c), shellB: lin(0xe8d4a4), body: lin(0xcdbf9f), acorn: lin(0xa5702f), acornCap: lin(0x6f5030),
  stone: lin(0x8f8a7e), stoneLo: lin(0x6f6b62), stoneHi: lin(0xaaa597),
};

/** A grid surface: rows + 1 rings of `cols` points, `at(i, j)` gives each point; wraps round at the last column. Indexed, outward after `outward`. */
export function surface(/** @type {number} */ rows, /** @type {number} */ cols, /** @type {(i: number, j: number) => V3} */ at, wrap = true) {
  const pos = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  for (let i = 0; i <= rows; i++) for (let j = 0; j < cols; j++) pos.push(...at(i, j));
  const jn = wrap ? cols : cols - 1;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < jn; j++) {
      const a = i * cols + j, b = i * cols + ((j + 1) % cols), c = (i + 1) * cols + j, d = (i + 1) * cols + ((j + 1) % cols);
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** Turns the triangles about if most of them face toward `c` (so the surface points outward from it). */
export function outward(/** @type {THREE.BufferGeometry} */ g, /** @type {readonly number[]} */ c) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  let s = 0;
  for (let i = 0; i < p.count; i++) s += (p.getX(i) - c[0]) * n.getX(i) + (p.getY(i) - c[1]) * n.getY(i) + (p.getZ(i) - c[2]) * n.getZ(i);
  if (s < 0 && g.index) {
    const a = g.index.array;
    for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
  }
  return g;
}

/** Moves a part into the corner's frame, lights it by its own smooth normals and paints it: `paint(x, y, z, nx, ny, nz)` gives a linear colour from the finished world position and normal. */
export function finish(/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Matrix4} */ m, /** @type {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => readonly number[]} */ paint, flat = false) {
  g.applyMatrix4(m);
  g.computeVertexNormals();
  const out = g.index ? g.toNonIndexed() : g;
  if (flat) out.computeVertexNormals();
  const p = out.attributes.position, n = out.attributes.normal, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) col.set(paint(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)), i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.deleteAttribute('uv');
  return out;
}

/** The frame a corner is built in: local +x runs along its long side, local +z faces the walk. */
export function frameAt(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(1, 1, 1));
}

/** A fallen log. `at(u, ang)` is its surface (u 0..1 along it, ang round it from the top), also used to seat the things that grow on it. */
export function logShape(/** @type {{ len: number, r0: number, r1: number, seed: number }} */ o) {
  const R = (/** @type {number} */ u, /** @type {number} */ ang) => {
    const taper = o.r0 + (o.r1 - o.r0) * u, flare = 1 + 0.16 * Math.pow(Math.max(0, 1 - u * 9), 2);
    return taper * flare * (1 + 0.1 * (noise3(u * 5, Math.cos(ang) * 1.4, Math.sin(ang) * 1.4, o.seed) - 0.5) + 0.03 * Math.sin(ang * 3 + u * 6) + 0.05 * (noise3(Math.cos(ang) * 3.2, Math.sin(ang) * 3.2, u * 1.3, o.seed + 7) - 0.5));
  };
  const cy = (/** @type {number} */ u) => 0.8 * (o.r0 + (o.r1 - o.r0) * u) + 0.012 * Math.sin(u * 7);
  /** @type {(u: number, ang: number) => V3} */
  const at = (u, ang) => { const r = R(u, ang); return [(u - 0.5) * o.len, cy(u) + r * Math.cos(ang), r * Math.sin(ang)]; };
  return { at, R, cy, axis: (/** @type {number} */ u) => /** @type {V3} */ ([(u - 0.5) * o.len, cy(u), 0]) };
}

/** A cut end (the log's or the stump's): rings of the cut face from its rim to its heart. `rim(j)` is the rim point, `heart` its middle, `dip` how far the middle sinks. */
export function cutFace(/** @type {number} */ rings, /** @type {number} */ cols, /** @type {(j: number) => V3} */ rim, /** @type {V3} */ heart, /** @type {V3} */ dip) {
  return surface(rings, cols, (i, j) => {
    const f = i / rings, r = rim(j), k = f * f * (3 - 2 * f) * 0.5 + f * 0.5;
    return [r[0] + (heart[0] - r[0]) * f + dip[0] * k * k, r[1] + (heart[1] - r[1]) * f + dip[1] * k * k, r[2] + (heart[2] - r[2]) * f + dip[2] * k * k];
  });
}

/** The colour of cut wood at `f` (0 at its heart, 1 at its rim): pale sap outside, darker rings, a dark core. */
export function cutWood(/** @type {number} */ f) {
  if (f > 0.8) return mix(TONE.sap, TONE.barkGrey, smoothstep(0.86, 1, f) * 0.55);
  if (f > 0.45) return mix(TONE.ring, TONE.sap, smoothstep(0.45, 0.8, f));
  return mix(TONE.core, TONE.heart, smoothstep(0, 0.45, f));
}

/** Moss painted into a surface: more on faces that look up and on the shaded side, in patches, with a lighter fringe. `shaded` is 0..1 (1 on the shaded side). */
export function mossOver(/** @type {readonly number[]} */ base, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ ny, /** @type {number} */ shaded, /** @type {number} */ seed, /** @type {number} */ bias = 0) {
  const patch = 0.6 * noise3(x * 2.6, y * 2.2, z * 2.6, seed) + 0.4 * noise3(x * 9, y * 8, z * 9, seed + 3);
  const want = 0.5 * Math.max(0, ny) + 0.28 * shaded + 0.55 * patch + bias;
  const m = smoothstep(0.62, 0.8, want);
  if (m <= 0) return base;
  const tone = mix(TONE.mossDeep, TONE.moss, smoothstep(0.2, 0.7, noise3(x * 6, y * 5, z * 6, seed + 9)));
  const fringe = smoothstep(0.7, 0.9, want);
  return mix(base, mix(tone, TONE.mossLight, fringe * 0.55), Math.min(1, m * 1.15));
}

/** A bracket (shelf) fungus: a half-disc cap growing out of a trunk's side. Local: the back edge on x = 0 (sunk into the wood), it grows out along +x, width `w` along z. */
export function shelf(/** @type {number} */ w, /** @type {number} */ d) {
  const segs = 8, ring = (/** @type {number} */ k, /** @type {number} */ j) => {
    const a = (j / segs - 0.5) * Math.PI;
    return /** @type {V3} */ ([Math.cos(a) * d * k - 0.04, 0, Math.sin(a) * w * k]);
  };
  const g = surface(2, segs + 1, (i, j) => {
    const [x, , z] = ring(i === 0 ? 0.22 : i === 1 ? 0.6 : 1, j);
    return [x, i === 0 ? 0.052 : i === 1 ? 0.034 : 0.006, z];
  }, false);
  // the underside: a fan from the sunk back edge to the rim, a little below it
  const under = surface(1, segs + 1, (i, j) => {
    const [x, , z] = ring(i === 0 ? 0.22 : 1, j);
    return [x, i === 0 ? 0.0 : -0.016, z];
  }, false);
  return { top: g, under };
}

/** A small mushroom: a stalk and a round cap (six sides, two rings), in the stump's frame. */
export function mushroom(/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ lean) {
  const stalk = new THREE.CylinderGeometry(r * 0.22, r * 0.3, h, 5, 1, true);
  stalk.translate(0, h / 2 - 0.01, 0);
  const cap = surface(2, 6, (i, j) => {
    const a = (j / 6) * TAU, k = i === 0 ? 0.05 : i === 1 ? 0.85 : 1, y = i === 0 ? r * 0.55 : i === 1 ? r * 0.38 : r * 0.04;
    return [Math.cos(a) * r * k, h + y - 0.01, Math.sin(a) * r * k];
  });
  outward(cap, [0, h, 0]);
  const tilt = new THREE.Matrix4().makeRotationZ(lean);
  stalk.applyMatrix4(tilt);
  cap.applyMatrix4(tilt);
  return { stalk, cap };
}

/** A short sawn-off limb stub growing out of a log's side: from inside the wood, flaring at its foot, out along `dir` (unit, local), with a pale cut end. */
export function limbStub(/** @type {V3} */ p, /** @type {V3} */ dir, /** @type {number} */ len, /** @type {number} */ r) {
  const up = Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const ux = dir[1] * up[2] - dir[2] * up[1], uy = dir[2] * up[0] - dir[0] * up[2], uz = dir[0] * up[1] - dir[1] * up[0], ul = Math.hypot(ux, uy, uz);
  const a = [ux / ul, uy / ul, uz / ul], b = [dir[1] * a[2] - dir[2] * a[1], dir[2] * a[0] - dir[0] * a[2], dir[0] * a[1] - dir[1] * a[0]];
  const rings = [[-0.1, 1.55], [0.05, 1.28], [0.18, 1.05], [len, 0.85]];
  const at = (/** @type {number} */ i, /** @type {number} */ j) => {
    const [t, k] = rings[i], ang = (j / 6) * TAU, rr = r * k * (1 + 0.1 * Math.sin(ang * 2 + i));
    return /** @type {V3} */ ([p[0] + dir[0] * t + (a[0] * Math.cos(ang) + b[0] * Math.sin(ang)) * rr, p[1] + dir[1] * t + (a[1] * Math.cos(ang) + b[1] * Math.sin(ang)) * rr, p[2] + dir[2] * t + (a[2] * Math.cos(ang) + b[2] * Math.sin(ang)) * rr]);
  };
  const tube = outward(surface(3, 6, at), [p[0] + dir[0] * 0.05, p[1] + dir[1] * 0.05, p[2] + dir[2] * 0.05]);
  const end = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len];
  const cap = outward(cutFace(1, 6, (j) => at(3, j), /** @type {V3} */ ([end[0] - dir[0] * 0.02, end[1] - dir[1] * 0.02, end[2] - dir[2] * 0.02]), [0, 0, 0]), end);
  return { tube, cap, end: /** @type {V3} */ (end), r: r * 0.85 };
}
