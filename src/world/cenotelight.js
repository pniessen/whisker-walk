// =============================================================================
// CENOTE PUEBLO, BEAUTY PASS "LIGHT AND COLOUR" (2026-12-22): the village was lit but flat: every wall, crown and trunk was one paint colour from its foot to its top, and nothing sat in the ground.
//   WHAT: (1) the village's own vertex colours are re-lit once, when it is drawn (no new triangle, no draw call): the sunny sides of walls, crowns and trunks go warm, the shaded sides cool and a little deeper, tops are brighter and the
//   foot of every wall, trunk and stone is deeper, the underside of a fig or tamarind crown is a shady green and its top a sunlit yellow-green. The sun is the game's own (rig.js SUN_POSITION), low in the west-north, so the shaded
//   sides are the ones that look east and south.  (2) ONE small mesh of soft, round, faint pools laid on the ground: a cool shade under each fig and tamarind (thrown away from the sun, where its crown really would shade the ground),
//   a soft dark touch at the shaded foot of each house, the well, the bell post, the bench and the bougainvillea walls, and a few warm sun patches on the lane where the sun comes through the leaves.
//   WHY THIS: in a dry-forest hill village on karst the whitewash and limestone are bright, so the shaded side and the ground under a broad fig are the strong contrast; the lane's packed earth shows its warmth in patches of light.
// HOW: no new light, shadow map or collider; ONE draw call (pools: 12-sided fans with a colour and an alpha at each corner, faint, soft-edged, depth-write off); seeded (hash01), no clock, no random number, nothing moves, so
// reduced motion is the same still frame. LOW draws half the pools (the re-lighting of colours costs nothing, so LOW keeps it); LITE changes nothing at all. Lazy: cenotestageb.js calls addLight inside its draw.
// =============================================================================
import * as THREE from 'three';
import { SUN_POSITION } from '../render/rig.js';
import { hash01 } from './hashmath.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';
import { wearRung } from './cenotebeauty.js';

/** The pass's own numbers (the contract test reads them). */
export const LIGHT = Object.freeze({ maxTriangles: 500, drawCalls: 1, sides: 12, lift: 0.08, patches: 4 });

const SUN = (() => { const [x, y, z] = SUN_POSITION, l = Math.hypot(x, y, z); return { x: x / l, y: y / l, z: z / l }; })();
const HL = Math.hypot(SUN.x, SUN.z), HX = SUN.x / HL, HZ = SUN.z / HL; // the sun's way along the ground; shade is thrown the opposite way
const hy = P.hillY;
const sstep = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- (1) the re-lighting of the colours ------------------------------------------------------------------------------------------------------------------------------------
const WARM = [1.1, 1.04, 0.88], COOL = [0.68, 0.82, 1.0]; // the sunny side, the shaded side (a multiply)
const LEAF_WARM = [1.2, 1.12, 0.8], LEAF_COOL = [0.58, 0.78, 0.95];
/** Per bucket: how deep the foot is (ao: the multiplier at the bottom, rising to 1.05 by `to` metres above the ground, from `from`). */
const FOOT = /** @type {Record<string, { lo: number, from: number, to: number }>} */ ({
  walls: { lo: 0.5, from: -0.6, to: 3.6 }, limestone: { lo: 0.6, from: -0.2, to: 2.6 }, stone: { lo: 0.72, from: -0.1, to: 1.2 }, trim: { lo: 0.95, from: 0, to: 1 }, bark: { lo: 0.74, from: 0, to: 2.4 },
  wood: { lo: 0.8, from: 0, to: 2.6 }, leaves: { lo: 0.55, from: 1.4, to: 5 }, roofs: { lo: 0.9, from: 3, to: 5 }, bloom: { lo: 0.82, from: 0.2, to: 1.4 }, pots: { lo: 0.85, from: 0, to: 0.5 },
});
const SKIP = new Set(['cenoteb:dark', 'cenoteb:roots']);

/** Re-lights one piece's colours (a vertex at a time) from its normal and its height above the ground. Returns the number of vertices changed.
 * @param {THREE.BufferGeometry} g @param {string} bucket */
export function relight(g, bucket) {
  const pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color;
  if (!pos || !nor || !col || col.itemSize < 3) return 0;
  const foot = FOOT[bucket === 'wear' ? 'walls' : bucket] ?? { lo: 0.88, from: 0, to: 2 }, leafy = bucket === 'leaves' || bucket === 'bloom';
  const warm = leafy ? LEAF_WARM : WARM, cool = leafy ? LEAF_COOL : COOL;
  for (let i = 0; i < pos.count; i++) {
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    const side = sstep(-0.45, 0.55, (nx * HX + nz * HZ) / Math.max(0.2, Math.hypot(nx, nz))); // 1 on the face that looks at the sun, 0 on the one that turns away
    const flat = Math.min(1, Math.hypot(nx, nz) * 1.4); // a roof or a top has no side: it takes the warm light
    let t = flat * side + (1 - flat) * (0.62 + 0.3 * Math.max(0, ny));
    if (ny < -0.3) t *= 0.45; // the underside of a crown or an eave
    const gh = pos.getY(i) - hy(pos.getZ(i));
    const ao = ny > 0.8 && bucket === 'wear' ? 1 : foot.lo + (1.05 - foot.lo) * sstep(foot.from, foot.to, gh); // (a flat decal on the ground is not a wall's foot)
    for (let k = 0; k < 3; k++) {
      const m = (cool[k] + (warm[k] - cool[k]) * t) * ao;
      col.setComponent(i, k, Math.min(1, col.getComponent(i, k) * m));
    }
  }
  col.needsUpdate = true;
  return pos.count;
}

// ---- (2) the pools -------------------------------------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ kind: 'tree' | 'house' | 'prop' | 'sun', x: number, z: number, along: number, across: number, a: number, rgb: number[], yaw: number }} Pool */
const SHADE = [0.09, 0.11, 0.03], WALL_SHADE = [0.11, 0.10, 0.06], SUNNY = [1, 0.9, 0.62];
const SHX = -HX, SHZ = -HZ; // the way a shade is thrown

/** Every pool of the place, most important first (the big crowns, then the houses, then the props, last the sun patches). Seeded, so the same list every time. */
export function lightPlan() {
  /** @type {Pool[]} */ const out = [];
  const yawOf = (/** @type {number} */ dx, /** @type {number} */ dz) => Math.atan2(dx, dz);
  for (const t of Q.figTamarindRows()) { // under the crown, thrown away from the sun
    const d = 0.7 * t.s;
    out.push({ kind: 'tree', x: t.x + SHX * d, z: t.z + SHZ * d, along: 2.5 * t.s, across: 1.9 * t.s, a: 0.62, rgb: SHADE, yaw: yawOf(SHX, SHZ) });
  }
  for (const h of Q.HOUSES) { // the shaded foot: the wall that turns from the sun (east or south, whichever sticks out more)
    const along = h.w / 2, deep = (h.w * 0.9) / 2;
    out.push({ kind: 'house', x: h.x + along + 0.35, z: h.z + 0.2, along: 1.35, across: deep * 0.86, a: 0.55, rgb: WALL_SHADE, yaw: 0 });
  }
  const L = Q.PLAZA, y = L.z;
  out.push({ kind: 'prop', x: L.x - 4 + SHX * 0.6, z: y + SHZ * 0.6, along: 1.9, across: 1.7, a: 0.55, rgb: WALL_SHADE, yaw: 0 }); // the well
  out.push({ kind: 'prop', x: L.x + 3 + SHX * 0.5, z: y - 2 + SHZ * 0.5, along: 0.9, across: 0.7, a: 0.55, rgb: WALL_SHADE, yaw: yawOf(SHX, SHZ) }); // the bell post
  out.push({ kind: 'prop', x: P.BENCH.x + 0.55, z: P.BENCH.z + 0.45, along: 1.5, across: 0.85, a: 0.55, rgb: WALL_SHADE, yaw: yawOf(SHX, SHZ) }); // the bench
  for (const b of Q.bougainvillea().slice(0, 6)) out.push({ kind: 'prop', x: b.x + SHX * 0.55 * b.s, z: b.z + SHZ * 0.55 * b.s, along: 1.5 * b.s, across: 0.95 * b.s, a: 0.5, rgb: SHADE, yaw: yawOf(SHX, SHZ) });
  // sun patches on the lane, where the light comes down through the leaves: seeded z along the lane, off the points of interest and the plaza strip
  for (let i = 0, n = 0; i < 40 && n < LIGHT.patches; i++) {
    const z = 24 - hash01(i, 3, 91) * 50, x = (hash01(i, 5, 92) - 0.5) * 1.5;
    if (P.CENOTE_POIS.some((p) => Math.hypot(p.x - x, p.z - z) < 1.6)) continue;
    if (out.some((q) => q.kind === 'sun' && Math.abs(q.z - z) < 7)) continue;
    out.push({ kind: 'sun', x, z, along: 0.9 + hash01(i, 7, 93) * 0.5, across: 0.55 + hash01(i, 9, 94) * 0.25, a: 0.3, rgb: SUNNY, yaw: (hash01(i, 11, 95) - 0.5) * 0.9 });
    n++;
  }
  return out;
}

/** The corners of a pool (12 around, on the ground), pulled in where they would reach the water or its apron. */
function ring(/** @type {Pool} */ p) {
  const n = LIGHT.sides, cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), C = Q.CENOTE;
  for (let f = 1; f >= 0.35; f -= 0.1) {
    const pts = /** @type {number[][]} */ ([]);
    let ok = true;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, lx = Math.sin(a) * p.across * f, lz = Math.cos(a) * p.along * f; // along the pool's own long axis (its local z)
      const x = p.x + lx * cy + lz * sy, z = p.z - lx * sy + lz * cy;
      if (Math.hypot(x - C.x, z - C.z) < Q.APRON.rMax + 0.3) ok = false;
      pts.push([x, z]);
    }
    if (ok) return pts;
  }
  return null;
}

/** The pools' geometry for a rung ('high', 'low', 'lite'): a 12-sided fan per pool, colour (rgb, alpha) at each corner, alpha 0 at the rim. LOW keeps every other pool.
 * @param {string} rung */
export function buildLight(rung) {
  const pools = /** @type {Pool[]} */ ([]);
  if (rung !== 'lite') { // the pools that fit (clear of the water, under the cap); LOW then keeps every other one of them, so it is never more than half
    const fit = /** @type {Pool[]} */ ([]);
    for (const p of lightPlan()) { if ((fit.length + 1) * LIGHT.sides > LIGHT.maxTriangles) break; if (ring(p)) fit.push(p); }
    fit.forEach((p, i) => { if (rung === 'high' || i % 2 === 1) pools.push(p); });
  }
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), uv = /** @type {number[]} */ ([]);
  let tris = 0;
  const kept = /** @type {Pool[]} */ ([]);
  for (const p of pools) {
    if (tris + LIGHT.sides > LIGHT.maxTriangles) break;
    const pts = ring(p);
    if (!pts) continue;
    const cx = p.x, cz = p.z, c = (/** @type {number} */ a) => col.push(p.rgb[0], p.rgb[1], p.rgb[2], a);
    for (let i = 0; i < LIGHT.sides; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % LIGHT.sides];
      pos.push(cx, hy(cz) + LIGHT.lift, cz, ax, hy(az) + LIGHT.lift, az, bx, hy(bz) + LIGHT.lift, bz); c(p.a); c(p.a); c(p.a); // wound to face up; the texture (soft in the middle, clear at the rim) gives the fall-off
      const ua = (i / LIGHT.sides) * Math.PI * 2, ub = ((i + 1) / LIGHT.sides) * Math.PI * 2; // (a round disc: the same at any turn)
      uv.push(0.5, 0.5, 0.5 + 0.5 * Math.sin(ua), 0.5 + 0.5 * Math.cos(ua), 0.5 + 0.5 * Math.sin(ub), 0.5 + 0.5 * Math.cos(ub));
      tris++;
    }
    kept.push(p);
  }
  if (!tris) return { geometry: /** @type {THREE.BufferGeometry | null} */ (null), tris: 0, pools: kept };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return { geometry: g, tris, pools: kept };
}

/** Re-lights the drawn village and lays its pools (the lazy stage calls this after the village's meshes are in the scene).
 * @param {THREE.Scene} scene @param {unknown} [tier] */
export function addLight(scene, tier) {
  const rung = wearRung(tier);
  if (rung === 'lite') return;
  for (const m of scene.children) { // the village's pieces, and the weathering laid on them (so a stain or a chip is lit like the wall it sits on)
    if (m.name.startsWith('cenoteb:') && !SKIP.has(m.name)) relight(/** @type {THREE.Mesh} */ (m).geometry, m.name.slice(8));
    else if (m.name.startsWith('cenote:wear')) relight(/** @type {THREE.Mesh} */ (m).geometry, 'wear');
  }
  const { geometry } = buildLight(rung);
  if (!geometry) return;
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, map: softDiscTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = 'cenote:light';
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 2;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  scene.add(mesh);
}

let softDisc = /** @type {THREE.DataTexture | null} */ (null);
/** One 32 x 32 soft round disc, white with an alpha that holds in the middle and fades to nothing at the rim (made in code: no canvas, no file). */
export function softDiscTexture() {
  if (softDisc) return softDisc;
  const n = 32, d = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = Math.hypot((i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5) * 2, o = (j * n + i) * 4;
    d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = Math.round(255 * (1 - sstep(0.18, 0.98, r)));
  }
  softDisc = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  softDisc.colorSpace = THREE.NoColorSpace; softDisc.magFilter = softDisc.minFilter = THREE.LinearFilter; softDisc.needsUpdate = true;
  return softDisc;
}
