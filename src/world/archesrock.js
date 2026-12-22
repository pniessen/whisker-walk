// ARCHES beauty pass: rock and bark (here: the stone). Sandstone that has stood for ten thousand years: hard beds that stand out as shelves, soft beds worn back between them, dark desert varnish
// running down in streaks, pale sun-bleached tops, bleached scree at the foot, and pale orange lichen on the shaded side (south and east: the sun stands north-west). Built into the geometry
// (a stepped outline, not a texture) and into its vertex colours; replaces the smooth fins, pedestal, boulder, wall and rocks of archesstageb.js one for one, with the same footprints and
// heights (the plan's colliders are untouched). Static: no clock, no random number (hash01 of the piece's own place), nothing moves, so reduced motion, LOW and LITE all see the same still stone.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const _c = new THREE.Color(), _d = new THREE.Color(), _e = new THREE.Color();
const VARNISH = 0x4a2a22, BLEACH = 0xe0a47c, SCREE = 0xb87a58, LICHEN = 0xb89a62, LICHEN2 = 0x9c9a7a;
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Smooth 1-D value noise in 0..1. */
const n1 = (/** @type {number} */ t, /** @type {number} */ salt) => { const i = Math.floor(t); return hash01(i, salt, 5) + (hash01(i + 1, salt, 5) - hash01(i, salt, 5)) * sm(t - i); };

/** Paints a displaced rock from where each vertex is and which way it faces (flat normals are recomputed first): beds of tone, a darker undercut, bleached tops, varnish streaks, scree and lichen. */
export function weather(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, /** @type {number} */ shade, /** @type {number} */ salt, { band = 0.5, lichen = 1, foot = 0.4 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const pos = g.attributes.position, nor = g.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    const bed = Math.floor(y / band);
    const tone = 0.15 + 0.7 * hash01(bed, salt, 3) + 0.15 * Math.sin(y * 7 + x * 0.9 + z * 0.9); // each bed has its own hardness and tone
    _c.setHex(hex).lerp(_d.setHex(shade), Math.min(0.85, Math.max(0, tone * 0.8)));
    if (hash01(bed, salt, 15) > 0.72) _c.lerp(_d.setHex(0xdea074), 0.4); // a pale buff bed
    else if (hash01(bed, salt, 16) < 0.2) _c.lerp(_d.setHex(0x7a3a2c), 0.35); // a dark iron-rich bed
    if (ny < -0.2) _c.multiplyScalar(0.72 + 0.28 * (1 + ny)); // an undercut: in its own shadow
    if (ny > 0.55) _c.lerp(_d.setHex(BLEACH), 0.22 * (ny - 0.4)); // the top: sun-bleached
    const along = x * 0.9 + z * 1.1;
    const streak = n1(along * 2.6, salt + 11) * n1(along * 0.5 + y * 0.12, salt + 12);
    if (Math.abs(ny) < 0.6 && streak > 0.3) _c.lerp(_d.setHex(VARNISH), Math.min(0.7, (streak - 0.3) * 2.8) * (0.55 + 0.45 * n1(y * 1.3, salt + 13))); // desert varnish: dark streaks that run down the face
    const shaded = nx * 0.55 + nz * 0.83; // away from the north-west sun
    if (lichen && shaded > 0.25 && Math.abs(ny) < 0.45 && y > 0.5) {
      const patch = n1(x * 1.7 + z * 1.3 + y * 0.9, salt + 21) * 0.6 + n1(x * 4.1 - z * 3.7 + y * 2.3, salt + 22) * 0.4;
      if (patch > 0.6) _c.lerp(_e.setHex(hash01(bed, salt, 9) > 0.5 ? LICHEN : LICHEN2), Math.min(0.4, (patch - 0.6) * 1.6 * lichen)); // lichen, in patches
    }
    if (y < foot) _c.lerp(_d.setHex(SCREE), (1 - y / foot) * (0.3 + 0.3 * hash01(Math.round(x * 3), Math.round(z * 3), salt))); // scree at the foot
    col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
  }
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** The beds of a body `h` high: edges of unequal thickness (hard beds thin, soft beds thick), `band` metres on average, spanning `span` of the height. */
function beds(/** @type {number} */ h, /** @type {number} */ band, /** @type {number} */ salt, span = 1) {
  const n = Math.max(1, Math.round((h * span) / band)), w = Array.from({ length: n }, (_, k) => 0.55 + 0.9 * hash01(k, salt, 6)), tot = w.reduce((p, q) => p + q, 0), e = [0];
  for (let k = 0; k < n; k++) e.push(e[k] + (w[k] / tot) * h * span);
  return e;
}

/** The rings of a layered body: two per bed (the shelf edge `f` 0, then the worn-back face just under the next shelf `f` 1), then a rounded crown. */
function levels(/** @type {number[]} */ e, /** @type {number} */ h, crown = true) {
  /** @type {number[][]} */
  const out = [[0, 0, 0]];
  for (let k = 0; k < e.length - 1; k++) out.push([e[k] + 0.035, 0, k], [e[k + 1] - 0.035, 1, k]);
  if (crown) out.push([h * 0.9, 0.5, e.length - 1], [h * 0.97, 0.5, e.length - 1], [h, 0.5, e.length - 1]);
  return out;
}

/** How far a ring is worn back: a shelf edge stands full (1), a worn face sits `amp` in, soft beds further. */
const worn = (/** @type {number} */ k, /** @type {number} */ f, /** @type {number} */ amp, /** @type {number} */ salt) => 1 - amp * (0.55 + 0.9 * hash01(k, salt, 2)) * f;

/** A bed's outline scale at height `y` for evenly spaced beds (the rocks whose rings are not ours to place). */
function bedScale(/** @type {number} */ y, /** @type {number} */ band, /** @type {number} */ amp, /** @type {number} */ salt) {
  const b = Math.floor(y / band), f = y / band - b;
  return worn(b, sm(Math.min(1, f * 1.25)), amp, salt);
}

/** A round-topped sandstone fin: half-width `r`, height `h`, along z from z0 to z1 with a rounded end each side, a stepped outline of beds, wandering shelves and worn flutes. Never wider than `r`.
 *  `one` builds only the east-facing (+x) side (a wall that is only ever seen from one side). */
export function layeredFin(/** @type {number} */ x, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ salt, { band = 0.46, amp = 0.13, one = false, step = 5.5 } = {}) {
  const lv = levels(beds(h, band, salt, 0.82), h), per = lv.length, K_ = one ? 0 : 4, len = z1 - z0, inner = Math.max(2, Math.round(len / step));
  /** @type {number[][]} */
  const rows = []; // [z of the ring's centre, turn round the end (0 along the side, pi/2 at the tip), which end]
  for (let k = K_; k >= 1; k--) rows.push([z0, (k / K_) * Math.PI / 2, -1]); // the south end: every bed's outline turns round in a half circle
  for (let j = 0; j <= inner; j++) rows.push([z0 + (len * j) / inner, 0, 0]);
  for (let k = 1; k <= K_; k++) rows.push([z1, (k / K_) * Math.PI / 2, 1]);
  const sides = one ? [1] : [-1, 1], across = sides.length * per, /** @type {number[]} */ pos = [], /** @type {number[]} */ tri = [];
  rows.forEach(([zz, psi, dir], ri) => {
    sides.forEach((sd) => {
      for (let yi = 0; yi < per; yi++) {
        const [y, fr, bk] = lv[yi], env = Math.sqrt(Math.max(0, 1 - (y / h) * (y / h)));
        const w = r * env * worn(bk, fr, amp, salt + ri * 0.71) * (1 - 0.05 * n1(zz * 0.7 + y * 1.3, salt + 7)); // shelves wander a little along the fin
        const jx = (hash01(ri, yi * sd + 31, salt) - 0.5) * 0.16 * r, jz = (hash01(yi, ri * sd, salt + 5) - 0.5) * 0.9 * (psi || dir ? 0 : 1), jy = (hash01(yi, ri, salt + 1) - 0.5) * 0.05;
        const wall = yi === 0 || yi === per - 1, ww = Math.min(r * env, Math.max(0, w + (wall ? 0 : jx))); // never wider than the plan's fin (the colliders)
        pos.push(x + sd * ww * Math.cos(psi), Math.max(0, wall ? y : y + jy), zz + jz + dir * ww * Math.sin(psi));
      }
    });
  });
  const at = (/** @type {number} */ ri, /** @type {number} */ a) => { const si = Math.floor(a / per), yi = a % per; return ri * across + (sides.length === 2 && si === 0 ? yi : si * per + yi); }; // west side: foot to crown, then east side: foot to crown
  for (let ri = 0; ri < rows.length - 1; ri++) for (let a = 0; a < across - 1; a++) {
    if (sides.length === 2 && a === per - 1) { // joining the west crown to the east crown is the crown itself (the same point): the east side runs the other way
      continue;
    }
    const p = at(ri, a), q = at(ri, a + 1), s = at(ri + 1, a), u = at(ri + 1, a + 1);
    if (sides.length === 2 && a < per) tri.push(p, s, q, q, s, u); // the west side faces the other way
    else tri.push(p, q, s, q, u, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(tri);
  return g.toNonIndexed();
}

/** A layered column on the ground at (x, z), lathe-like: radius `r0` at the foot easing to `r1` at its top, `h` high, beds of `band` metres, `sides` round, a little out of round. Never wider than `rmax`. */
export function layeredColumn(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ salt, { band = 0.55, amp = 0.12, sides = 14, y0 = 0, rx = 1, rz = 1, cap = true, ctrl = (r0 + r1) / 2, bulge = 0 } = {}) {
  const lv = levels(beds(h, band, salt), h, false), ys = lv.map((q) => q[0]);
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const tri = [];
  ys.forEach((y, yi) => {
    const t = y / h, base = (1 - t) * (1 - t) * r0 + 2 * (1 - t) * t * ctrl + t * t * r1 + bulge * Math.sin(Math.PI * t);
    const sc = worn(lv[yi][2], lv[yi][1], amp, salt), wx = (hash01(lv[yi][2], salt, 7) - 0.5) * 0.18 * base, wz = (hash01(lv[yi][2], salt, 8) - 0.5) * 0.18 * base; // each bed a little out of true with the one below
    for (let a = 0; a < sides; a++) {
      const ang = (a / sides) * Math.PI * 2, k = 0.9 + 0.2 * hash01(a, yi, salt) + 0.07 * Math.sin(ang * 3 + salt);
      pos.push(x + wx + Math.cos(ang) * base * sc * k * rx, y0 + y, z + wz + Math.sin(ang) * base * sc * k * rz);
    }
  });
  for (let yi = 0; yi < ys.length - 1; yi++) for (let a = 0; a < sides; a++) {
    const p = yi * sides + a, q = yi * sides + ((a + 1) % sides), s = (yi + 1) * sides + a, u = (yi + 1) * sides + ((a + 1) % sides);
    tri.push(p, s, q, q, s, u);
  }
  if (cap) { // a sloping crown
    const top = pos.length / 3;
    pos.push(x, y0 + h + (hash01(x, z, salt) - 0.2) * 0.16, z);
    const last = (ys.length - 1) * sides;
    for (let a = 0; a < sides; a++) tri.push(last + a, top, last + ((a + 1) % sides));
    const bot = pos.length / 3;
    pos.push(x, y0, z); // a floor, so the column is closed against the ground
    for (let a = 0; a < sides; a++) tri.push(a, (a + 1) % sides, bot);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(tri);
  return g.toNonIndexed();
}

/** One uneven stone column that narrows toward its top (Balanced Rock's pedestal): no collars. The outline is a smooth, wandering profile (leaning a little, lumpy round the girth, a soft bulge or two),
 *  and the rock beds are cut INTO that surface as shallow grooves (soft beds worn back a few centimetres, hard beds proud), so the whole thing reads as one eroded stem. Never wider than `rmax`. */
export function pedestalColumn(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ salt, { band = 0.55, sides = 20, rmax = 1.58, rings = 30 } = {}) {
  const e = beds(h, band, salt), sinkIn = 0.5; // the foot is buried: the ground hides its lowest ring
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const tri = [];
  for (let yi = 0; yi <= rings; yi++) {
    const t = yi / rings, y = t * h, taper = r1 + (r0 - r1) * Math.pow(1 - t, 1.35); // narrows toward the top, fastest low down, then a slim neck
    const neck = 1 - 0.1 * Math.exp(-(((t - 0.62) / 0.14) ** 2)) + 0.07 * Math.exp(-(((t - 0.3) / 0.12) ** 2)); // a waist high up and a bulge low down: not a straight cone
    let bk = 0; while (bk < e.length - 2 && y > e[bk + 1]) bk++;
    const f = (y - e[bk]) / Math.max(0.05, e[bk + 1] - e[bk]), soft = hash01(bk, salt, 2), groove = 0.1 * soft * (Math.sin(Math.PI * Math.min(1, Math.max(0, f))) ** 0.6) + (f > 0.92 ? 0.03 : 0); // each bed worn back in the middle, a lip under the next
    const lean = 0.18 * Math.sin(t * 2.3 + salt) * t, lx = x + lean, lz = z + 0.12 * Math.sin(t * 1.7 + salt * 2) * t;
    for (let a = 0; a < sides; a++) {
      const ang = (a / sides) * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang);
      const lump = 1 + 0.16 * (n1(ang * 1.1 + t * 3.1 + salt, salt + 40) - 0.5) * 2 + 0.07 * (n1(ang * 3.3 - t * 7, salt + 41) - 0.5) * 2; // uneven round the girth, differently at each height
      const rad = Math.min(rmax, taper * neck * lump * (1 - groove) * (yi === 0 ? 1.04 : 1));
      pos.push(lx + c * rad, y - (yi === 0 ? sinkIn : 0), lz + s * rad);
    }
  }
  for (let yi = 0; yi < rings; yi++) for (let a = 0; a < sides; a++) {
    const p = yi * sides + a, q = yi * sides + ((a + 1) % sides), s = (yi + 1) * sides + a, u = (yi + 1) * sides + ((a + 1) % sides);
    tri.push(p, s, q, q, s, u);
  }
  const top = pos.length / 3; // a closed, slightly domed seat: the boulder rests on it
  pos.push(x, h + 0.05, z);
  const last = rings * sides;
  for (let a = 0; a < sides; a++) tri.push(last + a, top, last + ((a + 1) % sides));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(tri);
  return g.toNonIndexed();
}

/** A broken boulder: its top cut flat and tipped, its sides stepped in beds, its corners chipped. Moves vertices of `geo` (a blob on the ground at (cx, cz)); no new triangles. */
export function chipRock(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ salt, { band = 0.32, amp = 0.11 } = {}) {
  const p = geo.attributes.position;
  let top = 0;
  for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
  const cut = top * (0.72 + 0.12 * hash01(cx, cz, salt)), tilt = (hash01(cz, cx, salt) - 0.5) * 0.5;
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let q = seen.get(key);
    if (!q) {
      const dx = p.getX(i) - cx, dz = p.getZ(i) - cz, y = p.getY(i);
      const s = bedScale(y, band, amp, salt);
      q = [cx + dx * s, Math.min(y, cut + dx * tilt), cz + dz * s];
      seen.set(key, q);
    }
    p.setXYZ(i, q[0], q[1], q[2]);
  }
  return geo;
}

/** Roughens an arch's piece: its upright sides step in beds (the horizontal faces keep their line) and every face is chipped a little. Moves vertices only; the pieces stay as thick as they were at their thickest. */
export function roughArch(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ salt, { band = 0.6, amp = 0.09 } = {}) {
  const g = geo;
  const p = g.attributes.position, n = g.attributes.normal; // the pieces' own smooth normals: one push per place, so no crack opens
  const moved = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let d = moved.get(key);
    if (d === undefined) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), side = 1 - Math.abs(n.getY(i));
      const f = y / band - Math.floor(y / band);
      d = -(amp * side * (0.35 + 0.65 * hash01(Math.floor(y / band), salt, 4)) * sm(Math.min(1, f * 1.3)) + 0.05 * hash01(Math.round(x * 6), Math.round(z * 6) + Math.round(y * 6), salt)); // inward only
      moved.set(key, d);
    }
    p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d);
  }
  return g;
}
