// What a walk's strip tiles draw now (striptiles.js spreads these into what it returns): for budgets and the harness.
/** @import * as THREE from 'three' */ /** @import * as S from '../types/strips.js' */ /** @import { MeshNode } from '../types/render.js' */

/** @param {{ core: Map<string, S.CoreRecord>, coreTrees: import('three').Object3D[], coreRuns: { mesh: import('three').Mesh, runs: S.Runs }[],
 *   live: Map<string, S.LiveSlot>, standIns: ReturnType<typeof import('./standins.js').createStandIns> }} deps */
export function stripCounts({ core, coreTrees, coreRuns, live, standIns }) {
  return {
    // What the streams draw now: meshes, casters and triangles, the stand-ins
    // included (a count for the budget test and the harness; it walks the
    // scene, so not for every frame).
    counts() {
      const c = { meshes: 0, casters: 0, triangles: 0, standIns: standIns.drawnTriangles };
      const add = (/** @type {THREE.Object3D} */ o) => o.traverse((/** @type {MeshNode} */ m) => {
        if (!m.isMesh || !m.visible) return;
        c.meshes++;
        if (m.castShadow) c.casters++;
        c.triangles += (/** @type {THREE.BufferGeometry} */ (m.geometry).index ? /** @type {THREE.BufferAttribute} */ (/** @type {THREE.BufferGeometry} */ (m.geometry).index).count : /** @type {THREE.BufferGeometry} */ (m.geometry).attributes.position.count) / 3;
      });
      for (const g of coreTrees) if (g.visible) add(g);
      for (const { mesh, runs } of coreRuns) if (mesh.visible) { c.meshes++; c.triangles += runs.drawnTriangles; }
      for (const v of live.values()) {
        if (v.mesh) add(v.mesh);
        for (const t of v.trees ?? []) if (t.g.visible) add(t.g);
      }
      if (standIns.mesh.visible) { c.meshes++; c.triangles += standIns.drawnTriangles; }
      return c;
    },
    // Every streamed thing by slot, for a budget (test/helpers/growbudget.js).
    inventory() {
      /** @type {Map<string, { objects: THREE.Object3D[], runs: { mesh: THREE.Mesh, triangles: number }[] }>} */ const slots = new Map();
      const slot = (/** @type {string} */ k) => { let s = slots.get(k); if (!s) slots.set(k, (s = { objects: [], runs: [] })); return s; };
      for (const rec of core.values()) {
        for (const [k, list] of rec.trees) slot(k).objects.push(...list);
        for (const { mesh, runs } of rec.meshes) for (const k of runs.keys()) slot(/** @type {string} */ (k)).runs.push({ mesh, triangles: runs.triangles(k) });
      }
      for (const [k, v] of live) {
        if (v.mesh) slot(k).objects.push(v.mesh);
        for (const t of v.trees ?? []) slot(k).objects.push(t.g);
      }
      return { slots, runMeshes: coreRuns.map(({ mesh, runs }) => ({ mesh, always: runs.alwaysTriangles })), standIns };
    },
  };
}
