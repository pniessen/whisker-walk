// WATTLE CREEK, ROCK AND BARK (beauty pass): the texture of what stands there, made in the SHAPE of the big things (no stickers). Pure geometry, painted per vertex, no clock and no random draw (hash01 only).
//   * strataBody: one continuous body (the bluff, the boulders, the termite mounds) built as layers of hard and soft stone: every layer's face swells out to a lip, the next layer starts undercut (a dark shadow
//     line that runs round the whole face), vertical joints run down through every layer, the cleft is cut in, varnish streaks run down the faces, lichen sits on the lit lips and moss on the shaded (south and east) side.
//   * trunkGeo: a gum's trunk with a flared foot, a rough dark "stocking" of bark on the blue gums and smooth, mottled ribbons above it; the ghost gums are chalky white with scars.
//   * boardWall, tinRoof, ribbedTank: the homestead's overlapping weatherboards (red dust splashed up from the plain), corrugated tin gone rusty at the eaves, the ribbed tank.
//   * addBark (life stage): the shaggy ribbons of bark that hang off the gums, one merged mesh; LOW keeps half, LITE (bare, rung 7 or more) none.
// Everything here keeps to the footprint the colliders were drawn for (wattleplan.js); nothing here is a collider, a light or a path.
import * as THREE from 'three';
import { hash01 as h } from './hashmath.js';
import { litMaterial } from '../render/materials.js';

/** @typedef {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} Tier */
/** @typedef {{ x: number, z: number, s: number, colour: number }} Tree */
const TAU = Math.PI * 2;
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
const _a = new THREE.Color(), _b = new THREE.Color();
/** Smooth value noise on a lattice (periodic in the caller's own use). */
const vn = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h(xi, yi, s), b = h(xi + 1, yi, s), c = h(xi, yi + 1, s), d = h(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
/** Mixes hex colours: `to` into `from` by k (0..1); returns [r, g, b]. */
const mix = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ k) => { _a.setHex(from); _b.setHex(to); _a.lerp(_b, clamp01(k)); return [_a.r, _a.g, _a.b]; };
const shade = (/** @type {number[]} */ c, /** @type {number} */ k) => [c[0] * k, c[1] * k, c[2] * k];
const lerp3 = (/** @type {number[]} */ c, /** @type {number} */ to, /** @type {number} */ k) => { _b.setHex(to); return [c[0] + (_b.r - c[0]) * clamp01(k), c[1] + (_b.g - c[1]) * clamp01(k), c[2] + (_b.b - c[2]) * clamp01(k)]; };

/** Finishes a geometry the way hollowkit's paint() does (non-indexed, position, normal, colour and a zero uv), so it merges with every other piece of the bucket. */
function finish(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number[] | null} */ idx = null, flat = false) {
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (idx) g.setIndex(idx);
  if (idx && flat) { const ni = g.toNonIndexed(); g.dispose(); g = ni; } // flat: every triangle its own normal, so every joint is a crisp facet
  g.computeVertexNormals();
  if (idx && !flat) { const ni = g.toNonIndexed(); g.dispose(); g = ni; } // smooth round the ring, then split so it merges with the rest
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g;
}

/**
 * @typedef {{ x: number, z: number, rx: number, rz: number, h: number, y0?: number, seg: number, tb: number[], prof: (t: number) => number, seed: number, pal: number[], rec?: number, shear?: number,
 *   jit?: number, brk?: number, dip?: number, wob?: number, flute?: number, ledge?: number, moss?: number, lichen?: number, cleft?: { a: number, w: number, depth: number } | null, capColour?: number }} Strata
 */
/** One layered body (see the header). `tb` are the layers' heights (0..1), `prof` the outline radius at a height, `pal` the layers' stone colours. */
export function strataBody(/** @type {Strata} */ o) {
  const { x, z, rx, rz, h: H, y0 = 0, seg, tb, prof, seed, pal, rec = 0.07, shear = 0, jit = 0.04, brk = 1.4, dip = 0, wob = 0.07, flute = 0, ledge = 0.35, moss = 0.3, lichen = 0.25, cleft = null, capColour = 0xc9855a } = o;
  const L = tb.length - 1, pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const ph1 = h(seed, 1, 5) * TAU, ph2 = h(seed, 2, 5) * TAU;
  /** One ring of `seg` vertices: height t (0..1), the layer whose joints it takes, a recess (0 = the lip), the strip kind and whether it is the lower or upper edge. */
  const ring = (/** @type {number} */ t, /** @type {number} */ layer, /** @type {number} */ recess, /** @type {number} */ yj, /** @type {number} */ jk, /** @type {'face' | 'ledge' | 'cap'} */ kind, /** @type {boolean} */ top) => {
    const base = pos.length / 3;
    for (let c = 0; c < seg; c++) {
      const a = (TAU * c) / seg;
      let k = 1 + wob * (0.6 * Math.sin(3 * a + ph1 + layer * 0.9) + 0.4 * Math.sin(7 * a + ph2)) + jit * 2 * (h(c, 0, seed) - 0.5) + jit * brk * (h(c, layer, seed + 1) - 0.5) + (flute ? flute * (c % 2 ? 1 : -1) : 0);
      let crack = 0;
      if (cleft) { const da = Math.abs(Math.atan2(Math.sin(a - cleft.a), Math.cos(a - cleft.a))); crack = Math.max(0, 1 - da / cleft.w) * Math.sin(Math.PI * clamp01((t - 0.04) / 0.86)); k *= 1 - cleft.depth * crack; }
      const r = prof(t) * (1 - recess * (0.5 + h(c, layer, seed + 3))) * k;
      pos.push(x + Math.cos(a) * rx * r + shear * t * t, y0 + t * H + yj * (h(c, jk, seed + 2) - 0.5) + dip * Math.cos(a - 0.6) * clamp01(t * 4), z + Math.sin(a) * rz * r);
      // colour: the layer's stone, undercut and shaded at the bottom of a face, bright dusty on a ledge, then the weathering
      let p = mix(pal[layer % pal.length], pal[(layer + 1) % pal.length], 0.25 + 0.5 * vn(c * 0.6, layer * 1.3, seed + 4));
      if (kind === 'cap') p = mix(capColour, 0xb98a60, vn(c * 0.9, 3, seed + 9));
      else if (kind === 'ledge') p = top ? lerp3(p, 0xd9b68e, 0.5) : shade(p, 0.52);
      else p = shade(p, top ? 1 : 0.66);
      const sh = clamp01(0.6 * Math.sin(a) + 0.4 * Math.cos(a)); // the shaded side (the sun is north-west)
      if (kind !== 'cap') {
        if (vn(c * 0.55, 0, seed + 5) > 0.58) p = shade(p, kind === 'face' && !top ? 0.6 : 0.74); // a varnish streak: the same column, down through every layer
        if (kind === 'face') { // round two: the face is repainted in broad bands: a bleached, dusty column here, a rust-iron stain there, a cooler grey patch where water runs
          const bl = vn(c * 0.42 + layer * 1.9, layer * 0.8, seed + 11), fe = vn(c * 0.7 + 5, layer * 2.3, seed + 12), gr = vn(c * 0.33, layer * 1.1 + 4, seed + 13);
          if (bl > 0.45) p = lerp3(p, 0xe6c79e, (bl - 0.45) * (top ? 1.5 : 0.9));
          if (fe > 0.5) p = lerp3(p, 0x8a3b28, (fe - 0.5) * 1.8);
          if (gr > 0.62 && !top) p = lerp3(p, 0x7c6a62, (gr - 0.62) * 1.5);
        }
        const ln = vn(c * 0.5 + layer * 3.1, layer * 1.7, seed + 6);
        if (top && ln > 0.62 && sh < 0.7) p = lerp3(p, h(c, layer, seed + 7) > 0.5 ? 0x9aa282 : 0xcf9a3e, (ln - 0.62) * 3.2 * lichen * 2); // lichen on the lit lips
        if (!top && sh > 0.15) p = lerp3(p, 0x5d6948, moss * sh * (1 - t * 0.5)); // moss under the lips on the shaded side
        if (t < 0.12) p = lerp3(p, 0x6a3c2e, 0.45 * (1 - t / 0.12)); // damp at the foot
        if (crack > 0) p = lerp3(p, 0x2e1d18, crack * 1.3);
      }
      const j = 1 + (h(c, layer, seed + 8) - 0.5) * 0.08;
      col.push(p[0] * j, p[1] * j, p[2] * j);
    }
    return base;
  };
  const wrap = (/** @type {number} */ c) => c % seg;
  const strip = (/** @type {number} */ lo, /** @type {number} */ up, /** @type {boolean} */ flat) => {
    for (let c = 0; c < seg; c++) {
      const a = lo + c, b = lo + wrap(c + 1), d = up + c, e = up + wrap(c + 1);
      if (flat) idx.push(a, b, d, b, e, d); else idx.push(a, d, b, b, d, e);
    }
  };
  let topRing = 0;
  for (let i = 0; i < L; i++) {
    const rc = rec * (0.6 + 0.8 * h(i, seed, 6));
    const fb = ring(tb[i], i, rc, i ? ledge * H * 0.03 : 0, i - 1, 'face', false);
    const ft = ring(tb[i + 1], i, 0, i === L - 1 ? 0 : ledge * H * 0.03, i, 'face', true);
    strip(fb, ft, false);
    topRing = ft;
    if (i < L - 1) { // the ledge: the lip's top, running in to the next layer's undercut
      const lt = ring(tb[i + 1], i, 0, ledge * H * 0.03, i, 'ledge', true);
      const lb = ring(tb[i + 1], i + 1, rec * (0.6 + 0.8 * h(i + 1, seed, 6)), ledge * H * 0.03, i, 'ledge', false);
      strip(lb, lt, true);
    }
  }
  const capRing = ring(tb[L], L - 1, 0, 0, 0, 'cap', true);
  const centre = pos.length / 3;
  pos.push(x + shear * tb[L] * tb[L], y0 + tb[L] * H + 0.02, z);
  col.push(...mix(capColour, 0xa87850, 0.4));
  for (let c = 0; c < seg; c++) idx.push(centre, capRing + wrap(c + 1), capRing + c);
  void topRing;
  return finish(pos, col, idx, true); // flat-shaded: every joint and spall is a crisp facet
}

// ---- the bluff, the boulders and the termite mounds ---------------------------------------------------------------------------------------------------------------------------------------
const BLUFF_PAL = [0x8f4e3a, 0xb86a45, 0xc88a60, 0xa65a3c, 0xb86a45, 0xcf9467, 0xa65a3c, 0xc27c52, 0xd19a6a];
/** Leaning Rock: nine layers of stone, sheared east at the top, the cleft in the south face. Its crags stay inside the collider wall (the footprint the plan gave it). */
export function bluffGeo(/** @type {{ x: number, z: number, w: number, d: number, h: number }} */ R) {
  return strataBody({
    x: R.x, z: R.z, rx: R.w / 2 - 1.4, rz: R.d / 2 - 1.0, h: R.h, y0: -0.2, seg: 36, tb: [0, 0.1, 0.2, 0.31, 0.41, 0.53, 0.64, 0.76, 0.87, 1], prof: (t) => 1 - 0.38 * t, seed: 31, pal: BLUFF_PAL,
    rec: 0.06, shear: 4.5, jit: 0.08, brk: 2.6, dip: 0.9, wob: 0.07, ledge: 0.9, moss: 0.34, lichen: 0.3, cleft: { a: Math.PI / 2 + 0.5, w: 0.3, depth: 0.42 },
  });
}
/**
 * One single rounded, lumpy, uneven mass sitting in the ground (a boulder or a termite mound): a lat-long dome whose radius is pushed in and out by smooth lumps, so the outline is never a cone or a stack.
 * The stone's colour bands wash softly through the one skin (no ledge, no collar); moss on the shaded side, lichen on the lit shoulder, damp at the foot where it sits in the soil.
 */
function lumpBody(/** @type {{ x: number, z: number, rx: number, rz: number, h: number, seed: number, pal: number[], lumps: number, lump: number, lean?: number, moss?: number, lichen?: number, spire?: number, seg?: number, rows?: number }} */ o) {
  const { x, z, rx, rz, h: H, seed, pal, lumps, lump, lean = 0, moss = 0.3, lichen = 0.25, spire = 0 } = o;
  const { seg = 12, rows = 5 } = o, pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const ph = [h(seed, 1, 5) * TAU, h(seed, 2, 5) * TAU, h(seed, 3, 5) * TAU];
  for (let j = 0; j <= rows; j++) {
    const f = j / rows, phi = -0.28 + f * (Math.PI / 2 + 0.28), cp = Math.cos(phi), sp = Math.sin(phi); // phi: just under the ground to the crown
    for (let c = 0; c < seg; c++) {
      const a = (TAU * c) / seg;
      // lumps: a few broad swellings that change with height, plus a small per-vertex unevenness
      const lp = lump * (0.55 * Math.sin(lumps * a + ph[0] + 2.2 * sp) + 0.3 * Math.sin((lumps + 2) * a + ph[1] - 1.7 * sp) + 0.3 * Math.sin(2 * a + ph[2]) + (0.35 + 0.5 * lump) * (h(c, j, seed + 2) - 0.5));
      const crown = j === rows ? 1 : 0; // the pole: one point
      const k = (1 + lp) * (spire ? 1 - spire * sp * sp : 1);
      const r = cp * k;
      const px = x + Math.cos(a) * rx * r + lean * sp * sp * rx, pz = z + Math.sin(a) * rz * r, py = sp * H * (1 + 0.1 * lp) - 0.0;
      pos.push(crown ? x + lean * rx : px, py, crown ? z : pz);
      let p = mix(pal[0], pal[1], 0.5 + 0.5 * Math.sin(sp * 5.5 + ph[0] + 2 * vn(a * 1.3, sp * 3, seed + 4))); // soft bands that wander across the one skin
      p = mix(rgbHex(p), pal[2], clamp01(0.55 * sp * sp * 0.8 + 0.2 * vn(a * 2, sp * 4, seed + 6))); // paler, dustier toward the crown
      const sh = clamp01(0.6 * Math.sin(a) + 0.4 * Math.cos(a)); // the shaded side: sun is north-west
      if (vn(a * 1.1, sp * 2, seed + 5) > 0.6) p = shade(p, 0.8); // a stain, running down
      if (sh > 0.2 && sp < 0.75) p = lerp3(p, 0x5d6948, moss * sh * (1 - sp)); // moss low on the shaded side
      if (sh < 0.65 && sp > 0.35) p = lerp3(p, h(c, j, seed + 7) > 0.5 ? 0x9aa282 : 0xcf9a3e, lichen * vn(a * 2.4, sp * 6, seed + 9) * 0.9); // lichen on the lit shoulder
      if (sp < 0.15) p = lerp3(p, 0x6a3c2e, 0.45 * (1 - sp / 0.15)); // damp at the foot
      p = shade(p, 0.78 + 0.22 * clamp01(sp + 0.3)); // darker low down, lit at the top
      const jt = 1 + (h(c, j, seed + 8) - 0.5) * 0.07;
      col.push(p[0] * jt, p[1] * jt, p[2] * jt);
    }
  }
  for (let j = 0; j < rows; j++) for (let c = 0; c < seg; c++) {
    const a = j * seg + c, b = j * seg + ((c + 1) % seg), d = a + seg, e = b + seg;
    idx.push(a, d, b, b, d, e);
  }
  return finish(pos, col, idx, false); // smooth: it reads as one round stone
}
const rgbHex = (/** @type {number[]} */ c) => { _a.setRGB(c[0], c[1], c[2]); return _a.getHex(); };
/** A boulder of the ring (or the low boulder): one rounded, lumpy stone, partly sunk in the ground, the bluff's colours washed through it. */
export function boulderGeo(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ seed, squash = 1) {
  return lumpBody({
    x, z, rx: 0.9 * s, rz: 0.9 * s * (0.85 + 0.3 * h(x, z, seed)), h: 1.05 * s * squash, seed, pal: [0x93503a, 0xb86a45, 0xd19a6a], lumps: 3, lump: 0.16, lean: 0.05, moss: 0.4, lichen: 0.35, seg: 12, rows: 5,
  });
}
/** A termite mound: one lumpy, uneven, rounded heap of baked earth, wider at the foot, leaning a little, with a blunt rounded crown. */
export function moundGeo(/** @type {{ x: number, z: number, s: number, colour: number }} */ m) {
  const seed = Math.round(m.x * 7 + m.z * 3) & 255;
  return lumpBody({ x: m.x, z: m.z, rx: 0.43 * m.s, rz: 0.43 * m.s, h: 1.3 * m.s, seed, pal: [m.colour, 0xb06a44, 0xd9a878], lumps: 3, lump: 0.3, lean: 0.2 * (h(seed, 0, 3) - 0.5) * 2, moss: 0, lichen: 0, spire: 0.28, seg: 10, rows: 6 });
}

// ---- the trunks ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The trunk's axis and radius at height y (shared with the bark ribbons). `tall` is a blue gum. */
export function trunkAt(/** @type {Tree} */ t, /** @type {boolean} */ tall, /** @type {number} */ y) {
  const th = (tall ? 4.4 : 2.9) * t.s, lean = (h(t.x, t.z, 11) - 0.5) * 0.14, f = y / th;
  return { x: t.x - lean * y + 0.05 * t.s * Math.sin(f * 3 + h(t.x, t.z, 15) * 6), z: t.z + 0.04 * t.s * Math.sin(f * 2.4 + h(t.x, t.z, 16) * 6), r: (0.3 - 0.14 * f) * t.s, th };
}
/**
 * A trunk (or the fallen log, with `log`): four bands, a flared foot, bark ridges. Blue gums: dark rough bark to a third of the way up, then pale with cream, olive and tan ribbons; ghost gums: chalk white with grey patches and scars.
 * @param {Tree} t
 * @param {boolean} tall
 * @param {{ log?: boolean }} [opt]
 */
export function trunkGeo(t, tall, opt = {}) {
  const seg = 10, rows = [0, 0.07, 0.3, 0.65, 1], pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const seed = Math.round(t.x * 13 + t.z * 7) & 1023;
  for (let j = 0; j < rows.length; j++) {
    const f = rows[j], y = opt.log ? f * 2.1 - 1.05 : f * (tall ? 4.4 : 2.9) * t.s;
    for (let c = 0; c < seg; c++) {
      const a = (TAU * c) / seg, ax = opt.log ? { x: 0, z: 0, r: 0.42 - 0.04 * f } : trunkAt(t, tall, y);
      const rough = f < 0.4 ? (tall || opt.log ? 0.1 : 0.04) : 0.065;
      const k = (1 + 0.55 * Math.max(0, 1 - f / 0.07) * (0.7 + 0.5 * h(c, seed, 1)) * (opt.log ? 0.15 : 1)) * (1 + rough * (c % 2 ? 1 : -1) + 0.05 * (h(c, j, seed) - 0.5));
      pos.push(ax.x + Math.cos(a) * ax.r * k, y, ax.z + Math.sin(a) * ax.r * k);
      let p;
      if (opt.log) p = lerp3(mix(0x6e5440, 0x8c8478, vn(c * 0.8, j * 1.4, seed)), 0x5c6a44, vn(c * 0.9 + 4, j, seed + 3) * 0.5 * (c < 3 ? 1 : 0.3)); // weathered grey-brown, a little moss on top
      else if (tall) {
        p = mix(0xc9c4b6, h(c, 3, seed) > 0.5 ? 0xf0eadb : 0x8f8f72, 0.15 + 0.85 * vn(c * 0.9, j * 0.5, seed + 2)); // pale bark, ribbons of cream and olive
        if (h(c, 4, seed) > 0.7) p = lerp3(p, 0xc99a74, 0.7);
        if (j === 2 && h(c, 6, seed) > 0.8) p = shade(p, 0.55); // a knot where a limb was shed
        // a tan, freshly shed strip
        if (c % 2) p = shade(p, 0.84); // the ridges catch the light, the furrows between them do not
        p = lerp3(p, c % 2 ? 0x75634f : 0x5e4f3f, clamp01(1 - f / 0.5) * 0.95); // the rough dark stocking
      } else {
        p = mix(0xeeebe0, 0xb9b3a4, vn(c * 0.8, j * 0.9, seed + 2) * 0.7); // chalky white, grey where the bark has flaked
        p = lerp3(p, 0x9d8a6e, clamp01(1 - f / 0.12) * 0.7);
        if (j === 2 && h(c, 5, seed) > 0.78) p = shade(p, 0.55); // a scar
      }
      const j2 = 1 + (h(c, j, seed + 6) - 0.5) * 0.07;
      col.push(p[0] * j2, p[1] * j2, p[2] * j2);
    }
  }
  for (let j = 0; j < rows.length - 1; j++) for (let c = 0; c < seg; c++) {
    const a = j * seg + c, b = j * seg + ((c + 1) % seg), d = a + seg, e = b + seg;
    idx.push(a, d, b, b, d, e);
  }
  const top = pos.length / 3, y1 = pos[(rows.length - 1) * seg * 3 + 1]; // a closed top (the limbs and crown sit on it); the log's ends are drawn by the caller
  let cx = 0, cz = 0;
  for (let c = 0; c < seg; c++) { cx += pos[((rows.length - 1) * seg + c) * 3] / seg; cz += pos[((rows.length - 1) * seg + c) * 3 + 2] / seg; }
  pos.push(cx, y1, cz);
  col.push(...mix(opt.log ? 0x8a6a4e : 0xb9b3a4, 0x8a6a4e, 0.4));
  for (let c = 0; c < seg; c++) idx.push(top, (rows.length - 1) * seg + ((c + 1) % seg), (rows.length - 1) * seg + c);
  const g = finish(pos, col, idx);
  return g;
}

// ---- the homestead ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** Overlapping weatherboards on the four sides of the homestead wall (the plain wall box stays behind them): each board stands out at its lower edge, with red dust splashed up from the plain. */
export function boardWall(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ w, /** @type {number} */ hgt, /** @type {number} */ d, n = 14) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), bh = hgt / n;
  const sides = [[-w / 2, -d / 2, w / 2, -d / 2, 0, -1], [w / 2, -d / 2, w / 2, d / 2, 1, 0], [w / 2, d / 2, -w / 2, d / 2, 0, 1], [-w / 2, d / 2, -w / 2, -d / 2, -1, 0]];
  const tone = (/** @type {number} */ i, /** @type {number} */ u, /** @type {number} */ y, /** @type {boolean} */ lowEdge, /** @type {number} */ si) => {
    let p = mix(0xe3d3b0, 0xefe6cc, vn(u * 1.1 + si * 5, i * 0.7, 41) * 0.8); // weathered cream paint, chalkier in places
    p = lerp3(p, 0xc08a68, clamp01(1 - y / 0.95) * (0.45 + 0.5 * vn(u * 1.6 + si * 3, 2, 42))); // red dust splashed up from the plain
    if (vn(u * 2.4 + si * 7, 0, 43) > 0.72) p = lerp3(p, 0xb59b76, 0.35 * clamp01(y / hgt + 0.2)); // a rain stain running down
    return shade(p, (lowEdge ? 0.82 : 1) * (1 + (h(i, si, 44) - 0.5) * 0.08));
  };
  sides.forEach(([x0, z0, x1, z1, nx, nz], si) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) {
      const yb = i * bh, yt = (i + 1) * bh, P = [[x0, z0, yb, 0.045, true], [x1, z1, yb, 0.045, true], [x0, z0, yt, 0.004, false], [x1, z1, yt, 0.004, false]];
      const v = P.map(([px, pz, py, out, low], k) => ({ p: [cx + /** @type {number} */ (px) + nx * /** @type {number} */ (out), /** @type {number} */ (py), cz + /** @type {number} */ (pz) + nz * /** @type {number} */ (out)], c: tone(i, k % 2 ? len : 0, /** @type {number} */ (py), /** @type {boolean} */ (low), si) }));
      for (const q of [0, 2, 1, 1, 2, 3]) { pos.push(...v[q].p); col.push(...v[q].c); }
    }
  });
  const g = finish(pos, col);
  return g;
}

/** A sheet of corrugated tin between two eave points (e0, e1) and two ridge points (r0, r1): `n` ridges, rust at the eave and in patches, the crests catching the light. */
export function tinRoof(/** @type {number[]} */ e0, /** @type {number[]} */ e1, /** @type {number[]} */ r0, /** @type {number[]} */ r1, /** @type {number} */ n, /** @type {number} */ seed, amp = 0.035) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), rows = [0, 0.45, 1], K = n * 2;
  const wv = [e1[0] - e0[0], e1[1] - e0[1], e1[2] - e0[2]], dv = [r0[0] - e0[0], r0[1] - e0[1], r0[2] - e0[2]];
  let nrm = [wv[1] * dv[2] - wv[2] * dv[1], wv[2] * dv[0] - wv[0] * dv[2], wv[0] * dv[1] - wv[1] * dv[0]];
  if (nrm[1] < 0) nrm = nrm.map((q) => -q);
  const nl = Math.hypot(nrm[0], nrm[1], nrm[2]);
  nrm = nrm.map((q) => (q / nl) * amp);
  const grid = rows.map((u, ri) => Array.from({ length: K + 1 }, (_, k) => {
    const s = k / K, ex = e0[0] + wv[0] * s, ey = e0[1] + wv[1] * s, ez = e0[2] + wv[2] * s, rx = r0[0] + (r1[0] - r0[0]) * s, ry = r0[1] + (r1[1] - r0[1]) * s, rz = r0[2] + (r1[2] - r0[2]) * s;
    const wave = k % 2 ? 1 : -1, sheet = Math.floor(s * 4);
    const rustSheet = h(sheet, seed, 51) > 0.55 ? 1.5 : 0.8;
    let p = mix(wave > 0 ? 0xb6bbb7 : 0x8f9490, 0xa2a7a3, h(sheet, seed, 52) * 0.8); // a pale crest, a darker trough, each sheet its own age
    p = lerp3(p, 0x9a5e44, clamp01((1 - u) * 0.75 * rustSheet * (0.5 + vn(s * 7, ri, seed + 53))) + clamp01(vn(s * 9 + 2, u * 4, seed + 54) - 0.72) * 1.2); // rust at the eave, and in patches
    return { p: [ex + (rx - ex) * u + nrm[0] * wave, ey + (ry - ey) * u + nrm[1] * wave, ez + (rz - ez) * u + nrm[2] * wave], c: p };
  }));
  const tri = [];
  for (let ri = 0; ri < rows.length - 1; ri++) for (let k = 0; k < K; k++) tri.push([grid[ri][k], grid[ri + 1][k], grid[ri][k + 1]], [grid[ri][k + 1], grid[ri + 1][k], grid[ri + 1][k + 1]]);
  const q = tri[0].map((v) => v.p), ny = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]); // the first triangle's normal y: up, or flip them all
  const flip = ny < 0;
  for (const t of tri) for (const v of flip ? [t[0], t[2], t[1]] : t) { pos.push(...v.p); col.push(...v.c); }
  return finish(pos, col);
}

/** The round water tank: ribbed sheet (twelve ribs), rust at the foot and where the rim leaks, red dust splashed up from the ground. */
export function ribbedTank(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ R, /** @type {number} */ H) {
  const seg = 20, ys = [0, 0.45, 1.5, H], pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  ys.forEach((y, j) => {
    for (let c = 0; c < seg; c++) {
      const a = (TAU * c) / seg, r = R * (c % 2 ? 1 : 0.955);
      pos.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
      let p = mix(0x9aa6a2, 0xb0b8b4, (c % 2) * 0.6 + 0.2 * vn(c * 0.5, j, 61));
      p = lerp3(p, 0xa0684c, j === 3 ? 0.35 + (h(c, 0, 62) > 0.6 ? 0.3 : 0) : j === 2 ? (h(c >> 1, 1, 62) > 0.65 ? 0.4 : 0.05) : 0); // rust streaks down from the rim
      if (j < 2) p = lerp3(p, 0xb06a48, j === 0 ? 0.65 : 0.3); // dust and a rusty foot
      col.push(p[0], p[1], p[2]);
    }
  });
  for (let j = 0; j < ys.length - 1; j++) for (let c = 0; c < seg; c++) { const a = j * seg + c, b = j * seg + ((c + 1) % seg); idx.push(a, a + seg, b, b, a + seg, b + seg); }
  return finish(pos, col, idx);
}

// ---- the bark that hangs off the gums (life stage: one merged mesh) ---------------------------------------------------------------------------------------------------------------
/** 'lite' (bare, or rung 7 and more): none; 'low' (named low, no shadows, rung 3 and more): half; else 'high'. */
export function barkLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
/** The ribbons as plain numbers: for every gum, where each one hangs from (height up the trunk, angle round it), its length and width. Seeded by the tree's place only. */
export function barkPlan(/** @type {Tree[]} */ ghost, /** @type {Tree[]} */ grove, level = 'high') {
  if (level === 'lite') return [];
  return [...grove.map((t) => ({ t, tall: true, n: 5 })), ...ghost.map((t) => ({ t, tall: false, n: 3 }))].flatMap(({ t, tall, n }, ti) => {
    const count = level === 'low' ? Math.floor(n / 2) : n, th = (tall ? 4.4 : 2.9) * t.s;
    return Array.from({ length: count }, (_, i) => ({ t, tall, y: th * (0.32 + 0.6 * h(t.x + i, t.z, 71 + ti)), ang: h(t.x, t.z + i, 72) * TAU, len: (1.0 + 1.0 * h(t.x, t.z, 73 + i)) * (tall ? 1 : 0.7), wid: 0.16 + 0.12 * h(i, ti, 74) }));
  });
}
/** The merged geometry of the ribbons: each a bent strip with a tapering tip, cream-tan inside and pale outside, hanging off the trunk and curling away at its foot. */
export function barkGeometry(/** @type {ReturnType<typeof barkPlan>} */ plan) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  for (const b of plan) {
    const nx = Math.cos(b.ang), nz = Math.sin(b.ang), tx = -nz, tz = nx;
    const at = (/** @type {number} */ drop, /** @type {number} */ out, /** @type {number} */ w, /** @type {number} */ side) => {
      const ax = trunkAt(b.t, b.tall, b.y - drop);
      return [ax.x + nx * (ax.r + out) + tx * w * side, b.y - drop, ax.z + nz * (ax.r + out) + tz * w * side];
    };
    const rows = [[0, 0.012, b.wid / 2, 0xcfae8c], [b.len * 0.5, 0.05, b.wid / 2, 0xe2dcc8], [b.len, 0.24, 0.012, 0xb9a98a]];
    const pts = rows.map(([drop, out, w]) => [at(drop, out, w, -1), at(drop, out, w, 1)]);
    const cs = rows.map((r) => mix(/** @type {number} */ (r[3]), 0x8a6a4e, 0.15 * h(b.y, b.ang, 75)));
    const T = (/** @type {number[]} */ p, /** @type {number[]} */ c) => { pos.push(...p); col.push(...c); };
    T(pts[0][0], cs[0]); T(pts[0][1], cs[0]); T(pts[1][0], cs[1]);
    T(pts[0][1], cs[0]); T(pts[1][1], cs[1]); T(pts[1][0], cs[1]);
    T(pts[1][0], cs[1]); T(pts[1][1], cs[1]); T(pts[2][0], cs[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Adds the ribbons to a life object by chaining dispose onto it (every other member kept). LITE adds nothing. */
export function addBark(/** @type {{ dispose: () => void }} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier } | undefined} */ ctx, /** @type {Tree[]} */ ghost, /** @type {Tree[]} */ grove) {
  const plan = barkPlan(ghost, grove, barkLevel(ctx?.tier));
  if (!plan.length || !ctx?.scene) return life;
  const geo = barkGeometry(plan), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'wattle:bark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const scene = ctx.scene;
  scene.add(mesh);
  let done = false;
  return {
    ...life,
    bark: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
