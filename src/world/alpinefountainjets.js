// =============================================================================
// ALPINE VILLAGE, BEAUTY PASS (look round): THE FOUNTAIN'S WATER AS SHAPES. Glowing dots read as dust from the path, so the water is drawn as things a child can see:
// curved glass-clear ribbons of water arching from the cup's lip down into the basin, little teardrop streaks sliding along each arc, a plume that rises from the spout and falls back into the cup,
// and flat rings that widen on the basin's water where the arcs land. One draw in all (arcs, streaks and rings merged into one mesh, with 4-sided tubes); no light, no collider; LITE and a bare tier draw none, LOW half.
// Every position is a pure function of the clock t and the slot (no random draw, no clock read); reduced motion holds one fixed frame. Part of the lazy stage (via createFountainDrips).
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FOUNTAIN } from './alpinevillageplan.js';

export const CUP_R = 0.6, LAND_R = 0.92; // the cup's lip, and where the arcs land in the basin (inside the water's radius, outside the pillar)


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

const STREAKS_PER_ARC = 3, PLUME = 6;
const SEG_ARC = 8, SEG_PLUME = 6; // tube lengths in segments; every water tube is 4-sided

/** Moves a unit-shape's vertices into the mesh: `base` rotated by q, scaled (sx, sy, sz), moved to p, written at `at` (in floats). */
function stamp(/** @type {Float32Array} */ out, /** @type {number} */ at, /** @type {Float32Array} */ base, /** @type {THREE.Vector3} */ p, /** @type {THREE.Quaternion} */ q, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {THREE.Vector3} */ tmp) {
  for (let i = 0; i < base.length; i += 3) { tmp.set(base[i] * sx, base[i + 1] * sy, base[i + 2] * sz).applyQuaternion(q).add(p); out[at + i] = tmp.x; out[at + i + 1] = tmp.y; out[at + i + 2] = tmp.z; }
}

export function createFountainJets(/** @type {{ scene: THREE.Object3D, arcs: number, yLip: number, yWater: number, reducedMotion?: boolean, frozenT?: number }} */ { scene, arcs, yLip, yWater, reducedMotion = false, frozenT = 2.6 }) {
  const group = new THREE.Group(); group.name = 'alpine:fountainjets';
  Object.assign(group.userData, { noCast: true, noContactShadow: true, noMerge: true });
  if (arcs <= 0) return { group, update() {}, dispose() {} };
  const v = new THREE.Vector3(), w = new THREE.Vector3(), tip = yLip + 0.62, tmp = new THREE.Vector3();
  const tint = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) => { const c = new THREE.Color(hex), n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const flat = (/** @type {THREE.BufferGeometry} */ g) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); f.deleteAttribute('normal'); return f; };
  // the still part: the arcs and the plume, 4-sided tubes
  const tubes = [];
  for (let k = 0; k < arcs; k++) {
    const pts = []; for (let i = 0; i <= 6; i++) pts.push(arcPoint(k, arcs, i / 6, yLip, yWater, new THREE.Vector3()));
    tubes.push(tint(flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), SEG_ARC, 0.05, 4, false)), 0xd6f0fa));
  }
  for (let k = 0; k < PLUME; k++) {
    const pts = []; for (let i = 0; i <= 5; i++) pts.push(plumePoint(k, i / 5, tip, new THREE.Vector3()));
    tubes.push(tint(flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), SEG_PLUME, 0.034, 4, false)), 0xd6f0fa));
  }
  // the moving part, in the same mesh: streaks (little 8-sided diamonds) and landing rings (12-sided, flat); their vertices are rewritten each frame
  const streakBase = /** @type {Float32Array} */ (flat(new THREE.OctahedronGeometry(0.05, 0)).getAttribute('position').array);
  const ringBase = /** @type {Float32Array} */ (flat(new THREE.RingGeometry(0.82, 1, 12).rotateX(-Math.PI / 2)).getAttribute('position').array);
  const nStreak = arcs * STREAKS_PER_ARC + PLUME * 2;
  const movers = [];
  for (let i = 0; i < nStreak; i++) movers.push(tint(flat(new THREE.OctahedronGeometry(0.05, 0)), 0xffffff));
  for (let k = 0; k < arcs; k++) movers.push(tint(flat(new THREE.RingGeometry(0.82, 1, 12).rotateX(-Math.PI / 2)), 0xffffff));
  const still = mergeGeometries(tubes) ?? new THREE.BufferGeometry();
  const geo = mergeGeometries([still, ...movers]) ?? new THREE.BufferGeometry();
  const movedAt = still.getAttribute('position').count * 3;
  for (const t of tubes) t.dispose();
  for (const t of movers) t.dispose();
  still.dispose();
  const pos = /** @type {THREE.BufferAttribute} */ (geo.getAttribute('position')), arr = /** @type {Float32Array} */ (pos.array);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.74, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'alpine:fountainwater'; mesh.renderOrder = 2; mesh.frustumCulled = false;
  group.add(mesh);
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), qi = new THREE.Quaternion();
  const frame = (/** @type {number} */ t) => {
    let at = movedAt;
    const streak = (/** @type {number} */ sx, /** @type {number} */ sy) => { w.sub(v).normalize(); q.setFromUnitVectors(up, w); stamp(arr, at, streakBase, v, q, sx, sy, sx, tmp); at += streakBase.length; };
    for (let k = 0; k < arcs; k++) for (let j = 0; j < STREAKS_PER_ARC; j++) {
      const u = (t * 0.7 + j / STREAKS_PER_ARC + k * 0.137) % 1; // each slides down its arc, the next just behind it
      arcPoint(k, arcs, u, yLip, yWater, v); arcPoint(k, arcs, Math.min(1, u + 0.04), yLip, yWater, w); streak(1, 2.6);
    }
    for (let k = 0; k < PLUME; k++) for (let j = 0; j < 2; j++) {
      const u = (t * 0.9 + j * 0.5 + k * 0.17) % 1;
      plumePoint(k, u, tip, v); plumePoint(k, Math.min(1, u + 0.04), tip, w); streak(0.8, 2.2);
    }
    for (let k = 0; k < arcs; k++) {
      const ph = (t / 1.6 + k * 0.211) % 1, a = ((k + 0.5) / arcs) * Math.PI * 2; // the ring where arc k lands: it widens, then is gone
      v.set(FOUNTAIN.x + Math.cos(a) * LAND_R, yWater + 0.015, FOUNTAIN.z + Math.sin(a) * LAND_R);
      const s = ph < 0.85 ? 0.08 + 0.3 * ph : 0.0001; stamp(arr, at, ringBase, v, qi, s, s, s, tmp); at += ringBase.length;
    }
    pos.needsUpdate = true;
  };
  frame(reducedMotion ? frozenT : 0);
  scene.add(group);
  let T = 0;
  return {
    group, mesh,
    update(/** @type {number} */ dt) { if (reducedMotion) return; T += Math.min(dt, 0.1); frame(T); },
    dispose() { scene.remove(group); geo.dispose(); mat.dispose(); },
  };
}
