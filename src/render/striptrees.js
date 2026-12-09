// A strip's own trees (striptiles.js): built into the scene with the six things a core tree has, and freed.
import { withLocalUuids } from '../world/localuuids.js';
import { tileSeed } from '../world/strips.js';
import { mergeStaticProps } from './mergeprops.js';
import { assignShadowCastersFor, trimShadowCasters } from './rig.js';
import { findOccluders } from '../fightcam.js';
import { triangleCount } from './stripcore.js';
/** @import * as THREE from 'three' */ /** @import * as S from '../types/strips.js' */ /** @import { MeshNode } from '../types/render.js' */

/**
 * @param {Required<Pick<S.StripTilesOptions, 'wind' | 'treeFade' | 'decals' | 'occluders' | 'tier'>> & {
 *   scene: THREE.Scene, stats: { geometries: number, materials: number, meshes: number, triangles: number, casters: number, trees: number },
 *   mergeRoot: { children: THREE.Object3D[], updateMatrixWorld(): void }, stopRising: (obj: THREE.Object3D) => void }} deps
 */
export function createStripTrees({ scene, wind, treeFade, decals, occluders, tier, stats, mergeRoot, stopRising }) {
  function addTree(/** @type {S.GrownStrip} */ strip, /** @type {S.Tile} */ tile, /** @type {S.StripTree} */ tree, /** @type {number} */ n) {
    return withLocalUuids(tileSeed(strip.areaId, strip.id, tile.index, `tree-${n}`), () => {
      const g = strip.buildTree(tree, { wind });
      g.userData.strip = strip.id;
      g.userData.stripTile = tile.index;
      g.userData.streamSlot = `${strip.id}|${tile.index}|trees`;
      // one mesh per material, exactly as walk.js merges the core's props
      g.updateMatrixWorld(true);
      mergeRoot.children[0] = g;
      mergeStaticProps(mergeRoot);
      mergeRoot.children.length = 0;
      // hidden until the last tree of its tile is ready (the stand-ins stand
      // in till then)
      g.visible = false;
      scene.add(g);
      g.updateMatrixWorld(true);
      const cast = assignShadowCastersFor(g);
      const minPart = tier()?.shadowMinPart ?? 0;
      if (minPart > 0) { mergeRoot.children[0] = g; trimShadowCasters(mergeRoot, minPart); mergeRoot.children.length = 0; }
      const occ = findOccluders(g);
      for (const o of occ) { treeFade()?.add(o); occluders?.push(o); }
      decals?.addStatic(g);
      let geos = 0, mats = 0, meshes = 0, casters = 0;
      g.traverse((/** @type {MeshNode} */ o) => {
        if (!o.isMesh) return;
        meshes++; geos++; mats += Array.isArray(o.material) ? o.material.length : 1;
        if (o.castShadow) casters++;
      });
      const record = { g, occ, geos, mats, meshes, casters, triangles: triangleCount(g) };
      stats.geometries += geos; stats.materials += mats; stats.meshes += meshes;
      stats.casters += casters; stats.triangles += record.triangles; stats.trees++;
      return record;
    });
  }

  function removeTree(/** @type {S.TreeRecord} */ rec) {
    const { g, occ } = rec;
    stopRising(g);
    wind?.remove?.(g);
    for (const o of occ) {
      treeFade()?.remove(o.obj);
      const i = occluders ? occluders.indexOf(o) : -1;
      if (i >= 0) /** @type {S.Occluder[]} */ (occluders).splice(i, 1);
    }
    g.rotation.set(0, 0, 0);
    g.updateMatrixWorld(true);
    decals?.removeStatic(g);
    scene.remove(g);
    g.traverse((/** @type {MeshNode} */ o) => {
      if (!o.isMesh) return;
      o.geometry?.dispose();
      for (const m of /** @type {THREE.Material[]} */ ([]).concat(/** @type {THREE.Material | THREE.Material[]} */ (o.material))) m?.dispose?.();
    });
    stats.geometries -= rec.geos; stats.materials -= rec.mats; stats.meshes -= rec.meshes;
    stats.casters -= rec.casters; stats.triangles -= rec.triangles; stats.trees--;
  }

  return { addTree, removeTree };
}
