// =============================================================================
// MARRAKECH SOUK, BEAUTY PASS: BIRDS AND INSECTS. Built from the shared nature kit (naturebirds.js, natureinsects.js; docs/nature-kit/birds.md), coloured and placed for this lane and courtyard:
//   - a WHITE STORK on its nest of sticks on the courtyard's north wall (storks really nest on old town walls in Morocco; the biggest thing here, seen against the sky from the whole courtyard),
//   - a LAUGHING DOVE walking the courtyard's paving between the orange trees and the fountain (small pink-brown doves live in every Moroccan courtyard),
//   - a SULPHUR-YELLOW BUTTERFLY (a clouded yellow) and a HONEY BEE working the orange blossom (the pots' trees now carry real blossoms: white, five petals, for them to land on).
// The kit's own mesh is one draw call for the birds and one for the insects; the nest and the blossoms are ONE small merged mesh of our own (the kit has no nest or flower). 3 draw calls, under 2,500 triangles.
// Nothing is solid, nothing chases, nothing is hurt; no caged bird (spec section 11). Seeded placement only (no random number, no clock here): the clock is the life's own, handed to update().
// Part of the lazy stage (souklife.js, loaded with soukstageb.js); nothing here runs at start-up.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as K from './hollowkit.js';
import * as P from './soukplan.js';
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects, BUTTERFLY_COLOURS } from './natureinsects.js';

/** The stork's nest: on the north wall's top (the wall is 4 m high and 0.8 m thick, centred on z -29.5), left of the fountain's line so it clears the jet from the lane's mouth. */
export const NEST = Object.freeze({ x: -4.6, z: -29.5, top: 4.0, r: 0.95, h: 0.4 });
/** Where the laughing dove walks: the open paving south-west of the fountain, between the pots. */
export const DOVE_HOME = Object.freeze({ x: -1.4, z: -14.4 });
/** The courtyard's open middle, where the dove may land (off the paths and clear of every pot, jar and the fountain). */
export const DOVE_ZONE = Object.freeze({ x0: -6.5, x1: 6.5, z0: -17.2, z1: -12.6 });

// (roam is the kit's own spec word, not yet in its documented `look`: it keeps a bird to a small round about its home; the stork paces its nest, the dove a corner of the paving)
const STORK = Object.freeze({ size: 1.6, roam: 0.3, beak: { len: 0.21, depth: 0.019 }, tail: { len: 0.1, width: 0.05 }, colours: [0xf3f1ea, 0xfbfaf5, 0xf3f1ea, 0x1b1b20], beakColour: 0xd3382c, legColour: 0xd3473a });
const DOVE = Object.freeze({ size: 1.7, roam: 1.0, beak: { len: 0.04, depth: 0.012 }, tail: { len: 0.16, width: 0.05 }, colours: [0xb39482, 0xdcc3b4, 0xc9aaa0, 0x4c4b54], beakColour: 0x4a4048, legColour: 0xc4687a });
const nestTopY = NEST.top + NEST.h;

/** The solid things on the courtyard floor (pots, jars, the fountain's ring), as [x, z, radius]: the dove's landing spots keep clear of them. */
const solids = () => P.marrakechSoukColliders().filter((c) => c.z < -9 && c.z > -29 && Math.abs(c.x) < 10 && Math.hypot(c.x - P.FOUNTAIN.x, c.z - P.FOUNTAIN.z) < 14 && c.r < 3).map((c) => [c.x, c.z, c.r]);
const pots = solids();
/** May a bird land at (x, z)? The stork only on its nest; the dove on the open paving, off every path and every solid. */
export function birdOk(/** @type {number} */ x, /** @type {number} */ z) {
  if (z < -27) return Math.hypot(x - NEST.x, z - NEST.z) < 0.5;
  return x > DOVE_ZONE.x0 && x < DOVE_ZONE.x1 && z > DOVE_ZONE.z0 && z < DOVE_ZONE.z1 && P.pathGap(x, z) > 0.3 && Math.hypot(x - P.FOUNTAIN.x, z - P.FOUNTAIN.z) > P.FOUNTAIN.r + 1 && !pots.some((c) => Math.hypot(x - c[0], z - c[1]) < c[2] + 0.45);
}
const groundY = (/** @type {number} */ x, /** @type {number} */ z) => (z < -27 ? nestTopY : 0.05);

/** The blossoms of the four orange trees: [x, y, z, outward normal x, y, z] on each canopy (the canopy is a blob 0.95 s wide, centred 2.1 s up), two a tree, on the sides the courtyard sees. */
export function blossoms() {
  /** @type {number[][]} */ const out = [];
  P.orangeTrees().forEach((t, i) => {
    for (let k = 0; k < 2; k++) {
      const a = (k ? 0.75 : -0.6) + (hash01(t.x, t.z, 61 + k) - 0.5) * 0.5, e = 0.15 + hash01(t.z, t.x, 71 + k) * 0.5; // facing the south walk (+z), a little up
      const nx = Math.cos(e) * Math.sin(a), ny = Math.sin(e), nz = Math.cos(e) * Math.cos(a), r = 0.8 * t.s;
      out.push([t.x + nx * r, 2.1 * t.s + ny * r, t.z + nz * r, nx, ny, nz, i]);
    }
  });
  return out;
}

/** The stork's nest (a bowl of sticks sunk into the wall's top, a rim of laid sticks) and the blossoms, as ONE geometry painted with vertex colours. */
function dressingGeo() {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  const bowl = K.paint(K.place(new THREE.CylinderGeometry(NEST.r, NEST.r * 0.5, NEST.h + 0.1, 7, 1, false), NEST.x, NEST.top + (NEST.h - 0.1) / 2, NEST.z), 0x86623a, 0);
  parts.push(bowl);
  for (let i = 0; i < 16; i++) { // sticks laid round the rim, each lying along the rim and crossing its neighbour, some higher
    const a = (i / 16) * Math.PI * 2 + hash01(i, 5, 3) * 0.3, r = NEST.r * (0.8 + hash01(i, 6, 3) * 0.2), y = NEST.top + NEST.h * (0.55 + (i % 4) * 0.2);
    const g = new THREE.CylinderGeometry(0.045, 0.06, 1.1 + hash01(i, 7, 3) * 0.5, 3, 1, true);
    g.rotateZ(Math.PI / 2);
    parts.push(K.paint(K.place(g, NEST.x + Math.cos(a) * r, y, NEST.z + Math.sin(a) * r, { yaw: -a + Math.PI / 2 + (hash01(i, 8, 3) - 0.5) * 0.7 }), i % 2 ? 0x7c5a36 : 0x5a3f26, 0));
  }
  for (const b of blossoms()) { // a white blossom cluster sitting on the canopy's skin
    const g = new THREE.OctahedronGeometry(0.11, 0); // (a white bud-cluster, 8 faces: round enough at this size)
    g.scale(1, 0.8, 1);
    g.translate(b[0], b[1], b[2]);
    parts.push(K.paint(g, 0xfbf7ec, 0));
  }
  const merged = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  return merged;
}

/**
 * The Souk's birds and insects. `tier` is the walk's quality tier (`{ bare, rung }`, or none = HIGH); LOW draws about half, LITE none.
 * Returns the kit's own `{ update(t, cat), dispose(), info }` plus `objects`: what to add to the scene.
 */
export function createSoukBirds(/** @type {{ tier?: { bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} */ ctx = {}) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0), still = !!ctx.reducedMotion;
  const birds = makeBirds({
    birds: [
      { kind: 'wader', x: NEST.x, z: NEST.z, y: nestTopY, yaw: 0, look: STORK },
      { kind: 'crow', x: DOVE_HOME.x, z: DOVE_HOME.z, y: 0.05, yaw: 2.2, look: DOVE },
    ],
    seed: 11, quality, reducedMotion: still, ground: groundY, ok: birdOk, name: 'souk:birds',
  });
  const sites = blossoms().map((b) => [b[0] + b[3] * 0.06, b[1] + b[4] * 0.06, b[2] + b[5] * 0.06]);
  const bee = sites.findIndex((_, i) => i === 2); // (a blossom of the tree nearest the south walk)
  const order = bee < 0 ? sites : [sites[bee], ...sites.filter((_, i) => i !== bee)];
  const insects = makeInsects({
    insects: [
      { kind: 'butterfly', x: order[1][0], z: order[1][2], y: order[1][1], scale: 2.6, colours: [...BUTTERFLY_COLOURS[1]] },
      { kind: 'bee', x: order[0][0], z: order[0][2], y: order[0][1], scale: 3.4 },
    ],
    sites: order, seed: 4, quality, reducedMotion: still, name: 'souk:insects',
  });
  const objects = /** @type {THREE.Object3D[]} */ ([birds.object, insects.object]);
  /** @type {THREE.Mesh | null} */ let dressing = null;
  /** @type {THREE.Material | null} */ let mat = null;
  if (quality !== 'lite') {
    mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 });
    dressing = new THREE.Mesh(dressingGeo(), mat);
    dressing.name = 'souk:nest';
    dressing.castShadow = false; dressing.receiveShadow = false;
    Object.assign(dressing.userData, { noCast: true, noMerge: true, noContactShadow: true });
    objects.push(dressing);
  }
  const tris = (/** @type {THREE.Mesh | null} */ m) => (m ? m.geometry.attributes.position.count / 3 : 0);
  return {
    objects, birds, insects,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { birds.update(t, cat ?? null); insects.update(t, cat ?? null); },
    info: Object.freeze({ triangles: birds.info.triangles + insects.info.triangles + tris(dressing), drawCalls: birds.info.drawCalls + insects.info.drawCalls + (dressing ? 1 : 0), count: birds.info.count + insects.info.count }),
    dispose() { birds.dispose(); insects.dispose(); dressing?.geometry.dispose(); mat?.dispose(); },
  };
}
