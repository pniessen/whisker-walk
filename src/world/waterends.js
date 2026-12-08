import * as THREE from 'three';
import { waterClearance, deckDistance } from './water.js';
import { litMaterial } from '../render/materials.js';

// =============================================================================
// WHERE SWIMMING STOPS, SEEN. A river or lake that runs on past an area's bounds is drawn on under the hills, but a cat with
// Sea Legs is held at the bounds (playermove.js's clamp), so in open water she stopped with nothing across her way (a
// playtester: "mysterious barriers"). Here every such stretch of an area's edge gets something natural across it, exactly
// on the stop line: a line of rocks with white water on a river or stream, a sluice gate on the Docks' canal, a buoy rope on
// a lake or the sea. The bounds do not move and nothing here is a collider: the clamp is the block, the prop is the reason.
//
// Pure data first (waterEndRuns, waterEndLines), then one small drawing (addWaterEnds: at most four meshes per area).
// =============================================================================

export const END_OFF = 0.25; // m: the line stands this far past the bounds, so its face meets the cat's stop
const STEP = 0.25;
const WET = 0.3;

/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Bounds */
/** @typedef {Parameters<typeof waterClearance>[0][number]} Water */
/** @typedef {{ edge: 'minX' | 'maxX' | 'minZ' | 'maxZ', axis: 'x' | 'z', lo: number, hi: number, ids: string[] }} EndRun */

/**
 * The stretches of the area's edge where open water meets it: along the edge from `lo` to `hi` (z for a minX or maxX
 * edge, x for a minZ or maxZ edge), with the ids of the waters there. Deck stretches are left out (a deck is dry).
 * @param {{ bounds: Bounds, waters?: readonly Water[] }} area
 * @returns {EndRun[]}
 */
export function waterEndRuns(area) {
  const b = area.bounds;
  const waters = area.waters ?? [];
  /** @type {EndRun[]} */
  const out = [];
  if (waters.length === 0) return out;
  const wet = (/** @type {number} */ x, /** @type {number} */ z) => waterClearance(waters, x, z) < -WET && deckDistance(waters, x, z) > WET;
  for (const [edge, fixed, axis] of /** @type {const} */ ([['minX', b.minX, 'x'], ['maxX', b.maxX, 'x'], ['minZ', b.minZ, 'z'], ['maxZ', b.maxZ, 'z']])) {
    const [lo, hi] = axis === 'x' ? [b.minZ, b.maxZ] : [b.minX, b.maxX];
    const inward = edge.startsWith('min') ? 0.7 : -0.7;
    /** @type {EndRun | null} */
    let run = null;
    for (let s = lo; s <= hi; s += STEP) {
      const x = axis === 'x' ? fixed : s, z = axis === 'x' ? s : fixed;
      const ix = axis === 'x' ? x + inward : x, iz = axis === 'z' ? z + inward : z;
      if (wet(x, z) && wet(ix, iz)) {
        run ??= { edge, axis, lo: s, hi: s, ids: [] };
        run.hi = s;
        for (const w of waters) if (waterClearance([w], x, z) < -WET && !run.ids.includes(w.id)) run.ids.push(w.id);
      } else if (run) { out.push(run); run = null; }
    }
    if (run) out.push(run);
  }
  return out;
}

/** @param {string[]} ids @returns {'rocks' | 'sluice' | 'buoys'} */
export function endStyle(ids) {
  if (ids.some((id) => id === 'canal')) return 'sluice';
  if (ids.some((id) => /river|stream|mire|spring/.test(id))) return 'rocks';
  return 'buoys';
}

/**
 * The line each run's blocker stands on: from (x1, z1) to (x2, z2), a little past the stop line, and its style.
 * @param {{ bounds: Bounds, waters?: readonly Water[] }} area
 */
export function waterEndLines(area) {
  const b = area.bounds;
  return waterEndRuns(area).map((r) => {
    const pad = 0.3; // the line runs a little past the water's last wet sample, onto the bank
    const lo = r.lo - pad, hi = r.hi + pad;
    const along = { minX: [b.minX - END_OFF, -1], maxX: [b.maxX + END_OFF, 1], minZ: [b.minZ - END_OFF, -1], maxZ: [b.maxZ + END_OFF, 1] }[r.edge];
    const f = along[0];
    return {
      ...r, style: endStyle(r.ids), side: along[1],
      x1: r.axis === 'x' ? f : lo, z1: r.axis === 'x' ? lo : f,
      x2: r.axis === 'x' ? f : hi, z2: r.axis === 'x' ? hi : f,
    };
  });
}

const ROCK = new THREE.IcosahedronGeometry(1, 0);
const BUOY = new THREE.IcosahedronGeometry(1, 0);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const hash = (/** @type {number} */ i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };

/**
 * Draws the blockers into one group named 'waterEnds'. Returns { group, lines }.
 * @param {THREE.Scene} scene
 * @param {{ bounds: Bounds, waters?: readonly Water[] }} area
 * @param {{ y: (x: number, z: number) => number, flat?: boolean } | null} [ground]
 */
export function addWaterEnds(scene, area, ground = null) {
  const lines = waterEndLines(area);
  const group = new THREE.Group();
  group.name = 'waterEnds';
  group.userData.noCast = true;
  if (lines.length === 0) return { group, lines };
  const yAt = (/** @type {number} */ x, /** @type {number} */ z) => (ground && !ground.flat ? ground.y(x, z) : 0);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  /** @type {{ rocks: number[][], buoys: number[][], boxes: number[][], foam: number[][] }} */
  const items = { rocks: [], buoys: [], boxes: [], foam: [] };
  let n = 0;
  for (const l of lines) {
    const len = Math.hypot(l.x2 - l.x1, l.z2 - l.z1);
    const ux = (l.x2 - l.x1) / len, uz = (l.z2 - l.z1) / len;
    const yaw = Math.atan2(ux, uz);
    const cx = (l.x1 + l.x2) / 2, cz = (l.z1 + l.z2) / 2;
    const nx = l.axis === 'x' ? -l.side : 0, nz = l.axis === 'z' ? -l.side : 0; // toward the water (inward)
    if (l.style === 'rocks') {
      const count = Math.ceil(len / 0.7);
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count * len;
        const j = hash(n++);
        const r = 0.34 + 0.18 * j;
        const x = l.x1 + ux * t + nx * (j - 0.5) * 0.12, z = l.z1 + uz * t + nz * (j - 0.5) * 0.12;
        items.rocks.push([x, yAt(x, z) + 0.04, z, r, 0.6 + 0.3 * hash(n), r, hash(n++) * 3]);
      }
      items.foam.push([cx + nx * 0.7, yAt(cx, cz) + 0.075, cz + nz * 0.7, len + 0.4, 1.5, yaw]);
    } else if (l.style === 'buoys') {
      const count = Math.max(2, Math.round(len / 2.5) + 1);
      for (let i = 0; i < count; i++) {
        const t = (i / (count - 1)) * len;
        const x = l.x1 + ux * t + nx * 0.05, z = l.z1 + uz * t + nz * 0.05;
        items.buoys.push([x, yAt(x, z) + 0.1, z, 0.2]);
      }
      items.boxes.push([cx + nx * 0.05, yAt(cx, cz) + 0.24, cz + nz * 0.05, 0.04, 0.04, len, yaw, 0]); // the rope
    } else {
      const count = Math.max(2, Math.round(len / 2) + 1);
      for (let i = 0; i < count; i++) {
        const t = (i / (count - 1)) * len;
        const x = l.x1 + ux * t, z = l.z1 + uz * t;
        items.boxes.push([x, yAt(x, z) + 0.5, z, 0.16, 1, 0.16, 0, 1]); // a post
      }
      for (const y of [0.45, 0.85]) items.boxes.push([cx, yAt(cx, cz) + y, cz, 0.1, 0.12, len, yaw, 1]); // two rails
    }
  }
  const add = (/** @type {THREE.Object3D} */ mesh, /** @type {string} */ name) => { mesh.name = name; mesh.userData.noCast = true; mesh.frustumCulled = false; group.add(mesh); };
  if (items.rocks.length) {
    const mesh = new THREE.InstancedMesh(ROCK, litMaterial(0x8a8a82), items.rocks.length);
    items.rocks.forEach(([x, y, z, sx, sy, sz, ry], i) => { p.set(x, y, z); q.setFromEuler(e.set(0, ry, 0)); mesh.setMatrixAt(i, m.compose(p, q, s.set(sx, sy, sz))); });
    add(mesh, 'waterEnds:rocks');
  }
  if (items.foam.length) {
    for (const [x, y, z, w, d, yaw] of items.foam) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(d, w).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }));
      strip.position.set(x, y, z);
      strip.rotation.y = yaw;
      add(/** @type {THREE.Object3D} */ (strip), 'waterEnds:foam');
    }
  }
  if (items.buoys.length) {
    const mesh = new THREE.InstancedMesh(BUOY, litMaterial(0xe8602c, { emissive: 0x401408 }), items.buoys.length);
    items.buoys.forEach(([x, y, z, r], i) => mesh.setMatrixAt(i, m.compose(p.set(x, y, z), q.identity(), s.set(r, r, r))));
    add(mesh, 'waterEnds:buoys');
  }
  if (items.boxes.length) {
    const mesh = new THREE.InstancedMesh(BOX, litMaterial(0x6b4a2c), items.boxes.length);
    items.boxes.forEach(([x, y, z, sx, sy, sz, yaw, wood], i) => { mesh.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), s.set(sx, sy, sz))); void wood; });
    add(mesh, 'waterEnds:boxes');
  }
  scene.add(group);
  return { group, lines };
}
