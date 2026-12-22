// =============================================================================
// ALPINE VILLAGE, BEAUTY PASS (look round): THE FOUNTAIN'S WATER AS SHAPES. Glowing dots read as dust from the path, so the water is drawn as things a child can see:
// curved glass-clear ribbons of water arching from the cup's lip down into the basin, little teardrop streaks sliding along each arc, a plume that rises from the spout and falls back into the cup,
// and flat rings that widen on the basin's water where the arcs land. Three draws in all (arcs, streaks, rings); no light, no collider; LITE and a bare tier draw none, LOW half.
// Every position is a pure function of the clock t and the slot (no random draw, no clock read); reduced motion holds one fixed frame. Part of the lazy stage (via createFountainDrips).
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FOUNTAIN } from './alpinevillageplan.js';

export const CUP_R = 0.6, LAND_R = 0.92; // the cup's lip, and where the arcs land in the basin (inside the water's radius, outside the pillar)
const STREAKS_PER_ARC = 3, PLUME = 6;

/** A point on arc k of n at u in 0..1 (0 the lip, 1 the water): swings outward, then drops. Pure. */
export function arcPoint(/** @type {number} */ k, /** @type {number} */ n, /** @type {number} */ u, /** @type {number} */ yLip, /** @type {number} */ yWater, /** @type {THREE.Vector3} */ out) {
  const a = ((k + 0.5) / n) * Math.PI * 2, r = CUP_R + (LAND_R - CUP_R) * Math.sin(u * Math.PI * 0.5);
  return out.set(FOUNTAIN.x + Math.cos(a) * r, yLip - (yLip - yWater) * u * u + Math.sin(u * Math.PI) * 0.1, FOUNTAIN.z + Math.sin(a) * r);
}
/** A point on plume jet k of PLUME at u in 0..1: up from the spout tip, over, and down into the cup. Pure. */
export function plumePoint(/** @type {number} */ k, /** @type {number} */ u, /** @type {number} */ yTip, /** @type {THREE.Vector3} */ out) {
  const a = (k / PLUME) * Math.PI * 2 + 0.4, r = 0.42 * u;
  return out.set(FOUNTAIN.x + Math.cos(a) * r, yTip + 0.62 * 4 * u * (1 - u) - 0.0, FOUNTAIN.z + Math.sin(a) * r);
}

export function createFountainJets(/** @type {{ scene: THREE.Object3D, arcs: number, yLip: number, yWater: number, reducedMotion?: boolean, frozenT?: number }} */ { scene, arcs, yLip, yWater, reducedMotion = false, frozenT = 2.6 }) {
  const group = new THREE.Group(); group.name = 'alpine:fountainjets';
  Object.assign(group.userData, { noCast: true, noContactShadow: true, noMerge: true });
  if (arcs <= 0) return { group, update() {}, dispose() {} };
  const v = new THREE.Vector3(), w = new THREE.Vector3(), tip = yLip + 0.62;
  const water = new THREE.MeshBasicMaterial({ color: 0xd6f0fa, transparent: true, opacity: 0.68, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const tubes = [];
  for (let k = 0; k < arcs; k++) {
    const pts = []; for (let i = 0; i <= 10; i++) pts.push(arcPoint(k, arcs, i / 10, yLip, yWater, new THREE.Vector3()));
    tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.05, 5, false));
  }
  for (let k = 0; k < PLUME; k++) {
    const pts = []; for (let i = 0; i <= 8; i++) pts.push(plumePoint(k, i / 8, tip, new THREE.Vector3()));
    tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.034, 5, false));
  }
  const arcGeo = mergeGeometries(tubes) ?? new THREE.BufferGeometry();
  for (const t of tubes) t.dispose();
  const arcMesh = new THREE.Mesh(arcGeo, water); arcMesh.name = 'alpine:fountainarcs'; arcMesh.renderOrder = 2;
  const dropGeo = new THREE.SphereGeometry(0.05, 6, 5);
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: true });
  const streaks = new THREE.InstancedMesh(dropGeo, streakMat, arcs * STREAKS_PER_ARC + PLUME * 2); streaks.name = 'alpine:fountainstreaks'; streaks.renderOrder = 3;
  const ringGeo = new THREE.RingGeometry(0.82, 1, 28); ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const rings = new THREE.InstancedMesh(ringGeo, ringMat, arcs); rings.name = 'alpine:fountainrings'; rings.renderOrder = 3;
  for (const o of [arcMesh, streaks, rings]) { o.frustumCulled = false; group.add(o); }
  const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const frame = (/** @type {number} */ t) => {
    let s = 0;
    for (let k = 0; k < arcs; k++) {
      for (let j = 0; j < STREAKS_PER_ARC; j++) {
        const u = (t * 0.7 + j / STREAKS_PER_ARC + k * 0.137) % 1; // each slides down its arc, the next just behind it
        arcPoint(k, arcs, u, yLip, yWater, v); arcPoint(k, arcs, Math.min(1, u + 0.04), yLip, yWater, w); w.sub(v).normalize();
        dummy.position.copy(v); dummy.quaternion.copy(q.setFromUnitVectors(up, w)); dummy.scale.set(1, 2.6, 1); dummy.updateMatrix(); streaks.setMatrixAt(s++, dummy.matrix);
      }
      const ph = (t / 1.6 + k * 0.211) % 1; // the ring where arc k lands: it widens, then is gone
      const a = ((k + 0.5) / arcs) * Math.PI * 2;
      dummy.position.set(FOUNTAIN.x + Math.cos(a) * LAND_R, yWater + 0.015, FOUNTAIN.z + Math.sin(a) * LAND_R);
      dummy.quaternion.identity(); dummy.scale.setScalar(ph < 0.85 ? 0.08 + 0.3 * ph : 0.0001); dummy.updateMatrix(); rings.setMatrixAt(k, dummy.matrix);
    }
    for (let k = 0; k < PLUME; k++) for (let j = 0; j < 2; j++) {
      const u = (t * 0.9 + j * 0.5 + k * 0.17) % 1;
      plumePoint(k, u, tip, v); plumePoint(k, Math.min(1, u + 0.04), tip, w); w.sub(v).normalize();
      dummy.position.copy(v); dummy.quaternion.copy(q.setFromUnitVectors(up, w)); dummy.scale.set(0.8, 2.2, 0.8); dummy.updateMatrix(); streaks.setMatrixAt(s++, dummy.matrix);
    }
    streaks.instanceMatrix.needsUpdate = true; rings.instanceMatrix.needsUpdate = true;
  };
  frame(reducedMotion ? frozenT : 0);
  scene.add(group);
  let T = 0;
  return {
    group,
    update(/** @type {number} */ dt) { if (reducedMotion) return; T += Math.min(dt, 0.1); frame(T); },
    dispose() { scene.remove(group); arcGeo.dispose(); dropGeo.dispose(); ringGeo.dispose(); water.dispose(); streakMat.dispose(); ringMat.dispose(); streaks.dispose(); rings.dispose(); },
  };
}
