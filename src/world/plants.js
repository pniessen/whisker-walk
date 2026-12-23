// Trees, bushes and plant beds: oaks, birches, willows and pines with the
// occluder shapes the fight camera reads, beach clumps, shrubs, flowers, and
// the lily-pad and toadstool beds. Beds (reed, fern, bramble, heather, gorse)
// are in plantbeds.js. The shared helpers (materials, hashes, sway, blobs) are
// imported back from builder.js: the cycle is safe because nothing here calls
// into builder.js while the modules load. Every name exported here is
// re-exported by builder.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { softenFoliageNormals } from './softnormals.js';
import { builderHooks } from './builderhooks.js';
import { makeRustleMaterial } from '../render/rustle.js';
import { tierRung } from '../render/textures.js';
import { treesOld } from '../treesflag.js';
import { oldCanopyGeometry, birchTrunkGeometry, oldPineParts, oldWillowCurtain } from './treesold.js';
import { leafyCrown } from './treecrowns.js';
import { barkTrunkGeometry } from './treetrunks.js';
import { flutterMaterial } from './treeflutter.js';
import { PINE_TRUNK, PINE_CONES, PINE_TRUNK_COLOR, PINE_FOLIAGE_COLOR } from './pineconst.js';
import { leafyPineParts } from './treepines.js';
import { willowCurtainGeometry } from './treewillow.js';
// dressing.js imports hash01 from builder.js, which imports this file; the
// cycle is safe because none of the three calls another at load time
// (bothSidesLit is only used in fernBed).
import { bothSidesLit } from './dressing.js';
import {
  hash01, smoothstep, surfMat, TRUNK_SIDES, organicTint, swayFor, BUSH_SIZE_HINT,
  SWAY_BUSH, mat, roundedBox, FLOWER_SIZE_HINT, SWAY_FLOWERS, surfNoMap,
  mergedNoCast, blobGeometry,
} from './builder.js';
import { reedBed, fernBed, brambleBed, heatherBed, gorseBed, HEATHER_BASE } from './plantbeds.js';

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
const OAK_TRUNK = Object.freeze({ t: 'cyl', r: 0.35, y0: 0, y1: 2 });
export const TREE_OCCLUDER = Object.freeze([OAK_TRUNK, Object.freeze({ t: 'ell', y: 2.8, r: 1.95, ry: 1.95 })]);
function willowOccluder(/** @type {number} */ curtainFloor) {
  return Object.freeze([
    OAK_TRUNK,
    Object.freeze({ t: 'ell', y: 2.8, r: 1.95, ry: 1.95 * 0.75 }),
    // the curtain: strands out to 1.55 (plus their own half-width), from the
    // floor (or 0.1 under the top, whichever is lower) to the top
    Object.freeze({ t: 'cyl', r: 1.6, y0: Math.min(curtainFloor, 2.8), y1: 2.9 }),
  ]);
}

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

// The old crowns (canopyField, lumpReach, shadeCanopy, the birch trunk) are in treesold.js, shown by ?trees=old; the leafy ones in treecrowns.js.
export { softenFoliageNormals }; builderHooks.tree = tree; // tree() for the lake's island, which reaches it through builderlate.js
const lowTier = () => tierRung >= 3; // LOW and LITE get the thinner leafy crown, about the old one's cost
const Ks = /** @type {Record<string, (typeof CANOPY_KINDS)[keyof typeof CANOPY_KINDS]>} */ (CANOPY_KINDS);
// canopyGeometry(x, z, kind) — the canopy tree() hangs at CANOPY_KINDS[kind].y, in its own frame (centre at the origin). Pure in (x, z, kind) and the tier.
export function canopyGeometry(/** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ kind) {
  const K = Ks[kind] ?? CANOPY_KINDS.round;
  return treesOld() ? oldCanopyGeometry(x, z, kind, K) : leafyCrown(x, z, kind, K, lowTier());
}

// `opts.wind` is the per-walk sway registry (see the WIND block in
// builder.js). Passing it plants the tree AND registers it in one line; leaving
// it out is the tree this function has always returned.
//
// `opts.kind` picks the crown (CANOPY_KINDS); left out, the tree grows
// canopyKind(x, z).
//
// The whole Group is registered, so trunk and canopy lean together as one
// rigid body — which is the entire point of wind.js's rotation-only design:
// `g.position.x/z` never moves, so the collider and the perch this tree may
// carry stay exactly where the area declared them.
export function tree(/** @type {number} */ x, /** @type {number} */ z, scale = 1, /** @type {{ wind?: object | null, kind?: string }} */ { wind, kind } = {}) {
  if (!/** @type {Record<string, (typeof CANOPY_KINDS)[keyof typeof CANOPY_KINDS]>} */ (CANOPY_KINDS)[/** @type {string} */ (kind)]) kind = canopyKind(x, z);
  const K = /** @type {Record<string, (typeof CANOPY_KINDS)[keyof typeof CANOPY_KINDS]>} */ (CANOPY_KINDS)[/** @type {string} */ (kind)];
  const g = new THREE.Group();
  // 'bark' is the roughest thing in the game (0.98) and ships MAP-LESS on
  // purpose — a 6-sided trunk is the cylinder rule's worked example. What
  // sells the trunk is the roughness step against the canopy above it.
  // Always a 2-unit cylinder centred at y 1 (climbing.js's fork math), its
  // foot no wider than 0.35 (inside the 0.5 x scale collider).
  let trunk;
  if (!treesOld()) {
    // the real trunk (treetrunks.js): its radius from 0.45 m up is the old cylinder's, so the cat's height and the colliders are as they were
    const bark = surfMat(kind === 'birch' ? 0xe6e1d4 : kind === 'old' ? 0x6e4a2c : 0x7a5230, 'bark');
    bark.vertexColors = kind === 'birch'; // the birch's pale runs and dark marks; the other barks are the material's own colour (see treetrunks.js)
    trunk = new THREE.Mesh(barkTrunkGeometry(x, z, /** @type {string} */ (kind), lowTier()), bark);
  } else if (kind === 'birch') {
    const bark = surfMat(0xe6e1d4, 'bark');
    bark.vertexColors = true;
    trunk = new THREE.Mesh(birchTrunkGeometry(x, z), bark);
  } else {
    // Open-ended (polish-foliage): the top sits inside the crown (the canopy
    // test pins the underside over the axis at <= 1.9) and the foot in the
    // ground, so neither cap is ever seen in the open. A camera INSIDE the
    // crown sees no canopy (front faces only, or faded), and there the top cap
    // read as a flat brown disc in the foreground; the bottom cap was always
    // underground. 20 fewer triangles a tree, same uuid draws.
    trunk = new THREE.Mesh(new THREE.CylinderGeometry(kind === 'old' ? 0.3 : 0.25, 0.35, 2, TRUNK_SIDES, 1, true),
      surfMat(kind === 'old' ? 0x6e4a2c : 0x7a5230, 'bark'));
  }
  trunk.position.y = 1;
  g.add(trunk);
  // 'foliage' at 0.8 — a leaf has a waxy cuticle and a canopy in sun carries a
  // sheen band that bark simply does not. Also map-less: a single facet is far
  // bigger than any tile, so a map here would be one stretched smear per face.
  // The material is this tree's own (litMaterial makes a new one per call), so
  // turning its vertex colours on touches nothing else.
  const foliage = surfMat(organicTint(K.green, x, z, 10), 'foliage');
  foliage.vertexColors = true;
  if (!treesOld()) { foliage.side = THREE.DoubleSide; flutterMaterial(foliage); } // leaf cards are seen from both sides; the leaves and tips flutter, never the trunk
  const leaves = new THREE.Mesh(canopyGeometry(x, z, /** @type {string} */ (kind)), foliage);
  leaves.position.y = K.y;
  // A fixed per-tree orientation — the same rotation every time this exact
  // (x, z) is built, so co-walkers agree, but different from every other
  // tree's rotation so a row of them doesn't read as one object stamped
  // repeatedly.
  leaves.rotation.y = hash01(x, z, 30) * Math.PI * 2;
  g.add(leaves);
  g.scale.setScalar(scale);
  g.position.set(x, 0, z);
  // Where the canopy is, in the Group's own (unscaled) frame. render/ambient.js
  // reads this off the scene at walk time to drop leaves from under real
  // canopies; it survives mergeStaticProps, which keeps every top-level Group.
  g.userData.canopy = { y: leaves.position.y, r: leaves.geometry.userData.r };
  g.userData.canopyKind = kind;
  g.userData.occluder = K.occluder;
  // Registered AFTER position/scale are set: wind.add derives this tree's
  // phase from its (x, z), so a tree registered at the origin would sway in
  // lockstep with every other tree in the area.
  //
  // sizeHint carries the frequency (a big oak is slower than a sapling, which
  // is wind.js's own falloff and is right), amplitude is overridden to grow
  // WITH the tree rather than against it — see the WIND block's note in
  // builder.js on why the brief beat the inertia model here.
  if (wind) /** @type {{ add(g: THREE.Object3D, o: { sizeHint: number, amplitude: number }): void }} */ (wind).add(g, { sizeHint: scale, amplitude: swayFor(scale) });
  return g;
}

// beachClumpGeometry(x, z, kind) — the Seaside's plants, in place of the
// garden-shrub blob: 'marram' (dune grass: 16 arching straw-green blades
// fanned from a tight base, plus 3 buff seed spikes — 98 triangles) or
// 'holly' (sea holly: a low silvery blue-grey rosette of 9 spiky leaves and 4
// stems topped by small blue thistle heads in a star of bracts — 100
// triangles). Built around the local origin with
// the ground at y 0; bush() places and spins it.
//
// EXACTLY three BufferGeometries — part A, part B and their merge, with A and
// B disposed — because that is what blobGeometry (builder.js) makes for a 2-lobe bush, and
// Three draws 4 Math.random values for every geometry's uuid. The Seaside's
// build draw count is pinned (test/waterlooks.test.js) and feeds the flat
// trace, so the beach clump must cost the canopy's draws to the object. Shape
// comes from hash01 only, never Math.random. Colours are linear
// (new THREE.Color(hex)) per vertex. ≤ 100 triangles either kind, though
// 160 was the brief's cap: the canopy bush it replaces is 100, and the
// Seaside had no triangles to give (29,521 under a 30,000 ceiling), so the
// clump spends exactly what the shrub did and no more.
function beachClumpGeometry(/** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ kind) {
  const part = () => {
    const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
    return {
      // v(x, y, z, colour) -> vertex index
      v(/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz, /** @type {THREE.Color} */ colour) {
        pos.push(px, py, pz);
        col.push(colour.r, colour.g, colour.b);
        return pos.length / 3 - 1;
      },
      tri(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ d) { idx.push(a, b, d); },
      geo() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
      },
    };
  };
  const H = (/** @type {number} */ s) => hash01(x, z, s);
  const A = part(), B = part();
  const mix = (/** @type {THREE.ColorRepresentation | undefined} */ a, /** @type {THREE.ColorRepresentation | undefined} */ b, /** @type {number} */ t, shade = 1) => new THREE.Color(a).lerp(new THREE.Color(b), t).multiplyScalar(shade);

  if (kind === 'marram') {
    // Blades: three segments (quad, quad, tip triangle = 5 triangles), so
    // each arches visibly instead of standing as a flat card.
    const N = 16;
    for (let i = 0; i < N; i++) {
      const s = 1100 + i * 7;
      const th = ((i + H(s) * 0.7) / N) * Math.PI * 2;
      const r = 0.25 * H(s + 1);
      const h = 0.6 + 0.55 * H(s + 2);
      // outer blades lean further; inner ones stand up
      const reach = h * (0.15 + 0.25 * (r / 0.25) + 0.2 * H(s + 3));
      const a = reach / h;
      const w0 = 0.05 + 0.02 * H(s + 4);
      const shade = 0.88 + 0.18 * H(s + 5);
      const ox = Math.cos(th), oz = Math.sin(th);
      const sx = -oz, sz = ox;
      const bx = ox * r, bz = oz * r;
      const ids = [];
      for (let k = 0; k <= 3; k++) {
        const t = k / 3;
        const d = reach * t * t;
        const y = h * t * (1 - 0.35 * a * t);
        const cx = bx + ox * d, cz = bz + oz * d;
        const colour = mix(0x8a9a5a, 0xd8c88a, Math.pow(t, 0.8), shade);
        if (k === 3) {
          ids.push(A.v(cx, y, cz, colour));
        } else {
          const w = w0 * (1 - 0.8 * t) * 0.5;
          ids.push(A.v(cx - sx * w, y, cz - sz * w, colour), A.v(cx + sx * w, y, cz + sz * w, colour));
        }
      }
      A.tri(ids[0], ids[1], ids[3]); A.tri(ids[0], ids[3], ids[2]);
      A.tri(ids[2], ids[3], ids[5]); A.tri(ids[2], ids[5], ids[4]);
      A.tri(ids[4], ids[5], ids[6]);
    }
    // Seed spikes: a stem that thickens into a buff spike, as two crossed
    // cards (3 triangles each) so it reads from every side.
    for (let j = 0; j < 3; j++) {
      const s = 1300 + j * 11;
      const th = ((j + H(s)) / 3) * Math.PI * 2;
      const r = 0.06 * H(s + 1);
      const h = 1.0 + 0.22 * H(s + 2);
      const lean = 0.08 + 0.1 * H(s + 3);
      const ox = Math.cos(th), oz = Math.sin(th);
      const bx = ox * r, bz = oz * r;
      const at = (/** @type {number} */ t) => [bx + ox * lean * t * t, h * t, bz + oz * lean * t * t];
      const stem = mix(0x8a9a5a, 0xb8b07a, 0.5);
      const head = mix(0xc8b07a, 0xd8c08a, H(s + 4));
      for (let card = 0; card < 2; card++) {
        const ang = th + card * Math.PI / 2;
        const wx = Math.cos(ang), wz = Math.sin(ang);
        const [x0, y0, z0] = at(0), [x1, y1, z1] = at(0.78), [x2, y2, z2] = at(1);
        const b0 = B.v(x0 - wx * 0.006, y0, z0 - wz * 0.006, stem);
        const b1 = B.v(x0 + wx * 0.006, y0, z0 + wz * 0.006, stem);
        const m0 = B.v(x1 - wx * 0.018, y1, z1 - wz * 0.018, head);
        const m1 = B.v(x1 + wx * 0.018, y1, z1 + wz * 0.018, head);
        const tp = B.v(x2, y2, z2, head);
        B.tri(b0, b1, m1); B.tri(b0, m1, m0); B.tri(m0, m1, tp);
      }
    }
  } else {
    // Rosette: 9 spiky leaves (4 triangles each, a raised midrib and two
    // pairs of side spines), all ≤ ~0.35 m off the sand.
    const N = 9;
    for (let i = 0; i < N; i++) {
      const s = 1500 + i * 7;
      const ph = ((i + H(s) * 0.6) / N) * Math.PI * 2;
      const L = 0.28 + 0.1 * H(s + 1);
      const e = 0.5 + 0.3 * H(s + 2);
      const shade = 0.78 + 0.16 * H(s + 3);
      const dx = Math.cos(ph) * Math.cos(e), dy = Math.sin(e), dz = Math.sin(ph) * Math.cos(e);
      const sx = -Math.sin(ph), sz = Math.cos(ph);
      const c0 = /** @type {[number, number, number]} */ ([Math.cos(ph) * 0.03, 0.01, Math.sin(ph) * 0.03]);
      const P = (/** @type {number} */ along, /** @type {number} */ side, /** @type {number} */ lift) => /** @type {[number, number, number]} */ ([
        c0[0] + dx * along * L + sx * side * L,
        c0[1] + dy * along * L + lift,
        c0[2] + dz * along * L + sz * side * L,
      ]);
      const base = mix(0x7d949e, 0x8fa6b0, 0.5, shade);
      const leaf = new THREE.Color(0x8fa6b0).multiplyScalar(shade);
      const tipC = mix(0x8fa6b0, 0xc4d2d8, 0.6, shade);
      const v0 = A.v(...c0, base);
      const v1 = A.v(...P(0.5, 0, 0.03), leaf);
      const v2 = A.v(...P(1, 0, -0.01), tipC);
      const l1 = A.v(...P(0.3, -0.3, -0.015), tipC);
      const r1 = A.v(...P(0.3, 0.3, -0.015), tipC);
      const l2 = A.v(...P(0.72, -0.24, -0.01), tipC);
      const r2 = A.v(...P(0.72, 0.24, -0.01), tipC);
      A.tri(v0, l1, v1); A.tri(v0, v1, r1);
      A.tri(v1, l2, v2); A.tri(v1, v2, r2);
    }
    // Flower stems: crossed thin cards (4 triangles), a three-sided
    // bipyramid head (6) and a 6-point star of bracts under it (6) — 16 a stem.
    for (let j = 0; j < 4; j++) {
      const s = 1700 + j * 11;
      const th = ((j + H(s) * 0.8) / 4) * Math.PI * 2;
      const r = 0.06 * H(s + 1);
      const h = 0.34 + 0.12 * H(s + 2);
      const lean = 0.1 + 0.08 * H(s + 3);
      const ox = Math.cos(th), oz = Math.sin(th);
      const bx = ox * r, bz = oz * r;
      const tx = bx + ox * lean, tz = bz + oz * lean;
      const stemLo = new THREE.Color(0x8fa6b0), stemHi = mix(0x8fa6b0, 0x6f86c8, 0.5);
      for (let card = 0; card < 2; card++) {
        const ang = th + card * Math.PI / 2;
        const wx = Math.cos(ang), wz = Math.sin(ang);
        const a0 = B.v(bx - wx * 0.012, 0, bz - wz * 0.012, stemLo);
        const a1 = B.v(bx + wx * 0.012, 0, bz + wz * 0.012, stemLo);
        const a2 = B.v(tx + wx * 0.008, h, tz + wz * 0.008, stemHi);
        const a3 = B.v(tx - wx * 0.008, h, tz - wz * 0.008, stemHi);
        B.tri(a0, a1, a2); B.tri(a0, a2, a3);
      }
      // thistle head
      const hc = new THREE.Color(0x6f86c8).multiplyScalar(0.92 + 0.12 * H(s + 4));
      const hy = h + 0.045, rx = 0.048, ry = 0.06;
      const top = B.v(tx, hy + ry, tz, hc);
      const bot = B.v(tx, hy - ry, tz, hc);
      const eq = [];
      for (let k = 0; k < 3; k++) {
        const a = th + (k * Math.PI * 2) / 3;
        eq.push(B.v(tx + Math.cos(a) * rx, hy, tz + Math.sin(a) * rx, hc));
      }
      for (let k = 0; k < 3; k++) {
        B.tri(top, eq[(k + 1) % 3], eq[k]);
        B.tri(bot, eq[k], eq[(k + 1) % 3]);
      }
      // star bracts, spreading just under the head
      const bc = new THREE.Color(0xa8bccc);
      for (let k = 0; k < 6; k++) {
        const a = th + (k * Math.PI) / 3 + 0.3;
        const by = h + 0.005;
        const p = B.v(tx + Math.cos(a - 0.4) * 0.02, by, tz + Math.sin(a - 0.4) * 0.02, bc);
        const q = B.v(tx + Math.cos(a + 0.4) * 0.02, by, tz + Math.sin(a + 0.4) * 0.02, bc);
        const tip = B.v(tx + Math.cos(a) * 0.11, by + 0.015, tz + Math.sin(a) * 0.11, bc);
        B.tri(p, q, tip);
      }
    }
  }
  const ga = A.geo(), gb = B.geo();
  const merged = mergeGeometries([ga, gb], false);
  ga.dispose();
  gb.dispose();
  merged.computeBoundingSphere();
  return merged;
}

// The default bush's shape (polish-pines2): a leafy shrub rather than one
// green faceted rock. 4-5 small leaf clusters — a crown on top and the rest
// round its sides, resting on the ground — over a dark hidden core cone that
// fills the gaps between them, so no sky shows through at the foot.
//
// Each cluster is a little lumpy dome: a dark underside ring, a wider
// "equator" ring whose points alternate long and short (the tufts), a
// shoulder ring and a light tip; shoulder and tip lean outward on the side
// clusters so they bulge away from the middle. (A first cut with 7-point
// rings and only an equator under the tip read as green crystals: the
// rounding needs the shoulder ring more than it needs points.) 5 points a
// ring: 25 triangles a cluster, 8 for the core, so a bush is 108-133
// triangles (the old blob was 100; a sixth cluster would pass the 150 cap).
//
// Colour is a MULTIPLIER on the material's green (bush() keeps the
// organicTint base as the material colour, like the pines), so the
// material's tint and whatever lighting dusk sets still apply: core ~0.45,
// undersides ~0.55, equators ~0.9, shoulders ~1.0, tips ~1.15 and a little yellow-green,
// with a per-cluster shade, a per-vertex drift (the mottle that keeps it
// from reading as one surface) and a slight per-bush warm/cool cast.
//
// Mesh-local frame: the origin is the bush's belly, lifted 0.5 by bush(), so
// the ground is local y -0.5; the core and the side clusters' feet sit a hair
// below it so a bush never floats on a gentle slope. Everything from hash01:
// same (x, z) -> the same arrays, byte for byte. Exactly 3 geometries
// (core, clusters, their merge; the two parts disposed), as the blob was, so
// bush() keeps its uuid draws.
//
// polish-shrubs: the clusters still read as faceted green rocks at 2 m. The
// smooth (indexed) normals of a five-sided lump bend hard at its rings, so
// each vertex's normal is pulled SHRUB_ROUND of the way toward the direction
// out from its own cluster's centre: the light rolls round each lump like a
// leafy ball, while the lumps (and their dark creases) still read apart at
// 10 m.
//
// polish-bushes (Pass 10): that softened the LIGHT but not the OUTLINE. A
// five-point ring is a pentagon whatever its normals do, and a bush with no
// leaves on its edge is a stone from the side, so at walk height they still
// read as green rocks. So now:
//  - K 7 points a ring, each corner pushed in by up to SHRUB_JIT and nudged
//    up or down (keyed on the corner, hash only), so the outline is lumpy;
//  - every cluster wears a fringe of leaf cards on its upper half (the
//    brambleLeaves recipe: a diamond rooted inside the lump, tipped out and
//    up past it), in two greens with a lit tip and a dark root, so the
//    silhouette breaks into leaves. Their normals are set, out from the lump
//    and up, so they light with it; bush() makes the material two-sided and
//    lit by those normals on both faces (dressing.js bothSidesLit);
//  - the creases read: on the side clusters the face turned in toward the
//    bush's middle is shaded down (SHRUB_CREASE), so two lumps meet in a
//    dark fold instead of one green surface.
// The cards ride part B (no new geometry, so bush() keeps its uuid draws).
// Leaves are short (SHRUB_LEAF m), so the footprint barely grows (bounding
// sphere still < 0.91). +~160-195 triangles a bush (148-183 rings + core,
// 58-72 cards).
const SHRUB_ROUND = 0.7;
const SHRUB_GREEN = 0x62994a;
const SHRUB_K = 7;
const SHRUB_JIT = 0.16;
const SHRUB_CREASE = 0.32;
const SHRUB_LEAF = 0.18;
const SHRUB_CARDS = { crown: 16, side: 14 };
function shrubGeometry(/** @type {number} */ x, /** @type {number} */ z) {
  const part = () => {
    const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]), ctr = /** @type {(number[] | null)[]} */ ([]), set = /** @type {(number[] | null)[]} */ ([]);
    let centre = /** @type {number[] | null} */ (null);
    return {
      pos, col,
      // the cluster the next vertices belong to (null: keep the smooth normal)
      centre(/** @type {number[] | null} */ c) { centre = c; },
      // `n`: a normal to use as given (the leaf cards)
      v(/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz, /** @type {number[]} */ c, n = /** @type {number[] | null} */ (null)) {
        pos.push(px, py, pz);
        col.push(c[0], c[1], c[2]);
        ctr.push(centre);
        set.push(n);
        return pos.length / 3 - 1;
      },
      tri(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ d) { idx.push(a, b, d); },
      geo() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        const nrm = g.attributes.normal;
        for (let v = 0; v < ctr.length; v++) {
          const sv = set[v]; if (sv) { nrm.setXYZ(v, sv[0], sv[1], sv[2]); continue; }
          const c = ctr[v];
          if (!c) continue;
          let rx = pos[v * 3] - c[0], ry = pos[v * 3 + 1] - c[1], rz = pos[v * 3 + 2] - c[2];
          const rl = Math.hypot(rx, ry, rz) || 1;
          rx /= rl; ry /= rl; rz /= rl;
          const nx = (1 - SHRUB_ROUND) * nrm.getX(v) + SHRUB_ROUND * rx;
          const ny = (1 - SHRUB_ROUND) * nrm.getY(v) + SHRUB_ROUND * ry;
          const nz = (1 - SHRUB_ROUND) * nrm.getZ(v) + SHRUB_ROUND * rz;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nrm.setXYZ(v, nx / nl, ny / nl, nz / nl);
        }
        return g;
      },
    };
  };
  const H = (/** @type {number} */ s) => hash01(x, z, s);
  const A = part(), B = part();
  const size = 0.93 + 0.13 * H(1101);
  const warm = (H(1102) - 0.5) * 2;
  const cast = [1 + 0.05 * warm, 1, 1 - 0.07 * warm];
  const TIP = [1.06, 1.03, 0.8];
  // shade s, tip weight t (0..1 toward TIP), per-vertex drift from salt
  const shade = (/** @type {number} */ s, /** @type {number} */ t, /** @type {number} */ salt) => {
    const j = s * (0.93 + 0.14 * H(salt));
    return [0, 1, 2].map((i) => j * cast[i] * (1 + (TIP[i] - 1) * t));
  };
  const GROUND = -0.53;
  const K = SHRUB_K;
  // a ring of n points about (cx, cz): returns vertex ids. `jit` pushes each
  // corner in (and up or down a little), keyed on the corner
  const ring = (/** @type {ReturnType<typeof part>} */ P, /** @type {number} */ n, /** @type {number} */ cx, /** @type {number} */ y, /** @type {number} */ cz, /** @type {number} */ r, /** @type {number} */ turn, /** @type {number} */ s, /** @type {number} */ t, /** @type {number} */ salt, wob = 0, jit = 0) => {
    const ids = [];
    for (let k = 0; k < n; k++) {
      const a = turn + (k / n) * Math.PI * 2;
      const rr = r * (k % 2 === 0 ? 1 : 1 - wob) * (1 - 0.08 * H(salt + k)) * (1 - jit * H(salt + 60 + k));
      const yy = y + (k % 2 === 0 ? wob * 0.25 * r : 0) + jit * 0.5 * r * (H(salt + 90 + k) - 0.5);
      ids.push(P.v(cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr, shade(s, t, salt + 20 + k)));
    }
    return ids;
  };
  // outward-facing band between two rings of equal count, and a cap to an apex
  const band = (/** @type {ReturnType<typeof part>} */ P, /** @type {number[]} */ lo, /** @type {number[]} */ hi) => {
    const n = lo.length;
    for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n;
      P.tri(lo[k], hi[k], lo[k1]);
      P.tri(lo[k1], hi[k], hi[k1]);
    }
  };
  const cap = (/** @type {ReturnType<typeof part>} */ P, /** @type {number[]} */ ringIds, /** @type {number} */ apex) => {
    const n = ringIds.length;
    for (let k = 0; k < n; k++) P.tri(apex, ringIds[(k + 1) % n], ringIds[k]);
  };

  // the core: a dark low cone, hidden among the clusters' feet
  const coreTurn = H(1104) * Math.PI * 2;
  const core = ring(A, 8, 0, GROUND, 0, 0.42 * size, coreTurn, 0.42, 0, 1110);
  cap(A, core, A.v(0, 0.1 * size, 0, shade(0.55, 0, 1140)));

  // the leaf clusters: 0 is the crown, the rest stand round it
  const n = 4 + Math.floor(H(1103) * 2);
  const turn = H(1105) * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const s = 1200 + i * 100;
    const crown = i === 0;
    const a = turn + ((i - 1) / (n - 1)) * Math.PI * 2 + (H(s) - 0.5) * 0.6;
    const d = crown ? 0.06 * H(s + 1) : 0.25 + 0.08 * H(s + 1);
    const cx = Math.cos(a) * d * size, cz = Math.sin(a) * d * size;
    const rc = (crown ? 0.34 + 0.05 * H(s + 2) : 0.29 + 0.06 * H(s + 2)) * size;
    const cy = (crown ? 0.1 + 0.07 * H(s + 3) : -0.14 + 0.1 * H(s + 3)) * size;
    const clusterShade = 0.9 + 0.2 * H(s + 4);
    const spin = H(s + 5) * Math.PI * 2;
    const step = Math.PI / K;
    const first = B.pos.length / 3;
    // underside: hidden inside for the crown, on the ground for the others
    const footY = crown ? cy - 0.6 * rc : GROUND + 0.03 * H(s + 6);
    // the lump's own middle, a little below its equator, so the foot ring
    // turns down and out and the shoulder up and out
    B.centre([cx * 0.95, cy - 0.1 * rc, cz * 0.95]);
    const lo = ring(B, K, cx * 0.8, footY, cz * 0.8, 0.6 * rc, spin, 0.55 * clusterShade, 0, s + 10);
    const mid = ring(B, K, cx, cy + 0.05 * rc, cz, rc, spin + step, 0.88 * clusterShade, 0.2, s + 40, 0.2, SHRUB_JIT);
    // the shoulder and tip lean outward on the side clusters
    const lean = crown ? 0 : 0.22 * rc;
    const ox = Math.cos(a) * lean, oz = Math.sin(a) * lean;
    const up = ring(B, K, cx + ox * 0.6, cy + 0.52 * rc, cz + oz * 0.6, 0.62 * rc, spin + 2 * step,
      1.0 * clusterShade, 0.5, s + 70, 0.15, SHRUB_JIT);
    band(B, lo, mid);
    band(B, mid, up);
    const tip = B.v(cx + ox, cy + (0.76 + 0.08 * H(s + 8)) * rc, cz + oz, shade(1.15 * clusterShade, 1, s + 9));
    cap(B, up, tip);

    // the leaf fringe, over the lump's upper half; a side cluster's faces
    // its own way (the inside of the bush is hidden by its neighbours)
    B.centre(null);
    const L = crown ? SHRUB_CARDS.crown : SHRUB_CARDS.side;
    const ccx = cx + ox * 0.5, ccy = cy + 0.05 * rc, ccz = cz + oz * 0.5;
    for (let q = 0; q < L; q++) {
      const hs = s + 200 + q * 7;
      const az = crown
        ? spin + ((q + 0.6 * H(hs)) / L) * Math.PI * 2
        : a + ((q + 0.5) / L - 0.5) * 4.4 + (H(hs) - 0.5) * 0.35;
      // spread over the lump: a side cluster's reach down its flank, the
      // crown's round its shoulder, a few near the top
      const el = (crown ? 0.05 : -0.75) + (crown ? 1.0 : 1.7) * ((q * 0.618 + 0.5 * H(hs + 1)) % 1);
      const ce = Math.cos(el), se = Math.sin(el);
      const dx = Math.cos(az) * ce, dy = se, dz = Math.sin(az) * ce;
      // the root sits just under the lump's skin; the leaf lies up along it
      // like a shingle, tipped out from it, so the lump is clothed in leaves
      // and its edge breaks into them
      // (lower down the lump flares, so its skin is further out)
      const rr = rc * (0.8 + 0.3 * Math.max(0, -se));
      const root = /** @type {[number, number, number]} */ ([ccx + dx * rr, ccy + dy * rr * 0.95, ccz + dz * rr]);
      let tx = -dx * dy, ty = 1 - dy * dy, tz = -dz * dy;
      const tl = Math.hypot(tx, ty, tz) || 1;
      let ux = 0.35 * dx + 0.94 * tx / tl, uy = 0.35 * dy + 0.94 * ty / tl, uz = 0.35 * dz + 0.94 * tz / tl;
      const ul = Math.hypot(ux, uy, uz);
      ux /= ul; uy /= ul; uz /= ul;
      const len = SHRUB_LEAF * size * (0.85 + 0.35 * H(hs + 2));
      const w = len * 1.05;
      // across: along the lump, square to the heading, a little twisted
      const tw = (H(hs + 3) - 0.5) * 0.5;
      let sx = -Math.sin(az), sy = tw, sz = Math.cos(az);
      const sl = Math.hypot(sx, sy, sz);
      sx = (sx / sl) * w / 2; sy = (sy / sl) * w / 2; sz = (sz / sl) * w / 2;
      const m = [root[0] + ux * len * 0.42, root[1] + uy * len * 0.42, root[2] + uz * len * 0.42];
      // normal: out of the lump and up, so the fringe lights with it
      let nx = dx, ny = dy + 0.45, nz = dz;
      const nl = Math.hypot(nx, ny, nz);
      nx /= nl; ny /= nl; nz /= nl;
      const nrm = [nx, ny, nz];
      // two greens (a deep and a fresh one), brighter higher up the lump
      const g = (H(hs + 4) < 0.5 ? 0.82 : 1.0) * clusterShade * (0.9 + 0.16 * Math.max(0, se));
      const r0 = B.v(...root, shade(g * 0.6, 0, hs + 5), nrm);
      const lv = B.v(m[0] - sx, m[1] - sy, m[2] - sz, shade(g * 0.95, 0.2, hs + 6), nrm);
      const tv = B.v(root[0] + ux * len, root[1] + uy * len, root[2] + uz * len, shade(g * 1.04, 0.5, hs + 7), nrm);
      const rv = B.v(m[0] + sx, m[1] + sy, m[2] + sz, shade(g * 0.95, 0.2, hs + 8), nrm);
      B.tri(r0, rv, tv);
      B.tri(r0, tv, lv);
    }

    // the crease: a side cluster's face turned in toward the bush's middle
    // (and low down) falls into shade where it meets its neighbours
    if (!crown) {
      const ax = Math.cos(a), az2 = Math.sin(a);
      for (let v = first; v < B.pos.length / 3; v++) {
        const hx = B.pos[v * 3] - cx, hz = B.pos[v * 3 + 2] - cz;
        const hl = Math.hypot(hx, hz);
        if (hl < 1e-6) continue;
        const inward = Math.max(0, -(hx * ax + hz * az2) / hl);
        const low = 1 - smoothstep(cy - 0.2 * rc, cy + 0.7 * rc, B.pos[v * 3 + 1]);
        const f = 1 - SHRUB_CREASE * inward * (0.4 + 0.6 * low);
        for (let c = 0; c < 3; c++) B.col[v * 3 + c] *= f;
      }
    }
  }

  const ga = A.geo(), gb = B.geo();
  const merged = mergeGeometries([ga, gb], false);
  ga.dispose();
  gb.dispose();
  merged.computeBoundingSphere();
  return merged;
}

// A bush. Returns the same bare Mesh it always has — UNLESS `opts.wind` is
// passed, in which case it comes back as a Group with that mesh inside it.
//
// That is not decoration, it is the pivot. wind.js rotates a registered object
// around its OWN origin, and this mesh's origin is its belly at y 0.5, so
// registering it directly would hinge the bush about its middle and slide its
// base sideways. wind.js offers `pivotY` for exactly this — but pivotY works
// by reparenting under a pivot Group, and at the moment a builder registers,
// the prop has no parent yet (the caller has not called scene.add). So the
// builder makes the hinge itself: a Group at (x, 0, z) — ground contact, the
// same origin every compound prop here already has — with the mesh at local
// y 0.5, so the bush is in exactly the same place either way and no geometry,
// collider or hide-spot record moves a millimetre.
export function bush(/** @type {number} */ x, /** @type {number} */ z, { wind, style, kind: forceKind } = /** @type {any} */ ({})) {
  // 'foliage', same as a tree canopy and map-less for the same reason. The
  // shape is shrubGeometry() above (leaf clusters round a core, hashed from
  // the bush's own spot, so no two neighbouring bushes match).
  //
  // `style: 'beach'` swaps the canopy for a ground-rooted clump (see
  // beachClumpGeometry above): the same 3 geometries, 1 material, 1 mesh, so
  // the same uuid draws, but the mesh sits at y 0 — it grows from the sand,
  // there is no belly to lift.
  const beach = style === 'beach';
  // `kind` ('marram' | 'holly') overrides the hash pick: a spot that must be
  // tall (a mouse hide) or low can say so.
  const kind = beach ? (forceKind || (hash01(x, z, 1041) < 0.5 ? 'marram' : 'holly')) : null;
  let leaves = /** @type {ReturnType<typeof surfMat> | null} */ (null);
  if (!beach) {
    // polish-pines2: a leafy shrub (shrubGeometry above). The organicTint
    // green stays the material colour; the vertex colours multiply it.
    // polish-shrubs: a little olive, away from the canopies' green (0x5aa04e)
    leaves = surfMat(organicTint(SHRUB_GREEN, x, z, 1010, 8), 'foliage');
    leaves.vertexColors = true;
    // polish-bushes: the leaf cards are seen from both sides and lit by the
    // normals they were built with on both (the closed lumps never show a
    // back face, so nothing changes for them)
    leaves.side = THREE.DoubleSide;
    bothSidesLit(leaves);
  }
  const m = beach
    ? new THREE.Mesh(
      beachClumpGeometry(x, z, kind),
      litMaterial(0xffffff, { ...surfaceProps('foliage'), vertexColors: true, side: THREE.DoubleSide }),
    )
    : new THREE.Mesh(shrubGeometry(x, z), /** @type {NonNullable<typeof leaves>} */ (leaves));
  if (beach) m.userData.beachPlant = kind;
  const lift = beach ? 0 : 0.5;
  m.rotation.y = hash01(x, z, 1030) * Math.PI * 2;
  if (!wind) {
    m.position.set(x, lift, z);
    return m;
  }
  const g = new THREE.Group();
  m.position.set(0, lift, 0);
  g.add(m);
  g.position.set(x, 0, z);
  // Explicit on both counts, because a bush has no `scale` to infer from: the
  // low sizeHint makes it QUICK (a ~2.0s cycle against a tree's ~3.6s) and the
  // small amplitude makes it stir rather than wave.
  wind.add(g, { sizeHint: BUSH_SIZE_HINT, amplitude: SWAY_BUSH });
  return g;
}

// Flowers. Takes `opts.wind` like tree() and bush() — the Group's origin is
// already ground contact, so it hinges at the soil for free with no pivot.
//
// The blooms and stems stay FLAT: nothing here is over 8cm, and the whole
// patch is smaller than one tile of any surface in the vocabulary. The stems
// take 'foliage' rather than a map for the same reason a canopy does.
export function flowerPatch(/** @type {number} */ x, /** @type {number} */ z, { wind } = /** @type {any} */ ({})) {
  const g = new THREE.Group();
  const colors = [0xf2a0c0, 0xf2e04e, 0xffffff, 0xe07040];
  for (let i = 0; i < 6; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(colors[i % 4]));
    f.position.set((Math.sin(i * 2.4) * 0.5), 0.25, (Math.cos(i * 1.7) * 0.5));
    g.add(f);
    const stem = new THREE.Mesh(roundedBox(0.03, 0.25, 0.03),
      surfMat(0x4e9440, 'foliage'));
    stem.position.set(f.position.x, 0.12, f.position.z);
    g.add(stem);
  }
  g.position.set(x, 0, z);
  // The quickest and one of the lightest things in the area: thin stems in the
  // slowest air there is, so a pinned-low sizeHint and a small amplitude.
  if (wind) wind.add(g, { sizeHint: FLOWER_SIZE_HINT, amplitude: SWAY_FLOWERS });
  return g;
}

export { reedBed, fernBed, brambleBed, heatherBed, gorseBed, HEATHER_BASE } from './plantbeds.js';

// A weeping willow: tree()'s trunk, a lower, wider crown, and one merged
// curtain of thin strands hanging from the crown's rim. The curtain stops at
// `curtainFloor` (local y) and never lower, so a cat walks under a willow and
// the chase camera can see in; the Old Willow passes a higher floor so the
// camera sees under it to the golden mouse. Strand placement comes from
// hash01, never Math.random, so every client builds the same tree. No collider
// here; the area declares one, as for tree().
export function willow(/** @type {number} */ x, /** @type {number} */ z, scale = 1, { wind, curtainFloor = 1.2 } = /** @type {any} */ ({})) {
  const g = new THREE.Group();
  const fresh = !treesOld() && !lowTier(); // the leafy willow: a real trunk, a dome of leaf lumps, a curtain of broad fronds (treewillow.js); LOW keeps the old one
  const bark = surfMat(0x7a5230, 'bark');
  bark.vertexColors = false;
  const trunk = new THREE.Mesh(fresh ? barkTrunkGeometry(x, z, 'oak') : new THREE.CylinderGeometry(0.25, 0.35, 2, TRUNK_SIDES), bark);
  trunk.position.y = 1;
  g.add(trunk);
  const green = surfMat(organicTint(0x7fa04a, x, z, 10), 'foliage');
  const strand = surfMat(0x8aaa52, 'foliage');
  if (fresh) for (const m of [green, strand]) { m.vertexColors = true; m.side = THREE.DoubleSide; flutterMaterial(m); }
  const crown = new THREE.Mesh(fresh ? leafyCrown(x, z, 'willow', { occluder: willowOccluder(curtainFloor) }) : blobGeometry(x, z, 1.6, { lobes: 2, saltBase: 40 }), green);
  crown.position.y = 2.8;
  crown.scale.y = fresh ? 1 : 0.75;
  crown.rotation.y = hash01(x, z, 31) * Math.PI * 2;
  g.add(crown);
  const curtain = new THREE.Mesh(fresh ? willowCurtainGeometry(x, z, curtainFloor) : oldWillowCurtain(x, z, curtainFloor), strand);
  curtain.name = 'willowCurtain';
  g.add(curtain);
  g.scale.setScalar(scale);
  g.position.set(x, 0, z);
  g.userData.canopy = { y: crown.position.y, r: 1.6 };
  g.userData.occluder = willowOccluder(curtainFloor);
  if (wind) /** @type {{ add(g: THREE.Object3D, o: { sizeHint: number, amplitude: number }): void }} */ (wind).add(g, { sizeHint: scale, amplitude: swayFor(scale) });
  return g;
}

export { PINE_TRUNK, PINE_CONES };
const pineParts = (/** @type {number} */ x = 0, /** @type {number} */ z = 0) => (treesOld() || lowTier() ? oldPineParts(x, z) : leafyPineParts(x, z));
// A pine's occluder shapes (see TREE_OCCLUDER): the trunk, and each cone as
// two stacked cylinders, its full radius over its lower half and half of it
// over the upper half, which holds the cone and wastes little round its tip.
export const PINE_OCCLUDER = Object.freeze([
  Object.freeze({ t: 'cyl', r: PINE_TRUNK.rBottom, y0: PINE_TRUNK.y - PINE_TRUNK.h / 2, y1: PINE_TRUNK.y + PINE_TRUNK.h / 2 }),
  ...PINE_CONES.flatMap(([r, h, y]) => [
    Object.freeze({ t: 'cyl', r, y0: y - h / 2, y1: y }),
    Object.freeze({ t: 'cyl', r: r / 2, y0: y, y1: y + h / 2 }),
  ]),
]);

// A pine: a short flared bark trunk under five tiers of ragged boughs (see
// pineParts), merged into one foliage mesh. Taller and narrower than an oak
// and it sheds no leaves, so it carries no `canopy` tag. No collider here.
export function pine(/** @type {number} */ x, /** @type {number} */ z, scale = 1, { wind } = /** @type {any} */ ({})) {
  const g = new THREE.Group();
  const { trunk: trunkGeo, cones } = pineParts(x, z);
  // this pine's own materials, so turning their vertex colours on (the
  // shading and tint pineParts paints) touches nothing else
  const bark = surfMat(PINE_TRUNK_COLOR, 'bark');
  bark.vertexColors = true;
  const trunk = new THREE.Mesh(trunkGeo, bark);
  g.add(trunk);
  const needles = surfMat(PINE_FOLIAGE_COLOR, 'foliage');
  needles.vertexColors = true;
  const foliage = new THREE.Mesh(mergeGeometries(cones, false), needles);
  for (const c of cones) c.dispose();
  g.add(foliage);
  g.scale.setScalar(scale);
  g.position.set(x, 0, z);
  g.userData.occluder = PINE_OCCLUDER;
  // The crown's radius for the corner map (ui/minimap.js), in the Group's own
  // frame: the bottom cone's. Not `canopy`, which would drop leaves.
  g.userData.mapCrown = PINE_CONES[0][0];
  if (wind) /** @type {{ add(g: THREE.Object3D, o: { sizeHint: number, amplitude: number }): void }} */ (wind).add(g, { sizeHint: scale, amplitude: swayFor(scale) });
  return g;
}

// A stand of pines as two merged meshes, `standTrunks` and `standFoliage`: each
// tree is exactly `pine(x, z, scale)`'s trunk and boughs, scaled, turned
// about y by hash01(x, z, seed) x 2pi and put in place. One stand is two draw
// calls and two shadow casters however many pines it holds, where a swaying
// `pine` is two of each on its own. Dense forest is built this way. Both
// meshes cast (they are tall solids), the stand is still (no wind), and no
// collider is made here. A tree may carry a `y` (default 0), the height its
// foot stands at: the Gorge's stand grows on the 9 m west top.
export function pineStand(/** @type {readonly { x: number, z: number, scale: number, y?: number }[]} */ trees, /** @type {number} */ seed) {
  const trunks = [];
  const cones = [];
  for (const t of trees) {
    const turn = hash01(t.x, t.z, seed) * Math.PI * 2;
    const place = (/** @type {THREE.BufferGeometry} */ geo) => {
      geo.scale(t.scale, t.scale, t.scale);
      geo.rotateY(turn);
      geo.translate(t.x, t.y ?? 0, t.z);
      return geo;
    };
    const parts = pineParts(t.x, t.z);
    trunks.push(place(parts.trunk));
    for (const c of parts.cones) cones.push(place(c));
  }
  const merge = (/** @type {THREE.BufferGeometry[]} */ geoms) => {
    const geo = geoms.length === 0 ? new THREE.BufferGeometry() : mergeGeometries(geoms, false);
    for (const p of geoms) p.dispose();
    return geo;
  };
  const g = new THREE.Group();
  const bark = surfMat(PINE_TRUNK_COLOR, 'bark');
  bark.vertexColors = true;
  const trunkMesh = new THREE.Mesh(merge(trunks), bark);
  trunkMesh.name = 'standTrunks';
  const needles = surfMat(PINE_FOLIAGE_COLOR, 'foliage');
  needles.vertexColors = true;
  const foliageMesh = new THREE.Mesh(merge(cones), needles);
  foliageMesh.name = 'standFoliage';
  trunkMesh.castShadow = true;
  foliageMesh.castShadow = true;
  g.add(trunkMesh, foliageMesh);
  // Each pine's spot for the fight camera (TREE_OCCLUDER): one merged pair
  // cannot be told apart by mesh, so the stand lists its trees.
  // A lifted tree keeps its y here (a stand with none lists exactly what it did).
  g.userData.occluderStand = {
    shapes: PINE_OCCLUDER,
    trees: trees.map(({ x, z, scale, y }) => (y === undefined ? { x, z, scale } : { x, z, scale, y })),
  };
  // And each crown for the corner map (ui/minimap.js), in the stand's frame.
  g.userData.mapCrowns = trees.map(({ x, z, scale }) => ({ x, z, r: PINE_CONES[0][0] * scale }));
  return g;
}

// Lily pads: flat discs with a wedge missing, one merged mesh floating just
// above the water. Thin and wide, so out of the caster sweep like the beds.
export function lilyPads(/** @type {{ x: number; z: number; r: number; }[]} */ pads, /** @type {number} */ seed, y = 0.06) {
  const geoms = pads.map((/** @type {{ x: number; z: number; r: number; }} */ p, /** @type {number} */ i) => {
    const notch = hash01(p.x, p.z, seed + i) * Math.PI * 2;
    const pad = new THREE.CircleGeometry(p.r, 10, notch, Math.PI * 2 - 0.5);
    pad.rotateX(-Math.PI / 2);
    pad.translate(p.x, y, p.z);
    return pad;
  });
  return mergedNoCast(geoms, 0x4f8a3a, 'foliage');
}

// Toadstools, two merged meshes: each spot is a cluster of two to four, within
// 0.3 m of the spot, a pale stem under a red half-dome cap (about 30 triangles
// each). Never taller than 0.3 m, so they dress the ground without hiding a
// cat, and out of the caster sweep like the other low beds.
export function toadstools(/** @type {{ x: number; z: number; }[]} */ spots, /** @type {number} */ seed) {
  const stems = /** @type {THREE.BufferGeometry[]} */ ([]);
  const caps = /** @type {THREE.BufferGeometry[]} */ ([]);
  spots.forEach((/** @type {{ x: number; z: number; }} */ sp, /** @type {number} */ i) => {
    const n = 2 + Math.floor(hash01(sp.x, sp.z, seed + 1) * 3);
    for (let k = 0; k < n; k++) {
      const h = 0.08 + 0.08 * hash01(i, k, seed + 2);
      const r = 0.07 + 0.05 * hash01(k, i, seed + 3);
      const a = hash01(k, i, seed + 4) * Math.PI * 2;
      const d = 0.3 * hash01(i + k, k, seed + 5);
      const x = sp.x + Math.cos(a) * d;
      const z = sp.z + Math.sin(a) * d;
      const stem = new THREE.CylinderGeometry(0.03, 0.04, h, 5);
      stem.translate(x, h / 2, z);
      stems.push(stem);
      const cap = new THREE.SphereGeometry(r, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2);
      cap.translate(x, h, z);
      caps.push(cap);
    }
  });
  const g = new THREE.Group();
  const stemMesh = mergedNoCast(stems, 0xe8dcc0, 'foliage');
  stemMesh.name = 'toadstoolStems';
  const capMesh = mergedNoCast(caps, 0xc0392b, 'foliage');
  capMesh.name = 'toadstoolCaps';
  g.add(stemMesh, capMesh);
  return g;
}
