// VENICE: LIGHT AND COLOR (a beauty pass: how the evening sits on the stone). The golden evening lit every wall and flagstone alike: no warm side and cool side, no dark touch where a wall meets the
// ground, nothing under a parasol. Two parts, both baked (no new light, no shadow map, no full-screen effect):
//  (1) bakeLight(): the plaster of every lane house front (venicestone.js) is painted warm and bright on the sides that face the low sun (north and west, from the sun's own bearing in
//      render/rig.js SUN_POSITION), cool lilac on the sides that turn from it, a touch brighter toward the cornice and a touch deeper in the hollow at the foot. Brightness-neutral on the whole.
//  (2) ONE soft shade mesh on the ground: a faint gradient (dark at the wall, gone in a metre) along the open foot of every house, the domed front, the glassmaker's, the tower's porch and the
//      arcade's shop wall, tinted with each wall's own colour (the warm bounce of rose, ochre or terracotta plaster), stronger on the shaded sides; a soft ring at the foot of the two columns and the
//      well; and a round, faint shade under each café parasol, since a parasol really is above it. Only where something above or beside it would cast it. 12-sided rounds, vertex alpha, no texture.
// Look only: ONE merged non-casting mesh (one draw), no collider, light, word or random number (hash01 of the place); nothing moves, so reduced motion shows the same frame. LOW lays one soft
// band along each wall (at most half); LITE (bare, rung 7 or more) lays nothing, and bakeLight is only called where the plaster is. Part of the lazy stage (venicestageb.js life).
import * as THREE from 'three';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */
/** @typedef {{ pts: V3[], rgba: number[][] }} Piece one flat piece: its corners in order and a colour with an alpha at each (r, g, b in 0..1). */

export const SUN_AZ = Object.freeze({ x: 36 / Math.hypot(36, 24), z: 24 / Math.hypot(36, 24) }); // the way the sun lies from the middle of the place (render/rig.js SUN_POSITION is (-36, 15, -24): it sits north-west)
export const SHADE_Y = 0.036; // over the square's stone (0.02) and its inlay (0.024), under the kerbs
const WARM = 0xffc98a, COOL = 0xaaa6d8, DEEP = 0x3a2c20, COOL_MIX = 0;

/** 'lite' (bare or rung 7+): nothing; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function lightLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const _a = new THREE.Color(), _b = new THREE.Color();
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How much a face looking along `yaw` (its outward normal is (sin yaw, 0, cos yaw)) is turned to the sun: 1 square on, -1 square away. */
export function sunFacing(/** @type {number} */ yaw) { return -(Math.sin(yaw) * SUN_AZ.x + Math.cos(yaw) * SUN_AZ.z); }

/** The plaster colour `hex` at height `y` of a wall `h` tall facing `yaw`, in the evening's light: warm and a little brighter where the sun reaches, cool lilac where it turns away, brighter toward
 *  the cornice, deeper in the hollow at the foot. About neutral on the whole (lit +4%, shaded -5%, foot -6%). */
export function bakeLight(/** @type {number} */ hex, /** @type {number} */ yaw, /** @type {number} */ y, /** @type {number} */ h) {
  const f = sunFacing(yaw), lit = Math.max(0, f), away = Math.max(0, -f), top = smooth(0.4, Math.max(2, h), y), foot = 1 - smooth(0, 2.4, y);
  _a.setHex(hex);
  _a.lerp(_b.setHex(WARM), 0.3 * lit * (0.5 + 0.5 * top));
  _a.lerp(_b.setHex(COOL), COOL_MIX * away); // 0: a shaded wall is only a darker version of its own colour
  _a.multiplyScalar((1 + 0.1 * lit - 0.03 * away) * (1 + 0.05 * top) * (1 - 0.07 * foot));
  return _a.getHex();
}

/** @param {Piece[]} out @param {V3[]} pts @param {number[][]} rgba */
function put(out, pts, rgba) { out.push({ pts, rgba }); }
const rgb = (/** @type {number} */ hex) => { _a.setHex(hex); return [_a.r, _a.g, _a.b]; };
/** The shade colour of a wall: deep lilac-brown with a fifth of the wall's own colour in it (the bounce). */
const tint = (/** @type {number} */ wall) => { _a.setHex(DEEP).lerp(_b.setHex(wall).multiplyScalar(0.55), 0.14); return [_a.r, _a.g, _a.b]; };

/** One soft band along a wall, `len` long from `u0` to `u1` along the face (centre `x, z`, looking along `yaw`), `reach` metres out, `a` its alpha at the wall. Two steps when `rows` is 2 (a smooth
 *  fall), one when LOW. The ends are cut square: every band stops at a corner or beside another band. */
function band(/** @type {Piece[]} */ out, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ reach, /** @type {number} */ a, /** @type {number[]} */ col, /** @type {number} */ rows) {
  reach = dryReach({ x, z, yaw, len: u1 - u0 }, reach); // a band stops short of a canal
  if (reach < 0.5) return;
  const at = (/** @type {number} */ u, /** @type {number} */ o) => /** @type {V3} */ ([x + Math.sin(yaw) * o + Math.cos(yaw) * u, SHADE_Y, z + Math.cos(yaw) * o - Math.sin(yaw) * u]);
  const steps = rows === 2 ? [[0, a], [reach * 0.4, a * 0.42], [reach, 0]] : [[0, a], [reach, 0]];
  const f = Math.min(0.9, (u1 - u0) / 4), us = [[u0, 0], [u0 + f, 1], [u1 - f, 1], [u1, 0]]; // the ends fade out over `f` metres, so no square-cut end shows
  for (let j = 0; j + 1 < us.length; j++) {
    const ua = us[j][0], ub = us[j + 1][0];
    if (j !== 1) { // a faded end is one soft triangle: full at the inner corner of the wall foot, nothing at the cut end and at the far edge
      const [fa, fb] = j === 0 ? [at(ua, 0), at(ub, 0)] : [at(us[j + 1][0], 0), at(us[j][0], 0)], tip = j === 0 ? at(ub, reach) : at(us[j][0], reach);
      put(out, [fa, fb, tip], j === 0 ? [[...col, 0], [...col, a], [...col, 0]] : [[...col, 0], [...col, a], [...col, 0]]);
      continue;
    }
    for (let i = 0; i + 1 < steps.length; i++) {
      const [o0, a0] = steps[i], [o1, a1] = steps[i + 1];
      put(out, [at(ua, o0), at(ub, o0), at(ub, o1), at(ua, o1)], [[...col, a0], [...col, a0], [...col, a1], [...col, a1]]);
    }
  }
}

/** A soft ring (or disc, when `inner` is 0) on the ground round (x, z): alpha `a` at the inner edge falling to nothing at `outer`; `sides` corners (12 or more). */
function ring(/** @type {Piece[]} */ out, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ inner, /** @type {number} */ outer, /** @type {number} */ a, /** @type {number[]} */ col, /** @type {number} */ sides) {
  const p = (/** @type {number} */ k, /** @type {number} */ r) => /** @type {V3} */ ([x + Math.cos((k / sides) * Math.PI * 2) * r, SHADE_Y, z + Math.sin((k / sides) * Math.PI * 2) * r]);
  for (let k = 0; k < sides; k++) {
    if (inner > 0) put(out, [p(k, inner), p(k + 1, inner), p(k + 1, outer), p(k, outer)], [[...col, a], [...col, a], [...col, 0], [...col, 0]]);
    else put(out, [[x, SHADE_Y, z], p(k, outer), p(k + 1, outer)], [[...col, a], [...col, 0], [...col, 0]]);
  }
}

/** The open faces of the houses: every face of every house unit that is not its party wall, that nobody can walk past a neighbour to reach, and that is inside the place. */
export function openFaces() {
  /** @type {{ x: number, z: number, yaw: number, wide: number, wall: number }[]} */ const out = [];
  const units = P.houseUnits(), B = P.VENICE_BOUNDS;
  for (const unit of units) {
    for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
      if (unit.shared === yaw) continue;
      const across = Math.abs(Math.cos(yaw)) > 0.5, half = (across ? unit.d : unit.w) / 2, wide = across ? unit.w : unit.d;
      const x = unit.x + Math.sin(yaw) * half, z = unit.z + Math.cos(yaw) * half;
      const px = x + Math.sin(yaw) * 1.5, pz = z + Math.cos(yaw) * 1.5; // the ground its shade would lie on must be inside the place (the outer backs of the outer houses are nobody's view)
      if (px < B.minX + 0.5 || px > B.maxX - 0.5 || pz < B.minZ + 0.5 || pz > B.maxZ - 0.5) continue;
      const ox = unit.x + Math.sin(yaw) * (half + 1.2), oz = unit.z + Math.cos(yaw) * (half + 1.2);
      if (units.some((o) => o !== unit && Math.abs(ox - o.x) < o.w / 2 && Math.abs(oz - o.z) < o.d / 2)) continue;
      out.push({ x, z, yaw, wide, wall: unit.wall });
    }
  }
  return out;
}

/** The open faces joined into runs: faces that look the same way, stand on one line and touch end to end are one run (`len` long, centred on (x, z)). */
export function houseRuns() {
  /** @type {{ x: number, z: number, yaw: number, len: number }[]} */ const runs = [];
  const across = (/** @type {number} */ yaw) => Math.abs(Math.cos(yaw)) > 0.5; // the face runs along x
  const faces = openFaces().map((f) => ({ ...f, a: across(f.yaw) ? f.x : f.z, line: across(f.yaw) ? f.z : f.x })).sort((p, q) => p.yaw - q.yaw || p.line - q.line || p.a - q.a);
  /** @type {{ yaw: number, line: number, from: number, to: number } | null} */ let cur = null;
  const flush = () => {
    if (!cur) return;
    const mid = (cur.from + cur.to) / 2, ax = across(cur.yaw);
    runs.push({ x: ax ? mid : cur.line, z: ax ? cur.line : mid, yaw: cur.yaw, len: cur.to - cur.from });
  };
  for (const f of faces) {
    const from = f.a - f.wide / 2, to = f.a + f.wide / 2;
    if (cur && cur.yaw === f.yaw && Math.abs(cur.line - f.line) < 0.01 && Math.abs(from - cur.to) < 0.06) cur.to = to;
    else { flush(); cur = { yaw: f.yaw, line: f.line, from, to }; }
  }
  flush();
  return runs;
}

/** How far out from a run's wall (up to `max`) the ground is dry along its whole length: a band stops short of a canal, so no shade lies on the water. */
function dryReach(/** @type {{ x: number, z: number, yaw: number, len: number }} */ r, /** @type {number} */ max) {
  const wet = (/** @type {number} */ x, /** @type {number} */ z) => P.WATERS.some((w) => x > w.minX - 0.1 && x < w.maxX + 0.1 && z > w.minZ - 0.1 && z < w.maxZ + 0.1);
  for (let o = 0; o <= max; o += 0.1) {
    for (const u of [-r.len / 2, 0, r.len / 2]) if (wet(r.x + Math.sin(r.yaw) * o + Math.cos(r.yaw) * u, r.z + Math.cos(r.yaw) * o - Math.sin(r.yaw) * u)) return Math.max(0, o - 0.2);
  }
  return max;
}

/** The whole plan: plain numbers, the same every time. `level` 'high', 'low' (about half) or 'lite' (none). */
export function lightPlan(level = 'high') {
  /** @type {Piece[]} */ const pieces = [];
  if (level === 'lite') return { pieces, level };
  const low = level === 'low', rows = low ? 1 : 2;
  // the foot of every open house front, merged into runs along each street (one long soft band, not a patch a house), deeper on the sides turned from the sun
  for (const r of houseRuns()) {
    const away = Math.max(0, -sunFacing(r.yaw)), lit = Math.max(0, sunFacing(r.yaw));
    band(pieces, r.x, r.z, r.yaw, -r.len / 2, r.len / 2, 1.7 + 0.5 * away, 0.36 + 0.18 * away - 0.1 * lit, tint(0xb07a68), rows);
  }
  // the domed front (its south face), the glassmaker's (three faces), the tower's porch (four) and the arcade's shop wall (one, under the roof of the walk)
  const F = P.FRONT, W = P.WORKSHOP, T = P.TOWER, A = P.ARCADE;
  band(pieces, F.x, F.z + F.d / 2, 0, -F.w / 2, F.w / 2, 1.7, 0.42, tint(0xd8cfc0), rows);
  for (const [yaw, wide, hd] of /** @type {[number, number, number][]} */ ([[0, W.w, W.d / 2], [Math.PI / 2, W.d, W.w / 2], [-Math.PI / 2, W.d, W.w / 2]])) {
    band(pieces, W.x + Math.sin(yaw) * hd, W.z + Math.cos(yaw) * hd, yaw, -wide / 2, wide / 2, 1.4, 0.24 + 0.12 * Math.max(0, -sunFacing(yaw)), tint(0xb4654a), rows);
  }
  for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) band(pieces, T.x + Math.sin(yaw) * (T.side / 2 + 0.3), T.z + Math.cos(yaw) * (T.side / 2 + 0.3), yaw, -T.side / 2 - 0.3, T.side / 2 + 0.3, 1.5, 0.2 + 0.12 * Math.max(0, -sunFacing(yaw)), tint(0xb4654a), rows);
  const mid = (A.minZ + A.maxZ) / 2;
  band(pieces, A.x - 2, mid, Math.PI / 2, -(A.maxZ - A.minZ) / 2, (A.maxZ - A.minZ) / 2, 1.9, 0.22, tint(0xd9a96a), rows);
  if (low) return { pieces, level };
  // the rounds: the foot of each column and the well, a parasol's shade (a little way down the sun's line, where its edge falls)
  for (const c of [P.COLUMN, P.COLUMN2]) ring(pieces, c.x, c.z, 0.42, 1.25, 0.4, tint(0xcfc4ae), 12);
  ring(pieces, P.WELL.x, P.WELL.z, 0.7, 1.45, 0.36, tint(0xcfc4ae), 12);
  for (const c of P.CAFES) ring(pieces, c.x + 0.35, c.z + 0.25, 0, 1.15 + 0.08 * hash01(c.x, c.z, 3), 0.3, rgb(DEEP), 12);
  return { pieces, level };
}

/** One merged, vertex-coloured geometry from a plan (four-corner pieces cut in two triangles, all facing up). */
export function lightGeometry(/** @type {ReturnType<typeof lightPlan>} */ plan) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const tri = (/** @type {Piece} */ q, /** @type {number[]} */ ids) => {
    const [a, b, c] = ids.map((i) => q.pts[i]);
    const up = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) < 0; // the normal's y: wound so it faces up
    for (const i of up ? ids : [ids[0], ids[2], ids[1]]) { pos.push(...q.pts[i]); col.push(...q.rgba[i]); }
  };
  for (const q of plan.pieces) {
    tri(q, [0, 1, 2]);
    if (q.pts.length > 3) tri(q, [0, 2, 3]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4));
  return geo;
}

/** Lays the shade into the scene (one mesh, one draw) and gives back what undoes it; null when nothing is to be laid (LITE). */
export function addLight(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier) {
  const level = lightLevel(tier);
  if (level === 'lite') return null;
  const geo = lightGeometry(lightPlan(level));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'venice:lightcolor';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = -1; // under the water, the glow and the smoke, like the contact shadows
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true, contactDecal: true });
  scene.add(mesh);
  let done = false;
  return { mesh, dispose() { if (done) return; done = true; scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
