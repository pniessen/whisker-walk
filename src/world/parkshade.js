import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { nearWalk, nearHoliday } from './parkbeauty.js';
import { DAPPLE_SHADOW } from './parkdapple.js';

// City Park beauty pass, light and colour: the soft shade at the foot of every big tree. ONE merged mesh (parkShade) of
// round, soft-edged pools, one per tree: a fan of twelve and one band out to the rim. Each is plain black with a
// vertex alpha, so it darkens the lawn by the SAME factor in red, green and blue (the grass keeps its green, only
// deeper): about a fifth right at the trunk's foot, fading out softly within two metres. It replaces the old flat brown mulch
// disc and the four dark root flares (parkbeauty.js treeFeet), which read as a dark ring and flat shards. The pool is
// nudged a little downwind of the sun (render/rig.js SUN_POSITION, the way the dapples fall) so the shade lies where the crown
// would throw it. Flat on the ground, noCast, no collider, no perch, no path changed. Still: reduced motion changes
// nothing. LOW keeps every other tree; LITE none. No Math.random: the pools are a pure function of the trees.

export const SHADE = Object.freeze({ y: 0.03, depth: 0.32, mid: 0.6, base: 1.1, perScale: 0.55, shift: 0.25, minScale: 1.05 });
export const SHADE_SIDES = 12;
export const SHADE_TRIS = SHADE_SIDES * 3; // the centre fan, then two triangles a side in the one band
export const SHADE_MAX = 18;
const RUN = Math.hypot(DAPPLE_SHADOW.x, DAPPLE_SHADOW.z);

/** The pool's rim radius for a tree of this scale, metres. */
export const shadeRadius = (/** @type {number} */ scale) => SHADE.base + SHADE.perScale * scale;

/** The trees that get a pool: every crown at the minimum scale or more, off the holiday props, in a fixed order. */
export function shadeTrees(/** @type {THREE.Object3D} */ scene) {
  return (scene.children ?? [])
    .filter((o) => o.userData?.canopy && o.scale.x >= SHADE.minScale && !nearHoliday(o.position.x, o.position.z))
    .map((o) => ({ x: o.position.x, z: o.position.z, s: o.scale.x }))
    .sort((a, b) => a.x - b.x || a.z - b.z)
    .slice(0, SHADE_MAX);
}

/** The pools a tier gets: none on lite, every other tree on low, all of them otherwise. */
export function shadeSpots(/** @type {ReturnType<typeof shadeTrees>} */ trees, /** @type {{ name?: string, label?: string, rung?: number } | undefined} */ tier) {
  if (tier && (tier.name === 'lite' || tier.label === 'lite' || (tier.rung ?? 0) >= 5)) return [];
  const spots = trees.map((t) => {
    const R = shadeRadius(t.s);
    return { x: t.x + (DAPPLE_SHADOW.x / RUN) * SHADE.shift * R, z: t.z + (DAPPLE_SHADOW.z / RUN) * SHADE.shift * R, R };
  }).filter((p) => !nearWalk(p.x, p.z, p.R + 0.3));
  return tier?.name === 'low' ? spots.filter((_, i) => i % 2 === 0) : spots;
}

// Called once from build(), after the trees are planted. `tier` is the walk's quality record (undefined in a bare build:
// the high-tier look). null when nothing is added.
export function addParkShade(/** @type {THREE.Object3D} */ scene, /** @type {{ name?: string, label?: string, rung?: number } | undefined} */ tier) {
  const spots = shadeSpots(shadeTrees(scene), tier);
  if (!spots.length) return null;
  const per = 1 + 2 * SHADE_SIDES;
  const pos = new Float32Array(spots.length * per * 3), col = new Float32Array(spots.length * per * 4);
  /** @type {number[]} */ const index = [];
  spots.forEach((s, n) => {
    const b = n * per;
    const put = (/** @type {number} */ v, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ a) => { pos.set([x, SHADE.y, z], v * 3); col.set([0, 0, 0, a], v * 4); };
    put(b, s.x, s.z, SHADE.depth);
    for (let j = 0; j < SHADE_SIDES; j++) {
      const an = (j / SHADE_SIDES) * Math.PI * 2, c = Math.cos(an), si = Math.sin(an);
      put(b + 1 + j, s.x + c * s.R * 0.5, s.z + si * s.R * 0.5, SHADE.depth * SHADE.mid);
      put(b + 1 + SHADE_SIDES + j, s.x + c * s.R, s.z + si * s.R, 0);
    }
    for (let j = 0; j < SHADE_SIDES; j++) {
      const j1 = (j + 1) % SHADE_SIDES, m0 = b + 1 + j, m1 = b + 1 + j1, r0 = b + 1 + SHADE_SIDES + j, r1 = b + 1 + SHADE_SIDES + j1;
      index.push(b, m1, m0, m0, m1, r0, m1, r1, r0); // counter-clockwise seen from above (facing up)
    }
  });
  return withLocalUuids('park-shade', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    geo.setIndex(index);
    geo.computeBoundingSphere();
    const mat = new THREE.MeshBasicMaterial({ color: 0x000000, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'parkShade';
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = -1;
    mesh.userData = { noCast: true, noMerge: true, dressing: true };
    scene.add(mesh);
    return mesh;
  });
}
