// Skyreach beauty pass "light and color": the sunlit, solid look of the near grass. One soft-edged, vertex-coloured decal mesh laid a hair above the ground (one draw call, about 450 triangles,
// no light, no shadow map, no collider, nothing moves, so reduced motion shows the same frame). The morning sun stands north-west (render/rig.js SUN_POSITION), so shade falls south-east.
//   * Warm sun swathes and cool hollows on the big flat grass, so the island is lit and has some form.
//   * A cool, soft shade on the grass inboard of every spruce and alpenrose (they grow on the rim) and under every low stone, and under the arch posts and each sky-flower.
//   * The packed-earth path: a lighter worn centre, soft grass-shaded edges,.
//   * The cloud rim's own cool shade, laid on the grass only on the sun-facing (north-west) arc, fading out at both ends.
// Every piece is a round fan (10 to 16 sides) whose colour stays and whose alpha falls to nothing at the edge: no hard edge, no band, no square.
// Seeded from fixed numbers (hash01); LOW keeps every second piece, LITE none (a thing that is only polish).
import * as THREE from 'three';
import * as P from './skyreachplan.js';
import { rockDetail, STONES } from './skyreachrock.js';
import { hash01 } from './hashmath.js';

export const LIGHT_CAPS = Object.freeze({ triangles: 500, drawCalls: 1 });
const Y = 0.045; // above the path (0.02) and the pads (0.03)
const SUN_AWAY = Object.freeze({ x: 0.83, z: 0.55 }); // the way a shade falls: away from the sun at (-36, 15, -24)
const SHADE = new THREE.Color(0x2f5c58); // sky-lit shade on grass: cool, blue-green
const SHADE_DEEP = new THREE.Color(0x27493f);
const WARM = new THREE.Color(0xf4f0a0); // low morning sun on grass: warm yellow
const WORN = new THREE.Color(0xe6c898); // the worn centre of the path
const SEED = 77;

/** @typedef {{ c: THREE.Color, a: number, pts: number[] }} Piece */

/** A round soft fan: full `a` at the centre, nothing at the edge. @returns {Piece} */
function fan(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ rot, /** @type {number} */ sides, /** @type {THREE.Color} */ c, /** @type {number} */ a) {
  const pts = [];
  const cs = Math.cos(rot), sn = Math.sin(rot);
  for (let i = 0; i < sides; i++) {
    const t0 = (i / sides) * Math.PI * 2, t1 = ((i + 1) / sides) * Math.PI * 2;
    for (const [px, pz, al] of [[0, 0, a], [Math.cos(t0) * rx, Math.sin(t0) * rz, 0], [Math.cos(t1) * rx, Math.sin(t1) * rz, 0]]) pts.push(x + px * cs - pz * sn, z + px * sn + pz * cs, al);
  }
  return { c, a, pts };
}

/** A strip along a line: `w` wide with the colour's alpha `aMid` down the middle and `aEdge` at both edges. Straight, long, 4 triangles. @returns {Piece} */
function strip(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z, /** @type {number} */ w, /** @type {THREE.Color} */ c, /** @type {number} */ aMid, /** @type {number} */ aEdge) {
  const v = (/** @type {number} */ x, /** @type {number} */ zz, /** @type {number} */ a) => [x, zz, a];
  const [a0, a1, a2, a3, a4, a5] = [v(x0, z - w, aEdge), v(x1, z - w, aEdge), v(x0, z, aMid), v(x1, z, aMid), v(x0, z + w, aEdge), v(x1, z + w, aEdge)];
  return { c, a: aMid, pts: [...a0, ...a1, ...a2, ...a2, ...a1, ...a3, ...a2, ...a3, ...a4, ...a4, ...a3, ...a5] };
}

/** The cloud rim's shade on the grass: a strip along the oval's sun-facing arc, `width` metres in. @returns {Piece} */
function rimShade(/** @type {P.Island} */ isl, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ steps, /** @type {number} */ inset, /** @type {number} */ width, /** @type {number} */ alpha) {
  const pts = [];
  const at = (/** @type {number} */ i, /** @type {number} */ d) => {
    const a = a0 + ((a1 - a0) * i) / steps;
    const nx = Math.cos(a) / isl.rx, nz = Math.sin(a) / isl.rz;
    const nl = Math.hypot(nx, nz);
    return [isl.x + Math.cos(a) * isl.rx - (nx / nl) * d, isl.z + Math.sin(a) * isl.rz - (nz / nl) * d];
  };
  for (let i = 0; i < steps; i++) {
    const e0 = Math.sin((Math.PI * i) / steps) * alpha, e1 = Math.sin((Math.PI * (i + 1)) / steps) * alpha;
    const [p0, p1, q0, q1] = [at(i, inset), at(i + 1, inset), at(i, inset + width), at(i + 1, inset + width)];
    pts.push(...p0, e0, ...p1, e1, ...q0, 0, ...q0, 0, ...p1, e1, ...q1, 0);
  }
  return { c: SHADE, a: alpha, pts };
}

const onPath = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ clear) => Math.abs(z) < clear && x > P.SKYREACH_SPAWN.x - 1 && x < P.PAD_A.x + 1;
const inside = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k) => P.ISLANDS.some((i) => ((x - i.x) / i.rx) ** 2 + ((z - i.z) / i.rz) ** 2 < k * k);

/** Every piece, in drawing order (broad light first, contact shade last). All of them are the same every walk. */
export function lightPieces(/** @type {{ kind: string, x: number, z: number, scale: number }[]} */ spots) {
  /** @type {Piece[]} */ const out = [];
  // sun swathes and hollows on the big grass: [x, z, rx, rz, rot, warm]; off the path and the story spots by the test's rule
  for (const [x, z, rx, rz, rot, warm] of /** @type {[number, number, number, number, number, boolean][]} */ ([
    [-10, 7, 5.5, 3.4, 0.3, true], [-3.5, -7.2, 5, 3, -0.2, true], [8, 7.5, 4.6, 2.8, 0.1, true], [34.5, 4.6, 3.2, 2.2, 0.2, true],
    [-7.5, -9.2, 4.2, 2.6, 0.4, false], [4.5, 4.4, 4.2, 2.4, -0.3, false], [-1.5, 8.2, 3.8, 2.4, 0.2, false], [-13, 0.4, 2.6, 3.6, 0.1, false], [37, -4.2, 3.6, 2.2, 0, false],
  ])) out.push(fan(x, z, rx, rz, rot, 16, warm ? WARM : SHADE, warm ? 0.24 : 0.24));
  // the path: worn centre, grass-shaded edges
  const x0 = P.SKYREACH_SPAWN.x, x1 = P.PAD_A.x - P.PAD_R + 0.3;
  out.push(strip(x0, x1, 0, 0.8, WORN, 0.34, 0));
  out.push(strip(x0, x1, -0.78, 0.42, SHADE_DEEP, 0.1, 0));
  out.push(strip(x0, x1, 0.78, 0.42, SHADE_DEEP, 0.1, 0));
  // the cloud rim's shade on the grass, sun-facing arc only
  out.push(rimShade(P.ISLAND_A, Math.PI * 1.05, Math.PI * 1.62, 16, 1.0, 2.3, 0.3));
  out.push(rimShade(P.ISLAND_B, Math.PI * 1.1, Math.PI * 1.6, 8, 0.9, 1.8, 0.28));
  // the stands on the rim: shade inboard and downwind of each spruce and alpenrose
  for (const s of spots) {
    const isl = P.ISLANDS.reduce((best, i) => (Math.hypot(s.x - i.x, s.z - i.z) < Math.hypot(s.x - best.x, s.z - best.z) ? i : best));
    const len = Math.hypot(isl.x - s.x, isl.z - s.z) || 1;
    const d = s.scale * (s.kind === 'spruce' ? 0.95 : 0.7);
    let x = s.x + ((isl.x - s.x) / len) * d * 0.7 + SUN_AWAY.x * d * 0.45, z = s.z + ((isl.z - s.z) / len) * d * 0.7 + SUN_AWAY.z * d * 0.45;
    for (let n = 0; n < 6 && !inside(x, z, 0.9); n++) { x += ((isl.x - x) / len) * 0.35; z += ((isl.z - z) / len) * 0.35; }
    out.push(fan(x, z, d * 1.1, d * 0.8, Math.atan2(SUN_AWAY.z, SUN_AWAY.x), 14, SHADE_DEEP, 0.5));
  }
  // stones: a small soft contact shade, a little downwind, so each sits in the grass
  for (const [id, sx, sz, r] of /** @type {readonly (readonly [string, number, number, number])[]} */ (STONES)) out.push(fan(sx + SUN_AWAY.x * r * 0.45, sz + SUN_AWAY.z * r * 0.45, r * 1.7, r * 1.35, 0.55, 10, SHADE_DEEP, 0.55));
  // the arch's two posts and the sky-flowers
  for (const p of P.BELL_POSTS) out.push(fan(p.x + 0.1, p.z + 0.07, 0.42, 0.34, 0.55, 10, SHADE_DEEP, 0.6));
  P.FLOWER_SPOTS.forEach((f, i) => out.push(fan(f.x + 0.18, f.z + 0.12, 0.55 + (hash01(i, 3, SEED) * 0.1), 0.42, 0.55, 10, SHADE, 0.34)));
  return out;
}

/** Pull a point that lies outside its island's rim back onto it, so no shade hangs over open air. */
function onIsland(/** @type {number} */ x, /** @type {number} */ z) {
  const k = (/** @type {P.Island} */ i) => Math.hypot((x - i.x) / i.rx, (z - i.z) / i.rz);
  const isl = P.ISLANDS.reduce((best, i) => (k(i) < k(best) ? i : best));
  const f = 0.99 / Math.max(k(isl), 0.99);
  return f < 1 ? [isl.x + (x - isl.x) * f, isl.z + (z - isl.z) * f] : [x, z];
}

/** The merged geometry: position and RGBA colour (alpha is the soft edge). `half` keeps every second piece. @param {{ kind: string, x: number, z: number, scale: number }[]} spots @param {boolean} half */
export function lightGeometry(spots, half = false) {
  const all = lightPieces(spots);
  const total = all.reduce((n, p) => n + p.pts.length / 9, 0);
  let kept = 0; // LOW: every second piece, as long as it stays within half the triangles
  const pieces = all.filter((p, i) => { if (!half) return true; if (i % 2 || kept + p.pts.length / 9 > total / 2) return false; kept += p.pts.length / 9; return true; });
  const pos = [], col = [];
  for (const p of pieces) for (let i = 0; i < p.pts.length; i += 3) { const j = i % 9 === 3 ? i + 3 : i % 9 === 6 ? i - 3 : i; /* wind them facing up */ const [x, z] = onIsland(p.pts[j], p.pts[j + 1]); pos.push(x, Y, z); col.push(p.c.r, p.c.g, p.c.b, p.pts[j + 2]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

/** Build the light into the scene (lite builds nothing). @param {THREE.Object3D} scene @param {unknown} tier @param {{ kind: string, x: number, z: number, scale: number }[]} spots (the rim stand: skyreachTreeSpots()) */
export function createSkyLight(scene, tier, spots) {
  const detail = rockDetail(/** @type {Parameters<typeof rockDetail>[0]} */ (tier));
  if (detail <= 0) return { mesh: null, triangles: 0, dispose() {} };
  const geo = lightGeometry(spots, detail < 1);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'skyreach:light';
  mesh.userData.noCast = true;
  mesh.renderOrder = 1;
  scene.add(mesh);
  return { mesh, triangles: geo.getAttribute('position').count / 3, dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
