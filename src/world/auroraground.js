// Aurora Ice Bay beauty pass: the GROUND. The shore was one flat sheet of snow and the bay one flat sheet of ice. Now the snow is worked the way a polar shore really is:
//   * the snow field rolls and changes tint: wind-packed pale pans, blue shadowed hollows, a cool lilac where the surface is scoured (a coarse net of vertex-coloured, gently heaved snow);
//   * sastrugi, the long low ridges the wind carves, all running the same way, steep and bright on the lee side, blue in the hollows;
//   * the shading beside the trails fades out at every edge (the net's rim, the shore), and the field is lit with smooth normals, so nothing ends in a straight line;
//   * dark wind-bared gravel with frosted stones (real polar shores show dark rock where the snow blows off, and a penguin colony nests on pebbles);
//   * on the frozen bay: big flat ice plates with a pale heaped lip and a darker gap, like pack ice that froze in pieces.
// Two merged lit meshes (aurorag:snow, aurorag:stones), no light, no collider, no clock, no random number (a seeded stream), built once. LOW draws about half, LITE and bare none.
// Nothing moves, so reduced motion is the same still frame. Everything is clear of the trails, the slide groove, the landmarks and every collider (groundSpots(), terrainNodes()).
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { litMaterial } from '../render/materials.js';
import * as P from './auroraplan.js';

export const GROUND_TRI_CAP = 2500;
const SNOW = new THREE.Color(P.LOOK.snow);
const hex = (/** @type {number} */ h) => new THREE.Color(h);

/** @typedef {{ x: number, z: number, rx: number, rz: number, h: number, yaw: number, skew: number, ice: boolean }} Spot */
/** @typedef {{ tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} Ctx */
/** @typedef {{ pos: number[], col: number[] }} Bucket */

/** What a tier gets: 1 = everything, 0.5 = LOW (about half), 0 = LITE or bare (nothing). */
export function groundShare(/** @type {Ctx['tier']} */ tier) {
  const rung = tier?.rung ?? 0;
  if (tier?.bare || rung >= 7) return 0;
  return tier?.name === 'low' || tier?.shadows === false || rung >= 3 ? 0.5 : 1;
}

const noise = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k) => { const h = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return h - Math.floor(h); };
/** Smooth value noise, 0..1, one feature about `scale` metres across. */
function smooth(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ scale, /** @type {number} */ k) {
  const u = x / scale, v = z / scale, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
  const a = noise(i, j, k), b = noise(i + 1, j, k), c = noise(i, j + 1, k), d = noise(i + 1, j + 1, k);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}

// ---- where things go (pure: the same every call) -----------------------------------------------------------------------------------
const colliders = P.auroraColliders();
/** True when a round thing of radius r at (x, z) stands clear of the trails, the groove, every collider and every landmark. */
export function clear(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = P.AURORA_BOUNDS;
  if (x < B.minX + 3 + r * 0.3 || x > B.maxX - 3 - r * 0.3 || z < B.minZ + 4 || z > B.maxZ - 3) return false;
  if (P.pathGap(x, z) < r + 0.3 || P.slideGap(x, z) < r + 0.6) return false;
  if (colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + r + 0.3)) return false;
  if (Math.hypot(x - P.LOOKOUT.x, z - P.LOOKOUT.z) < P.LOOKOUT.r + r + 1.5) return false;
  if (Math.hypot(x - P.CAVE.x, z - P.CAVE.z) < P.CAVE.r + r + 3.5) return false;
  if (Math.hypot(x - P.BENCH.x, z - P.BENCH.z) < r + 2) return false;
  if (P.FLOES.some((f) => f.z > -34 && Math.hypot(f.x - x, f.z - z) < f.r + r + 0.6)) return false;
  return !P.LAMPS.some((k) => Math.hypot(k.x - x, k.z - z) < r + 0.8);
}

/** The wind: ridges run along this heading (north-west to south-east), and their steep side faces down it. */
const WIND = 0.5;

/** Spots found by seeded rejection: each new one keeps `gap` metres from the earlier ones of its kind. */
function scatter(/** @type {() => number} */ rnd, /** @type {number} */ n, /** @type {number} */ gap, /** @type {(x: number, z: number) => boolean} */ zone, /** @type {(r: () => number) => { rx: number, rz: number, h: number, yaw: number, skew: number }} */ shape) {
  /** @type {Spot[]} */ const out = [];
  for (let tries = 0; out.length < n && tries < 1500; tries++) {
    const x = -29 + rnd() * 58, z = -31 + rnd() * 62, s = shape(rnd);
    if (!zone(x, z) || !clear(x, z, Math.max(s.rx, s.rz) * 0.7) || out.some((o) => Math.hypot(o.x - x, o.z - z) < gap)) continue;
    out.push({ x, z, ...s, ice: P.onIce(x, z) });
  }
  return out;
}

const STEP = 2; // metres between berm stations
const PROFILE = Object.freeze({ at: [0.05, 0.25, 0.5, 0.78], high: [0, 0.8, 0.72, 0] }); // across a berm: metres from the trail edge, share of its crest height

/** The snow berms beside every trail: stations every STEP metres along each edge; a station that would sit on another trail, the groove or a landmark is left out, so the heap ends there. */
export function bermStations() {
  const out = [];
  let id = 0;
  for (const g of P.PATHS) {
    for (const [x1, z1, x2, z2] of g.segs) {
      id++;
      const len = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / len, uz = (z2 - z1) / len;
      for (const side of [1, -1]) {
        for (let at = 0.3, n = 0; at < len - 0.2; at += STEP, n++) {
          const along = at + (noise(id, n, side) - 0.5) * 0.5, wob = (smooth(id * 40 + along, side * 7, 2.2, 4) - 0.5) * 0.5;
          const env = smooth(id * 90 + along * side, 3, 4.5, 5), crest = Math.max(0, (env - 0.2) / 0.8) * (0.05 + 0.09 * noise(id, n, 9));
          const px = x1 + ux * along, pz = z1 + uz * along;
          const pts = PROFILE.at.map((t) => { const off = g.w / 2 + t + wob; return [px - uz * off * side, pz + ux * off * side]; });
          const ok = !P.onIce(pts[2][0], pts[2][1]) && pts.every(([x, z]) => P.pathGap(x, z) > 0.015 && P.slideGap(x, z) > 0.5 && z > -31 && z < 33.5 && Math.abs(x) < 31)
            && !colliders.some((c) => pts.some(([x, z]) => Math.hypot(c.x - x, c.z - z) < c.r + 0.4))
            && Math.hypot(pts[2][0] - P.LOOKOUT.x, pts[2][1] - P.LOOKOUT.z) > P.LOOKOUT.r + 1.2 && Math.hypot(pts[2][0] - P.CAVE.x, pts[2][1] - P.CAVE.z) > 5
            && !P.FLOES.some((f) => f.z > -34 && Math.hypot(f.x - pts[2][0], f.z - pts[2][1]) < f.r + 0.6);
          out.push({ id: id * 2 + (side > 0 ? 0 : 1), n, ok, crest, pts, ice: P.onIce(pts[2][0], pts[2][1]) });
        }
      }
    }
  }
  return out;
}

const TERRAIN = Object.freeze({ cell: 4, x0: -32, z0: -32, nx: 17, nz: 18 });
/** 0 at the net's rim, 1 three cells in: the shading fades out there instead of ending in a straight line against the plain sheet. */
const rimFade = (/** @type {number} */ i, /** @type {number} */ j) => { const t = Math.min(1, Math.min(i, TERRAIN.nx - 1 - i, j, TERRAIN.nz - 1 - j) / 3); return t * t * (3 - 2 * t); };
/** 0 on the ice, rising to 1 twelve metres inland, so the shading melts away towards the shore instead of stopping at a cell edge. */
function iceFade(/** @type {number} */ x, /** @type {number} */ z) {
  let near = 14;
  for (let d = 2; d <= 14 && near === 14; d += 2) for (let a = 0; a < 8; a++) if (P.onIce(x + Math.cos(a * 0.7854) * d, z + Math.sin(a * 0.7854) * d)) { near = d; break; }
  const t = Math.min(1, Math.max(0, (near - 2) / 12));
  return t * t * (3 - 2 * t);
}
/** The snow field's nodes: where each sits, how far the snow is heaved there (never near a trail or the ice), and its tint. */
export function terrainNodes() {
  const { cell, x0, z0, nx, nz } = TERRAIN;
  return Array.from({ length: nz }, (_, j) => Array.from({ length: nx }, (_, i) => {
    const x = x0 + i * cell, z = z0 + j * cell, tint = Math.min(1, Math.max(0, (P.pathGap(x, z) - 0.5) / 2.5)) * (!P.onIce(x, z) ? 1 : 0) * rimFade(i, j) * iceFade(x, z), free = Math.min(1, Math.max(0, (P.pathGap(x, z) - 5.5) / 4)) * (!P.onIce(x, z) && ![[4, 0], [-4, 0], [0, 4], [0, -4]].some(([dx, dz]) => P.onIce(x + dx, z + dz)) ? 1 : 0);
    const rise = free * (0.02 + 0.085 * smooth(x, z, 11, 2)) * (0.45 + 0.8 * smooth(x, z, 5, 3)), pan = smooth(x, z, 16, 6), fine = smooth(x, z, 6, 7);
    return { x, z, y: 0.006 + rise, rise, pan, fine, free, tint, ice: P.onIce(x, z) };
  }));
}

/** Every discrete spot of the ground: sastrugi, ice plates, gravel patches and stones (the berms are bermStations(), the snow's roll terrainNodes()). */
export function groundSpots() {
  const rnd = mulberry32(0xa07a6d);
  const lerp = (/** @type {number} */ a, /** @type {number} */ b) => a + (b - a) * rnd();
  const snowOnly = (/** @type {number} */ x, /** @type {number} */ z) => !P.onIce(x, z);
  const sastrugi = scatter(rnd, 30, 4.6, (x, z) => snowOnly(x, z) && P.pathGap(x, z) < 18, () => ({ rx: lerp(1.5, 2.6), rz: lerp(0.7, 1.1), h: lerp(0.14, 0.26), yaw: WIND + lerp(-0.25, 0.25), skew: lerp(0.25, 0.5) }));
  const plates = scatter(rnd, 24, 3.6, (x, z) => P.onIce(x, z) && z < 4 && P.pathGap(x, z) < 10 && P.pathGap(x, z) > 1.5, () => ({ rx: lerp(1.3, 2.3), rz: lerp(1.1, 1.8), h: 0.07, yaw: lerp(0, 3), skew: 0 }));
  const gravel = scatter(rnd, 5, 12, (x, z) => snowOnly(x, z) && P.pathGap(x, z) < 14, () => ({ rx: lerp(3.2, 4.6), rz: lerp(2.4, 3.4), h: 0.035, yaw: lerp(0, 3), skew: 0 }));
  /** @type {{ x: number, z: number, s: number, yaw: number, ice: boolean }[]} */ const stones = [];
  for (const g of gravel) {
    const k = 3 + Math.floor(rnd() * 2);
    for (let i = 0; i < k; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.8, x = g.x + Math.cos(a) * g.rx * d, z = g.z + Math.sin(a) * g.rz * d, s = lerp(0.24, 0.55);
      if (clear(x, z, s) && stones.every((o) => Math.hypot(o.x - x, o.z - z) > 0.9)) stones.push({ x, z, s, yaw: rnd() * 6, ice: false });
    }
  }
  // a ridge or plate never lies on a gravel patch (a white slab on the pale gravel read as a hard-edged lid)
  const offGravel = (/** @type {Spot} */ s) => gravel.every((g) => Math.hypot(g.x - s.x, g.z - s.z) > Math.max(g.rx, g.rz) + Math.max(s.rx, s.rz) * 0.9);
  return { sastrugi: sastrugi.filter(offGravel), plates: plates.filter(offGravel), gravel, stones };
}

/** The snow field's height at (x, z), bilinear between its nodes (so a patch laid on it follows the heave and is never buried). */
function fieldY(/** @type {ReturnType<typeof terrainNodes>} */ nodes, /** @type {number} */ x, /** @type {number} */ z) {
  const { cell, x0, z0, nx, nz } = TERRAIN, u = Math.min(nx - 1.001, Math.max(0, (x - x0) / cell)), v = Math.min(nz - 1.001, Math.max(0, (z - z0) / cell));
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
  return nodes[j][i].y * (1 - fu) * (1 - fv) + nodes[j][i + 1].y * fu * (1 - fv) + nodes[j + 1][i].y * (1 - fu) * fv + nodes[j + 1][i + 1].y * fu * fv;
}

// ---- the drawing ------------------------------------------------------------------------------------------------------------------
function addTri(/** @type {Bucket} */ b, /** @type {number[][]} */ v, /** @type {THREE.Color[]} */ c) {
  const up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]);
  const order = up >= 0 ? [0, 1, 2] : [0, 2, 1]; // wound to face up
  for (const i of order) { b.pos.push(...v[i]); b.col.push(c[i].r, c[i].g, c[i].b); }
}

/** A low dome (or ridge, or flat-topped plate): `rad` and `prof` give each ring's radius and height share; `cols` each ring's colour; `skew` pushes the crest to one end. */
function dome(/** @type {Bucket} */ b, /** @type {Spot} */ s, /** @type {{ segs: number, rad: number[], prof: number[], cols: THREE.Color[], y0: number, tone: number }} */ o) {
  const ca = Math.cos(s.yaw), sa = Math.sin(s.yaw), R = o.rad.length - 1;
  const vert = (/** @type {number} */ ring, /** @type {number} */ k) => {
    const a = (k / o.segs) * Math.PI * 2 + noise(s.x, s.z, ring) * 0.3, r = o.rad[ring] * (ring === R ? 0.9 + 0.2 * noise(s.x + k, s.z, 5) : ring ? 0.85 + 0.3 * noise(s.x, s.z + k, 6) : 0);
    const lx = Math.cos(a) * r, lz = Math.sin(a) * r;
    const y = o.y0 + s.h * o.prof[ring] * Math.max(0, 1 + s.skew * Math.cos(a) * (ring ? 1 : 0)) * (0.85 + 0.3 * noise(s.x + ring, s.z + k, 7));
    const col = o.cols[ring].clone().multiplyScalar(1 - o.tone + 2 * o.tone * noise(s.x + k, s.z + ring, 8));
    return { p: [s.x + (lx * s.rx) * ca + (lz * s.rz) * sa, y, s.z - (lx * s.rx) * sa + (lz * s.rz) * ca], col };
  };
  const centre = vert(0, 0);
  for (let k = 0; k < o.segs; k++) {
    const a = vert(1, k), c = vert(1, (k + 1) % o.segs);
    addTri(b, [centre.p, a.p, c.p], [centre.col, a.col, c.col]);
    for (let ring = 1; ring < R; ring++) {
      const p = vert(ring, k), q = vert(ring, (k + 1) % o.segs), r2 = vert(ring + 1, k), t = vert(ring + 1, (k + 1) % o.segs);
      addTri(b, [p.p, r2.p, q.p], [p.col, r2.col, q.col]);
      addTri(b, [q.p, r2.p, t.p], [q.col, r2.col, t.col]);
    }
  }
}

/** Wind-bared gravel: a round, almost flat patch that follows the snow's heave. Pale grit in the middle, and every ring after it is nearer the snow's own colour, the rim exactly it, so the edge melts away
 *  (no dark pool, no spokes, no straight rim). A little speckle comes from a smooth noise, never from one ray to the next. */
function gravelPatch(/** @type {Bucket} */ b, /** @type {Spot} */ s, /** @type {ReturnType<typeof terrainNodes>} */ nodes) {
  const SEGS = 14, RAD = [0, 0.35, 0.65, 0.85, 1], LIFT = [0.024, 0.02, 0.016, 0.013, 0.01];
  const cols = [hex(0x98a2ad), hex(0xaab4bf), hex(0xc0cad6), hex(0xd0dcea), SNOW];
  const ca = Math.cos(s.yaw), sa = Math.sin(s.yaw);
  const vert = (/** @type {number} */ ring, /** @type {number} */ k) => {
    const a = (k / SEGS) * Math.PI * 2, r = RAD[ring] * (1 + 0.05 * Math.sin(a * 3 + s.x) + 0.04 * Math.sin(a * 5 + s.z)); // a gently lobed round, not a polygon
    const lx = Math.cos(a) * r * s.rx, lz = Math.sin(a) * r * s.rz, x = s.x + lx * ca + lz * sa, z = s.z - lx * sa + lz * ca;
    const speck = 1 + (ring < 4 ? 0.1 * (smooth(x, z, 0.6, 11) - 0.5) * (1 - ring * 0.2) : 0);
    return { p: [x, fieldY(nodes, x, z) + LIFT[ring], z], col: cols[ring].clone().multiplyScalar(speck) };
  };
  const c0 = vert(0, 0);
  for (let k = 0; k < SEGS; k++) {
    const a = vert(1, k), c = vert(1, (k + 1) % SEGS);
    addTri(b, [c0.p, a.p, c.p], [c0.col, a.col, c.col]);
    for (let ring = 1; ring < RAD.length - 1; ring++) {
      const p = vert(ring, k), q = vert(ring, (k + 1) % SEGS), r2 = vert(ring + 1, k), t = vert(ring + 1, (k + 1) % SEGS);
      addTri(b, [p.p, r2.p, q.p], [p.col, r2.col, q.col]);
      addTri(b, [q.p, r2.p, t.p], [q.col, r2.col, t.col]);
    }
  }
}

/** A stone: a squashed icosahedron, frosted on top and dark at the foot, half sunk in the gravel. */
function stone(/** @type {Bucket} */ b, /** @type {{ x: number, z: number, s: number, yaw: number }} */ s, /** @type {number} */ i) {
  const g = new THREE.IcosahedronGeometry(1, 0), pos = g.attributes.position;
  const rock = [hex(0x3c4452), hex(0x4f5a6a), hex(0x66717f)], top = hex(0xe6eff9), tint = rock[i % 3];
  const ca = Math.cos(s.yaw), sa = Math.sin(s.yaw);
  /** @type {number[][]} */ const v = [];
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k), j = 0.78 + 0.4 * noise(Math.round(x * 50), Math.round(z * 50) + i, Math.round(y * 50));
    const lx = x * j * s.s * 1.25, lz = z * j * s.s * 0.9;
    v.push([s.x + lx * ca + lz * sa, Math.max(0.01, y * j * s.s * 0.7 + s.s * 0.2), s.z - lx * sa + lz * ca]);
  }
  for (let k = 0; k < v.length; k += 3) {
    const cols = [0, 1, 2].map((q) => (v[k + q][1] > s.s * 0.55 ? tint.clone().lerp(top, 0.75) : v[k + q][1] > s.s * 0.3 ? tint.clone().lerp(top, 0.18) : tint.clone().multiplyScalar(0.8)));
    addTri(b, [v[k], v[k + 1], v[k + 2]], cols);
  }
  g.dispose();
}

const HOLLOW = hex(0x86a3d0), PAN = hex(0xf1f3fa), LILAC = hex(0xc8cfe6), CLEAN = hex(0xdbe8f6);
/** The snow field: a net of 4 m cells, heaved and tinted; the rim of the net is the plain snow colour at height zero so it meets the old sheet without a seam. `stride` 2 is LOW. */
function field(/** @type {Bucket} */ b, /** @type {number} */ stride) {
  const nodes = terrainNodes(), { nx, nz } = TERRAIN;
  const col = (/** @type {ReturnType<typeof terrainNodes>[number][number]} */ n) => {
    const t = SNOW.clone();
    t.lerp(n.pan > 0.5 ? PAN : HOLLOW, Math.min(1, Math.abs(n.pan - 0.5) * 4) * 1.05 * n.tint);
    t.lerp(LILAC, Math.max(0, n.fine - 0.55) * 2.4 * n.tint);
    return t.multiplyScalar(1 - 0.07 * n.free + 0.12 * n.rise / 0.13);
  };
  for (let j = 0; j + stride < nz; j += stride) {
    for (let i = 0; i + stride < nx; i += stride) {
      const q = [nodes[j][i], nodes[j][i + stride], nodes[j + stride][i], nodes[j + stride][i + stride]];
      if (q.some((n) => n.ice) || P.onIce((q[0].x + q[3].x) / 2, (q[0].z + q[3].z) / 2)) continue;
      const v = q.map((n) => [n.x, n.y, n.z]), c = q.map(col);
      addTri(b, [v[0], v[2], v[1]], [c[0], c[2], c[1]]);
      addTri(b, [v[1], v[2], v[3]], [c[1], c[2], c[3]]);
    }
  }
}

/** The snow field's own normals follow the heaved surface smoothly (the flat per-triangle ones showed the net as straight-edged facets); the first `count` vertices of the bucket are the field. */
function smoothFieldNormals(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ count) {
  const nodes = terrainNodes(), { nx, nz, cell, x0, z0 } = TERRAIN, p = g.attributes.position, nrm = g.attributes.normal;
  const y = (/** @type {number} */ i, /** @type {number} */ j) => nodes[Math.min(nz - 1, Math.max(0, j))][Math.min(nx - 1, Math.max(0, i))].y;
  for (let k = 0; k < count; k++) {
    const i = Math.round((p.getX(k) - x0) / cell), j = Math.round((p.getZ(k) - z0) / cell);
    const gx = (y(i + 1, j) - y(i - 1, j)) / (2 * cell), gz = (y(i, j + 1) - y(i, j - 1)) / (2 * cell), len = Math.hypot(gx, 1, gz);
    nrm.setXYZ(k, -gx / len, 1 / len, -gz / len);
  }
}

/** Vertices `from`..`to` share one smooth normal wherever they share a place (the ridges' flat facets showed as straight edges and points). */
function smoothRangeNormals(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ from, /** @type {number} */ to) {
  const p = g.attributes.position, nrm = g.attributes.normal, sum = new Map(), key = (/** @type {number} */ k) => `${Math.round(p.getX(k) * 200)},${Math.round(p.getY(k) * 200)},${Math.round(p.getZ(k) * 200)}`;
  for (let k = from; k < to; k++) { const a = sum.get(key(k)) ?? [0, 0, 0]; a[0] += nrm.getX(k); a[1] += nrm.getY(k); a[2] += nrm.getZ(k); sum.set(key(k), a); }
  for (let k = from; k < to; k++) { const a = sum.get(key(k)), l = Math.hypot(a[0], a[1], a[2]) || 1; nrm.setXYZ(k, a[0] / l, a[1] / l, a[2] / l); }
}

/** One merged mesh from a bucket. */
function toMesh(/** @type {Bucket} */ b, /** @type {string} */ name) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 }));
  m.name = name;
  m.castShadow = false;
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  return m;
}

/** The ground as an area-life piece: { update(), dispose(), meshes, triangles } or null when the tier gets none. */
export function createGround(/** @type {{ scene: THREE.Scene, tier?: Ctx['tier'] }} */ ctx) {
  const share = groundShare(ctx.tier);
  if (!share) return null;
  const stride = share >= 1 ? 1 : 2, keep = (/** @type {unknown} */ _v, /** @type {number} */ i) => stride === 1 || i % 2 === 0, S = groundSpots();
  const y0 = (/** @type {Spot} */ s) => (s.ice ? 0.009 : 0.003);
  /** @type {Bucket} */ const snow = { pos: [], col: [] }, rock = { pos: [], col: [] };
  field(snow, stride);
  const fieldVerts = snow.pos.length / 3;
  const nodes = terrainNodes();
  S.gravel.filter(keep).forEach((s) => gravelPatch(rock, s, nodes)); // wind-bared grit: pale gravel that melts into the snow all the way round
  S.plates.filter(keep).forEach((s, i) => { // pack ice: a flat plate, a pale heaped lip, a darker gap round it
    const top = [0x9cc8e6, 0x6aaad4, 0xb4d6ee][i % 3];
    dome(snow, s, { segs: 6, rad: [0, 0.6, 0.86, 1], prof: [0.7, 0.75, 1, 0], cols: [hex(top), hex(top), hex(0xd4eaf8), hex(0x3d7cae)], y0: y0(s), tone: 0.03 });
  });
  const ridgeFrom = snow.pos.length / 3;
  const rim = SNOW.clone().multiplyScalar(0.95); // the wind's ridges: low, round-ended and smooth-lit, and every ring is nearer the snow's own colour, the rim exactly it (no blue edge, no hard point, no white slab)
  S.sastrugi.filter(keep).forEach((s) => dome(snow, s, { segs: 10, rad: [0, 0.55, 1], prof: [1, 0.6, 0], cols: [hex(0xeef4fb), hex(0xe2ebf6), rim], y0: s.ice ? y0(s) : fieldY(nodes, s.x, s.z) - 0.004, tone: 0.02 }));
  const ridgeTo = snow.pos.length / 3;
  S.stones.filter(keep).forEach((s, i) => stone(rock, s, i));
  const meshes = [toMesh(snow, 'aurorag:snow'), toMesh(rock, 'aurorag:stones')];
  smoothFieldNormals(meshes[0].geometry, fieldVerts);
  smoothRangeNormals(meshes[0].geometry, ridgeFrom, ridgeTo);
  for (const m of meshes) ctx.scene.add(m);
  return {
    meshes,
    triangles: meshes.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0),
    update() {},
    dispose() {
      for (const m of meshes) { ctx.scene.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
    },
  };
}
