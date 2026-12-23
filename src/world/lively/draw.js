// LIVELY WORLDS: THE KIT. Draws a plan's small things (plans/<id>.js): its clusters, its stacks, its boxes, its dressed walls and roofs, all merged into ONE
// mesh for the whole world (one material, vertex colours), and gives each tippable its own little group (a tippable must fall alone).
// Nothing here is random and nothing is timed: hash01 of a spot picks a wall's next little thing, so the same wall is dressed the same every walk.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createKit, hollowMaterials, paint, place } from '../hollowkit.js';
import { hash01 } from '../hashmath.js';
import { pieceParts, TOP, SOLID_R } from './pieces.js';
import { familyOf, familyPiece } from './families.js';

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

/** @typedef {(kind: string, x: number, y: number, z: number, o: { s?: number, yaw?: number, c?: number }) => void} Put */
/** @typedef {(x: number, z: number) => number} GroundY */
/** @typedef {(geo: THREE.BufferGeometry) => void} Shader */
/** Rocks sit deeper in the ground than made things do. */
const SUNK = new Set(['boulder', 'mossrock', 'stone', 'snowrock', 'pebbles']);

/** A soft, flat shadow on the ground under a thing (rx by rz metres, turned by yaw): it seats the thing, so nothing looks dropped on the grass. It goes in the
 * things' own bucket (one mesh still), so it must not set that bucket's shadow casting: `kit` here is the plan's piece-putter. */
function putShade(/** @type {Shader} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ hex) {
  kit(paint(place(new THREE.CircleGeometry(1, 8), x, y + 0.014, z, { sx: rx, sy: rz, pitch: -Math.PI / 2, yaw }), hex));
}

/** A cluster, as its family has it: each piece turned its own way and sunk a little, a shadow under each solid one and one under the whole. */
function drawCluster(/** @type {import('./plan.js').Cluster} */ cl, /** @type {import('./families.js').Family} */ fam, /** @type {Put} */ put, /** @type {GroundY} */ gy, /** @type {Shader} */ kit) {
  const yaw0 = cl.yaw ?? 0, cy = Math.cos(yaw0), sy = Math.sin(yaw0);
  if (cl.y == null) putShade(kit, cl.x, gy(cl.x, cl.z), cl.z, 1.6 * 1.4, 1.1 * 1.4, yaw0, fam.shade);
  for (const [k0, dx, dz, o = {}] of cl.pieces) {
    const { kind, c } = familyPiece(fam, k0, o.c);
    const x = cl.x + dx * cy + dz * sy, z = cl.z - dx * sy + dz * cy, s = o.s ?? 1;
    const lifted = (o.y ?? 0) > 0.1, base = cl.y ?? gy(x, z);
    put(kind, x, base + (o.y ?? 0) - (lifted ? 0 : (SUNK.has(kind) ? 0.06 : 0.02) * s), z, { s, c, yaw: yaw0 + (o.yaw ?? 0) });
    if (!lifted && cl.y == null && SOLID_R[kind]) putShade(kit, x, base, z, SOLID_R[kind] * s * 1.15, SOLID_R[kind] * s * 1.15, 0, fam.shade);
  }
}

/** A climbable stack, built of its family's pieces (a part sized 0 is fitted so the top is where the perch is), with a shadow under it. */
function drawStack(/** @type {Stack} */ st, /** @type {import('./families.js').Family} */ fam, /** @type {Put} */ put, /** @type {GroundY} */ gy, /** @type {Shader} */ kit) {
  const g = gy(st.x, st.z);
  let y = g;
  for (const [kind, size] of stackParts(st, fam)) {
    put(kind, st.x, y, st.z, { s: size, yaw: st.yaw ?? 0, c: st.c ?? fam.tint[kind] });
    y += TOP[kind] * size;
  }
  putShade(kit, st.x, g, st.z, STACKS[st.kind].r * 2, STACKS[st.kind].r * 2, 0, fam.shade);
}

/** The parts of a stack as its family builds it, bottom to top, each [piece, size]; the perch height and collider stay the stack kind's (STACKS). */
export function stackParts(/** @type {Stack} */ st, /** @type {import('./families.js').Family} */ fam) {
  const top = STACKS[st.kind].top, own = fam.stacks[st.kind];
  if (!own) return STACKS[st.kind].parts.map(([k, size]) => /** @type {[string, number]} */ ([k, size]));
  /** @type {[string, number][]} */
  const out = [];
  let y = 0;
  for (const [kind, size] of own) {
    const sz = size || (top - y) / TOP[kind];
    out.push([kind, sz]);
    y += TOP[kind] * sz;
  }
  return out;
}

/** One mesh with every small thing of a plan; `ground` seats each on the walk's floor (a plan's `y` lifts it). */
export function drawPlan(/** @type {Plan} */ plan, /** @type {Ground} */ ground, /** @type {THREE.Material} */ mat = hollowMaterials().paint) {
  const kit = createKit(`lively:${plan.id}`);
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => ground.y(x, z);
  const put = (/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {{ s?: number, yaw?: number, c?: number }} */ o) => putPiece(kit, mat, kind, x, y, z, { ...o, noCast: plan.noCast });
  const shadeOf = (/** @type {THREE.BufferGeometry} */ geo) => kit.put('things', mat, geo, { noCast: !!plan.noCast });
  for (const cl of plan.clusters ?? []) drawCluster(cl, familyOf(plan, cl.family), put, gy, shadeOf);
  for (const st of plan.stacks ?? []) drawStack(st, familyOf(plan, st.family), put, gy, shadeOf);
  const fam = familyOf(plan);
  for (const bx of plan.boxes ?? []) put(familyPiece(fam, 'box').kind, bx.x, gy(bx.x, bx.z), bx.z, { yaw: bx.yaw ?? 0 });
  for (const w of plan.walls ?? []) dressWall(put, w, w.base ?? 0);
  for (const r of plan.roofs ?? []) dressRoof(put, r, r.base ?? 0);
  return kit.meshes((m) => { if (plan.noCast) m.userData.noCast = true; }); // the shadow pass and the budget read userData.noCast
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
