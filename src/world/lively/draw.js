// LIVELY WORLDS: THE KIT. Draws a plan's small things (plans/<id>.js): its clusters, its stacks, its boxes, its dressed walls and roofs, all merged into ONE
// mesh for the whole world (one material, vertex colours), and gives each tippable its own little group (a tippable must fall alone).
// A plan with `lean` (the busy night streets) draws its clusters, stacks, boxes, walls and roofs as one InstancedMesh of single boxes, 12 triangles a piece, to stay inside a small triangle ceiling.
// Nothing here is random and nothing is timed: hash01 of a spot picks a wall's next little thing, so the same wall is dressed the same every walk.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createKit, hollowMaterials, paint } from '../hollowkit.js';
import { hash01 } from '../hashmath.js';
import { pieceParts, TOP } from './pieces.js';

/** @typedef {import('./plan.js').Plan} Plan */
/** @typedef {import('./plan.js').Stack} Stack */
/** @typedef {{ y: (x: number, z: number) => number }} Ground */

/** What a stack is made of, bottom to top: [piece, size, dx, dz] each, and its top (the perch's y). */
/** @type {Readonly<Record<string, { top: number, r: number, parts: [string, number, number, number][] }>>} */
export const STACKS = Object.freeze({
  low: { top: 0.72, r: 0.5, parts: [['crate', 1, 0, 0]] },
  high: { top: 1.9, r: 0.5, parts: [['crate', 1, 0, 0], ['crate', 1, 0, 0], ['crate', 0.64, 0, 0]] },
  barrel: { top: 0.8, r: 0.4, parts: [['barrel', 1, 0, 0]] },
  bales: { top: 1.2, r: 0.62, parts: [['bale', 1, 0, 0], ['bale', 1, 0, 0]] },
  logs: { top: 0.68, r: 0.55, parts: [['logs', 1, 0, 0]] },
});

/** The perch on top of a stack, and its collider. */
export const stackTop = (/** @type {Stack} */ s) => STACKS[s.kind];

/** A plan with `lean` draws its clusters, boxes, walls and roofs as ONE InstancedMesh of a single box (12 triangles for all of them): each piece is its body's bounding box, in its colour. */
function leanBox(/** @type {import('./pieces.js').Part[]} */ parts) {
  const [g, hex] = parts[0];
  g.computeBoundingBox();
  const b = /** @type {THREE.Box3} */ (g.boundingBox);
  g.dispose();
  return { c: b.getCenter(new THREE.Vector3()), d: b.getSize(new THREE.Vector3()), hex };
}

/** The lean boxes as one InstancedMesh (its geometry counts once). */
function leanMesh(/** @type {{ c: THREE.Vector3, d: THREE.Vector3, hex: number }[]} */ list, /** @type {THREE.Material} */ mat, /** @type {string} */ id) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
  const m = new THREE.InstancedMesh(geo, mat, list.length), at = new THREE.Matrix4(), col = new THREE.Color();
  list.forEach((l, i) => { m.setMatrixAt(i, at.makeScale(l.d.x, l.d.y, l.d.z).setPosition(l.c)); m.setColorAt(i, col.setHex(l.hex)); });
  m.name = `lively:${id}:lean`;
  m.frustumCulled = false;
  return m;
}

/** Puts one piece's parts into the kit, at ground + y. */
function putPiece(/** @type {ReturnType<typeof createKit>} */ kit, /** @type {THREE.Material} */ mat, /** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {{ s?: number, yaw?: number, c?: number, noCast?: boolean }} */ o) {
  for (const [g, hex] of pieceParts(kind, x, y, z, o)) kit.put('things', mat, paint(g, hex, hash01(x, z, 3) - 0.5), { noCast: !!o.noCast });
}

/** Dresses a wall's face from (x0, z0) to (x1, z1): its little things every `every` metres between heights y0 and y1, facing (nx, nz). */
export function dressWall(/** @type {(kind: string, x: number, y: number, z: number, o: { yaw?: number, c?: number }) => void} */ put, /** @type {import('./plan.js').Wall} */ w, /** @type {number} */ base) {
  const len = Math.hypot(w.x1 - w.x0, w.z1 - w.z0);
  const yaw = Math.atan2(w.nx, w.nz);
  const kinds = w.kinds ?? ['bolt', 'plate', 'crack', 'patch', 'hook', 'vent', 'pipe', 'bracket'];
  const every = w.every ?? 1.6;
  for (let d = every / 2; d < len; d += every) {
    const t = d / len;
    const x = w.x0 + (w.x1 - w.x0) * t, z = w.z0 + (w.z1 - w.z0) * t;
    const k = kinds[Math.floor(hash01(x, z, 11) * kinds.length)];
    const y = k === 'pipe' ? 0 : w.y0 + (w.y1 - w.y0) * hash01(x, z, 12);
    put(k, x + w.nx * 0.01, base + y, z + w.nz * 0.01, { yaw, c: w.c });
  }
}

/** Dresses a roof's edge from (x0, z0) to (x1, z1) at height y: a row of tiles on the lip, a gutter under it, a vent now and then. */
export function dressRoof(/** @type {(kind: string, x: number, y: number, z: number, o: { yaw?: number, c?: number }) => void} */ put, /** @type {import('./plan.js').Roof} */ r, /** @type {number} */ base) {
  const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0);
  const yaw = Math.atan2(r.nx, r.nz);
  for (let d = 0.15; d < len; d += 0.32) {
    const t = d / len;
    put('tile', r.x0 + (r.x1 - r.x0) * t, base + r.y, r.z0 + (r.z1 - r.z0) * t, { yaw, c: r.c });
  }
  for (let d = 1; d < len; d += 2) {
    const t = d / len;
    put('gutter', r.x0 + (r.x1 - r.x0) * t + r.nx * 0.3, base + r.y - 0.1, r.z0 + (r.z1 - r.z0) * t + r.nz * 0.3, { yaw });
  }
}

/** One mesh with every small thing of a plan; `ground` seats each on the walk's floor (a plan's `y` lifts it). */
export function drawPlan(/** @type {Plan} */ plan, /** @type {Ground} */ ground, /** @type {THREE.Material} */ mat = hollowMaterials().paint) {
  const kit = createKit(`lively:${plan.id}`);
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => ground.y(x, z);
  const put = (/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {{ s?: number, yaw?: number, c?: number }} */ o) => putPiece(kit, mat, kind, x, y, z, { ...o, noCast: plan.noCast });
  /** @type {{ c: THREE.Vector3, d: THREE.Vector3, hex: number }[]} */
  const lean = [];
  const putSmall = plan.lean ? (/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {{ s?: number, yaw?: number, c?: number }} */ o) => { lean.push(leanBox(pieceParts(kind, x, y, z, o))); } : put;
  for (const cl of plan.clusters ?? []) {
    const cy = Math.cos(cl.yaw ?? 0), sy = Math.sin(cl.yaw ?? 0);
    for (const [kind, dx, dz, o = {}] of cl.pieces) {
      const x = cl.x + dx * cy + dz * sy, z = cl.z - dx * sy + dz * cy;
      putSmall(kind, x, (cl.y ?? gy(x, z)) + (o.y ?? 0), z, { s: o.s, c: o.c, yaw: (cl.yaw ?? 0) + (o.yaw ?? 0) });
    }
  }
  for (const s of plan.stacks ?? []) {
    let y = gy(s.x, s.z);
    for (const [kind, size] of stackTop(s).parts) {
      putSmall(kind, s.x, y, s.z, { s: /** @type {number} */ (size), yaw: s.yaw ?? 0, c: s.c });
      y += TOP[/** @type {string} */ (kind)] * /** @type {number} */ (size);
    }
  }
  for (const bx of plan.boxes ?? []) putSmall('box', bx.x, gy(bx.x, bx.z), bx.z, { yaw: bx.yaw ?? 0 });
  for (const w of plan.walls ?? []) dressWall(putSmall, w, w.base ?? 0);
  for (const r of plan.roofs ?? []) dressRoof(putSmall, r, r.base ?? 0);
  const meshes = kit.meshes((m) => { if (plan.noCast) m.userData.noCast = true; }); // the shadow pass and the budget read userData.noCast
  if (lean.length) {
    const lm = leanMesh(lean, mat, plan.id);
    if (plan.noCast) lm.userData.noCast = true;
    meshes.push(lm);
  }
  return meshes;
}

/** A tippable's own group: its piece, merged, standing at the group's origin (createTippables seats and turns it). */
export function tipBuild(/** @type {string} */ kind, /** @type {number | undefined} */ c, /** @type {THREE.Material} */ mat) {
  return () => {
    const g = new THREE.Group();
    const geos = pieceParts(kind, 0, 0, 0, { c }).map(([geo, hex]) => paint(geo, hex));
    const mesh = new THREE.Mesh(geos.length === 1 ? geos[0] : mergeGeometries(geos), mat);
    if (geos.length > 1) for (const geo of geos) geo.dispose();
    mesh.castShadow = true;
    mesh.name = `lively:tip:${kind}`;
    g.add(mesh);
    return g;
  };
}
