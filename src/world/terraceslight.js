// Andean Terraces beauty pass: light and colour. The place was lit by one flat colour per terrace; this gives it sun and shade.
//   One merged, see-through-at-the-edges mesh ('terraces-lc:light', one draw call, no collider, no light, no motion: reduced motion is the same still frame, about 450 triangles):
//     the cool shade at the foot of every dry-stone face (the sun stands in the north-west, so the faces you climb look south into their own shade), a soft shade round the maize store (longer to the south-east),
//     under the standing stone and round the pen's stones, and broad, soft patches of warm sun and cool hollow on the grass of the terraces. Every piece is a soft fan or band that fades to nothing at its rim.
//   And a re-colouring of what the stage already drew (no triangle, no vertex moved): warm sunlit faces and cooler shaded ones, a deeper foot on every wall and block, sun-warmed tops, ichu tufts darker at the root and gold at the tip,
//     and the hard-edged dry-grass discs blended back into the grass so the soft patches carry the variety.
// Seeded only (hash01): the same light every walk. Nothing is placed on a collider, a flight, the bridge, the pool or a place of interest. LOW keeps half of the pieces and all of the re-colouring, LITE (bare) none of it.
// Called by the stage's life hook with the tier (terracesstageb.js). No random number, no clock.
import * as THREE from 'three';
import * as P from './terracesplan.js';
import { hash01 } from './hashmath.js';
import { tierLevel } from './terracesrockbark.js';

const L = P.LOOK;
export const LC = Object.freeze({ mesh: 'terraces-lc:light', triangles: 500 });

/** A seeded number in 0..1 for the i-th patch of a slab (the salts spread apart, so one patch's numbers do not follow each other). */
const H = (/** @type {number} */ i, /** @type {{ y: number, x1: number }} */ k, /** @type {number} */ s) => hash01(i * 17.31 + k.y * 3.7, s * 5.17 + k.x1 * 0.37, 330 + s * 11);
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);
const SUN = new THREE.Vector3(-36, 15, -24).normalize(); // rig.js's sun: the light comes from the north-west and shadows fall to the south-east
const DOWN = Object.freeze({ x: 0.83, z: 0.55 }); // the horizontal direction a shadow falls
const LIFT = 0.07; // over the ground (the path quads stand at 0.04)
const SHADE = [0.2, 0.2, 0.3], SUNNY = [1, 0.8, 0.34], HOLLOW = [0.22, 0.3, 0.28];

// ---- the geometry builder: positions, colours with alpha, indices ------------------------------------------------------------------------------------------
/** @returns {{ pos: number[], col: number[], idx: number[], v: (x: number, y: number, z: number, rgb: number[], a: number) => number, tri: (a: number, b: number, c: number) => void }} */
function builder() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  return { pos, col, idx, v: (x, y, z, rgb, a) => { pos.push(x, y, z); col.push(rgb[0], rgb[1], rgb[2], a); return pos.length / 3 - 1; }, tri: (a, b, c) => { idx.push(a, b, c); } };
}
/** @typedef {ReturnType<typeof builder>} B */

/** A soft round patch: a fan from a centre of `a` alpha to a rim of none; an ellipse of radii rx, rz turned by `yaw`. */
function fan(/** @type {B} */ B, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number[]} */ rgb, /** @type {number} */ a, sides = 14) {
  const c = B.v(x, y, z, rgb, a), cs = Math.cos(yaw), sn = Math.sin(yaw), ring = [];
  for (let i = 0; i < sides; i++) {
    const t = (i / sides) * Math.PI * 2, u = Math.cos(t) * rx, w = Math.sin(t) * rz;
    ring.push(B.v(x + u * cs + w * sn, y, z - u * sn + w * cs, rgb, 0));
  }
  for (let i = 0; i < sides; i++) B.tri(c, ring[(i + 1) % sides], ring[i]);
}

/** Every flight's face and the gap: the x spans of a face where the lower terrace has ground a shade can lie on. */
function footRuns(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ zFace) {
  /** @type {number[][]} */
  let runs = [[x0 + 0.5, x1 - 0.5]];
  /** @type {number[][]} */
  const cuts = [];
  for (const f of P.STAIRS) if (Math.abs(f.z1 - zFace) < 0.01) cuts.push([f.x0 - f.w / 2 - 0.5, f.x0 + f.w / 2 + 0.5]); // the flight, with the rail walls
  if (zFace === P.GAP.z1 || zFace === P.GAP.z0) cuts.push([P.GAP.x0 - 0.3, P.GAP.x1 + 0.3]); // the gap: no ground
  for (const [c0, c1] of cuts) runs = runs.flatMap(([a, b]) => (c1 <= a || c0 >= b ? [[a, b]] : [[a, Math.max(a, c0)], [Math.min(b, c1), b]].filter(([p, q]) => q - p > 0.8)));
  return runs;
}

/** The cool shade lying on the lower terrace at the foot of a south-facing dry-stone face: darkest at the stone, gone a metre out. */
function footShades(/** @type {B} */ B, /** @type {number} */ level) {
  let n = 0;
  for (const k of P.SLABS) {
    if (k.id === 't1') continue;
    const y = k.y - P.RISE + LIFT;
    for (const [a, b] of footRuns(k.x0, k.x1, k.z1)) {
      const segs = Math.max(1, Math.round((b - a) / 4.2));
      /** @type {number[][]} */ const col = [];
      for (let i = 0; i <= segs; i++) {
        const x = a + ((b - a) * i) / segs, edge = i === 0 || i === segs, g = (0.62 + 0.38 * hash01(Math.round(x * 4), Math.round(k.y * 10), 301)) * (edge ? 0.35 : 1);
        col.push([B.v(x, y, k.z1 + 0.02, SHADE, 0.55 * g), B.v(x, y, k.z1 + 0.6 + 0.3 * g, SHADE, 0.26 * g), B.v(x, y, k.z1 + 1.5 + 0.6 * g, SHADE, 0)]);
      }
      for (let i = 0; i < segs; i++) {
        if (!keep(n++, level)) continue;
        for (let r = 0; r < 2; r++) { B.tri(col[i][r], col[i][r + 1], col[i + 1][r]); B.tri(col[i + 1][r], col[i][r + 1], col[i + 1][r + 1]); }
      }
    }
  }
}

/** A band round a ring of stone (an arc), darkest on the ring and fading to both sides; shifted to the south-east so the shade falls with the sun. */
function ringShade(/** @type {B} */ B, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ y, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ r2, /** @type {number} */ a, /** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ segs, /** @type {number} */ level) {
  /** @type {number[][]} */ const rows = [];
  for (let i = 0; i <= segs; i++) {
    const t = from + ((to - from) * i) / segs, c = Math.cos(t), s = Math.sin(t), fall = Math.max(0, c * DOWN.x + s * DOWN.z); // fall: how far this part faces the shade side
    const g = 0.7 + 0.3 * hash01(i, Math.round(cx), 311), edge = i === 0 || i === segs ? 0.4 : 1;
    const out = (/** @type {number} */ r) => B.v(cx + c * r, y, cz + s * r, SHADE, 0);
    rows.push([B.v(cx + c * r0, y, cz + s * r0, SHADE, a * (0.55 + 0.45 * fall) * g * edge), B.v(cx + c * (r1 + 0.5 * fall), y, cz + s * (r1 + 0.5 * fall), SHADE, a * 0.5 * (0.5 + 0.5 * fall) * g * edge), out(r2 + 0.9 * fall)]);
  }
  for (let i = 0; i < segs; i++) {
    if (!keep(i, level)) continue;
    for (let r = 0; r < 2; r++) { B.tri(rows[i][r], rows[i][r + 1], rows[i + 1][r]); B.tri(rows[i + 1][r], rows[i][r + 1], rows[i + 1][r + 1]); }
  }
}

/** Places of interest and the plan's anchors (a patch never lies on one). */
const keepClear = () => [...P.TERRACES_POIS, ...Object.values(P.ANCHORS)];

/** The distance from (x, z) to the worn path from `a` (the spawn) to a flight's foot. */
function segDist(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }} */ a, /** @type {{ x0: number, z0: number }} */ f) {
  const dx = f.x0 - a.x, dz = f.z0 - a.z, t = clamp01(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz));
  return Math.hypot(x - (a.x + t * dx), z - (a.z + t * dz));
}

/** Broad soft patches on the grass of the terraces: warm where the sun lies, cool in the hollows. Seeded, clear of every collider, flight, the bridge, the pool, a place of interest and the first path. */
export function patchPlan() {
  const cols = P.terracesColliders(), clear = keepClear();
  /** @type {{ x: number, z: number, y: number, rx: number, rz: number, yaw: number, warm: boolean }[]} */
  const out = [];
  for (const k of P.SLABS) {
    const w = k.x1 - k.x0, d = k.z1 - k.z0, cap = k.id === 't1' ? 7 : k.id === 't2' ? 3 : 1, cellX = w / Math.max(1, Math.round(w / 11)), rows = Math.max(1, Math.round(d / 6)), cellZ = d / rows;
    let got = 0;
    for (let i = 0; i < Math.round(w / cellX) * rows && got < cap; i++) { // a jittered grid of cells, each tried once
      const rx = 2.8 + 1.8 * H(i, k, 321), rz = rx * (0.55 + 0.25 * H(i, k, 322));
      const x = k.x0 + cellX * (Math.floor(i / rows) + 0.2 + 0.6 * H(i, k, 323)), z = k.z0 + cellZ * ((i % rows) + 0.2 + 0.6 * H(i, k, 324));
      const m = k.id === 't1' ? -1.2 : 0.9; // the water terrace's body runs 2 m past its edge, so a soft patch may lean over it
      if (x - rx < k.x0 + m || x + rx > k.x1 - m || z - rz < k.z0 + 0.9 || z + rz > k.z1 - m) continue;
      const near = (/** @type {{ x: number, z: number }} */ p, /** @type {number} */ m) => Math.hypot(x - p.x, z - p.z) < m;
      if (cols.some((c) => near(c, c.r + 0.8)) || clear.some((p) => near(p, 2.6))) continue;
      if (near(P.POOL, P.POOL.r * 1.25 + 1.5)) continue;
      if (P.STAIRS.some((f) => Math.abs(x - f.x0) < f.w + 1 && z > Math.min(f.z0, f.z1) - 1.5 && z < Math.max(f.z0, f.z1) + 1.5)) continue;
      if (Math.abs(z - P.BRIDGE.z) < P.BRIDGE.w + 1.5 && x > P.BRIDGE.x0 - 1.5 && x < P.BRIDGE.x1 + 1.5) continue;
      if (segDist(x, z, P.TERRACES_SPAWN, P.STAIRS[0]) < 2.4) continue; // the worn path from the spawn to the first flight
      got++;
      out.push({ x, z, y: k.y, rx, rz, yaw: (H(i, k, 325) - 0.5) * 1.2, warm: out.length % 3 !== 1 });
    }
  }
  return out;
}

/** The pieces for a tier level, as one geometry (or null). */
export function lightGeometry(/** @type {number} */ level) {
  if (level <= 0) return null;
  const B = builder(), S = P.STORE, T = P.STANDING_STONE, PN = P.PEN;
  footShades(B, level);
  // the maize store: shade round the whole foot of the wall, longer to the south-east (the door, in the west, stays in the sun)
  const sy = 1.2 + LIFT;
  ringShade(B, S.x, S.z, sy, S.r + 0.15, S.r + 0.55, S.r + 1.0, 0.36, 0, Math.PI * 2, 24, level);
  // the standing stone: a long soft oval falling south-east, and a short one under its ring of rocks
  if (level >= 1) {
    fan(B, T.x + 0.5, 2.4 + LIFT, T.z + 0.34, 1.7, 0.85, -Math.atan2(DOWN.z, DOWN.x), SHADE, 0.3);
    fan(B, T.x, 2.4 + LIFT, T.z, 1.7, 1.55, 0, SHADE, 0.16);
  }
  // the pen: the shade of its ring of stones (the gap faces south)
  ringShade(B, PN.x, PN.z, 3.6 + LIFT, PN.r - 0.55, PN.r + 0.1, PN.r + 0.7, 0.4, Math.PI / 2 + PN.gap / 2, Math.PI / 2 + 2 * Math.PI - PN.gap / 2, 18, level);
  // sun and hollow: broad soft patches on the grass
  patchPlan().forEach((p, i) => {
    if (p.warm || !keep(i, level)) return; // round two: the sun patches are out, only the cool hollows stay
    fan(B, p.x, p.y + LIFT, p.z, p.rx, p.rz, p.yaw, p.warm ? SUNNY : HOLLOW, p.warm ? 0.46 : 0.3, 14);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 4));
  g.setIndex(B.idx);
  return g;
}

// ---- the re-colouring (no triangle) ---------------------------------------------------------------------------------------------------------------------
const _c = new THREE.Color(), _g = new THREE.Color(L.grass);
const levelUnder = (/** @type {number} */ y) => { let best = 0; for (const v of P.TERRACE_LEVELS) if (v <= y + 0.03) best = v; return best; };

/** @typedef {'stone' | 'plaster' | 'tufts' | 'dry'} Kind */
/** Warm sunlit faces, cool shaded ones, a deeper foot, sun-warmed tops; ichu dark at the root; the dry discs blended into the grass. By each vertex's own normal and height (the pieces are merged in world space). */
export function tone(/** @type {THREE.Mesh} */ mesh, /** @type {Kind} */ kind) {
  const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color;
  if (!pos || !nor || !col) return;
  for (let i = 0; i < pos.count; i++) {
    _c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    const y = pos.getY(i), h = y - levelUnder(y);
    if (kind === 'dry') _c.lerp(_g, 0.3);
    else if (kind === 'tufts') { const k = clamp01(h / 0.55); _c.multiplyScalar(0.66 + 0.5 * k); _c.r *= 1 + 0.08 * k; _c.b *= 1 - 0.12 * k; }
    else {
      const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i), lit = nx * SUN.x + ny * SUN.y + nz * SUN.z; // -1 .. 1
      if (ny > 0.5) { _c.r *= 1.16; _c.g *= 1.09; _c.b *= 0.9; } // tops take the sun
      else if (lit > 0) { const t = clamp01(lit / 0.7); _c.r *= 1 + 0.34 * t; _c.g *= 1 + 0.18 * t; _c.b *= 1 - 0.08 * t; } // lit faces: warm and bright
      else { const t = clamp01(-lit / 0.55); _c.r *= 1 - 0.153 * t; _c.g *= 1 - 0.127 * t; _c.b *= 1 - 0.067 * t; } // shaded faces: a little darker and cooler (blue holds)
      if (ny < 0.5) { const f = clamp01(h / 0.6); _c.multiplyScalar(kind === 'plaster' ? 0.91 + 0.09 * f : 0.85 + 0.15 * f); } // deeper where it meets the ground
    }
    col.setXYZ(i, Math.min(1, _c.r), Math.min(1, _c.g), Math.min(1, _c.b));
  }
  col.needsUpdate = true;
}

const RECOLOUR = /** @type {[string, Kind][]} */ ([['terraces:courses', 'stone'], ['terraces:coping', 'stone'], ['terraces:steps', 'stone'], ['terraces:rocks', 'stone'], ['terraces:hut', 'plaster'], ['terraces:thatch', 'stone'], ['terraces:tufts', 'tufts'], ['terraces:dry', 'dry']]);

/** Adds the light to the scene and re-colours the old (once, when the walk starts); LITE does neither. Returns the meshes it added. */
export function apply(/** @type {THREE.Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level <= 0 || scene.getObjectByName(LC.mesh)) return [];
  for (const [name, kind] of RECOLOUR) { const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(name)); if (m) tone(m, kind); }
  const geo = lightGeometry(level);
  if (!geo) return [];
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new THREE.Mesh(geo, mat);
  m.name = LC.mesh;
  m.castShadow = false;
  m.receiveShadow = false;
  m.renderOrder = 1;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true, noCast: true });
  scene.add(m);
  return [m];
}
