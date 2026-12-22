// THE GREAT WALL: THE LANDMARK AND THE WALLS (a beauty pass). The Gate was two plain posts under a flat beam; the wall's south parapet was one blank pale band (the biggest unbuilt face in the arrival view); the towers' parapets,
// corner posts and the Gate's wing blocks were plain boxes. Here they are built the way such a thing is: the Gate gets plinths, post caps, a painted lintel (red borders, a teal field, gilded diamonds), a tie beam, stepped
// brackets under deep eaves and thin dark seams down its tiled roof (the roof itself is greatwallroof.js, rebuilt in the place). The wall's parapet face gets full courses of cut stone in its own colours with a string course
// under it, a stone cap on every merlon, loopholes with a dressed surround and a rain stain under each sill, and stone spouts with a drip stain on the body below. The towers' parapets, the slab under them and their corner
// posts get courses; the Gate's wing blocks get courses and a capstone. True to the place: limestone and granite masonry, lime-washed trim, weathered teal tile and red lacquer, as on an old hill-ridge wall.
// Look only: ONE merged non-casting mesh (one draw), laid 1.5 cm proud of the existing faces (no collider, no door, nothing walkable changes, the deck's top is untouched), no light, no words, no random number (hash01 of the
// place), nothing moves, so reduced motion shows the same frame. LOW lays half (coarser courses, no merlon faces or loopholes, wider seams), LITE (bare, rung 7 or more) lays nothing; the rebuilt roofs stay on every setting.
// Part of the lazy life stage (greatwallstagelife.js); nothing here runs at start-up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './greatwallplan.js';
import { stoneLevel, stoneGeometry, SKIN, course, ridge, COOL, MOD, N_MOD, shade } from './greatwallstone.js';
import { Soup, ROOF, gateRoof } from './greatwallroof.js';

/** @typedef {import('./greatwallstone.js').Poly} Poly */
/** @typedef {[number, number, number]} V3 */
const MERLON_FACES = false, L = SKIN.lift, cosT = Math.cos(Math.atan(P.RIDGE.slope));
const TEAL = 0x2e5b57, RED = 0x9a4034, GOLD = 0xd9a441, DARK = 0x2a2620, LIME = 0xd6cbb0, STAIN = 0x6f6552, FADE = 0xa59880;

/** A flat piece in one colour (top to bottom). */
const flat = (/** @type {V3[]} */ pts, /** @type {number} */ top, bottom = top, kind = 'paint') => /** @type {Poly} */ ({ pts, top, bottom, kind });
/** Stairs' x of the Gate and the towers: the parapet is not skinned where a stair joins it. */
const stairXs = () => [P.GATE.x, ...P.TOWER_XS];

/** The Gate: plinths, caps, lintel panels, tie beam, bracket clusters and roof seams. */
function gate(/** @type {Poly[]} */ polys, /** @type {Soup} */ soup, /** @type {number} */ coarse) {
  const G = P.GATE, x = G.x, y0 = P.shoulderY(x), z = G.zFoot + 0.4;
  for (const s of [-1, 1]) {
    soup.box(x + s * 2.5, y0 + 0.2, z, 1.1, 0.5, 1.1, 0x8d8068, 0xa99c80); // a plinth under each post
    soup.box(x + s * 2.5, y0 + 4.05, z, 1.1, 0.2, 1.1, 0xc9bd9f, 0xe0d6bb); // and a cap on it
  }
  soup.box(x, y0 + 3.55, z, 4.2, 0.28, 0.5, RED, shade(RED, 1.15)); // the tie beam between the posts
  for (const s of [-1, 1]) soup.box(x + s * 1.9, y0 + 3.55, z, 0.22, 0.4, 0.62, GOLD); // gilded bands at its ends
  soup.box(x, y0 + 5.05, z, 6.6, 0.3, 0.9, 0x2d3f3c); // the dark beam on the lintel the brackets carry
  for (const s of [-1, 1]) {
    for (let k = -2.4; k <= 2.4; k += 1.2 * coarse) { // stepped brackets: a short one, a long one
      soup.box(x + k, y0 + 4.97, z + s * 0.7, 0.3, 0.14, 0.5, TEAL, 0x3f7770);
      soup.box(x + k, y0 + 5.11, z + s * 0.85, 0.38, 0.14, 0.8, RED, shade(RED, 1.2));
    }
    soup.box(x, y0 + 5.215, z + s * 0.85, 7.4, 0.07, 0.9, 0x7a3a2e); // the eave beam over them
    const zf = z + s * (0.55 + 0.02), r = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ d) => /** @type {V3[]} */ ([[x - 3.2, y0 + a, zf], [x + 3.2, y0 + a, zf], [x + 3.2, y0 + b, zf], [x - 3.2, y0 + b, zf]]);
    polys.push(flat(r(4.82, 4.9, 0, 0), RED), flat(r(4.2, 4.28, 0, 0), RED), flat(r(4.28, 4.82, 0, 0), TEAL, shade(TEAL, 0.85)));
    for (let k = -3; k <= 3; k++) polys.push(flat([[x + k * 0.9 - 0.17, y0 + 4.55, zf + s * 0.008], [x + k * 0.9, y0 + 4.72, zf + s * 0.008], [x + k * 0.9 + 0.17, y0 + 4.55, zf + s * 0.008], [x + k * 0.9, y0 + 4.38, zf + s * 0.008]], GOLD, shade(GOLD, 0.85), 'gild'));
  }
  const roof = gateRoof(x, y0, z), step = 0.7 * coarse, zs = [1.43, 0.957, 0.493, 0.1], w = 0.018;
  for (let sx = -4.0; sx <= 4.0; sx += step) for (const s of [-1, 1]) {
    const pts = /** @type {V3[]} */ ([]);
    for (const dz of zs) { const h = roof.heightAt(x + sx, z + s * dz); if (h !== null) pts.push([x + sx, h + 0.03, z + s * dz]); }
    for (let k = 0; k + 1 < pts.length; k++) polys.push(flat([[pts[k][0] - w, pts[k][1], pts[k][2]], [pts[k][0] + w, pts[k][1], pts[k][2]], [pts[k + 1][0] + w, pts[k + 1][1], pts[k + 1][2]], [pts[k + 1][0] - w, pts[k + 1][1], pts[k + 1][2]]], ROOF.seam, ROOF.seam, 'seam'));
  }
}

/** The low blocks beside the Gate: courses on every side, a capstone with a joint, moss at the foot. */
function wings(/** @type {Poly[]} */ polys, /** @type {number} */ coarse) {
  const y0 = P.shoulderY(P.GATE.x);
  P.GATE_WINGS.forEach((b, i) => {
    const n = Math.max(1, Math.round(b.h / (0.36 * coarse))), rows = Array.from({ length: n }, (_, r) => [y0 + b.h - (r * b.h) / n, y0 + b.h - ((r + 1) * b.h) / n - (r === n - 1 ? 0.1 : 0)]), sd = 1300 + i * 20, hx = 0.7, hz = 0.45;
    course(polys, 'wing', rows, 0, 2 * hx, (s, y) => [b.x - hx + s, y, b.z + hz + L], sd, COOL, y0, 2);
    course(polys, 'wing', rows, 0, 2 * hx, (s, y) => [b.x - hx + s, y, b.z - hz - L], sd + 4, COOL, y0, 1);
    course(polys, 'wing', rows, 0, 2 * hz, (s, y) => [b.x - hx - L, y, b.z - hz + s], sd + 8, COOL, y0, 1);
    course(polys, 'wing', rows, 0, 2 * hz, (s, y) => [b.x + hx + L, y, b.z - hz + s], sd + 12, COOL, y0, 1);
    const ty = y0 + b.h + L, cut = b.x - 0.1 + 0.2 * ((i * 3) % 5) / 5;
    polys.push(flat([[b.x - hx, ty, b.z - hz], [cut, ty, b.z - hz], [cut, ty, b.z + hz], [b.x - hx, ty, b.z + hz]], 0xd6cbb0, 0xc9bd9f, 'cap'), flat([[cut, ty, b.z - hz], [b.x + hx, ty, b.z - hz], [b.x + hx, ty, b.z + hz], [cut, ty, b.z + hz]], 0xcfc2a4, 0xc2b79a, 'cap'));
  });
}

/** The wall's south parapet face, the whole length, a module at a time: courses, a string course, merlon faces, loopholes with stains, spouts with drips. */
function parapet(/** @type {Poly[]} */ polys, /** @type {Soup} */ soup, /** @type {number} */ coarse) {
  const pal = COOL.map((c) => shade(c, 1.08)), rows = coarse > 1 ? [[1.3, 0.02], [0.02, -0.72]] : [[1.3, 0.66], [0.66, 0.02], [0.02, -0.72]];
  for (let i = 0; i < N_MOD; i++) {
    const xc = P.RIDGE.x0 + 2 + i * 4;
    if (stairXs().some((sx) => Math.abs(xc - sx) < 3.75)) continue;
    const u0 = i * MOD, uc = (i + 0.5) * MOD, zf = -1.5 + L;
    course(polys, 'parapet', rows, u0, u0 + MOD, (s, v) => ridge(s, v, zf), 600 + i * 3, pal, -99, coarse > 1 ? 1 : 2);
    if (coarse > 1 || !MERLON_FACES) continue;
    [-1.5, -0.5, 0.5, 1.5].forEach((off, k) => { const w = 0.31 / cosT; course(polys, 'merlon', [[1.72, 1.3]], uc + off / cosT - w, uc + off / cosT + w, (s, v) => ridge(s, v, -1.45 + L), 900 + i * 4 + k, pal, -99, 1); });
    if (i % 2 === 0) { // a loophole under the crenel gap: a dressed surround, a dark slit, a stain under the sill
      const q = (/** @type {number} */ du, /** @type {number} */ v, /** @type {number} */ dz) => ridge(uc + du, v, -1.5 + dz);
      polys.push(flat([q(-0.17, 0.38, 0.026), q(0.17, 0.38, 0.026), q(0.17, 1.08, 0.026), q(-0.17, 1.08, 0.026)], LIME, shade(LIME, 0.92), 'frame'));
      polys.push(flat([q(-0.075, 0.5, 0.037), q(0.075, 0.5, 0.037), q(0.075, 0.98, 0.037), q(-0.075, 0.98, 0.037)], DARK, DARK, 'slit'));
      polys.push(flat([q(-0.1, 0.38, 0.02), q(0.09, 0.38, 0.02), q(0.13, 0.14, 0.02), q(0.03, -0.1, 0.02), q(-0.07, 0.12, 0.02)], shade(STAIN, 1.1), FADE, 'stain'));
    }
    if (i % 4 === 2) { // a stone spout through the slab edge and the dark drip it leaves on the wall's body below
      const [sx, sy, sz] = ridge(uc, -0.3, -1.5 + 0.2), yb = P.deckY(xc) - 0.5;
      soup.box(sx, sy, sz, 0.24, 0.2, 0.4, 0x8d8068, 0xa99c80);
      polys.push(flat([[sx - 0.07, sy + 0.05, sz + 0.2 + 0.01], [sx + 0.07, sy + 0.05, sz + 0.2 + 0.01], [sx + 0.07, sy - 0.05, sz + 0.2 + 0.01], [sx - 0.07, sy - 0.05, sz + 0.2 + 0.01]], DARK, DARK, 'mouth'));
      polys.push(flat([[sx - 0.14, yb, -1.268], [sx + 0.14, yb, -1.268], [sx + 0.2, yb - 0.5, -1.268], [sx + 0.07, yb - 1.1, -1.268], [sx - 0.04, yb - 1.45, -1.268], [sx - 0.18, yb - 0.6, -1.268]], STAIN, FADE, 'drip'));
    }
  }
}

/** The beacon towers' upper stonework: the parapets' outer faces, the floor slab's edge, and (HIGH) the corner posts' outer faces. */
function towers(/** @type {Poly[]} */ polys, /** @type {number} */ coarse) {
  const T = P.TOWER, zS = T.platZ1 + 0.3, zc = (T.platZ0 + T.platZ1) / 2;
  P.TOWER_XS.forEach((cx, t) => {
    const py = P.platformY(cx), pal = COOL.map((c) => shade(c, 1.1)), sd = 1500 + t * 40, rows = coarse > 1 ? [[py + 1.3, py]] : [[py + 1.3, py + 0.65], [py + 0.65, py]];
    course(polys, 'tower', rows, 0, 5.5, (s, v) => [cx - 2.75 + s, v, zS + L], sd, pal, -99, 2);
    course(polys, 'tower', rows, 0, 5.5, (s, v) => [cx - 2.8 - L, v, T.platZ1 + 0.25 - s], sd + 5, pal, -99, 2);
    course(polys, 'tower', rows, 0, 5.5, (s, v) => [cx + 2.8 + L, v, T.platZ0 - 0.25 + s], sd + 10, pal, -99, 2);
    const edge = [[py, py - 0.3]], zE = zc + (T.platZ1 - T.platZ0 + 0.5 + 0.3) / 2;
    course(polys, 'slab', edge, 0, 5.8, (s, v) => [cx - 2.9 + s, v, zE + L], sd + 15, pal, -99, 2);
    course(polys, 'slab', edge, 0, 6.2, (s, v) => [cx - 2.9 - L, v, zE - s], sd + 20, pal, -99, 2);
    course(polys, 'slab', edge, 0, 6.2, (s, v) => [cx + 2.9 + L, v, zE - 6.2 + s], sd + 25, pal, -99, 2);
    if (coarse > 1) return;
    const postRows = [[py + 2.5, py + 1.67], [py + 1.67, py + 0.83], [py + 0.83, py]];
    for (const sx of [-1, 1]) for (const [sz, face] of [[T.platZ1 + 0.05, 1]]) {
      const px = cx + sx * (T.platW / 2 + 0.05);
      course(polys, 'post', postRows, 0, 0.8, (s, v) => [px + sx * (0.4 + L), v, sz - 0.4 + s], sd + 30 + sx + face, pal, -99, 1);
      if (face) course(polys, 'post', postRows, 0, 0.8, (s, v) => [px - 0.4 + s, v, sz + 0.4 + L], sd + 34 + sx, pal, -99, 1);
    }
  });
}

/** Everything the layer lays, as plain numbers and a soup of solids; LITE: nothing. */
export function landmarkPlan(level = 'high') {
  const polys = /** @type {Poly[]} */ ([]), soup = new Soup();
  if (level === 'lite') return { polys, soup };
  const coarse = level === 'low' ? 2 : 1;
  gate(polys, soup, coarse);
  wings(polys, coarse);
  parapet(polys, soup, coarse);
  towers(polys, coarse);
  return { polys, soup };
}

/** The layer's one geometry: the flat pieces (vertex colours, flat) and the small solids. */
export function landmarkGeometry(/** @type {ReturnType<typeof landmarkPlan>} */ plan) {
  const flatG = stoneGeometry({ polys: plan.polys, boulders: [] }), solids = plan.soup.geometry();
  solids.deleteAttribute('uv');
  return mergeGeometries([flatG, solids]);
}

/** Adds the layer to a scene; returns what to give back (`dispose`) or null when LITE lays nothing. */
export function addLandmark(/** @type {THREE.Scene} */ scene, /** @type {Parameters<typeof stoneLevel>[0]} */ tier) {
  const plan = landmarkPlan(stoneLevel(tier));
  if (!plan.polys.length) return null;
  const geo = landmarkGeometry(plan), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'greatwall:landmark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false; // one box round the whole place is the whole place anyway
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return { mesh, dispose() { if (done) return; done = true; scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
