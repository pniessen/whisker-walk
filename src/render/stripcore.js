// The area's frozen core in a walk's strip tiles (striptiles.js): what is already in the scene, filed by
// slot, and the one-off shader warm-up at walk start.
import * as THREE from 'three';
import { withLocalUuids } from '../world/localuuids.js';
import { itemOwners, tileOf } from './tilesplit.js';
import { createRuns } from './runs.js';
import { proxiesOf } from './standins.js';
/** @import * as S from '../types/strips.js' */ /** @import { XZ, MeshNode } from '../types/render.js' */

const IDENTITY = new THREE.Matrix4();

export function triangleCount(/** @type {THREE.Object3D} */ obj) {
  let n = 0;
  obj.traverse((/** @type {MeshNode} */ o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry;
    n += (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3;
  });
  return n;
}

export function indexCore(/** @type {THREE.Scene} */ scene, /** @type {readonly S.Strip[]} */ strips) {
  // --- the core: what is already in the scene, by slot ------------------------------
  // core[stripId] = { trees: Map(slotKey -> [Group]), runs: Map(slotKey -> [runs]),
  // meshes: [{ mesh, runs }], proxies: Map(slotKey -> [part]), triangles:
  // Map(slotKey -> n) }. A tagged merged mesh keeps its vertices and is drawn in
  // runs, one per tile (render/runs.js): one draw however many tiles are near.
  /** @type {Map<string, S.CoreRecord>} */ const core = new Map();
  const coreTree = (/** @type {S.Strip} */ strip, /** @type {number} */ tile) => `${strip.id}|${tile}|trees`;
  const layerIdsOf = (/** @type {S.Strip} */ strip) => strip.layerIds ?? (strip.prebuilt ? ['fine', 'small', 'trees'] : ['small', 'trees']);
  const prebuilt = strips.filter((/** @type {S.Strip} */ s) => s.prebuilt);
  for (const strip of prebuilt) core.set(strip.id, { trees: new Map(), runs: new Map(), meshes: [], proxies: new Map(), triangles: new Map() });
  // a tagged thing goes to the first core stream that has its layer
  const streamFor = (/** @type {string} */ layerId) => prebuilt.find((/** @type {S.Strip} */ s) => layerIdsOf(s).includes(layerId));
  const push = /** @type {<K, V>(map: Map<K, V[]>, k: K, o: V) => void} */ ((map, k, o) => { let l = map.get(k); if (!l) map.set(k, (l = [])); l.push(o); });
  for (const o of /** @type {THREE.Mesh[]} */ (prebuilt.length ? scene.children.filter((/** @type {THREE.Object3D} */ c) => c.userData.stream === 'trees' || c.userData.stream === 'small') : [])) {
    if (o.userData.stream === 'trees') {
      const strip = streamFor('trees');
      if (!strip) continue;
      const rec = /** @type {S.CoreRecord} */ (core.get(strip.id));
      const k = coreTree(strip, tileOf(strip.tiles, o.position.x, o.position.z));
      o.userData.streamSlot = k;
      push(rec.trees, k, o);
      rec.triangles.set(k, (rec.triangles.get(k) ?? 0) + triangleCount(o));
      continue;
    }
    const layerId = o.userData.streamLayer ?? 'small';
    const strip = streamFor(layerId);
    if (!strip || !o.isMesh || Array.isArray(o.material) || o.geometry.groups.length > 1) continue; // drawn whole, as it was
    const rec = /** @type {S.CoreRecord} */ (core.get(strip.id));
    withLocalUuids(`${strip.areaId}|${strip.id}|runs|${o.name}`, () => {
      const items = /** @type {(XZ & { r?: number })[]} */ (o.userData.streamItems ?? []);
      const reach = o.userData.streamReach ?? 1.2;
      o.updateMatrixWorld(true);
      const identity = o.matrixWorld.equals(IDENTITY);
      const owners = itemOwners(o.geometry, identity ? null : o.matrixWorld, items, reach);
      const itemKey = items.map((/** @type {XZ} */ it) => `${strip.id}|${tileOf(strip.tiles, it.x, it.z)}|${layerId}`);
      // the far proxies first, from the index as it was built
      for (const [k, part] of proxiesOf(o, items, { reach, owners, keyOf: (/** @type {number} */ i) => itemKey[i] })) push(rec.proxies, k, part);
      const runs = createRuns(o, (/** @type {number} */ t) => (owners[t] >= 0 ? itemKey[owners[t]] : null));
      o.userData.streamRuns = true;
      rec.meshes.push({ mesh: o, runs });
      for (const k of runs.keys()) { push(rec.runs, k, runs); rec.triangles.set(k, (rec.triangles.get(k) ?? 0) + runs.triangles(k)); }
    });
  }
  return { core, coreTree, layerIdsOf };
}

/** @param {THREE.Scene} scene @param {{ core: Map<string, S.CoreRecord>, standIns: ReturnType<typeof import('./standins.js').createStandIns>, material: THREE.Material, compile: (() => void) | null }} opts */
export function warmCore(scene, { core, standIns, material, compile }) {
  // Walk start: the shared material would otherwise compile its shader on the
  // frame the first tile appears (a stutter on a phone), and so would a core
  // tree or run mesh never yet drawn. Everything streamed is shown for
  // `compile` (walk.js: renderer.compile), then hidden again; one hidden
  // triangle wears the strip material. The strip trees need no such thing:
  // their materials are the core trees' kinds.
  /** @type {THREE.Object3D[]} */ const coreTrees = [];
  for (const rec of core.values()) for (const list of rec.trees.values()) coreTrees.push(...list);
  /** @type {{ mesh: THREE.Mesh, runs: S.Runs }[]} */ const coreRuns = [];
  for (const rec of core.values()) for (const m of rec.meshes) coreRuns.push(m);
  for (const g of coreTrees) g.visible = false;
  for (const { runs } of coreRuns) runs.update();
  if (compile) {
    withLocalUuids('strip-tiles-warm', () => {
      const geo = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'color']) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(9), 3));
      const warm = new THREE.Mesh(geo, material);
      warm.frustumCulled = false;
      scene.add(warm);
      const was = coreRuns.map(({ mesh }) => mesh.visible);
      const standWas = standIns.mesh.visible;
      for (const g of coreTrees) g.visible = true;
      for (const { mesh } of coreRuns) mesh.visible = true;
      standIns.mesh.visible = true;
      try { compile(); } finally {
        for (const g of coreTrees) g.visible = false;
        coreRuns.forEach(({ mesh }, i) => { mesh.visible = was[i]; });
        standIns.mesh.visible = standWas;
        scene.remove(warm); geo.dispose();
      }
    });
  }
  return { coreTrees, coreRuns };
}
