// TRIAL ONLY (docs/trials/leaf-ladder.md, round 2): the willow gets out of the camera's way. The garden's trees are one
// merged mesh, so the game's tree fade cannot see a single one: here the trees near the ladder's root are cut out of it
// into groups of their own for the walk, and the game's own fade (treefade.js) runs on them. `restore` puts it all back.
import * as THREE from 'three';
import { createTreeFade } from '../treefade.js';
import { findOccluders } from '../fightcam.js';
import { TREE_SPOTS } from '../world/greenhouseplan.js';

const NEAR_ROOT = 9; // m: a tree this near the root can come between the camera and the ladder

/** @param {THREE.BufferGeometry} from @param {number[]} verts @param {number} x @param {number} z */
function pick(from, verts, x, z) {
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(from.attributes)) {
    const src = /** @type {THREE.BufferAttribute} */ (a);
    const out = new /** @type {Float32ArrayConstructor} */ (src.array.constructor)(verts.length * src.itemSize);
    verts.forEach((v, i) => { for (let k = 0; k < src.itemSize; k++) out[i * src.itemSize + k] = src.array[v * src.itemSize + k]; });
    g.setAttribute(name, new THREE.BufferAttribute(out, src.itemSize, src.normalized));
  }
  return g.translate(-x, 0, -z);
}

/** @param {THREE.Scene} scene @param {{ x: number, z: number }} root */
export function splitTrees(scene, root) {
  const trees = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('ghTrees'));
  if (!trees) return null;
  const whole = trees.geometry;
  const flat = whole.index ? whole.toNonIndexed() : whole;
  const pos = flat.attributes.position;
  const rest = /** @type {number[]} */ ([]);
  const parts = new Map(); // tree row -> { trunk: vertex numbers, crown: vertex numbers }
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    let spot = TREE_SPOTS[0];
    for (const t of TREE_SPOTS) if (Math.hypot(cx - t[0], cz - t[1]) < Math.hypot(cx - spot[0], cz - spot[1])) spot = t;
    if (Math.hypot(spot[0] - root.x, spot[1] - root.z) > NEAR_ROOT) { rest.push(i, i + 1, i + 2); continue; }
    let p = parts.get(spot);
    if (!p) parts.set(spot, (p = { trunk: [], crown: [] }));
    const top = Math.max(pos.getY(i), pos.getY(i + 1), pos.getY(i + 2));
    const trunk = top <= spot[2] * 0.45 + 0.01 && Math.hypot(cx - spot[0], cz - spot[1]) < 0.45;
    (trunk ? p.trunk : p.crown).push(i, i + 1, i + 2);
  }
  const groups = /** @type {THREE.Group[]} */ ([]);
  for (const [[x, z, h], p] of parts) {
    const shapes = {
      trunk: [{ t: 'cyl', r: 0.45, y0: 0, y1: h * 0.45 + 0.02 }],
      crown: [{ t: 'ell', y: h * 0.66, r: h >= 9 ? 2.7 : h * 0.34, ry: h * 0.26 }],
    };
    for (const part of /** @type {const} */ (['trunk', 'crown'])) {
      const src = /** @type {THREE.Material} */ (trees.material);
      const material = src.clone();
      material.onBeforeCompile = src.onBeforeCompile;
      material.customProgramCacheKey = src.customProgramCacheKey;
      const mesh = new THREE.Mesh(pick(flat, p[part], x, z), material);
      mesh.name = `ladderTree-${part}`;
      mesh.castShadow = trees.castShadow;
      mesh.receiveShadow = trees.receiveShadow;
      const group = new THREE.Group();
      group.name = `ladderTreeGroup-${part}`;
      group.position.x = x;
      group.position.z = z;
      group.userData.occluder = shapes[part];
      group.add(mesh);
      scene.add(group);
      groups.push(group);
    }
  }
  const others = pick(flat, rest, 0, 0);
  trees.geometry = others;
  scene.updateMatrixWorld(true);
  const fade = createTreeFade(groups.flatMap((g) => findOccluders(g)));
  return {
    groups,
    fade,
    restore() {
      fade.dispose();
      for (const g of groups) {
        scene.remove(g);
        const mesh = /** @type {THREE.Mesh} */ (g.children[0]);
        mesh.geometry.dispose();
        /** @type {THREE.Material} */ (mesh.material).dispose();
      }
      trees.geometry = whole;
      others.dispose();
      if (flat !== whole) flat.dispose();
    },
  };
}
