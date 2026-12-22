// CASTLE HILL, BEAUTY PASS: LIGHT AND COLOUR. The place was lit evenly: every slope, crown and wall one tone, nothing sat in its own shade. Now the sun (rig.js: it lies north-west, low) has a visible side and a shaded one.
//   WHAT: (1) the drawn pieces' vertex colours are re-lit once, at build, from their own normals: a side that faces the sun is a little warmer and brighter, a side that faces away a little deeper and cooler (never more than
//   about 10% darker, the same hue: green stays green, gold stays gold), so the hill's grassy sides, the crowns, the hedges and the tower tops read as solid; the dry ditch is a little deeper (a hollow), the lawn on top a little
//   brighter (no triangle, no draw call); (2) ONE soft-edged decal mesh (one draw call, at most 500 triangles on HIGH, about half on LOW, none on LITE): a round soft shade at the foot of every old tree, the apple tree, the
//   well, the bench and the hay (cast away from the sun, so the shade lies south-east of the thing), a faint line of shade along the meadow's path edges where the turf meets the gravel, and a few big sun-warmed and
//   cool-hollow patches on the turf. WHY THESE: a chalk-hill meadow in afternoon sun really is a patchwork of sun-bleached rises and deeper green hollows, and old hedgerow trees really stand in a pool of their own shade.
//   Seeded (hash01 / mulberry32), the patches clear of the paths and every collider, the shade discs centred on the thing that casts them; no collider, no light, no shadow map; nothing moves and nothing reads a clock,
//   so reduced motion is the same still frame. Part of the lazy stage (castlehillstageb.js calls addLightAndColor).
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import { groundRung } from './castlehillground.js';
import * as P from './castlehillplan.js';

export const LIGHT_TRI_CAP = 500;
const GROUND = P.createCastleHillGround();
const COLLIDERS = P.castleHillColliders();
const SUN3 = new THREE.Vector3(-0.83, 0.62, -0.55).normalize(); // the way the sun lies (north-west, lifted a little more than the real 19 degrees, so slopes read)
const SHADE_DIR = Object.freeze({ x: 0.83, z: 0.55 }); // shade falls the other way: south-east
const NOT_LIT = /^castlehill:(flowers|apples|gold|cloth|tile|dark|water|farhills|tuft|wood)$/; // too small, or colours that must stay exactly as drawn
const LIT_NAME = /^castlehill:(hill|bank|lawn|path|stone|stonelight|leaves|bark|hay|hedge|leafpile|ivy|rubble)$/;

/** A colour's change for a surface whose normal has `lit` (-1..1) towards the sun: warmer above 0, deeper and a little cooler below, same hue, at most about 8% darker. @param {number} lit @param {number[]} out */
export function lightFactor(lit, out = [1, 1, 1]) {
  const t = Math.max(-0.45, Math.min(0.8, lit));
  if (t >= 0) { out[0] = 1 + 0.12 * t; out[1] = 1 + 0.08 * t; out[2] = 1 - 0.08 * t; } else { const k = -t; out[0] = 1 - 0.15 * k; out[1] = 1 - 0.12 * k; out[2] = 1 - 0.08 * k; }
  return out;
}

/** Smooth value noise, about -1..1, cells of `cell` metres. @param {number} x @param {number} z @param {number} cell @param {number} salt */
function vnoise(x, z, cell, salt) {
  const u = x / cell, v = z / cell, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
  const h = (/** @type {number} */ a, /** @type {number} */ b) => hash01(a, b, salt);
  return ((h(i, j) * (1 - su) + h(i + 1, j) * su) * (1 - sv) + (h(i, j + 1) * (1 - su) + h(i + 1, j + 1) * su) * sv) * 2 - 1;
}
/** The afternoon over the turf: -1 (a hollow, deeper and cooler green) to 1 (a sun-bleached rise, warmer and brighter). Big soft patches, out of two scales. @param {number} x @param {number} z */
export function sunField(x, z) { return Math.max(-1, Math.min(1, 1.5 * (0.7 * vnoise(x, z, 13, 5) + 0.3 * vnoise(x, z, 5.5, 9)))); }
/** The change for a field value: warm and brighter above 0, deeper green and a little cooler below (the same green, at most about 8% darker). @param {number} s @param {number} amp @param {number[]} out */
export function fieldFactor(s, amp, out) {
  const a = s * amp;
  if (a >= 0) { out[0] *= 1 + 0.15 * a; out[1] *= 1 + 0.09 * a; out[2] *= 1 - 0.16 * a; } else { out[0] *= 1 + 0.13 * a; out[1] *= 1 + 0.05 * a; out[2] *= 1 + 0.02 * a; }
}

/** Re-lights one mesh's vertex colours from its normals, and (the turf, the bank, the path) from the afternoon's patches; on the hill also its hollows. Returns how many vertices changed. @param {THREE.Mesh} mesh */
export function relight(mesh) {
  const g = mesh.geometry, col = g.attributes.color, nor = g.attributes.normal, pos = g.attributes.position;
  if (!col || !nor || col.itemSize !== 3 || mesh.userData.castlehillLit) return 0;
  mesh.userData.castlehillLit = true;
  const f = [1, 1, 1], isHill = mesh.name === 'castlehill:hill', plane = g.type === 'PlaneGeometry', turf = plane ? 1 : /^castlehill:(bank|lawn|path|hill)$/.test(mesh.name) ? 0.7 : 0;
  mesh.updateMatrixWorld();
  const v = new THREE.Vector3();
  for (let i = 0; i < col.count; i++) {
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    if (plane) { f[0] = f[1] = f[2] = 1; } else lightFactor(nx * SUN3.x + ny * SUN3.y + nz * SUN3.z - 0.4, f); // a flat top (ny 1) is just a little warm, a wall facing the sun warmer, one facing away deeper
    let k = 1;
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (isHill) {
      if (ny > 0.97 && v.y > 5.9) k = 1.04; // the lawn on top, in full sun
      else if (v.z > P.DITCH.minZ - 0.3 && v.z < P.DITCH.maxZ + 0.3 && Math.abs(v.x) < P.DITCH.maxX + 1 && Math.abs(v.y - (P.HILL.y - P.DITCH.depth)) < 0.3) k = 0.93; // the dry ditch: a hollow, a little deeper
      else if (v.y < 0.05) continue; // the meadow's own cells are left alone
      else k = 1.03; // the grassy sides: the shaded ones deeper, the whole kept as bright as it was
    }
    if (turf && (plane || ny > 0.5)) fieldFactor(sunField(v.x, v.z), turf, f);
    col.setXYZ(i, Math.min(1, col.getX(i) * f[0] * k), Math.min(1, col.getY(i) * f[1] * k), Math.min(1, col.getZ(i) * f[2] * k));
  }
  col.needsUpdate = true;
  return col.count;
}

// ---- the soft decals ------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ x: number, z: number, r: number, kind: 'shade' | 'warm' | 'cool', a: number }} Disc */
const TREE_SHADE = new THREE.Color(0x1d3a1c), PROP_SHADE = new THREE.Color(0x2a3a22), WARM = new THREE.Color(0xf4dc84), COOL = new THREE.Color(0x2c6a55);

/** Where the discs go for a rung: pure and seeded. Shade discs are centred on what casts them (a tree, the well, the bench, hay); the patches stay clear of every path and collider. @param {string} rung @returns {Disc[]} */
export function lightDiscs(rung) {
  if (rung === 'lite') return [];
  const every = rung === 'low' ? 2 : 1, out = /** @type {Disc[]} */ ([]);
  P.meadowTrees().forEach((t, i) => { if (i % every === 0) out.push({ x: t.x + SHADE_DIR.x * 0.45 * t.s, z: t.z + SHADE_DIR.z * 0.45 * t.s, r: 2.0 * t.s, kind: 'shade', a: 0.2 }); });
  const A = P.APPLE_TREE;
  out.push({ x: A.x + SHADE_DIR.x * 0.45 * A.s, z: A.z + SHADE_DIR.z * 0.45 * A.s, r: 2.0 * A.s, kind: 'shade', a: 0.2 });
  out.push({ x: P.WELL.x + SHADE_DIR.x * 0.5, z: P.WELL.z + SHADE_DIR.z * 0.5, r: 1.7, kind: 'shade', a: 0.2 });
  out.push({ x: P.BENCH.x + SHADE_DIR.x * 0.35, z: P.BENCH.z + SHADE_DIR.z * 0.35, r: 1.3, kind: 'shade', a: 0.18 });
  for (const h of P.HOP_DOWNS) out.push({ x: h.x + SHADE_DIR.x * 0.4, z: h.z + SHADE_DIR.z * 0.4, r: h.onto === 'hay' ? 1.9 : 1.4, kind: 'shade', a: 0.18 });
  const rnd = mulberry32(0x11c0);
  let warm = 0, cool = 0;
  const want = rung === 'low' ? 2 : 9;
  for (let k = 0; k < 400 && warm + cool < want; k++) { // the big soft patches: sun-warmed rises and deeper hollows on the meadow, out of the way of the paths
    const x = (rnd() * 2 - 1) * 40, z = 14 + rnd() * 26, r = 3 + rnd() * 2.5, kind = k % 3 === 2 ? 'cool' : 'warm';
    if (P.pathGap(x, z) < r * 0.6 || GROUND.y(x, z) !== 0 || COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r * 0.5)) continue;
    out.push({ x, z, r, kind, a: kind === 'warm' ? 0.26 : 0.14 });
    kind === 'warm' ? warm++ : cool++;
  }
  return out;
}

/** @typedef {[number, number]} Pt */
/** One soft quad on the turf (two triangles), its four corners' opacities in `alpha`. Returns 2. @param {number[]} pos @param {number[]} col @param {THREE.Color} c @param {Pt[]} q @param {number[]} alpha */
function ribbon(pos, col, c, q, alpha) {
  for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(q[i][0], 0.03, q[i][1]); col.push(c.r, c.g, c.b, alpha[i]); }
  return 2;
}

/** The soft line of shade where the turf meets the meadow's path: quads along each edge, strongest at the edge, gone half a metre out. Only on the flat meadow. @param {number[]} pos @param {number[]} col */
function pathEdges(pos, col) {
  const segs = P.PATHS[0].segs, a = 0.16, c = PROP_SHADE;
  let tris = 0;
  for (const [ax, az, bx, bz] of segs) {
    const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, nx = -uz, nz = ux, half = P.PATHS[0].w / 2;
    for (let d = 0; d + 3 <= len; d += 3) for (const side of [-1, 1]) {
      const at = (/** @type {number} */ t, /** @type {number} */ o) => /** @type {Pt} */ ([ax + ux * t + nx * side * (half + o), az + uz * t + nz * side * (half + o)]);
      const q = [at(d, 0), at(d + 3, 0), at(d + 3, 0.55), at(d, 0.55)];
      if (q.some(([x, z]) => GROUND.y(x, z) !== 0 || P.pathGap(x, z) > 0.8) || P.pathGap((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2) < -0.2) continue;
      tris += ribbon(pos, col, c, q, [a, a, 0, 0]);
    }
  }
  return tris;
}

/** The soft contact shade where the bank's steep side meets the meadow: a ribbon a metre wide along the foot, strong on the sides that turn from the sun, faint on the others. Only where the bank stands more than 0.4 m clear of the turf. @param {number[]} pos @param {number[]} col */
function bankFeet(pos, col) {
  const c = PROP_SHADE;
  let tris = 0;
  for (const s of P.bankPieces()) {
    if (s.width < 5) continue;
    const len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0), ux = (s.x1 - s.x0) / len, uz = (s.z1 - s.z0) / len;
    for (const side of [-1, 1]) {
      const nx = -uz * side, nz = ux * side, away = nx * SHADE_DIR.x + nz * SHADE_DIR.z > 0, a = away ? 0.2 : 0.08, h = s.width / 2;
      const n = Math.max(1, Math.round(len / 4));
      for (let k = 0; k < n; k++) { // in pieces about 4 m long, so one blocked piece (another bank crossing) leaves the rest
        const t0 = k / n, t1 = (k + 1) / n, at = (/** @type {number} */ t, /** @type {number} */ o) => /** @type {Pt} */ ([s.x0 + (s.x1 - s.x0) * t + nx * (h + 0.02 + o), s.z0 + (s.z1 - s.z0) * t + nz * (h + 0.02 + o)]);
        const q = [at(t0, 0), at(t1, 0), at(t1, 1.1), at(t0, 1.1)], y0 = s.y0 + (s.y1 - s.y0) * t0, y1 = s.y0 + (s.y1 - s.y0) * t1;
        if (Math.max(y0, y1) < 0.4 || q.some(([x, z]) => P.pathGap(x, z) < 0.1) || q.slice(2).some(([x, z]) => GROUND.y(x, z) > 0.05)) continue;
        tris += ribbon(pos, col, c, q, [a * Math.min(1, y0 / 1.2), a * Math.min(1, y1 / 1.2), 0, 0]); // as strong as the bank is high
      }
    }
  }
  return tris;
}

/** The decal geometry for a rung: { geometry, tris, discs }. Pure: the same call gives the same geometry. @param {string} rung */
export function buildLightDecals(rung) {
  const discs = lightDiscs(rung), pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  if (rung === 'lite') return { geometry: null, tris: 0, discs };
  for (const d of discs) {
    const n = d.kind === 'shade' ? 12 : 12, c = d.kind === 'shade' ? (d.r > 2.4 || d.a > 0.19 ? TREE_SHADE : PROP_SHADE) : d.kind === 'warm' ? WARM : COOL;
    const y0 = GROUND.y(d.x, d.z) + 0.03;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const ry = (/** @type {number} */ a, /** @type {number} */ k) => (k ? Math.max(y0, GROUND.y(d.x + Math.cos(a) * d.r, d.z + Math.sin(a) * d.r) + 0.03) : y0);
      pos.push(d.x, y0, d.z, d.x + Math.cos(a1) * d.r, ry(a1, 1), d.z + Math.sin(a1) * d.r, d.x + Math.cos(a0) * d.r, ry(a0, 1), d.z + Math.sin(a0) * d.r);
      col.push(c.r, c.g, c.b, d.a, c.r, c.g, c.b, 0, c.r, c.g, c.b, 0);
    }
  }
  if (rung === 'high') pathEdges(pos, col);
  if (rung === 'high') bankFeet(pos, col);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return { geometry: g, tris: pos.length / 9, discs };
}

/** The whole pass: re-lights the drawn pieces, adds the one decal mesh. None on LITE. Returns the meshes added. @param {THREE.Scene} scene @param {unknown} tier */
export function addLightAndColor(scene, tier) {
  const rung = groundRung(tier);
  if (rung === 'lite') return [];
  for (const m of scene.children) {
    const mesh = /** @type {THREE.Mesh} */ (m);
    if (mesh.isMesh && ((LIT_NAME.test(mesh.name) && !NOT_LIT.test(mesh.name)) || (mesh.userData.ground && mesh.geometry.type === 'PlaneGeometry'))) relight(mesh);
  }
  const { geometry } = buildLightDecals(rung);
  if (!geometry) return [];
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.name = 'castlehill:light';
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 2;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  scene.add(mesh);
  return [mesh];
}
