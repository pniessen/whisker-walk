// Lavender Valley beauty pass: rock and bark (round three). The TEXTURE of what stands there, in two merged meshes (stone, grain), no collider, no light, no motion (so reduced motion is the same still frame).
//   The landmark and walls pass owns the farmhouse, the barn, the terrace risers and the bridge, so none of those is drawn here. What is left: the trench banks in the same fitted limestone, the hive wall, and the old olive at the hive
//   (deep fissures, lichen on the ridges, a damp mossy foot). Lavender country is limestone terraces; olives are what really stand there.
// Part of the lazy stage (lavenderstageb.js): it calls draw, and the life hook calls thin() with the tier (LOW keeps the plain half, LITE none). No random number, no clock; every number is hash01 of the piece's own place.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './lavenderplan.js';
import { stoneTexture, grainTexture } from './lavenderrbtex.js';

export const RB = Object.freeze({ stone: 'lavender-rb:stone', grain: 'lavender-rb:grain', trianglesMax: 2500, drawsMax: 2 });

/** @typedef {number[]} Vert */
/** @typedef {Vert[]} Acc */
/** @typedef {{ stone: Acc, grain: Acc, trunks: THREE.BufferGeometry[] }} Parts */

const C = (/** @type {number} */ hex) => new THREE.Color(hex);
const WASH_OFF = C(0xb4a88f), DAMP = C(0x7d7a62), MOSS = C(0x6b8545), RISER = C(0xd4ccbb);
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Smooth value noise: hash01 on a lattice, blended. */
function vnoise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ salt) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy), h = (/** @type {number} */ a, /** @type {number} */ b) => hash01(ix + a, iy + b, salt);
  return (h(0, 0) * (1 - fx) + h(1, 0) * fx) * (1 - fy) + (h(0, 1) * (1 - fx) + h(1, 1) * fx) * fy;
}
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
const vert = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color} */ c, /** @type {number} */ u, /** @type {number} */ v) => [x, y, z, c.r, c.g, c.b, u, v];

/** A wall face as a grid of cells: along `d` = (nz, -nx) from (ox, oz) by s0..s1 and up from y0 to y1, standing off the wall by off0 (foot) to off1 (top). Outward normal (nx, nz).
 * @param {Acc} A @param {{ ox: number, oz: number, nx: number, nz: number, s0: number, s1: number, y0: number, y1: number, off0: number, off1: number, nu: number, nv: number, u0: number, u1: number, v0: number, v1: number, col: (s: number, y: number) => THREE.Color }} f */
export function face(A, f) {
  const dx = f.nz, dz = -f.nx, rows = [];
  for (let j = 0; j <= f.nv; j++) {
    const row = [], y = f.y0 + ((f.y1 - f.y0) * j) / f.nv, off = f.off0 + ((f.off1 - f.off0) * j) / f.nv;
    for (let i = 0; i <= f.nu; i++) {
      const s = f.s0 + ((f.s1 - f.s0) * i) / f.nu;
      row.push(vert(f.ox + dx * s + f.nx * off, y, f.oz + dz * s + f.nz * off, f.col(s, y), f.u0 + ((f.u1 - f.u0) * i) / f.nu, f.v0 + ((f.v1 - f.v0) * j) / f.nv));
    }
    rows.push(row);
  }
  for (let j = 0; j < f.nv; j++) for (let i = 0; i < f.nu; i++) A.push(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j][i], rows[j + 1][i + 1], rows[j + 1][i]);
}

/** A horizontal quad facing up. @param {Acc} A @param {number} x0 @param {number} x1 @param {number} z0 @param {number} z1 @param {number} y @param {THREE.Color} c @param {number[]} uv [u0, v0, u1, v1] */
function topQuad(A, x0, x1, z0, z1, y, c, uv) {
  const a = vert(x0, y, z0, c, uv[0], uv[1]), b = vert(x1, y, z0, c, uv[2], uv[1]), d = vert(x1, y, z1, c, uv[2], uv[3]), e = vert(x0, y, z1, c, uv[0], uv[3]);
  A.push(a, e, d, a, d, b);
}

/** A box with its five outer faces (no underside), mapped by where it stands in the world (so stones of neighbouring boxes carry on). @param {Acc} A */
function boxTo(A, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {THREE.Color} */ c, su = 2.4, sv = 1.3) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2, one = () => c;
  const side = (/** @type {number} */ ox, /** @type {number} */ oz, /** @type {number} */ nx, /** @type {number} */ nz, /** @type {number} */ s0, /** @type {number} */ s1) =>
    face(A, { ox, oz, nx, nz, s0, s1, y0, y1, off0: 0, off1: 0, nu: 1, nv: 1, u0: s0 / su, u1: s1 / su, v0: y0 / sv, v1: y1 / sv, col: one });
  side(0, z1, 0, 1, x0, x1); side(0, z0, 0, -1, -x1, -x0); side(x1, 0, 1, 0, -z1, -z0); side(x0, 0, -1, 0, z0, z1);
  topQuad(A, x0, x1, z0, z1, y1, mix(c, C(0xffffff), 0.08), [x0 / su, z0 / sv, x1 / su, z1 / sv]);
}

// ---- the trench's banks and the hive wall ------------------------------------------------------------------------------------------------------------------------------------------

/** The colour of a stone face at height fraction f (0 foot, 1 top): the stone's own tone, a damp mossy foot where the face is in shade, and a paler dry top. */
function stoneColour(/** @type {THREE.Color} */ base, /** @type {number} */ f, /** @type {number} */ moss, /** @type {number} */ salt) {
  const foot = Math.max(0, 1 - f / 0.45);
  return mix(mix(base, DAMP, 0.28 * foot), MOSS, moss * foot * foot).multiplyScalar(0.96 + 0.1 * f + 0.05 * (hash01(salt, 1, 731) - 0.5));
}

/** The trench's two banks, as lavenderland.js draws them: for each terrace rectangle that touches the stream, a face from the bed up to the grass. */
export function bankPieces() {
  const out = /** @type {{ side: number, z0: number, z1: number, y: number }[]} */ ([]);
  for (const r of P.terraceRects()) if (Math.abs(r.x0) === P.BED_HW || Math.abs(r.x1) === P.BED_HW) out.push({ side: r.side, z0: r.z0, z1: r.z1, y: r.y });
  return out;
}

/** @param {Acc} A @param {number} level */
function drawBanks(A, level) {
  for (const b of bankPieces()) {
    const n = Math.max(1, Math.round((b.z1 - b.z0) / 3)), x = b.side * P.BED_HW, H = 0.8;
    for (let k = 0; k < n; k++) {
      const z0 = b.z0 + ((b.z1 - b.z0) * k) / n, z1 = b.z0 + ((b.z1 - b.z0) * (k + 1)) / n, key = Math.round(z0 * 5 + b.y * 3 + b.side), nx = -b.side, uo = hash01(key, 1, 737) * 3;
      const [s0, s1] = b.side > 0 ? [z0, z1] : [-z1, -z0]; // along d = (nz, -nx): +z for the east bank, -z for the west
      const col = (/** @type {number} */ j) => (/** @type {number} */ _s, /** @type {number} */ y) => stoneColour(mix(RISER, WASH_OFF, 0.3 * hash01(key, j, 738)), (y - (b.y - H)) / H, 0.3, key + j);
      const courses = level < 1 ? 1 : 2;
      for (let j = 0; j < courses; j++) {
        const ya = b.y - H + (j * H) / courses - (j ? 0.03 : 0.04), yb = b.y - H + ((j + 1) * H) / courses + (j === courses - 1 ? -0.02 : 0);
        face(A, { ox: x, oz: 0, nx, nz: 0, s0, s1, y0: ya, y1: yb, off0: 0.03 - 0.012 * j, off1: 0.025 - 0.012 * j, nu: 1, nv: 1, u0: s0 / 2.4 + uo, u1: s1 / 2.4 + uo, v0: j / 3, v1: (j + 1) / 3 - (j === courses - 1 ? 0.03 : 0), col: col(j) });
      }
    }
  }
}

/** The hive's low dry-stone wall: the plain blocks wear a shell of fitted stones, ragged along the top, mossy on the shaded east side. */
function drawLowWall(/** @type {Acc} */ A, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {number} */ level) {
  const w = P.lowWall();
  for (const c of P.hedgeRun()) {
    if (c.kind !== 'wall') continue;
    const y = ground.y(c.x, c.z), j = hash01(c.x, c.z, 790), h = w.h * (0.97 + 0.12 * j) + 0.03;
    boxTo(A, c.x, y - 0.03 + h / 2, c.z, 0.6, h, 1.05, mix(mix(RISER.clone().multiplyScalar(0.86), WASH_OFF, 0.35 * j), MOSS, level < 1 ? 0 : 0.18 * hash01(c.z, 1, 791)), 1.6, w.h);
  }
}

// ---- the trunks ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** A tree's own skin: one round tube, a hair outside the plain trunk, ribbed and fissured, flaring into the ground, in the bark's own colours. Smooth-shaded, the seam welded.
 * @param {{ x: number, y: number, z: number, h: number, around: number, rings: number, r0: number, r1: number, roll?: number, seed: number, flare?: number, ridge?: number, twist?: number, urep: number, vscale: number, colour: (th: number, hh: number, furrow: boolean) => THREE.Color, hug?: number }} o */
export function tube(o) {
  const cols = o.around + 1, pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), uv = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]), lobes = 4 + Math.floor(hash01(o.seed, 1, 771) * 3), lobeAt = hash01(o.seed, 2, 772) * Math.PI * 2, H = /** @type {number[]} */ ([]);
  for (let j = 0; j <= o.rings; j++) H.push(-0.14 + (o.h + 0.14) * Math.pow(j / o.rings, 1.3));
  H.forEach((hh, j) => {
    const t = Math.max(0, hh) / o.h, shift = hash01(Math.floor(hh * 3), o.seed, 773) < 0.5 ? 0 : 1;
    for (let i = 0; i < cols; i++) {
      const ii = i % o.around, th = (ii / o.around) * Math.PI * 2 + (o.twist ?? 0) * t;
      const lobe = Math.pow(Math.max(0, Math.cos(lobes * 0.5 * (th - lobeAt))), 2), fl = 1 + (o.flare ?? 0.3) * lobe * Math.exp(-Math.max(hh, 0) / (0.1 * o.h + 0.12)) + 0.1 * Math.exp(-Math.max(hh, 0) / 0.12);
      const furrow = j > 0 && (ii + shift + (hash01(ii, j, o.seed) < 0.16 ? 1 : 0)) % 3 === 0;
      const hug = o.hug !== undefined && Math.cos(th - o.hug) > 0.8 ? 0.4 : 1; // flat where a thing sits on the trunk (the hollow's rim)
      const r = (o.r0 + (o.r1 - o.r0) * t) * fl * (furrow || j === 0 ? 1 : 1 + (o.ridge ?? 0.06) * hug) * (1 + 0.012 * (hash01(ii, j, o.seed + 5) - 0.5));
      pos.push(Math.sin(th) * r, hh, Math.cos(th) * r);
      const c = o.colour(th, hh, furrow);
      col.push(c.r, c.g, c.b);
      uv.push((i / o.around) * o.urep, hh * o.vscale);
    }
  });
  for (let j = 0; j < o.rings; j++) for (let i = 0; i < o.around; i++) { const a = j * cols + i; idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nrm = g.attributes.normal, v = new THREE.Vector3();
  for (let j = 0; j <= o.rings; j++) { v.fromBufferAttribute(nrm, j * cols).add(new THREE.Vector3().fromBufferAttribute(nrm, j * cols + o.around)).normalize(); nrm.setXYZ(j * cols, v.x, v.y, v.z); nrm.setXYZ(j * cols + o.around, v.x, v.y, v.z); } // the seam is welded
  g.translate(0, -o.h / 2, 0);
  if (o.roll) g.rotateZ(o.roll);
  g.translate(o.x, o.y + o.h / 2, o.z);
  const out = g.toNonIndexed();
  g.dispose();
  return out;
}

/** The old olive at the hive: deep fissures and twisted ridges, grey-green lichen, a damp mossy foot; the dark hollow keeps its rim (the skin lies flat there). */
function drawHiveOlive(/** @type {Parts} */ S, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {number} */ level) {
  const o = P.hiveOlive(), y = ground.y(o.x, o.z);
  S.trunks.push(tube({
    x: o.x, y, z: o.z, h: 2.0, around: level < 1 ? 10 : 14, rings: level < 1 ? 4 : 6, r0: 0.78 * 1.04, r1: 0.5 * 1.04, roll: 0.08, seed: 41, flare: 0.3, ridge: 0.09, twist: 1.1, urep: 2, vscale: 0.12, hug: Math.PI / 2,
    colour: (th, hh, furrow) => {
      let c = mix(C(0x7a6a56), C(0x9a8b74), vnoise(th * 2, hh * 2, 783));
      if (furrow) c = mix(c, C(0x2e261c), 0.6);
      else if (vnoise(th * 3 + 1, hh * 2.5, 784) > 0.74) c = mix(c, C(0xa7b28f), 0.6); // grey-green lichen on the ridges
      const shade = Math.max(0, (Math.sin(th) + Math.cos(th)) / Math.SQRT2), foot = Math.max(0, 1 - hh / 0.8);
      return mix(c, MOSS, shade * foot * 0.7);
    },
  }));
}

/** A flat-shaded geometry from a list of triangle vertices (position, colour, uv). */
function accGeo(/** @type {Acc} */ A) {
  const pos = new Float32Array(A.length * 3), col = new Float32Array(A.length * 3), uv = new Float32Array(A.length * 2);
  A.forEach((v, i) => { pos.set(v.slice(0, 3), i * 3); col.set(v.slice(3, 6), i * 3); uv.set(v.slice(6, 8), i * 2); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** The pieces of the pass at `level` (1 full, 0.5 the plain half; 0 nothing): two merged meshes. */
export function make(/** @type {number} */ level, /** @type {{ y: (x: number, z: number) => number }} */ ground = P.createLavenderGround()) {
  if (level <= 0) return [];
  /** @type {Parts} */ const S = { stone: [], grain: [], trunks: [] };
  drawBanks(S.stone, level);
  if (level >= 1) drawLowWall(S.stone, ground, level); // a shell over the plain blocks: LOW leaves it off
  drawHiveOlive(S, ground, level);
  const out = /** @type {THREE.Mesh[]} */ ([]);
  const build = (/** @type {THREE.BufferGeometry[]} */ geos, /** @type {THREE.Texture} */ map, /** @type {string} */ name) => {
    const g = mergeGeometries(geos);
    for (const x of geos) x.dispose();
    const mat = /** @type {THREE.MeshStandardMaterial} */ (litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
    mat.map = map;
    mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -1;
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = false; m.receiveShadow = true;
    Object.assign(m.userData, { noContactShadow: true, noMerge: true, noCast: true });
    out.push(m);
  };
  build([accGeo(S.stone)], stoneTexture(), RB.stone);
  build([accGeo(S.grain), ...S.trunks], grainTexture(), RB.grain);
  return out;
}

/** Adds the rock-and-bark meshes to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene, /** @type {{ y: (x: number, z: number) => number } | undefined} */ ground = undefined) { for (const m of make(1, ground)) scene.add(m); }

/** The tier's share: LITE (bare) none, LOW the plain half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** Re-draws the meshes for the tier (the life hook calls it once, when the walk starts). */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === RB.stone || o.name === RB.grain) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
