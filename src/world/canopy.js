// The broadleaf trees' crowns: the canopy kinds (with the occluder shapes the fight camera reads), which kind grows at a
// spot, and the canopy geometry. Moved out of plants.js, which re-exports it all. This module must not import plants.js
// back (nor anything in the builder.js cycle), so the dependency runs one way.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash01 } from './hashmath.js';
import { smoothstep } from './horizonmath.js';
import { softenFoliageNormals } from './softnormals.js';

// THE TREES' OCCLUDER SHAPES (src/fightcam.js). Each tree carries, in its
// Group's own unscaled frame, a few simple solids that hold every vertex it
// draws: vertical cylinders { t: 'cyl', r, y0, y1 } on the tree's axis and
// ellipsoids { t: 'ell', y, r, ry } centred on it. The fight camera keeps its
// lines to both cats clear of them. test/fightcam.test.js rebuilds trees at
// many spots and scales and checks every vertex sits inside. Data only: no
// mesh, no draw, nothing changes on screen.
//
// The round canopy (CANOPY_KINDS.round) reaches 1.89 of its 1.6 nominal
// radius (its second lobe bulges out and down to y 0.96), hence the 1.95
// sphere; the other kinds carry their own ellipsoids (CANOPY_KINDS).
export const OAK_TRUNK = Object.freeze({ t: 'cyl', r: 0.35, y0: 0, y1: 2 });
export const TREE_OCCLUDER = Object.freeze([OAK_TRUNK, Object.freeze({ t: 'ell', y: 2.8, r: 1.95, ry: 1.95 })]);

// CANOPY KINDS (polish-canopies). Every broadleaf tree used to be the same
// two-lobe ball; now each (x, z) grows one of three crowns, and an area can
// ask for a fourth:
//   oak    wide and clumpy: a detail-2 shell whose radius, direction by
//          direction, is the union of a core and 3-4 lump spheres (so the
//          silhouette is a cluster of rounded masses), squashed in y, with a
//          low side lump.
//   birch  narrow and tall on a pale, dark-marked trunk.
//   round  the old ball, refined: both lobes at detail 1.
//   old    (only when asked: the Woods) a bigger, darker oak.
// Each canopy is lit from above by a vertex `color` (dark under the crown, one
// shade per facet, see shadeCanopy) under the per-tree organicTint material.
//
// Uuid cost per tree is what it always was (the area builds' Math.random
// counts are pinned in test/waterlooks.test.js): one trunk geometry, two
// IcosahedronGeometry and one mergeGeometries for the canopy, a material and a
// mesh each, the Group. Attributes and Colors carry no uuid.
//
// `y` is the canopy centre and `r` its nominal radius, in the Group's unscaled
// frame; the occluder's ellipsoid holds every vertex the kind can draw at any
// (x, z) (test/canopies.test.js, test/fightcam.test.js).
const canopyEll = (/** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ ry) => Object.freeze({ t: 'ell', y, r, ry });
//
// Each y is low enough that the crown sits ON the 2 m trunk: over any (x, z)
// the canopy's underside above the trunk top (axis and 0.2 round it) is at
// most 1.9, so no crown floats clear of its trunk (test/canopies.test.js).
const canopyKindOf = (/** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ green, /** @type {number} */ rx, /** @type {number} */ ry) =>
  Object.freeze({ y, r, green, occluder: Object.freeze([OAK_TRUNK, canopyEll(y, rx, ry)]) });
export const CANOPY_KINDS = Object.freeze({
  oak: canopyKindOf(2.64, 1.9, 0x4a8c3c, 2.45, 2.06),
  birch: canopyKindOf(3.0, 1.1, 0x6aa64a, 1.52, 2.1),
  round: Object.freeze({ y: 2.8, r: 1.6, green: 0x4e9440, occluder: TREE_OCCLUDER }),
  old: canopyKindOf(2.8, 2.3, 0x3f7d36, 3.0, 2.5),
});

// The kind a tree at (x, z) grows when the area doesn't say: about 40% oak,
// 35% round, 25% birch.
export function canopyKind(/** @type {number} */ x, /** @type {number} */ z) {
  const h = hash01(x, z, 41);
  return h < 0.4 ? 'oak' : h < 0.75 ? 'round' : 'birch';
}

// A low-frequency radial field over the unit sphere, the canopies' own copy
// of blobField's idea (read its header for why it is smooth waves over the
// vertex DIRECTION and never per-vertex noise: that renders as a crumpled,
// shattered ball). Returns roughly [-1, 1].
function canopyField(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) {
  const waves = /** @type {{ dx: number, dy: number, dz: number, freq: number, phase: number, weight: number }[]} */ ([]);
  for (let i = 0; i < 3; i++) {
    const s = salt + i * 5;
    const theta = hash01(x, z, s + 1) * Math.PI * 2;
    const phi = hash01(x, z, s + 2) * Math.PI;
    waves.push({
      dx: Math.sin(phi) * Math.cos(theta),
      dy: Math.cos(phi),
      dz: Math.sin(phi) * Math.sin(theta),
      freq: 1 + (i % 2),
      phase: hash01(x, z, s + 3) * Math.PI * 2,
      weight: 0.5 + 0.5 * hash01(x, z, s + 4),
    });
  }
  const wsum = waves.reduce((a, w) => a + w.weight, 0);
  return (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => {
    let sum = 0;
    for (const w of waves) sum += Math.sin((ux * w.dx + uy * w.dy + uz * w.dz) * Math.PI * w.freq + w.phase) * w.weight;
    return sum / wsum;
  };
}

// One lobe: an icosahedron of `radius` whose every vertex is moved along its
// own direction to radius * reach(direction). Non-indexed, so normals
// computed later are per facet.
function canopyLobe(/** @type {number} */ radius, /** @type {number} */ detail, /** @type {(x: number, y: number, z: number) => number} */ reach) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let v = 0; v < pos.count; v++) {
    const px = pos.getX(v), py = pos.getY(v), pz = pos.getZ(v);
    const len = Math.hypot(px, py, pz) || 1;
    const k = reach(px / len, py / len, pz / len);
    pos.setXYZ(v, px * k, py * k, pz * k);
  }
  return geo;
}

// The oak's cluster: how far from the centre, along unit direction u, the
// union of the spheres reaches (each { cx, cy, cz, s }, the first one a core
// round the centre so every direction hits something). Far intersection of
// the ray with each sphere, the largest wins: the creases where two lumps meet
// stay as creases, which is what reads as separate masses of leaves.
function lumpReach(/** @type {{ cx: number; cy: number; cz: number; s: number; }[]} */ spheres, /** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) {
  let best = 0;
  for (const { cx, cy, cz, s } of spheres) {
    const b = ux * cx + uy * cy + uz * cz;
    const disc = b * b - (cx * cx + cy * cy + cz * cz) + s * s;
    if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc));
  }
  return best;
}

// The oak's primary shell (unit radius; the caller scales): a core and 3-4
// lumps round the crown and one on top.
function oakSpheres(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt, /** @type {number} */ lumps) {
  const out = [{ cx: 0, cy: 0, cz: 0, s: 0.62 }];
  const a0 = hash01(x, z, salt) * Math.PI * 2;
  for (let i = 0; i < lumps; i++) {
    const a = a0 + (i / lumps) * Math.PI * 2 + (hash01(x, z, salt + 1 + i) - 0.5) * 0.7;
    const h = 0.4 + 0.1 * hash01(x, z, salt + 6 + i);
    out.push({
      cx: Math.cos(a) * h,
      cy: 0.02 + 0.22 * hash01(x, z, salt + 11 + i),
      cz: Math.sin(a) * h,
      s: 0.48 + 0.08 * hash01(x, z, salt + 16 + i),
    });
  }
  out.push({ cx: (hash01(x, z, salt + 21) - 0.5) * 0.2, cy: 0.34, cz: (hash01(x, z, salt + 22) - 0.5) * 0.2, s: 0.52 });
  return out;
}

// SOFT FACETS (polish-foliage). A canopy keeps its low-poly silhouette (the
// positions never move) but each vertex's normal is pulled part of the way
// from its facet's flat normal toward a "rounded" normal: the smooth normal
// of the lobe it sits on (the facet normals round that corner, averaged)
// mixed with the direction out from the crown's centre. So the light rolls
// round the crown instead of stepping a whole shade per facet: from 15 m the
// facets still read (the flat share and the per-facet shade below keep
// them), and up close at 2 m they no longer read as panels bigger than the
// cat's head. Pure in the geometry: same positions in, same normals out.
const CANOPY_SOFT = 0.6; // share of the rounded normal (0 = flat facets, 1 = smooth)
const CANOPY_RADIAL = 0.35; // share of "out from the centre" in the rounded normal

// Vertex colour: a height term (0.62 under the crown up to 1.0 over its top
// quarter) times one shade per facet (0.86-1.0, hashed off the facet's centre
// direction), so the hollows underneath go dark and the small facets read.
// polish-foliage: the per-facet shade narrows to 0.9-1.0 (with soft normals
// the full spread read as a patchwork up close), and a little underside AO,
// from the facet's own normal, darkens the faces that look down by up to 12%.
function shadeCanopy(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ z) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  let minY = Infinity, maxY = -Infinity;
  for (let v = 0; v < pos.count; v++) {
    const y = pos.getY(v);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const top = minY + 0.75 * (maxY - minY);
  const c = new Float32Array(pos.count * 3);
  for (let f = 0; f < pos.count; f += 3) {
    const cx = pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2);
    const cy = pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2);
    const cz = pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2);
    const len = Math.hypot(cx, cy, cz) || 1;
    const shade = 0.9 + 0.1 * hash01(x + (cx / len) * 31.7, z + (cz / len) * 31.7, 60 + (cy / len) * 17.3);
    for (let v = f; v < f + 3; v++) {
      const ao = 1 - 0.12 * Math.max(0, -nrm.getY(v));
      const k = (0.62 + 0.38 * smoothstep(minY, top, pos.getY(v))) * shade * ao;
      c[v * 3] = c[v * 3 + 1] = c[v * 3 + 2] = k;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
}

// canopyGeometry(x, z, kind) — the canopy tree() hangs at CANOPY_KINDS[kind].y,
// in its own frame (centre at the origin). Non-indexed, with position, normal,
// uv and color. Pure in (x, z, kind). Its largest horizontal radius rides along
// as geometry.userData.r (tree() hands it to userData.canopy).
export function canopyGeometry(/** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ kind) {
  const K = /** @type {Record<string, (typeof CANOPY_KINDS)[keyof typeof CANOPY_KINDS]>} */ (CANOPY_KINDS)[kind] ?? CANOPY_KINDS.round;
  const R = K.r;
  let a, b2;
  if (kind === 'oak' || kind === 'old') {
    const old = kind === 'old';
    const spheres = oakSpheres(x, z, 100, old ? 4 : 3 + (hash01(x, z, 99) < 0.5 ? 0 : 1));
    const f = canopyField(x, z, 130);
    a = canopyLobe(R, 2, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => lumpReach(spheres, ux, uy, uz) * (1 + f(ux, uy, uz) * 0.06));
    a.scale(1, 0.8, 1);
    // the low side lump, between two of the crown's
    const f2 = canopyField(x, z, 150);
    b2 = canopyLobe(R * (0.34 + 0.06 * hash01(x, z, 141)), old ? 1 : 0, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => 1 + f2(ux, uy, uz) * 0.2);
    const ang = hash01(x, z, 100) * Math.PI * 2 + Math.PI / (old ? 4 : 3);
    const off = R * (0.42 + 0.08 * hash01(x, z, 142));
    b2.translate(Math.cos(ang) * off, -R * (0.14 + 0.08 * hash01(x, z, 143)), Math.sin(ang) * off);
  } else if (kind === 'birch') {
    const f = canopyField(x, z, 200);
    a = canopyLobe(R * 0.9, 1, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => 1 + f(ux, uy, uz) * 0.14);
    a.scale(1, 1.6, 1);
    const f2 = canopyField(x, z, 220);
    b2 = canopyLobe(R * (0.36 + 0.06 * hash01(x, z, 211)), 0, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => 1 + f2(ux, uy, uz) * 0.2);
    const ang = hash01(x, z, 212) * Math.PI * 2;
    const off = R * (0.5 + 0.1 * hash01(x, z, 213));
    b2.translate(Math.cos(ang) * off, R * (0.55 + 0.25 * hash01(x, z, 214)), Math.sin(ang) * off);
  } else {
    const f = canopyField(x, z, 300);
    a = canopyLobe(R * 0.88, 1, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => 1 + f(ux, uy, uz) * 0.22);
    const f2 = canopyField(x, z, 320);
    b2 = canopyLobe(R * (0.36 + 0.1 * hash01(x, z, 311)), 1, (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => 1 + f2(ux, uy, uz) * 0.2);
    const ang = hash01(x, z, 312) * Math.PI * 2;
    const off = R * (0.45 + 0.15 * hash01(x, z, 313));
    b2.translate(Math.cos(ang) * off, (hash01(x, z, 314) - 0.5) * R * 0.35, Math.sin(ang) * off);
  }
  const geo = mergeGeometries([a, b2], false);
  a.dispose();
  b2.dispose();
  // per-tree drift, +-10% per axis, so no two crowns are one object stamped
  geo.scale(
    1 + (hash01(x, z, 51) - 0.5) * 0.2,
    1 + (hash01(x, z, 52) - 0.5) * 0.2,
    1 + (hash01(x, z, 53) - 0.5) * 0.2,
  );
  geo.computeVertexNormals(); // non-indexed: one flat normal per facet
  softenFoliageNormals(geo, CANOPY_SOFT, CANOPY_RADIAL);
  shadeCanopy(geo, x, z);
  const pos = geo.attributes.position;
  let r = 0;
  for (let v = 0; v < pos.count; v++) r = Math.max(r, Math.hypot(pos.getX(v), pos.getZ(v)));
  geo.userData.r = Math.round(r * 100) / 100;
  geo.computeBoundingSphere();
  return geo;
}
