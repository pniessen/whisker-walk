/** @import { Hex, Cover, BackAnchor, BackOpts, LatheRow, WingShape } from '../types/catfound.js' */ import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { TORSO, torsoUnitAt } from './torso.js';
import { CAPE, CAPE_SIT } from './cape.js';
import { shopEntry } from '../shophook.js';
import { SEAT, rgb, mix, shade, smooth, coverLocal, coverScaled, _v3, backAnchor, frameOf, grid, orient, lathe } from './backsurface.js';

export { backAnchor };
export { HOOD, DRAWSTRING_WHITE, DRAWSTRING, hoodGeometry, buildHood, slideHoodTo } from './hood.js';

// BACK ITEMS AS SHAPED THINGS ON THE BACK (accessories polish Task 2, 2026-11-03).
//
// The owner: "the back accessories (wings, jetpack, tiny backpack) look like
// silly boxes". They were a blue cube parked over the back, two grey
// cylinders and two flat coloured plates, hung on the cat group and carried
// on the posed torso only in the sit: in the stalk the cube floated, and over
// the cape the pack sank into the cloth, the tanks were buried in it and the
// wings came out through it.
//
// Each item here is built ON the torso and hung on the body (model.js
// body.add), so it follows every pose as the coats and the cape do. Its
// pieces are made in an ITEM frame (x to the side, y out of the back, z toward
// the tail), turned onto a spot of the outer surface (backAnchor: the fur, the
// coat shell or the cape's cloth) and seated on it: lifted along the normal
// there until its lowest vertex is SEAT mm off that surface. Then the whole
// thing is brought back into the body's frame by 1 / bodyScale (placeOnBack),
// so the torso's scale does not squash it (as model.js onCape does for the
// confetti dots). Straps are drawn straight on the surface, a few mm out. One
// vertex-coloured mesh per item (two for the wings, which flutter).

export const BACK_ITEM_IDS = ['backpack', 'jetpack', 'wings', 'haybalepack', 'flowerbasket'];

// Palette (the old items' colours, and the brief's new ones).
export const PACK_BLUE = 0x3a6ea5;
const PACK_FLAP = 0x2d5684;
const PACK_BUCKLE = 0xf2c14e;
export const STRAP_GREY = 0x55606e;
export const JETPACK_SILVER = 0xb8bcc4;
const JETPACK_RED = 0xd8303c;
const JETPACK_DARK = 0x3a3f48;
export const JETPACK_FLAME = 0xf2822e;
const FLAME_TIP = 0xffd65a;
export const WING_CORAL = 0xf29a8a;
export const WING_SAGE = 0x9fc9a0;
const WING_PLUM = 0x4a2a4a;
const WING_SPOT = 0xffffff;

// The wings sit a little higher off the surface than the other items (SEAT,
// backsurface.js): they flutter about their root.
const WING_SEAT = 0.004;

// Turn geometry built in the item frame onto the anchor (body-scaled frame),
// then bring it into the body's frame by 1 / bodyScale (counter-scaled).
export function placeOnBack(/** @type {THREE.BufferGeometry} */ geo, /** @type {BackAnchor} */ anchor, /** @type {readonly number[]} */ bodyScale) {
  geo.applyMatrix4(frameOf(anchor));
  geo.scale(1 / bodyScale[0], 1 / bodyScale[1], 1 / bodyScale[2]);
  return geo;
}

// How far the closest vertex of `geo` (body-scaled frame) is outside the
// surface, measured along the ray from the body's centre through it.
const _p = new THREE.Vector3(), _l = new THREE.Vector3(), _s = new THREE.Vector3();
const _ua = [0, 0, 0];
function clearance(/** @type {THREE.BufferGeometry} */ geo, /** @type {Cover} */ cover, /** @type {readonly number[]} */ bodyScale, which = /** @type {THREE.Vector3 | null} */ (null)) {
  const p = geo.attributes.position;
  let low = Infinity;
  for (let i = 0; i < p.count; i++) {
    _p.fromBufferAttribute(p, i);
    _l.set(_p.x / bodyScale[0], _p.y / bodyScale[1], _p.z / bodyScale[2]);
    torsoUnitAt([_l.x, _l.y, _l.z], _ua);
    coverLocal(_ua[0], _ua[1], _ua[2], cover, _s).multiply(_v3(bodyScale));
    const c = _p.length() - _s.length();
    if (c < low) { low = c; if (which) which.fromBufferAttribute(p, i); }
  }
  return low;
}

// How far along the anchor's normal item-frame geometry must be lifted so its
// closest vertex is `gap` off the surface.
function seatLift(/** @type {THREE.BufferGeometry} */ geo, /** @type {BackAnchor} */ anchor, /** @type {Cover} */ cover, /** @type {readonly number[]} */ bodyScale, /** @type {number} */ gap) {
  return gap - clearance(geo.clone().applyMatrix4(frameOf(anchor)), cover, bodyScale);
}
// The anchor over `dir`, lifted so `geo` (item frame) rests `gap` off the surface.
export function seatedAnchor(/** @type {THREE.BufferGeometry} */ geo, /** @type {readonly number[]} */ dir, /** @type {Cover} */ cover, /** @type {readonly number[]} */ bodyScale, /** @type {number} */ gap) {
  const lift = seatLift(geo, backAnchor(dir, { bodyScale, cover }), cover, bodyScale, gap);
  return backAnchor(dir, { bodyScale, cover }, lift);
}
// Straps (body-scaled frame) brought into the body's frame and merged with
// the placed item.
function withStraps(/** @type {THREE.BufferGeometry} */ item, /** @type {THREE.BufferGeometry[]} */ straps, /** @type {readonly number[]} */ bodyScale) {
  for (const g of straps) g.scale(1 / bodyScale[0], 1 / bodyScale[1], 1 / bodyScale[2]);
  const geo = mergeGeometries([item, ...straps]);
  geo.computeVertexNormals();
  return geo;
}

// --- geometry builders ----------------------------------------------------

function paint(/** @type {THREE.BufferGeometry} */ geo, /** @type {Hex | ((x: number, y: number, z: number) => Hex)} */ colour) {
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const c = rgb(typeof colour === 'function' ? colour(p.getX(i), p.getY(i), p.getZ(i)) : colour);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// The rounded box with half sizes h = [hx, hy, hz] and corner radius r: a
// segmented box whose every point is carried onto the rounded surface.
// rbPoint(q, h, r, off) is the same projection for any point q on (or
// outside) the plain box, `off` further out along the surface normal.
function rbPoint(/** @type {THREE.Vector3} */ q, /** @type {number[]} */ h, /** @type {number} */ r, off = 0) {
  const inner = new THREE.Vector3(
    Math.max(-(h[0] - r), Math.min(h[0] - r, q.x)),
    Math.max(-(h[1] - r), Math.min(h[1] - r, q.y)),
    Math.max(-(h[2] - r), Math.min(h[2] - r, q.z)));
  const n = q.clone().sub(inner);
  if (n.lengthSq() < 1e-14) n.set(0, 1, 0);
  n.normalize();
  return [inner.addScaledVector(n, r + off), n];
}
function roundedBox(/** @type {number[]} */ h, /** @type {number} */ r, /** @type {[number, number, number]} */ segs, /** @type {Hex | ((x: number, y: number, z: number) => Hex)} */ colour) {
  let geo = /** @type {any} */ (new THREE.BoxGeometry(2 * h[0], 2 * h[1], 2 * h[2], ...segs));
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo);
  const p = geo.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const [v] = rbPoint(q.fromBufferAttribute(p, i), h, r);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  paint(geo, colour);
  geo.computeVertexNormals();
  return geo;
}

// A thin wedge (a fin): triangle a, b, c, `thick` through, along `n`.
function fin(/** @type {THREE.Vector3} */ a, /** @type {THREE.Vector3} */ b, /** @type {THREE.Vector3} */ c, /** @type {THREE.Vector3} */ n, /** @type {number} */ thick, /** @type {Hex} */ hex) {
  const h = n.clone().normalize().multiplyScalar(thick / 2);
  const P = [a, b, c].flatMap((v) => [v.clone().add(h), v.clone().sub(h)]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.flatMap((v) => [v.x, v.y, v.z])), 3));
  // faces: top (0 2 4), bottom (1 5 3), sides
  geo.setIndex([0, 2, 4, 1, 5, 3, 0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 0, 0, 5, 1]);
  paint(geo, hex);
  geo.computeVertexNormals();
  return orient(geo, [[0, h]]);
}

// --- straps ---------------------------------------------------------------

// The surface direction at body-local direction height uz and angle phi from
// the top (toward +x): u = (r sin phi, r cos phi, uz), r = sqrt(1 - uz²).
const ringDir = (/** @type {number} */ uz, /** @type {number} */ phi) => { const r = Math.sqrt(1 - uz * uz); return new THREE.Vector3(r * Math.sin(phi), r * Math.cos(phi), uz); };
// Where a cape's cloth ends round the flank at height uz (its edge, a = 1),
// the shorter of the standing and the sitting cloth.
function capeEdge(/** @type {number} */ uz) {
  return Math.min(...[CAPE, CAPE_SIT].map((C) => {
    const s = Math.min(1, Math.max(0, (uz - C.zFront) / (C.zBackSide - C.zFront)));
    return s < 0.5 ? C.wrapFront + (C.wrapMid - C.wrapFront) * smooth(0, 0.5, s) : C.wrapMid + (C.wrapBack - C.wrapMid) * smooth(0.5, 1, s);
  }));
}
// The strap's path (the brief): from the pack's front corner `from` (body-
// scaled frame) forward to (uz STRAP.uz, phi STRAP.from), then down round the
// front of the shoulder at that height to phi STRAP.to — over a cape, ending
// just above its hem.
export const STRAP = Object.freeze({ uz: -0.45, from: 0.5, to: 2.3, out: 0.004, width: 0.016, thick: 0.004, hemGap: 0.1 });
function strap(/** @type {THREE.Vector3} */ from, /** @type {number} */ side, /** @type {Cover} */ cover, /** @type {readonly number[]} */ bodyScale, /** @type {number} */ steps) {
  const fl = new THREE.Vector3(from.x / bodyScale[0], from.y / bodyScale[1], from.z / bodyScale[2]);
  const u0 = new THREE.Vector3(...torsoUnitAt(fl.toArray()));
  const uz0 = u0.z, phi0 = Math.atan2(Math.abs(u0.x), u0.y);
  const to = cover === 'cape' ? Math.min(STRAP.to, capeEdge(STRAP.uz) - STRAP.hemGap) : STRAP.to;
  // one smooth curve in (uz, phi): a cubic from the corner, heading forward,
  // turning onto the ring at uz STRAP.uz by phi STRAP.from, then round it
  const Q = [[uz0, phi0], [STRAP.uz, phi0], [STRAP.uz, STRAP.from], [STRAP.uz, to]];
  const path = [];
  for (let k = 0; k <= steps; k++) {
    const f = k / steps, g = 1 - f;
    const w = [g * g * g, 3 * g * g * f, 3 * g * f * f, f * f * f];
    path.push([0, 1].map((c) => w.reduce((a, wk, q) => a + wk * Q[q][c], 0)));
  }
  const C = /** @type {THREE.Vector3[]} */ ([]), N = /** @type {THREE.Vector3[]} */ ([]);
  for (const [uz, phi] of path) {
    const u = ringDir(uz, side * phi);
    const P = coverScaled(u, cover, bodyScale);
    // the normal there, by finite differences on the surface
    const e = 1e-3;
    const A = coverScaled(ringDir(uz, side * (phi + e)), cover, bodyScale).sub(P);
    const B = coverScaled(ringDir(Math.min(0.999, uz + e), side * phi), cover, bodyScale).sub(P);
    const n = new THREE.Vector3().crossVectors(A, B).normalize();
    if (n.dot(P) < 0) n.negate();
    C.push(P); N.push(n);
  }
  // a flat band: four corners (±width/2 across, ±thick/2 through) round
  // each centre STRAP.out off the surface; the last section pinched shut.
  const n = C.length;
  return grid(n, 5, {}, (i, j) => {
    const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)];
    const t = b.clone().sub(a).normalize();
    const nn = N[i].clone().addScaledVector(t, -N[i].dot(t)).normalize();
    const bn = new THREE.Vector3().crossVectors(t, nn).normalize();
    const end = i === n - 1 ? 0.25 : 1;
    const corner = [[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]][j];
    const p = C[i].clone().addScaledVector(nn, STRAP.out + corner[1] * (STRAP.thick / 2) * end)
      .addScaledVector(bn, corner[0] * (STRAP.width / 2) * end);
    const out = nn.clone().multiplyScalar(corner[1]).addScaledVector(bn, corner[0]).normalize();
    return { p, c: STRAP_GREY, out };
  });
}

// --- the backpack ---------------------------------------------------------

// A soft rounded pack (half sizes, corner radius) bent to the back's curve
// (y -= x² / bend), centred over the unit direction `dir` (mid-back, behind
// the shoulder blades toward the middle, where the walk camera sees it; fix
// round 1 made it 1.35× the brief's 16 cm and moved it back from z 0.05, `k`
// scales its small parts); a darker flap over the top front half with a yellow
// buckle; a small pocket on the tail end; two grey straps.
export const PACK = Object.freeze({ dir: [0, 0.94, 0.18], size: [0.216, 0.115, 0.175], r: 0.04, bend: 0.5, puff: 0.016, belly: 0.07, k: 1.35 });
// the flap, the buckle and the pocket (the Tiny Backpack's trims)
function packTrims(/** @type {number[]} */ h, /** @type {number} */ lift, /** @type {boolean} */ simple, /** @type {number} */ K) {
  // the flap: over the top's front half and down the front face, 3 mm off it,
  // its edges tucked onto the pack; the tongue longer in the middle
  const [fi, fj] = simple ? [5, 6] : [8, 9];
  const fw = h[0] - 0.008 * K, frontRows = Math.round(fj * 0.35);
  const tongue = (/** @type {number} */ x) => (0.012 - 0.03 * (x / fw) ** 2) * K;
  const flap = grid(fi, fj, {}, (i, j) => {
    const x = -fw + (2 * fw * i) / (fi - 1);
    let q;
    if (j < frontRows) q = new THREE.Vector3(x, -0.006 + ((h[1] + 0.006) * j) / frontRows, -h[2] - 0.01);
    else q = new THREE.Vector3(x, h[1] + 0.01, -h[2] + ((tongue(x) + h[2]) * (j - frontRows)) / (fj - 1 - frontRows));
    const edge = i === 0 || i === fi - 1 || j === 0 || j === fj - 1;
    const [p, n] = rbPoint(q, h, PACK.r, edge ? 0.0012 : 0.0032);
    return { p: p.add(new THREE.Vector3(0, lift, 0)), c: j === fj - 1 ? shade(PACK_FLAP, 0.85) : PACK_FLAP, out: n };
  });
  const buckle = paint(new THREE.BoxGeometry(0.022 * K, 0.008 * K, 0.016 * K), PACK_BUCKLE);
  buckle.deleteAttribute('uv');
  buckle.translate(0, lift + h[1] + 0.006 * K, tongue(0) - 0.006 * K);
  // the pocket on the tail end, its top edge (the zip) in the flap's colour
  const ph = [Math.min(0.05 * K, h[0] - 0.02 * K), 0.022 * K, 0.014 * K];
  const pocket = roundedBox(ph, 0.01 * K, simple ? [2, 1, 1] : [4, 2, 2], (x, y) => (y > ph[1] - 0.006 * K ? PACK_FLAP : shade(PACK_BLUE, 1.06)));
  pocket.translate(0, lift - 0.01 * K, h[2] + ph[2] - 0.006 * K);
  return [flap, buckle, pocket];
}

// The Hay-bale Backpack (found outfits step 2; beauty pass) is this pack with
// a straw bale for its body: the same rounded box 1.2 times larger and finer,
// the same bend, seat and straps, no flap, buckle or pocket. Its straw runs
// in streaks along the bale (three straw tones by height and depth, so every
// vertex along a streak shares one), its two ends are the cut stalks, darker
// and speckled; two twine bands round it, and loose stalks poke out of its top
// and ends.
//
// The Flower Basket (Market step 4) is the same bale as a little wicker
// basket heaped with blooms: the pack's own size, its sides a basket weave
// (light and dark withies in turn, a darker rim round the top), its top a
// mound of leaves dotted with petals; its one band is a wicker handle
// arching over the blooms (bandX 0, raised `arch` over the top), and the
// loose stalks are leaves poking up, with round blooms among them.
const HAY = Object.freeze({ size: 1.2, straw: 0xd9b75a, dark: 0xb8963e, light: 0xecd27e, cut: 0xa8852e, twine: 0x8a5a2a, bandX: 0.42, bandW: 0.008, off: 0.003,
  stalks: [0xecd27e, 0xd9b75a, 0xb8963e] });
const BASKET = Object.freeze({ size: 1, light: 0xc8935a, dark: 0x96643a, rim: 0x7a4e2c, twine: 0x8a5a32, bandX: 0, bandW: 0.007, off: 0.003, arch: 0.07,
  stalks: [0x4f9a3a, 0x3f7e30, 0x6cb04a], leaf: [0x4f9a3a, 0x3f7e30], petals: [0xf2a0c0, 0xf2e04e, 0xfdfaf2, 0xe0607a, 0xb48ae0] });
/** @param {number[]} h @returns {(x: number, y: number, z: number) => Hex} */ function hayColour(h) {
  return (x, y, z) => {
    if (y < -h[1] + 0.012) return shade(HAY.dark, 0.85);
    if (Math.abs(x) > h[0] - 0.014) return (Math.round(y * 160) + Math.round(z * 140)) & 1 ? HAY.cut : HAY.dark;
    return [HAY.straw, HAY.light, HAY.dark][(((Math.round(y * 70) + 2 * Math.round(z * 55)) % 3) + 3) % 3];
  };
}
/** @param {number[]} h @returns {(x: number, y: number, z: number) => Hex} */ function basketColour(h) {
  const B = BASKET;
  return (x, y, z) => {
    if (y > h[1] - 0.008) return (Math.round(x * 90) + 3 * Math.round(z * 90)) % 4 ? B.leaf[Math.round(x * 50 + z * 30) & 1] : B.petals[(((Math.round(x * 45) + 2 * Math.round(z * 45)) % 5) + 5) % 5];
    if (y > h[1] - 0.02) return B.rim;
    return (Math.round(y * 110) + Math.round((x + z) * 60)) & 1 ? B.light : B.dark;
  };
}
// two twine bands round the bale's short way (in y-z), loose stalks out of its top and ends
// (one band where bandX is 0: the basket's handle, over its middle)
function hayTrims(/** @type {number[]} */ h, /** @type {number} */ lift, /** @type {boolean} */ simple, /** @type {any} */ L = HAY) {
  const around = simple ? 12 : 24;
  const bands = (L.bandX ? [-1, 1] : [1]).map((side) => grid(around, 2, { wrapU: true }, (i, j) => {
    const th = (2 * Math.PI * i) / around + Math.PI / 4;
    const dz = Math.cos(th), dy = Math.sin(th);
    const k = 1 / Math.max(Math.abs(dz) / h[2], Math.abs(dy) / h[1]);
    const x = side * L.bandX * h[0] + (j ? 1 : -1) * L.bandW;
    const [p, n] = rbPoint(new THREE.Vector3(x, dy * k, dz * k), h, PACK.r, L.off);
    return { p: p.add(new THREE.Vector3(0, lift + (L.arch ?? 0) * Math.max(0, dy), 0)), c: L.twine, out: n };
  }));
  // [x share of the half-length, z, lean about z, lean about x, on an end]
  const STALKS = [[-0.4, 0.02, 0.4, 0.2], [0.3, -0.03, -0.5, -0.1], [0.7, 0.04, 0.3, 0.3], [-0.75, -0.02, -0.3, -0.25], [0.05, 0.05, 0.15, 0.5],
    [-1, 0.01, 1.3, 0.2, 1], [1, -0.02, -1.25, -0.1, 1], [1, 0.03, -1.45, 0.3, 1]];
  const strands = (simple ? STALKS.slice(0, 3) : STALKS).map(([x, z, lean, tip, end], i) => {
    const g = paint(new THREE.ConeGeometry(L.petals ? 0.006 : 0.0035, 0.042, 3, 1), L.stalks[i % 3]);
    g.deleteAttribute('uv');
    g.rotateX(tip).rotateZ(lean);
    g.translate(x * (h[0] - (end ? 0.004 : 0.03)), lift + (end ? 0.004 : h[1] + 0.012), z);
    return g;
  });
  // the basket's blooms: round heads in the petals' colours on the mound
  const blooms = (L.petals ? STALKS.slice(0, simple ? 4 : 8) : []).map(([x, z], i) => {
    const g = paint(new THREE.SphereGeometry(0.017, 5, 3), L.petals[i % 5]);
    g.deleteAttribute('uv');
    return g.translate(x * 0.8 * h[0], lift + h[1] + 0.014, z * 1.6);
  });
  return [...bands, ...strands, ...blooms];
}

/** @typedef {{ size: number, paint: (h: number[]) => (x: number, y: number, z: number) => Hex, trims: (h: number[], lift: number, simple: boolean) => THREE.BufferGeometry[] }} PackLook */
// `look`: a shop pack's own body paint and trims (src/cat/shopwear.js)
// `hay`: HAY (the bale) or BASKET (the Flower Basket), or nothing (the Tiny Backpack)
function backpack(/** @type {BackOpts} */ { bodyScale, cover, simple, fx }, hay = /** @type {typeof HAY | typeof BASKET | null} */ (null), look = /** @type {PackLook | null} */ (null)) {
  const sz = look ? look.size : hay ? hay.size : 1;
  const h = [PACK.size[0] / 2 * fx * sz, PACK.size[1] / 2 * sz, PACK.size[2] / 2 * sz], K = PACK.k;
  const lift = h[1];   // the item frame's origin is on the surface; the pack stands on it
  const body = roundedBox(h, PACK.r, simple ? (hay ? [5, 2, 4] : [4, 2, 3]) : hay ? [9, 4, 7] : [7, 4, 6], look ? look.paint(h) : hay ? (hay === HAY ? hayColour : basketColour)(h) : (x, y, z) => (y < -h[1] + 0.012 * K ? shade(PACK_BLUE, 0.85) : PACK_BLUE));
  body.translate(0, lift, 0);
  const parts = look ? [body, ...look.trims(h, lift, simple)] : hay ? [body, ...hayTrims(h, lift, simple, hay)] : [body, ...packTrims(h, lift, simple, K)];
  // soft: the top domes up to PACK.puff in the middle and the sides belly out
  // (x × 1 + PACK.belly at mid-height); then the whole pack bends to the back
  const free = (/** @type {number} */ v, /** @type {number} */ hv) => Math.max(0, 1 - (v / hv) ** 2);
  for (const g of parts) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) - lift, z = p.getZ(i);
      const dome = y > 0 ? PACK.puff * free(x, h[0]) * free(z, h[2]) * (y / h[1]) : 0;
      const nx = x * (1 + PACK.belly * free(z, h[2] + 0.01 * K) * free(y, h[1] + 0.01 * K));
      p.setXYZ(i, nx, y + lift + dome - nx ** 2 / PACK.bend, z);
    }
    g.computeVertexNormals();
  }
  const pack = mergeGeometries(parts);
  const anchor = seatedAnchor(pack, PACK.dir, cover, bodyScale, SEAT);
  const m = frameOf(anchor);
  // the straps start under the pack's front corners (its front edge)
  const corners = [-1, 1].map((side) => {
    const x = side * (h[0] - 0.02 * K);
    return new THREE.Vector3(x, lift - h[1] + 0.006 - x * x / PACK.bend, -h[2] + 0.015 * K).applyMatrix4(m);
  });
  const straps = corners.map((c, k) => strap(c, k ? 1 : -1, cover, bodyScale, simple ? 10 : 18));
  return [withStraps(placeOnBack(pack, anchor, bodyScale), straps, bodyScale)];
}

// --- the jetpack ----------------------------------------------------------

// A rounded back plate on the back over `dir`; two capsule tanks along the
// spine either side (x ±tankX, radius tankR, length tankL), silver, red nose
// cones toward the head; at the tail end two dark nozzle bells and orange
// flame cones pointing back and down; small red fins; straps like the pack's.
// Built at the brief's sizes and scaled by `k` (fix round 1: 1.2×, and moved
// back from z 0.1, so the walk camera sees it past the head).
export const JETPACK = Object.freeze({ dir: [0, 0.94, 0.17], k: 1.2, plate: [0.15, 0.025, 0.17], plateR: 0.011, tankX: 0.055, tankR: 0.04, tankL: 0.2, flameDir: [0, -0.32, 1] });
function jetpack(/** @type {BackOpts} */ { bodyScale, cover, simple, fx }) {
  const J = JETPACK;
  const h = [J.plate[0] / 2 * fx, J.plate[1] / 2, J.plate[2] / 2];
  const plate = roundedBox(h, J.plateR, simple ? [3, 1, 3] : [5, 2, 5], (x, y) => (y > 0 ? shade(JETPACK_DARK, 1.25) : JETPACK_DARK));
  plate.translate(0, h[1], 0);
  const sides = simple ? 8 : 10;
  const parts = [plate];
  const R = J.tankR, L = J.tankL, ty = 2 * h[1] + R - 0.006;
  const S = JETPACK_SILVER, RED = JETPACK_RED, D = JETPACK_DARK;
  /** @type {LatheRow[]} */ const tankRows = simple
    ? [[-L / 2, 0, RED], [-L / 2 + 0.03, R * 0.72, RED], [-L / 2 + 0.055, R, RED], [-L / 2 + 0.058, R, S], [0.03, R, S], [0.03, R * 1.08, RED], [0.045, R * 1.08, RED], [0.045, R, S], [L / 2 - 0.025, R * 0.92, S], [L / 2, 0, S]]
    : [[-L / 2, 0, RED], [-L / 2 + 0.012, R * 0.42, RED], [-L / 2 + 0.03, R * 0.74, RED], [-L / 2 + 0.048, R * 0.94, RED], [-L / 2 + 0.056, R, RED],
      [-L / 2 + 0.058, R * 1.06, D], [-L / 2 + 0.066, R * 1.06, D], [-L / 2 + 0.068, R, S], [0.03, R, S], [0.03, R * 1.08, RED], [0.045, R * 1.08, RED],
      [0.045, R, S], [L / 2 - 0.03, R * 0.96, S], [L / 2 - 0.012, R * 0.72, S], [L / 2, 0, S]];
  const flameDir = new THREE.Vector3(...J.flameDir).normalize();
  const coneSides = simple ? 6 : 8;
  for (const side of [-1, 1]) {
    const cx = side * J.tankX * fx;
    parts.push(lathe(tankRows, sides, new THREE.Vector3(cx, ty, 0), new THREE.Vector3(0, 0, 1)));
    // the nozzle bell under the tank's back end, opening back and down, and the flame from it
    const nb = new THREE.Vector3(cx, ty - R * 0.4, L / 2 - 0.018);
    parts.push(lathe(simple
      ? [[0, 0.015, D], [0.04, 0.027, D], [0.038, 0.019, shade(D, 0.6)], [0.03, 0, shade(D, 0.6)]]
      : [[0, 0.015, D], [0.016, 0.017, D], [0.032, 0.023, D], [0.04, 0.027, shade(D, 1.25)], [0.038, 0.02, shade(D, 0.6)], [0.03, 0, shade(D, 0.6)]], coneSides, nb, flameDir));
    parts.push(lathe(simple
      ? [[0.034, 0.019, JETPACK_FLAME], [0.07, 0.012, JETPACK_FLAME], [0.105, 0, FLAME_TIP]]
      : [[0.034, 0.019, JETPACK_FLAME], [0.052, 0.017, JETPACK_FLAME], [0.072, 0.011, mix(JETPACK_FLAME, FLAME_TIP, 0.5)], [0.092, 0.005, FLAME_TIP], [0.105, 0, FLAME_TIP]], coneSides, nb, flameDir));
    // a small red fin on the tank's outer side at the back
    const fy = ty + 0.004;
    parts.push(fin(new THREE.Vector3(cx + side * R * 0.9, fy, 0.02), new THREE.Vector3(cx + side * R * 0.9, fy, 0.085),
      new THREE.Vector3(cx + side * (R + 0.03), fy - 0.012, 0.095), new THREE.Vector3(0, 1, 0), 0.005, RED));
  }
  const pack = mergeGeometries(parts).scale(J.k, J.k, J.k);
  const anchor = seatedAnchor(pack, J.dir, cover, bodyScale, SEAT);
  const m = frameOf(anchor);
  const corners = [-1, 1].map((side) => {
    const x = side * (h[0] - 0.015) * J.k;
    return new THREE.Vector3(x, 0.004 * J.k, (-h[2] + 0.012) * J.k).applyMatrix4(m);
  });
  const straps = corners.map((c, k) => strap(c, k ? 1 : -1, cover, bodyScale, simple ? 10 : 16));
  return [withStraps(placeOnBack(pack, anchor, bodyScale), straps, bodyScale)];
}

// --- the wings ------------------------------------------------------------

// Butterfly wings: per side a forewing and a smaller hindwing, each a fan
// grid from the root (spokes × rings) in the wing's own plane, which faces
// the tail (the walk camera sees their faces). A spoke at angle psi goes out
// sideways and up (psi 0 straight out, pi/2 straight up); its length is the
// outline R(t) through `shape` [t, R/len] (t 0 the lowest spoke .. 1 the
// highest). The forewing is raised (psi from..to, below), the hindwing
// below it, `layer` behind it
// (toward the tail), and both are cupped (z += cup·r², tips toward the tail).
// The plane is then leaned `lean` about x (positive: its top toward the tail) and turned
// `sweep` (its outer edge toward the tail), and the root seated on the back
// at the withers. The flutter turns each wing about its in-plane upright
// (the hinge), so the wings swing open and shut without dipping into the back.
// Fix round 1: 1.5× the brief's sizes (forewing 0.34), so from behind they
// spread wider than the body and show beside the head. Owner, 2026-11-04:
// the wings stand UP, like a resting butterfly's raised wings (they leaned back
// toward the tail, lean 0.44, forewing psi 0.22..1.38, hindwing -0.28..0.42).
// The forewing now spans psi 0.6..1.5 (31°..86°, nearly upright at its top
// edge) and the hindwing 0.05..0.7; `lean` -0.3 tips the plane's top toward
// the head just enough to cancel the withers' backward slope at the seat (at
// 0 the top stood 10 cm behind the root; now 2 cm), so the hinge stands within
// ~16° of vertical, mostly outward (the seat's own tilt); `sweep` 0.4 (was
// 0.3) turns each outer edge toward the tail, so from the side the raised
// wings still show a face and from behind they open in a V. Each wing hangs under
// a pivot (body child, scale 1 / bodyScale), so it lives in the body-SCALED
// frame and its flutter and sit stand are true rotations, not sheared by the
// torso's non-uniform scale.
export const WINGS = Object.freeze({
  dir: [0.12, 0.97, -0.1], lean: -0.3, sweep: 0.4, cup: 0.1, layer: 0.006, band: 0.82,
  fore: { len: 0.34, from: 0.6, to: 1.5, shape: [[0, 0.6], [0.35, 0.95], [0.6, 1], [0.85, 0.82], [1, 0.58]] },
  hind: { len: 0.24, from: 0.05, to: 0.7, shape: [[0, 0.68], [0.4, 1], [0.75, 0.92], [1, 0.62]] },
});
function outline(/** @type {number[][]} */ shape, /** @type {number} */ t) {
  for (let k = 1; k < shape.length; k++) {
    if (t <= shape[k][0]) {
      const [t0, r0] = shape[k - 1], [t1, r1] = shape[k];
      return r0 + (r1 - r0) * smooth(0, 1, (t - t0) / (t1 - t0));
    }
  }
  return shape[shape.length - 1][1];
}
function wingPanel(/** @type {WingShape} */ W, /** @type {any} */ { body, spots }, /** @type {number} */ side, /** @type {boolean} */ simple, /** @type {number} */ layer) {
  const spokes = simple ? 8 : 13, rings = simple ? [0, 0.4, 0.7, 0.86, 1] : [0, 0.3, 0.55, 0.75, 0.88, 1];
  const r0 = 0.012;
  const veinEvery = simple ? 2 : 3;
  return grid(spokes, rings.length, {}, (i, j) => {
    const t = i / (spokes - 1), psi = W.from + (W.to - W.from) * t;
    const R = W.len * outline(W.shape, t), f = rings[j], r = r0 + (R - r0) * f;
    const p = new THREE.Vector3(side * Math.cos(psi) * r, Math.sin(psi) * r, WINGS.cup * r * r + layer);
    let col;
    if (f > WINGS.band) col = WING_PLUM;
    else if (f === 0) col = shade(body, 0.72);
    else {
      col = rgb(body);
      if (f < 0.35) col = mix(shade(body, 0.8), body, f / 0.35);
      if (i % veinEvery === 0 && i > 0 && i < spokes - 1) col = mix(col, WING_PLUM, 0.55);
      if (spots && spots(i, j, spokes, rings.length)) col = WING_SPOT;
    }
    return { p, c: col, out: new THREE.Vector3(0, 0, 1) };
  });
}
// 2-3 white spots near the forewing's tip: on the ring inside the band,
// between veins, on the spokes round the tip (t ~0.6).
const foreSpots = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ spokes, /** @type {number} */ nr) => {
  if (j !== nr - 3) return false;
  const tip = Math.round(0.6 * (spokes - 1));
  return spokes > 8 ? [tip - 2, tip - 1, tip + 1].includes(i) && i % 3 !== 0 : [tip - 1, tip + 1].includes(i) && i % 2 !== 0;
};
function wing(/** @type {number} */ side, /** @type {BackOpts} */ { bodyScale, cover, simple }) {
  const fore = wingPanel(WINGS.fore, { body: WING_CORAL, spots: foreSpots }, side, simple, 0);
  const hind = wingPanel(WINGS.hind, { body: WING_SAGE }, side, simple, WINGS.layer);
  const geo = mergeGeometries([fore, hind]);
  // lean the top toward the tail, then turn the outer edge toward the tail
  const turn = new THREE.Matrix4().makeRotationY(-side * WINGS.sweep)
    .multiply(new THREE.Matrix4().makeRotationX(WINGS.lean));
  geo.applyMatrix4(turn);
  const hingeDir = new THREE.Vector3(0, 1, 0).applyMatrix4(turn).normalize();
  const anchor = seatedAnchor(geo, [side * WINGS.dir[0], WINGS.dir[1], WINGS.dir[2]], cover, bodyScale, WING_SEAT);
  const m = frameOf(anchor);
  geo.applyMatrix4(m);   // body-scaled frame (the pivot's)
  // the vertex nearest the surface: the sit stands the wing up about it
  const low = new THREE.Vector3();
  clearance(geo, cover, bodyScale, low);
  const hinge = { point: anchor.at.toArray(), dir: hingeDir.transformDirection(m).toArray(), low: low.toArray() };
  return { geo, hinge };
}

// --- the items ------------------------------------------------------------

/** @param {string} id @param {THREE.BufferGeometry} geo @param {boolean} [side] */ function mesh(id, geo, side) {
  const material = litMaterial(0xffffff, { vertexColors: true });
  if (side) material.side = THREE.DoubleSide;
  const m = new THREE.Mesh(geo, material);
  m.userData.backItem = id;
  m.name = `back:${id}`;
  return m;
}

// The objects for a back item, body-local: body.add each. `cover` is the
// outer surface it rests on: 'cape' (either cape), 'shell' (hoodie, raincoat,
// sweater) or 'fur'. The backpack and jetpack are one mesh each. The wings
// are two pivots (userData.wingPivot, scale 1 / bodyScale), each holding one
// wing mesh (userData.wing -1 | 1 and userData.hinge { point, dir, low } in
// the pivot's body-scaled frame, for animator.js's flutter). Every mesh has
// userData.backItem = id.
export function buildBackItem(/** @type {unknown} */ id, { bodyScale = TORSO.SCALE, cover = 'fur', simple = false } = /** @type {any} */ ({})) {
  const fx = bodyScale[0] / TORSO.SCALE[0];
  const opts = { bodyScale, cover, simple, fx };
  if (id === 'backpack') return backpack(opts).map((g) => mesh(id, g));
  if (id === 'haybalepack' || id === 'flowerbasket') return backpack(opts, id === 'haybalepack' ? HAY : BASKET).map((g) => mesh(id, g));
  if (id === 'jetpack') return jetpack(opts).map((g) => mesh(id, g));
  const shop = /** @type {((o: BackOpts, kit: typeof BACK_KIT) => THREE.BufferGeometry[]) | undefined} */ (shopEntry('PACKS', id));
  if (shop) return shop(opts, BACK_KIT).map((g) => mesh(/** @type {string} */ (id), g));
  if (id === 'wings') {
    return [-1, 1].map((side) => {
      const { geo, hinge } = wing(side, opts);
      geo.computeVertexNormals();
      const m = mesh(id, geo, true);
      m.userData.wing = side;
      m.userData.hinge = hinge;
      const pivot = new THREE.Object3D();
      pivot.name = `back:${id}:pivot`;
      pivot.userData.wingPivot = true;
      pivot.scale.set(1 / bodyScale[0], 1 / bodyScale[1], 1 / bodyScale[2]);
      pivot.add(m);
      return pivot;
    });
  }
  return [];
}

// the shop kit's toolbox (src/cat/shopwear.js builds its packs with these)
export const BACK_KIT = Object.freeze({ backpack, roundedBox, packTrims, paint, rbPoint, grid, shade, mix, rgb, PACK });
