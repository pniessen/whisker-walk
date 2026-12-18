// =============================================================================
// DUNE OASIS, SLICE 2: THE BOARD AND THE DIG, DRAWN. Stage chunk code (dunesstageb.js); start-up never imports it. Three things:
//   the STATICS  the fork sign (a post with three painted arrows, one to each run), the board's rack and three dig mounds with their small spill of darker sand (merged into the kit's buckets at build)
//   the BOARD    a flat painted sand board with a curled nose (ONE vertex-coloured mesh the live moves; built facing +z, standing on the ground)
//   the SAND     ONE mesh of small grains: the fan that sprays behind the board while she rides, and the puff that rises while she digs (the live places them; held still in reduced motion);
//                and ONE mesh of the dig's own pieces (a dark "scratch here" patch and a clay piece for each mound; the live shows the one the mound is in)
// No random number, no clock: every little difference is hash01 of the piece's own number.
// =============================================================================
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './dunesplan.js';
import * as B from './dunesboardplan.js';
import { meshY } from './dunesground.js';
import { litMaterial } from '../render/materials.js';

export const BOARD_COL = Object.freeze({ deck: 0xc2623a, stripe: 0xf1e4c6, nose: 0x8a4a2c, strap: 0x2f4f86, post: 0x7a5636, west: 0x2f4f86, mid: 0xd9a13a, east: 0xc2563a, patch: 0x6e5034, clay: 0xb8643c, clayDark: 0x8e4a2c, grain: 0xf8e6bb, mound: 0xc99c5e });
const solid = (/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, jit = 0) => kit.put('solid', M.paint, K.paint(geo, hex, jit));
const soft = (/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, jit = 0) => kit.put('soft', M.paint, K.paint(geo, hex, jit), { noCast: true });
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);

/** The run's ribbon: a band of smoothed sand with two darker grooves where the board has cut it, fading into the dune at its edges (five vertices across, one quad row every 0.7 m). @param {B.Run} r @param {number} lift */
function ribbon(r, lift) {
  const n = Math.max(8, Math.round(r.len / 0.7));
  const cols = [[-2.6, 0xdcbf86], [-1.6, 0xb88a54], [0, 0xeed6a0], [1.6, 0xb88a54], [2.6, 0xdcbf86]];
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]); const idx = /** @type {number[]} */ ([]);
  const c = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    for (const [lat, hex] of cols) {
      const p = B.runPos(r.id, (r.len * i) / n, lat);
      pos.push(p.x, meshY(p.x, p.z) + lift, p.z);
      c.setHex(hex); col.push(c.r, c.g, c.b);
    }
  }
  const W = cols.length;
  for (let i = 0; i < n; i++) for (let k = 0; k < W - 1; k++) { const a = i * W + k; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); } // (counter-clockwise from above: the path's right is (-cos h, sin h))
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const out = g.toNonIndexed();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

/** @param {K.Kit} kit @param {K.Mats} M */
export function drawSlide(kit, M) {
  // the three ribbons share one material that wins the depth contest with the sand under it (the ribbon's triangles are not the sand's, so on a steep curve the sand would poke through)
  const track = litMaterial(0xffffff, { vertexColors: true, roughness: 0.96 });
  Object.assign(track, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  B.RUNS.forEach((r, i) => kit.put('track', track, ribbon(r, 0.04 + i * 0.025), { noCast: true })); // (each a little higher than the last: the three share the first metres, and two flat bands at one height would flicker)
  // the fork sign: a post and three arrows, each turned to the way its run leaves the top
  const y0 = P.duneY(B.SIGN.x, B.SIGN.z);
  solid(kit, M, K.place(new THREE.CylinderGeometry(0.07, 0.09, 2.3, 6), B.SIGN.x, y0 + 1.15, B.SIGN.z), BOARD_COL.post);
  solid(kit, M, K.place(new THREE.SphereGeometry(0.12, 6, 4), B.SIGN.x, y0 + 2.34, B.SIGN.z), BOARD_COL.nose);
  B.RUN_IDS.forEach((id, i) => {
    const p = B.runPos(id, 5);
    const yaw = Math.atan2(p.x - B.SIGN.x, p.z - B.SIGN.z) - Math.PI / 2; // the plank lies along +x; its pointed end goes the run's way
    const arrow = K.place(box(1.3, 0.3, 0.06), B.SIGN.x, y0 + 2.0 - i * 0.4, B.SIGN.z, { yaw });
    solid(kit, M, arrow, /** @type {Record<string, number>} */ (BOARD_COL)[id]);
    const tip = K.place(new THREE.ConeGeometry(0.24, 0.36, 3).rotateZ(-Math.PI / 2).translate(0.75, 0, 0), B.SIGN.x, y0 + 2.0 - i * 0.4, B.SIGN.z, { yaw });
    solid(kit, M, tip, /** @type {Record<string, number>} */ (BOARD_COL)[id]);
  });
  // the board's rack: two low runners it rests on, along the way it faces
  const a = B.START; const ya = P.duneY(a.x, a.z); const h = B.runPos('mid', 0).heading;
  for (const sx of [-0.2, 0.2]) solid(kit, M, K.place(box(0.06, 0.07, 1.3), a.x + Math.cos(h) * -sx, ya + 0.035, a.z + Math.sin(h) * sx, { yaw: h }), BOARD_COL.post);
  // three dig mounds: a low round heap of lighter sand at each run's end (they are solid, so she digs beside them)
  for (const m of B.MOUNDS) {
    const g = new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    soft(kit, M, K.place(g, m.x, P.duneY(m.x, m.z) - 0.03, m.z, { sx: 1.2, sy: 0.36, sz: 1.2, yaw: hash01(m.x, m.z, 0) * 6.28 }), BOARD_COL.mound);
  }
}

// ---- the board ---------------------------------------------------------------------------------------------------------------
export function buildBoard(/** @type {K.Mats} */ M) {
  const L = B.BOARD.len; const W = B.BOARD.half;
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  const add = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) => parts.push(K.paint(g, hex));
  add(box(W * 2, 0.06, L).translate(0, 0.2, 0), BOARD_COL.deck);
  add(box(W * 2 - 0.12, 0.07, 0.16).translate(0, 0.2, -0.05), BOARD_COL.stripe); // a painted band across the middle
  add(box(W * 2 - 0.12, 0.065, 0.1).translate(0, 0.2, 0.3), BOARD_COL.stripe);
  add(box(W * 2, 0.06, 0.34).rotateX(-0.5).translate(0, 0.25, L / 2 + 0.1), BOARD_COL.nose); // the nose curls up
  add(box(W * 2 - 0.1, 0.05, 0.4).translate(0, 0.25, -0.34), BOARD_COL.strap); // the cloth pad she sits on
  const geo = mergeAll(parts);
  const m = new THREE.Mesh(geo, M.paint);
  m.name = 'dunes:board';
  m.castShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  return m;
}
/** Merges geometries that all carry position, normal, uv and colour (K.paint makes them so). @param {THREE.BufferGeometry[]} parts */
function mergeAll(parts) {
  let n = 0;
  for (const g of parts) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'color']) {
    const size = parts[0].attributes[name].itemSize;
    const arr = new Float32Array(n * size);
    let o = 0;
    for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
}

// ---- the grains: the spray fan and the dig's puff ---------------------------------------------------------------------------
/** One mesh of `count` unit-ish boxes (0.1 m); the live rewrites their vertices each frame. */
export function buildGrains(/** @type {number} */ count) {
  const geo = mergeAll(Array.from({ length: count }, () => K.paint(box(0.09, 0.09, 0.09), BOARD_COL.grain)));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, fog: true }));
  m.name = 'dunes:grains';
  m.frustumCulled = false;
  m.visible = false;
  Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
  m.castShadow = false;
  return m;
}
/** Grain i of `count` in the spray fan at ride time `clock` (0 in reduced motion: held still): metres behind the board (negative z), to its side, and up; `lean` (0..1.5) widens the fan. Pure. */
export function spraySpot(/** @type {number} */ i, /** @type {number} */ count, /** @type {number} */ clock, /** @type {number} */ speed, /** @type {number} */ lean) {
  const drift = ((i / count) + clock * speed * 0.18 + hash01(i, 1, 3) * 0.2) % 1;
  const back = 0.5 + drift * 3; // (the speed only moves the grains along, through the clock: held still at clock 0)
  const side = (i % 2 ? 1 : -1) * (0.18 + back * (0.18 + 0.3 * lean) * (0.5 + hash01(i, 1, 7)));
  const up = 0.12 + Math.sin(drift * Math.PI) * (0.35 + 0.25 * lean) * (0.4 + hash01(i, 1, 11));
  return { back, side, up };
}
/** Grain i of `count` in the dig's puff at dig second `t` (0..secs; later: settling): rising and drifting out of the patch. Pure. */
export function puffSpot(/** @type {number} */ i, /** @type {number} */ count, /** @type {number} */ t) {
  const a = (i / count) * Math.PI * 2 + hash01(i, 1, 5) * 1.5;
  const life = ((t * 0.9 + hash01(i, 1, 9)) % 1);
  const r = 0.12 + life * 0.55 * (0.5 + hash01(i, 1, 13));
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.15 + life * 0.8 * (0.5 + hash01(i, 1, 17)) };
}

// ---- the dig's own pieces ----------------------------------------------------------------------------------------------------
/** One mesh of the pieces the digs show and hide: for each mound a dark patch and a clay piece. `show(i, on)` collapses a part to its own middle when off. */
export function buildDigPieces(/** @type {K.Mats} */ M) {
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {{ start: number, count: number, c: number[] }[]} */ const parts = [];
  const put = (/** @type {THREE.BufferGeometry} */ g, /** @type {number[]} */ c) => { const start = geos.reduce((n, q) => n + q.attributes.position.count, 0); geos.push(g); parts.push({ start, count: g.attributes.position.count, c }); };
  for (const m of B.MOUNDS) {
    const y = P.duneY(m.x, m.z) + 0.36 * 0.93;
    put(K.paint(K.place(new THREE.CircleGeometry(0.34, 9), m.x, y + 0.02, m.z, { pitch: -Math.PI / 2, sz: 1.2 }), BOARD_COL.patch), [m.x, y, m.z]); // the "scratch here" patch
  }
  for (const m of B.MOUNDS) {
    const y = P.duneY(m.x, m.z) + 0.36 * 0.93;
    const g = mergeAll([
      K.paint(K.place(box(0.34, 0.07, 0.24), m.x, y + 0.06, m.z, { yaw: 0.5, roll: 0.25 }), BOARD_COL.clay),
      K.paint(K.place(box(0.2, 0.07, 0.16), m.x + 0.22, y + 0.045, m.z + 0.1, { yaw: -0.6, roll: -0.2 }), BOARD_COL.clayDark),
      K.paint(K.place(box(0.16, 0.06, 0.12), m.x - 0.2, y + 0.04, m.z + 0.14, { yaw: 1.1 }), BOARD_COL.clay),
    ]);
    put(g, [m.x, y, m.z]);
  }
  const geo = mergeAll(geos);
  const mesh = new THREE.Mesh(geo, M.paint);
  mesh.name = 'dunes:digpieces';
  mesh.castShadow = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  const base = geo.attributes.position.array.slice();
  const arr = geo.attributes.position.array;
  return {
    mesh,
    /** Part i is the patch of mound i (0..2) or the clay piece of mound i - 3. */
    show(/** @type {number} */ i, /** @type {boolean} */ on) {
      const p = parts[i];
      for (let v = p.start; v < p.start + p.count; v++) for (let k = 0; k < 3; k++) arr[v * 3 + k] = on ? base[v * 3 + k] : p.c[k];
      geo.attributes.position.needsUpdate = true;
    },
  };
}
