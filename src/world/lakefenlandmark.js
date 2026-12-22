// LAKE AND FEN AT DUSK: THE LANDMARK AND THE WALLS (a beauty pass). The camp's tents, the jetty with its moored canoe, the log seats and the lantern posts were plain shapes. Two parts:
//   * the rebuilt shapes (lakefencamp.js, lakefenkit.js): canvas tents with a dirty hem, a ridge beam and a dark recessed door; Marn's blanket as cloth that hangs; log seats with a cut end; jetty boards of
//     uneven width and tone. Same on every setting.
//   * the detail laid on them (here): ONE merged vertex-coloured mesh (one draw, no alpha, no collider, no light, never casting): tent panel seams, door piping, guy lines on pegs and a bedroll in the door;
//     the jetty's rim boards, tall edge posts with caps and a sagging rope between them, the canoe's mooring line and its upturned ends; branch stubs and dark bark fissures on the log seats; a pointed cap on
//     every lantern post; clothes pegs on Marn's line.
// Nature: a lakeside camp. Canvas darkens where it stands damp in grass, rope is hemp-coloured, a log seat is fissured bark with the stubs of limbs the camper cut off. Nothing here moves (reduced motion shows the
// same frame). No random draw, no clock. LOW draws about half of the pieces, LITE (bare, rung 7+) none. Part of the lazy stage (lakefenstageb.js chains addLandmark onto the life slot).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './lakefenplan.js';
import * as K from './lakefenkit.js';
import { groundLevel } from './lakefenground.js';
import { TENT, triBuilder, line, BLANKET } from './lakefencamp.js';

export const LANDMARK_TRI_CAP = 1500;
const ROPE = 0xcfbf9c, WOODD = 0x4a3226, RIM = 0x4e3f34, PEG = 0xb48a54;
const LOG_R = 0.27;

/** @typedef {{ kind: string, x: number, z: number, i: number }} Item */

/** Every piece's anchor, as plain data. The same every time. LOW keeps whole items until about half the triangles are drawn; LITE none. */
export function landmarkPlan(level = 'high') {
  /** @type {Item[]} */ const items = [];
  if (level === 'lite') return { items };
  const J = P.JETTY;
  P.TENTS.forEach((t, i) => items.push({ kind: 'tent', x: t.x, z: t.z, i }));
  for (const side of [0, 1]) items.push({ kind: 'jetty-side', x: side ? J.maxX : J.minX, z: (J.minZ + J.maxZ) / 2, i: side });
  items.push({ kind: 'mooring', x: P.CANOE.x, z: P.CANOE.z, i: 0 });
  P.LOGS.forEach((l, i) => items.push({ kind: 'log', x: l.x, z: l.z, i }));
  items.push({ kind: 'posts', x: P.CAMP_LANTERNS[0].x, z: P.CAMP_LANTERNS[0].z, i: 0 });
  items.push({ kind: 'pegs', x: P.BLANKET_LINE.x, z: P.BLANKET_LINE.z, i: 0 });
  if (level === 'high') return { items };
  const total = items.reduce((n, it) => n + itemTriangles(it), 0);
  /** @type {Item[]} */ const kept = [];
  let sum = 0;
  for (const it of items) { const n = itemTriangles(it); if (sum + n <= total / 2) { kept.push(it); sum += n; } }
  return { items: kept };
}

const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
/** @type {Map<string, number>} */ const counts = new Map();
function itemTriangles(/** @type {Item} */ it) {
  const key = `${it.kind}:${it.i}`;
  let n = counts.get(key);
  if (n === undefined) { const g = itemGeometry(it); n = tris(g); g.dispose(); counts.set(key, n); }
  return n;
}
/** Triangles a plan draws. */
export const planTriangles = (/** @type {ReturnType<typeof landmarkPlan>} */ p) => p.items.reduce((n, it) => n + itemTriangles(it), 0);

const at = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => [x, y, z];
const sag = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ r, /** @type {number} */ drop, /** @type {number} */ hex) => {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - drop, (a[2] + b[2]) / 2];
  return [line(a, m, r, hex), line(m, b, r, hex)];
};

/** One item's pieces, merged (non-indexed, vertex colours). */
export function itemGeometry(/** @type {Item} */ it) {
  /** @type {THREE.BufferGeometry[]} */ const g = [];
  if (it.kind === 'tent') {
    const t = P.TENTS[it.i], { W, L, H, DOOR, DOOR_H } = TENT, tb = triBuilder(), base = new THREE.Color(t.colour);
    const seam = base.clone().multiplyScalar(0.68), tape = new THREE.Color(0xe8dcc0).lerp(base, 0.12);
    for (const s of [-1, 1]) {
      for (const zs of [-0.72, 0, 0.72]) { // the panel seams: a darker taped strip from hem to ridge
        const o = 0.014, nx = 0.865 * s * o, ny = 0.5 * o, w = 0.03;
        tb.quad([s * W * 0.99 + nx, 0.02 + ny, zs - w], [s * W * 0.99 + nx, 0.02 + ny, zs + w], [nx, H * 0.99 + ny, zs + w], [nx, H * 0.99 + ny, zs - w], [seam, seam, seam, seam], [s, 1, 0]);
      }
      const d = 0.035; // the door's piping along both slanted edges
      tb.quad([s * (W + 0.0), 0, L + 0.012], [s * (W - d * 1.5), 0, L + 0.012], [0, H - d * 2.6, L + 0.012], [0, H, L + 0.012], [tape, tape, tape, tape], [0, 0, 1]);
      tb.quad([s * DOOR, 0, L + 0.014], [s * (DOOR - d), 0, L + 0.014], [0, DOOR_H - d * 1.7, L + 0.014], [0, DOOR_H, L + 0.014], [tape, tape, tape, tape], [0, 0, 1]);
    }
    const pole = at(0, H + 0.18, L + 0.06);
    const place = (/** @type {THREE.BufferGeometry} */ geo) => K.place(geo, t.x, 0, t.z, { yaw: t.yaw });
    g.push(place(tb.geo()));
    for (const s of [-1, 1]) {
      for (const dz of [1, -1]) { // guy lines to pegs, front and back
        const peg = at(s * 1.05, 0.02, dz * (L + 1.15)), top = dz > 0 ? pole : at(0, H + 0.18, -L - 0.06);
        for (const part of sag(top, peg, 0.012, 0.03, ROPE)) g.push(place(part));
        g.push(place(line(at(peg[0], 0.15, peg[2]), at(peg[0], 0, peg[2]), 0.022, 0x7a5a3c, 5)));
      }
    }
    g.push(place(K.paint(K.place(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 8), 0.34, 0.22, L - 0.5, { pitch: Math.PI / 2 }), 0x8a6a56))); // a rolled bedroll in the door
  } else if (it.kind === 'jetty-side') {
    const J = P.JETTY, x = it.i ? J.maxX : J.minX, inward = it.i ? -1 : 1;
    const len = J.maxZ - J.minZ - 0.2;
    g.push(K.paint(K.place(new THREE.BoxGeometry(0.12, 0.08, len), x + inward * 0.02, 0.075, (J.minZ + J.maxZ) / 2), RIM)); // the rim board
    /** @type {number[][]} */ const tops = [];
    for (let z = J.minZ + 0.2; z < J.maxZ - 1; z += 2.4) {
      g.push(K.paint(K.place(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 6, 1, true), x, 0.72, z), 0x5c4433)); // the post, taller than the old stump
      g.push(K.paint(K.place(new THREE.ConeGeometry(0.125, 0.1, 6), x, 1.0, z), 0x6f5a46)); // its weathered cap
      tops.push(at(x, 0.86, z));
    }
    for (let k = 0; k + 1 < tops.length; k++) g.push(...sag(tops[k], tops[k + 1], 0.014, 0.1, ROPE)); // the rope between
  } else if (it.kind === 'mooring') {
    const J = P.JETTY, C = P.CANOE, top = at(J.maxX, 0.62, J.minZ + 0.2), s = Math.sin(C.yaw), c = Math.cos(C.yaw);
    const cleat = at(C.x + s * -1.72, 0.4, C.z + c * -1.72);
    g.push(...sag(top, cleat, 0.016, 0.14, ROPE));
  } else if (it.kind === 'log') {
    const l = P.LOGS[it.i], dx = Math.cos(l.yaw), dz = -Math.sin(l.yaw), px = Math.sin(l.yaw), pz = Math.cos(l.yaw);
    for (const [t, side] of [[0.45, 1], [-0.3, -1]]) { // the stubs of cut branches
      const a = 0.9, nx = px * side * Math.cos(a), nz = pz * side * Math.cos(a), ny = Math.sin(a);
      const b = at(l.x + dx * t + nx * LOG_R * 0.92, LOG_R + ny * LOG_R * 0.92, l.z + dz * t + nz * LOG_R * 0.92);
      g.push(line(b, at(b[0] + nx * 0.14, b[1] + ny * 0.14, b[2] + nz * 0.14), 0.045, 0x5a4230, 6));
    }
    for (const [a, t0, t1] of [[0.5, -0.8, 0.7], [1.25, -0.5, 0.85], [2.3, -0.85, 0.3]]) { // dark fissures in the bark, running along the log
      const c = Math.cos(a) * 0.262, y = LOG_R + Math.sin(a) * 0.262, side = it.i % 2 ? -1 : 1;
      const at2 = (/** @type {number} */ t) => at(l.x + dx * t + px * c * side, y, l.z + dz * t + pz * c * side);
      g.push(line(at2(t0 + it.i * 0.07), at2(t1 - it.i * 0.05), 0.014, 0x2e2018, 4));
    }
  } else if (it.kind === 'posts') {
    for (const p of [...P.CAMP_LANTERNS, ...P.JETTY_LANTERNS, ...P.FEN_LANTERNS]) g.push(K.paint(K.place(new THREE.ConeGeometry(0.16, 0.22, 6), p.x, 2.05, p.z), WOODD)); // a pointed cap over each lantern
  } else if (it.kind === 'pegs') {
    const B = P.BLANKET_LINE, { cols, cw } = BLANKET;
    for (let k = 0; k < 6; k++) {
      const x = B.x - (cols * cw) / 2 + k * cw * (cols / 5) + (k === 5 ? -0.04 : k === 0 ? 0.04 : 0);
      g.push(K.paint(K.place(new THREE.BoxGeometry(0.03, 0.1, 0.06), x, 1.86, B.z + (0.045 + 0) * Math.sin(x * 5.4 + 0.7)), PEG));
    }
  }
  return mergeGeometries(g);
}

/** The mesh's data. */
export function landmarkGeometry(/** @type {ReturnType<typeof landmarkPlan>} */ plan) {
  const parts = plan.items.map(itemGeometry);
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return geo;
}

/** Chains the landmark onto the life object (lakefenlife.js's group): LITE adds nothing. */
export function addLandmark(/** @type {ReturnType<typeof import('./lakefenlife.js').createLakefenLife>} */ life, /** @type {{ tier?: Parameters<typeof groundLevel>[0] } | undefined} */ ctx) {
  const level = groundLevel(ctx?.tier);
  if (!life.group || level === 'lite') return life;
  const geo = landmarkGeometry(landmarkPlan(level));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'lakefen:landmark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    landmark: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
