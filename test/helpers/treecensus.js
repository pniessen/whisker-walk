// Counts what the shared trees cost in a built world: how many tree groups, how many triangles they hold, how many meshes they draw,
// and the world's own totals (what test/budget.test.js counts). Used by test/trees-census.test.js and by the numbers in the PR.
import * as THREE from 'three';

/** @param {THREE.Object3D} root */
function trisOf(root) {
  let tris = 0, meshes = 0;
  root.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (!m.isMesh) return;
    meshes++;
    const g = m.geometry;
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  return { tris, meshes };
}

/** Every shared tree in a scene: a group carrying a canopy, a pine's map crown, a stand's list, or an occluder. @param {THREE.Object3D} scene */
export function treeCensus(scene) {
  /** @type {Record<string, { n: number, tris: number, meshes: number }>} */
  const kinds = {};
  let all = 0, allMeshes = 0;
  scene.traverse((o) => {
    const u = o.userData;
    if (!(o.type === 'Group' && (u.canopyKind || u.mapCrown || u.occluderStand || u.occluder))) return;
    const k = u.canopyKind ?? (u.occluderStand ? 'stand' : u.mapCrown ? 'pine' : u.occluder && u.canopy ? 'willow' : null);
    if (!k) return;
    const { tris, meshes } = trisOf(o);
    const n = u.occluderStand ? u.occluderStand.trees.length : 1;
    const e = (kinds[k] ??= { n: 0, tris: 0, meshes: 0 });
    e.n += n; e.tris += tris; e.meshes += meshes;
    all += tris; allMeshes += meshes;
  });
  const world = trisOf(scene);
  return { kinds, treeTris: Math.round(all), treeMeshes: allMeshes, treeCount: Object.values(kinds).reduce((a, k) => a + k.n, 0), worldTris: Math.round(world.tris), worldMeshes: world.meshes };
}
