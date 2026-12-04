// Small shared pieces of the trial props (roofsprops.js, lighthouseprops.js): a kit that remembers every geometry and
// material it makes so dispose() frees them all, and a little still flock (the pigeons on the Rooftops' landing, the
// gulls on the Pinnacle) that bobs in its tell and bursts up and settles again. Few simple meshes, shared geometry
// and materials: the trial chunk has a 25 kB ceiling.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';

/** @typedef {import('../types/trialhazards.js').HazardPose} HazardPose */

export const AMP_REDUCED = 0.4; // reduced motion: every prop's motion at this share of its size (shortened, not removed)

/** @param {number} x */
export const smooth = (x) => { const c = Math.min(Math.max(x, 0), 1); return c * c * (3 - 2 * c); };

export function createPropKit() {
  /** @type {THREE.BufferGeometry[]} */
  const geos = [];
  /** @type {THREE.Material[]} */
  const mats = [];
  /** @type {THREE.Object3D[]} */
  const roots = [];
  return {
    /** @template {THREE.BufferGeometry} G @param {G} g @returns {G} */
    geo(g) { geos.push(g); return g; },
    /** @param {number} color @param {THREE.MeshStandardMaterialParameters} [extra] */
    mat(color, extra = {}) {
      const m = litMaterial(color, { flatShading: true, ...extra }); // the game's own matte material
      mats.push(m);
      return m;
    },
    /** @param {THREE.BufferGeometry} g @param {THREE.Material} m @param {number} [x] @param {number} [y] @param {number} [z] */
    mesh(g, m, x = 0, y = 0, z = 0) {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      return o;
    },
    /** A prop's root, added to the scene now and taken out at dispose. @param {THREE.Object3D} scene @param {number} x @param {number} y @param {number} z */
    root(scene, x, y, z) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      scene.add(g);
      roots.push(g);
      return g;
    },
    dispose() {
      for (const r of roots) r.parent?.remove(r);
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      roots.length = 0; geos.length = 0; mats.length = 0;
    },
  };
}

/** @typedef {ReturnType<typeof createPropKit>} PropKit */

/**
 * A still little flock in `root`: `spots` are each bird's [x, z, yaw] around the root's origin.
 * @param {PropKit} kit @param {THREE.Object3D} root
 * @param {{ body: number, wing: number, head: number, beak: number, size: number, spots: readonly (readonly number[])[] }} look
 */
export function createFlock(kit, root, look) {
  const s = look.size;
  // one geometry for a bird's body, head and beak (a group each, for their three colours); the wings flap on their own
  const body = new THREE.SphereGeometry(0.1 * s, 6, 4).scale(0.8, 0.75, 1.3).translate(0, 0.1 * s, 0);
  const head = new THREE.SphereGeometry(0.055 * s, 5, 4).translate(0, 0.19 * s, -0.11 * s);
  const beak = new THREE.ConeGeometry(0.018 * s, 0.06 * s, 4).rotateX(-Math.PI / 2).translate(0, 0.19 * s, -0.17 * s);
  const birdG = kit.geo(/** @type {THREE.BufferGeometry} */ (mergeGeometries([body, head, beak], true)));
  for (const g of [body, head, beak]) g.dispose();
  const wingG = kit.geo(new THREE.BoxGeometry(0.16 * s, 0.012 * s, 0.08 * s));
  const birdM = [kit.mat(look.body), kit.mat(look.head), kit.mat(look.beak)], wingM = kit.mat(look.wing);
  const birds = look.spots.map(([x, z, yaw]) => {
    const bird = new THREE.Group();
    bird.position.x = x;
    bird.position.z = z;
    bird.rotation.y = yaw;
    const wings = [-1, 1].map((side) => {
      const w = kit.mesh(wingG, wingM, side * 0.07 * s, 0.13 * s, 0.01 * s);
      w.userData.side = side;
      return w;
    });
    bird.add(new THREE.Mesh(birdG, birdM), ...wings);
    root.add(bird);
    return { bird, wings, x, z };
  });

  /**
   * Bob and dip in the tell; in a burst fly up and out, wings beating, and settle again. `amp` scales every motion.
   * @param {HazardPose} p @param {number} amp
   */
  function pose(p, amp) {
    const bob = p.phase === 'tell' ? 0.5 + 0.5 * Math.sin(p.u * Math.PI * 6 - Math.PI / 2) : 0;
    const up = p.burst >= 0 ? Math.sin(Math.PI * p.burst) : 0; // up and back down within the burst
    birds.forEach((b, i) => {
      const out = 1 + 0.8 * up * amp;
      b.bird.position.set(b.x * out, amp * (0.04 * s * bob + 1.8 * up), b.z * out);
      b.bird.rotation.x = -amp * 0.35 * bob; // a nod, nose down
      const flap = up > 0 ? 0.4 + 0.5 * Math.sin(p.t * 28 + i) : 0.25 * bob;
      for (const w of b.wings) w.rotation.z = w.userData.side * amp * flap;
    });
  }
  return { pose };
}
