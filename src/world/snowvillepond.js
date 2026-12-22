// =============================================================================
// SNOWVILLE, WATER AND WEATHER PASS: THE FROZEN POND, REBUILT AS ICE (docs/nature-kit/water.md; part of the lazy stage snowvilleb). The pond was a flat, nearly white disc on white snow with
// nine bare poles for reeds: it did not read as water at all. Here it gets (all in the kit's merged non-casting bucket, so NO new draw call):
//   * the ice's skin: a vertex-coloured disc over the old one, clear blue-grey ice in patches, frosted white toward the rim, pale wind-scoured streaks (the weather's mark on the ice);
//   * a heaved lip of ice all round the rim (uneven, thicker in places);
//   * the damp bank: a dark, cold-blue band on the snow just outside the ice, fading out over about a metre with an uneven edge; it lies lower than the ice, never over it;
//   * one open lead of still, dark water by the reeds (a spring keeps it thin there) with an ice lip round it: no foam, no rings (nothing touches it);
//   * real reeds: clumps of bent, buff blades with snow on the bent tips round each of the nine old cattail poles (the old poles become the cattails);
//   * wind drift: tongues of blown snow downwind of every bank stone, running out over the ice.
// Plants that really stand together: common reed and bulrush (cattail) along a still pond's edge, which hold their dry buff blades through a winter; open water stays where a spring or
// the reed bed's warmth keeps the ice thin. Seeded by sine hashes only (no random number, no clock); static, so reduced motion is the same still frame. LOW draws about half of it.
// Triangles about 700 (LOW about 330); the old pond's own buried stone faces and heavy reed poles were trimmed to pay for them (snowville budget rows are tight). Every number below is this file's own; the pond's place is snowvillewingplan.js's ICE.
// =============================================================================
import * as THREE from 'three';
import * as P from './snowvilleplan.js';
import * as W from './snowvillewingplan.js';

/** @typedef {ReturnType<typeof import('./snowvilleparts.js').createKit>} Kit */
/** @typedef {ReturnType<typeof import('./snowvilleparts.js').snowvilleMaterials>} Mats */
/** @typedef {[number, number, number]} V3 */

const TAU = Math.PI * 2;
export const POND_LOOK = Object.freeze({
  iceMid: 0xbfdbef, iceClear: 0x76a5cf, iceFrost: 0xf1f8fe, streak: 0xf7fbff, lip: 0xe6f1fa, lipShade: 0xaecbe0,
  damp: 0x58739a, snow: 0xdfe7f2, water: 0x29506f, waterEdge: 0x5a86a6, reedLow: 0x8f7e48, reedHigh: 0xd2bd7c, reedSnow: 0xf2f6fb,
});
const fract = (/** @type {number} */ v) => v - Math.floor(v);
const hash = (/** @type {number} */ n) => fract(Math.sin(n * 12.9898 + 37.719) * 43758.5453);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const _a = new THREE.Color();
const _b = new THREE.Color();
const mix = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ k) => { _a.setHex(from); _b.setHex(to); return _a.lerp(_b, k).clone(); };
/** Slow patchy noise 0..1 over the ice. */
const patchy = (/** @type {number} */ x, /** @type {number} */ z) => 0.5 + 0.5 * (0.6 * Math.sin(x * 0.71 + 1.3) * Math.sin(z * 0.57 + 0.4) + 0.4 * Math.sin(x * 1.9 + z * 1.3 + 2));

/** A triangle soup (non-indexed, with colour, normals by winding) that can be told which way a face should look. */
class Soup {
  /** @type {number[]} */ p = []; // positions, three numbers a vertex
  /** @type {number[]} */ c = []; // colours, three numbers a vertex
  /** @param {V3} a @param {V3} b @param {V3} c @param {THREE.Color} ca @param {THREE.Color} cb @param {THREE.Color} cc @param {V3} want the way the face should look (flips the winding if it looks the other way) */
  tri(a, b, c, ca, cb, cc, want) {
    const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2]; const vx = c[0] - a[0]; const vy = c[1] - a[1]; const vz = c[2] - a[2];
    const d = (uy * vz - uz * vy) * want[0] + (uz * vx - ux * vz) * want[1] + (ux * vy - uy * vx) * want[2];
    if (d < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; }
    for (const [v, col] of /** @type {[V3, THREE.Color][]} */ ([[a, ca], [b, cb], [c, cc]])) { this.p.push(v[0], v[1], v[2]); this.c.push(col.r, col.g, col.b); }
  }
  /** @param {V3} a @param {V3} b @param {V3} c @param {V3} d @param {THREE.Color} ca @param {THREE.Color} cb @param {THREE.Color} cc @param {THREE.Color} cd @param {V3} want */
  quad(a, b, c, d, ca, cb, cc, cd, want) { this.tri(a, b, c, ca, cb, cc, want); this.tri(a, c, d, ca, cc, cd, want); }
  get count() { return this.p.length / 9; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((this.p.length / 3) * 2), 2));
    g.computeVertexNormals();
    return g;
  }
}
const UP = /** @type {V3} */ ([0, 1, 0]);
const ICE = W.ICE;
const polar = (/** @type {number} */ r, /** @type {number} */ a, y = ICE.y) => /** @type {V3} */ ([ICE.x + Math.cos(a) * r, y, ICE.z + Math.sin(a) * r]);

/** The ice's colour at a spot: pale blue, clear patches, frost toward the rim, streaks scoured along the wind (+x). */
function iceColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r01) {
  const clear = smooth(0.45, 0.75, patchy(x, z)) * (1 - smooth(0.55, 0.9, r01));
  const c = mix(POND_LOOK.iceMid, POND_LOOK.iceClear, clear * 0.9);
  const streak = smooth(0.82, 1, 0.5 + 0.5 * Math.sin((z * 1.7 - x * 0.35) * 2.1 + Math.sin(x * 0.4) * 1.5)) * 0.45;
  c.lerp(_b.setHex(POND_LOOK.streak), streak * (1 - clear * 0.6));
  return c.lerp(_b.setHex(POND_LOOK.iceFrost), smooth(0.7, 1, r01));
}

/** The skin: rings x segments of a disc, a hair over the old ice. */
function skin(/** @type {Soup} */ s, /** @type {number} */ rings, /** @type {number} */ segs) {
  const R = ICE.r + 0.02; const y = ICE.y + 0.008;
  const vert = (/** @type {number} */ i, /** @type {number} */ j) => { const a = (j % segs) / segs * TAU; const r = (i / rings) * R * (i === rings ? 1 + 0.015 * Math.sin(j * 5.3) : 1); const p = polar(r, a, y); return { p, c: iceColour(p[0], p[2], i / rings) }; };
  for (let j = 0; j < segs; j++) {
    const o = vert(0, j); const a1 = vert(1, j); const b1 = vert(1, j + 1);
    s.tri(o.p, a1.p, b1.p, o.c, a1.c, b1.c, UP);
    for (let i = 1; i < rings; i++) { const a = vert(i, j); const b = vert(i, j + 1); const c = vert(i + 1, j + 1); const d = vert(i + 1, j); s.quad(a.p, b.p, c.p, d.p, a.c, b.c, c.c, d.c, UP); }
  }
}

/** The heaved lip round the rim: a three-point section (outer foot, crest, inner foot) whose width and height wander. */
function lip(/** @type {Soup} */ s, /** @type {number} */ segs) {
  const sec = (/** @type {number} */ j) => {
    const a = (j % segs) / segs * TAU; const w = 0.13 + 0.09 * hash(j * 1.7); const h = 0.045 + 0.05 * hash(j * 2.3 + 5); const r = ICE.r + 0.05 + 0.06 * Math.sin(j * 1.9);
    return { out: polar(r + w, a, ICE.y - 0.02), s1: polar(r, a, ICE.y + h), inn: polar(r - w * 1.4, a, ICE.y + 0.008), a };
  };
  const cOut = mix(POND_LOOK.lipShade, POND_LOOK.damp, 0.3); const cTop = mix(POND_LOOK.lip, POND_LOOK.iceFrost, 0.4); const cIn = mix(POND_LOOK.iceMid, POND_LOOK.iceFrost, 0.5);
  for (let j = 0; j < segs; j++) {
    const p = sec(j); const q = sec(j + 1); const n = /** @type {V3} */ ([Math.cos(p.a), 0.3, Math.sin(p.a)]);
    s.quad(p.out, q.out, q.s1, p.s1, cOut, cOut, cTop, cTop, n);
    s.quad(p.s1, q.s1, q.inn, p.inn, cTop, cTop, cIn, cIn, [-Math.cos(p.a), 0.6, -Math.sin(p.a)]);
  }
}

/** The damp bank on the snow just outside the ice: dark cold blue against the lip, fading to snow over 0.5 to 1.1 m with an uneven edge. Lower than the ice. */
function damp(/** @type {Soup} */ s, /** @type {number} */ segs) {
  const rows = [0, 1.2];
  const at = (/** @type {number} */ j, /** @type {number} */ i) => {
    const a = (j % segs) / segs * TAU; const reach = 0.7 + 0.6 * (0.5 + 0.5 * Math.sin(j * 2.1 + 0.7)) * (0.6 + 0.4 * hash(j * 3.1));
    const r = ICE.r + 0.12 + rows[i] * reach; const p = polar(r, a, 0); p[1] = P.snowY(p[0], p[2]) + 0.012;
    return { p, c: mix(POND_LOOK.damp, POND_LOOK.snow, i) };
  };
  for (let j = 0; j < segs; j++) { const a = at(j, 0); const b = at(j + 1, 0); const c = at(j + 1, 1); const d = at(j, 1); s.quad(a.p, b.p, c.p, d.p, a.c, b.c, c.c, d.c, UP); }
}

/** One open lead of still, dark water by the reeds, with an ice lip round it. No foam: nothing touches it. */
export const LEAD = Object.freeze({ a: Math.PI * 0.58, r: 6.1, major: 1.5, minor: 0.85 });
function lead(/** @type {Soup} */ s, /** @type {number} */ segs) {
  const cx = ICE.x + Math.cos(LEAD.a) * LEAD.r; const cz = ICE.z + Math.sin(LEAD.a) * LEAD.r; const tx = -Math.sin(LEAD.a); const tz = Math.cos(LEAD.a);
  const pt = (/** @type {number} */ j, /** @type {number} */ k, /** @type {number} */ y) => { const a = (j % segs) / segs * TAU; const wob = 1 + 0.14 * Math.sin(j * 2.7 + 1) + 0.08 * Math.sin(j * 5.1); const u = Math.cos(a) * LEAD.major * k * wob; const v = Math.sin(a) * LEAD.minor * k * wob; return /** @type {V3} */ ([cx + tx * u - tz * v, y, cz + tz * u + tx * v]); };
  const wy = ICE.y + 0.014; const dark = mix(POND_LOOK.water, POND_LOOK.waterEdge, 0); const edge = mix(POND_LOOK.water, POND_LOOK.waterEdge, 1);
  const cOut = mix(POND_LOOK.lip, POND_LOOK.iceFrost, 0.5); const cIn = mix(POND_LOOK.lipShade, POND_LOOK.water, 0.45);
  for (let j = 0; j < segs; j++) {
    const o = /** @type {V3} */ ([cx, wy, cz]); s.tri(o, pt(j, 1, wy), pt(j + 1, 1, wy), dark, edge, edge, UP);
    const a = (j / segs) * TAU; const nrm = /** @type {V3} */ ([Math.cos(a) * tx - Math.sin(a) * tz, 0.3, Math.cos(a) * tz + Math.sin(a) * tx]);
    s.quad(pt(j, 1, wy), pt(j + 1, 1, wy), pt(j + 1, 1.12, ICE.y + 0.05), pt(j, 1.12, ICE.y + 0.05), cIn, cIn, cOut, cOut, [-nrm[0], 0.5, -nrm[2]]);
    s.quad(pt(j, 1.12, ICE.y + 0.05), pt(j + 1, 1.12, ICE.y + 0.05), pt(j + 1, 1.34, ICE.y + 0.012), pt(j, 1.34, ICE.y + 0.012), cOut, cOut, cOut, cOut, UP);
  }
}

/** The reeds: a clump of bent buff blades (a ribbon of three bends, two sides each) round each of the nine old cattail poles, a pale cap of snow on the bent tips. */
function reeds(/** @type {Soup} */ s, /** @type {number} */ blades, /** @type {number} */ every) {
  for (let i = 0; i < 9; i += every) {
    const a = Math.PI * (0.15 + 0.1 * i); const rr = ICE.r + 1.0 + 0.3 * Math.sin(i * 3.1); const cx = ICE.x + Math.cos(a) * rr; const cz = ICE.z + Math.sin(a) * rr;
    for (let k = 0; k < blades; k++) {
      const seed = i * 31 + k * 7.3; const ang = hash(seed) * TAU; const d = 0.05 + 0.34 * hash(seed + 1) ** 0.8;
      const x = cx + Math.cos(ang) * d; const z = cz + Math.sin(ang) * d; if (Math.hypot(x - W.POND_LANTERN.x, z - W.POND_LANTERN.z) < 0.55) continue; // keep the lantern post clear
      const y = P.snowY(x, z) - 0.02;
      const h = 0.75 + 1.0 * hash(seed + 2) * (1 - 0.45 * d); const lean = 0.18 + 0.5 * hash(seed + 3); const la = ang + (hash(seed + 4) - 0.5) * 1.2; const fa = hash(seed + 5) * Math.PI; const w0 = 0.05 + 0.03 * hash(seed + 6);
      const lx = Math.cos(la) * lean; const lz = Math.sin(la) * lean; const wx = Math.cos(fa); const wz = Math.sin(fa); const snowy = hash(seed + 8) > 0.45;
      const at = (/** @type {number} */ q, /** @type {number} */ side) => { const bend = q * q * h; const w = w0 * (1 - 0.88 * q) * side; return /** @type {V3} */ ([x + lx * bend + wx * w, y + h * q * (1 - 0.18 * q), z + lz * bend + wz * w]); };
      const col = (/** @type {number} */ q) => (snowy && q > 0.74 ? mix(POND_LOOK.reedHigh, POND_LOOK.reedSnow, 0.8) : mix(POND_LOOK.reedLow, POND_LOOK.reedHigh, q * (0.7 + 0.3 * hash(seed + 9))));
      for (const q of [0, 0.5]) {
        const q2 = q === 0 ? 0.5 : 1; const A = at(q, -1); const B = at(q, 1); const C = at(q2, 1); const D = at(q2, -1);
        const c0 = col(q); const c1 = col(q2); const front = /** @type {V3} */ ([-wz, 0, wx]); const back = /** @type {V3} */ ([wz, 0, -wx]);
        s.quad(A, B, C, D, c0, c0, c1, c1, front); s.quad(A, B, C, D, c0, c0, c1, c1, back);
      }
    }
  }
}

/** Wind drift: a long low tongue of blown snow downwind of every bank stone (the wind runs toward +x, a little south), running out over the ice. */
function drift(/** @type {Soup} */ s, /** @type {number} */ every) {
  const n = 18; const g = new THREE.SphereGeometry(1, 6, 3).toNonIndexed(); const pos = g.attributes.position;
  const c = mix(POND_LOOK.streak, POND_LOOK.iceFrost, 0.3); const cs = mix(POND_LOOK.iceMid, POND_LOOK.iceFrost, 0.6);
  for (let i = 0; i < n; i += every) {
    const a = (i / n) * TAU + 0.2; if (Math.cos(a) > 0.1) continue; // only the stones whose lee side is the ice (the others would throw white spikes over the snow)
    const r = ICE.r + 0.35; const len = 1.0 + 0.7 * hash(i * 1.3); const wid = 0.28 + 0.16 * hash(i * 2.9); const hgt = 0.07 + 0.04 * hash(i * 4.1); const yaw = 0.15 * Math.sin(i);
    const sx = ICE.x + Math.cos(a) * r + len * 0.8; const sz = ICE.z + Math.sin(a) * r + len * 0.15; const cy = Math.cos(yaw); const sy = Math.sin(yaw);
    for (let v = 0; v < pos.count; v += 3) {
      const t = /** @type {V3[]} */ ([]); for (let k = 0; k < 3; k++) { const px = pos.getX(v + k) * len; const py = Math.max(pos.getY(v + k), -0.1) * hgt; const pz = pos.getZ(v + k) * wid; t.push([sx + px * cy - pz * sy, Math.max(P.snowY(sx, sz), ICE.y) + py, sz + px * sy + pz * cy]); }
      s.tri(t[0], t[1], t[2], t[0][1] > ICE.y + hgt * 0.5 ? c : cs, cs, cs, [(t[0][0] + t[1][0] + t[2][0]) / 3 - sx, (t[0][1] + t[1][1] + t[2][1]) / 3 - ICE.y + 0.01, (t[0][2] + t[1][2] + t[2][2]) / 3 - sz]);
    }
  }
  g.dispose();
}

/** Drops the faces of a stone that lie wholly below the snow (nobody can see them): the stones' undersides were about a third of their triangles. */
export function dropBuried(/** @type {THREE.BufferGeometry} */ geo) {
  const pos = geo.attributes.position; if (geo.index || pos.count % 3) return geo;
  const keep = /** @type {number[]} */ ([]);
  for (let i = 0; i < pos.count; i += 3) { let under = true; for (let k = 0; k < 3; k++) if (pos.getY(i + k) > P.snowY(pos.getX(i + k), pos.getZ(i + k)) + 0.02) under = false; if (!under) keep.push(i, i + 1, i + 2); }
  const out = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(geo.attributes)) { const a = /** @type {THREE.BufferAttribute} */ (attr); const arr = new (/** @type {Float32ArrayConstructor} */ (a.array.constructor))(keep.length * a.itemSize); keep.forEach((src, n) => { for (let c = 0; c < a.itemSize; c++) arr[n * a.itemSize + c] = a.array[src * a.itemSize + c]; }); out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize)); }
  geo.dispose();
  return out;
}

/** Draws the pond's ice, bank, lead, reeds and drift into the kit's merged non-casting bucket. `low` draws about half. */
export function drawPondWeather(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ low?: boolean }} */ { low = false } = {}) {
  const s = new Soup();
  skin(s, low ? 2 : 4, low ? 10 : 18);
  lip(s, low ? 12 : 20);
  damp(s, low ? 16 : 28);
  lead(s, low ? 8 : 10);
  reeds(s, 3, low ? 2 : 1);
  drift(s, low ? 8 : 4);
  kit.put('treeBack', M.paint, s.geometry(), { noCast: true });
  return s.count;
}
