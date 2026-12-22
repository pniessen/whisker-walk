// WATTLE CREEK, LANDMARK AND WALLS (beauty pass): what the big built and carved surfaces are made of. The life stage adds ONE merged, still, non-casting mesh ('wattle:walls'), seeded by place only (hash01), no clock.
//   * Leaning Rock (the landmark): hard slabs that stand out from the lips of its layers, tall buttresses of fallen-away stone down its south face, and the blocks that have dropped off and lie half sunk at its foot.
//     Every piece is anchored on a real vertex of the bluff's own surface and sunk 0.4 m into it, so none hangs; every one stays inside the wall of colliders the plan drew round the bluff.
//   * The homestead: window frames, sills and louvred shutters (the glass sits back behind them), a window on the north and east walls, a footing, fascia and gutter, a ridge cap, a corbelled chimney, a veranda deck, bearer and braces, the
//     downpipe, and the trough's raised rim and its water (it was a plain slab with the water hidden inside it).
//   LOW keeps every second piece, LITE (bare, rung 7 or more) none. Nothing here is a collider, a light, a path or a clock.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash01 as h } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import { bluffGeo } from './wattlebark.js';
import * as P from './wattleplan.js';

/** @typedef {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} Tier */
/** @typedef {{ kind: string, geo: () => THREE.BufferGeometry }} Piece */
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
const _a = new THREE.Color(), _b = new THREE.Color();
const mix = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ k) => { _a.setHex(from); _b.setHex(to); _a.lerp(_b, clamp01(k)); return [_a.r, _a.g, _a.b]; };
const toHex = (/** @type {number[]} */ c) => _a.setRGB(c[0], c[1], c[2]).getHex();
const BLUFF_PAL = [0x8f4e3a, 0xb86a45, 0xc88a60, 0xa65a3c, 0xb86a45, 0xcf9467, 0xa65a3c, 0xc27c52, 0xd19a6a]; // the bluff's own stone (wattlebark.js), layer by layer

/** 'lite' (bare, or rung 7 and more): none; 'low' (named low, no shadows, rung 3 and more): half; else 'high'. */
export function wallsLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** Wraps flat position/colour arrays as a merge-ready geometry (non-indexed, flat normals, zero uv). */
function flatGeo(/** @type {number[]} */ pos, /** @type {number[]} */ col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

// ---- the stone: an anchor on the bluff's real surface ----------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ x: number, y: number, z: number, nx: number, nz: number, a: number }} Anchor */
/** The bluff's own outermost vertex near an angle (round the footprint) and a height: a point that is really on the surface, with the outward direction there. */
function anchorAt(/** @type {Float32Array} */ p, /** @type {number} */ a, /** @type {number} */ y) {
  const R = P.LEANING_ROCK, rx = R.w / 2 - 1.4, rz = R.d / 2 - 1.0;
  let best = -1, bs = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    const t = clamp01((p[i + 1] + 0.2) / R.h), dx = p[i] - R.x - 4.5 * t * t, dz = p[i + 2] - R.z;
    const va = Math.atan2(dz / rz, dx / rx), da = Math.abs(Math.atan2(Math.sin(va - a), Math.cos(va - a))), dy = Math.abs(p[i + 1] - y);
    if (da > 0.2 || dy > 1.0) continue;
    const s = Math.hypot(dx / rx, dz / rz) - 0.5 * da - 0.3 * dy; // the outermost, then the closest
    if (s > bs) { bs = s; best = i; }
  }
  if (best < 0) return null;
  const t = clamp01((p[best + 1] + 0.2) / R.h), dx = p[best] - R.x - 4.5 * t * t, dz = p[best + 2] - R.z;
  const nx = dx / (rx * rx), nz = dz / (rz * rz), n = Math.hypot(nx, nz) || 1;
  return { x: p[best], y: p[best + 1], z: p[best + 2], nx: nx / n, nz: nz / n, a };
}

/**
 * One rounded, lumpy stone (a weathered knob, a ledge's end, a fallen block): an icosphere whose shared corners are pushed by a hash of where they are (so it stays whole), smooth-shaded like the bluff's boulders.
 * It is centred at (x, y, z), scaled (sx, sy, sz), turned so its local z points along `yaw`, and coloured by which way each corner faces: lit dust on top, dark under, moss on the shaded side, damp where it sits in the soil.
 */
function stone(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {number} */ yaw, /** @type {number} */ seed, /** @type {number} */ colour, detail = 0, lumpy = 0.28) {
  /** @type {THREE.BufferGeometry} */ let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-3);
  const p = g.attributes.position, key = (/** @type {number} */ i) => Math.round(p.getX(i) * 40) * 7 + Math.round(p.getY(i) * 40) * 13 + Math.round(p.getZ(i) * 40) * 29;
  for (let i = 0; i < p.count; i++) { const k = 1 - lumpy / 2 + lumpy * h(key(i), seed, 4); p.setXYZ(i, p.getX(i) * k * sx, p.getY(i) * k * sy, p.getZ(i) * k * sz); }
  g.rotateY(yaw);
  g.computeVertexNormals();
  const n = g.attributes.normal, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const ny = n.getY(i), sh = clamp01(0.5 + 0.9 * (n.getZ(i) * 0.6 + n.getX(i) * 0.4));
    let c = mix(colour, 0xd9b68e, clamp01(0.16 * ny * ny * (ny > 0 ? 1 : 0) + 0.05));
    if (ny < -0.2) c = c.map((v) => v * 0.6); // the underside, in shadow
    if (ny > 0.5 && h(seed, 3, 9) > 0.55) c = mix(toHex(c), 0x9aa282, 0.3); // lichen on a lit shoulder
    if (ny < 0.4 && ny > -0.3) c = mix(toHex(c), 0x5d6948, 0.22 * sh * h(seed, 6, 3)); // moss on the shaded flank
    if (p.getY(i) < -sy * 0.2 && y - sy < 0.6) c = mix(toHex(c), 0x6a3c2e, 0.4); // damp, dusty at the soil
    col.set(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.translate(x, y, z);
  const out = g.toNonIndexed();
  g.dispose();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

/** The landmark's pieces: knobs of harder stone standing out from the lips of the layers, taller stacks down the south face, and the fallen blocks half sunk at its foot. */
function rockPieces() {
  const R = P.LEANING_ROCK, src = /** @type {Float32Array} */ (bluffGeo(R).attributes.position.array), out = /** @type {Piece[]} */ ([]);
  const tb = [0, 0.1, 0.2, 0.31, 0.41, 0.53, 0.64, 0.76, 0.87, 1], cleftA = Math.PI / 2 + 0.5;
  const away = (/** @type {number} */ a) => Math.abs(Math.atan2(Math.sin(a - cleftA), Math.cos(a - cleftA))) > 0.5; // the cleft stays open
  const yawOf = (/** @type {Anchor} */ A) => Math.atan2(A.nx, A.nz); // local z along the outward direction
  // knobs on the lips of the layers: a rounded ledge end that stands out of the face (two or three side by side, a run of rounded sandstone)
  for (let i = 0; i < 22; i++) {
    const a = 0.15 + ((i * 0.618) % 1) * (Math.PI - 0.6), L = 1 + Math.floor(h(i, 5, 81) * 5);
    if (!away(a)) continue;
    const A = anchorAt(src, a, tb[L] * R.h);
    if (!A) continue;
    const w = 0.8 + 0.9 * h(i, 6, 81), hh = 0.28 + 0.2 * h(i, 7, 81), d = 0.6 + 0.4 * h(i, 8, 81);
    out.push({ kind: 'knob', geo: () => stone(A.x - A.nx * (0.1 * d), A.y + 0.1, A.z - A.nz * (0.1 * d), w, hh, d, yawOf(A), 120 + i, BLUFF_PAL[L % 9], 0, 0.3) });
  }
  // taller stacks of stone, a few, down the south face (round, leaning a little: no boards, no plates)
  for (let i = 0; i < 5; i++) {
    const a = 0.2 + (i + h(i, 1, 81) * 0.6) * (Math.PI - 0.5) / 5;
    if (!away(a)) continue;
    const A = anchorAt(src, a, 1.2 + 1.2 * h(i, 2, 81));
    if (A) out.push({ kind: 'stack', geo: () => stone(A.x - A.nx * 0.2, A.y + 1.0, A.z - A.nz * 0.2, 0.8 + 0.4 * h(i, 3, 81), 1.1 + 0.5 * h(i, 4, 81), 0.75, yawOf(A), 90 + i, BLUFF_PAL[(i % 3) * 3], 0, 0.34) });
  }
  // the fallen blocks at the foot
  const hw = R.w / 2 + 0.4 - 0.5, hd = R.d / 2 + 0.4 - 0.5;
  for (let i = 0; i < 9; i++) {
    const a = 0.1 + (i + h(i, 9, 81) * 0.7) * (Math.PI - 0.5) / 9;
    if (!away(a)) continue;
    const A = anchorAt(src, a, 0.3), r = 0.6 + 0.5 * h(i, 10, 81);
    if (!A) continue;
    const x = A.x + A.nx * (0.1 * r + 0.3 * h(i, 11, 81)), z = A.z + A.nz * (0.1 * r + 0.3 * h(i, 11, 81));
    if (((Math.abs(x - R.x) + 0.4 * r) / hw) ** 2 + ((Math.abs(z - R.z) + 0.4 * r) / hd) ** 2 > 1) continue; // inside the wall of colliders, never beyond it
    out.push({ kind: 'block', geo: () => stone(x, 0.28 * r, z, r, r * 0.75, r * 1.1, h(i, 12, 81) * 6.28, 150 + i, BLUFF_PAL[(i % 3) * 3], i % 3 === 0 ? 1 : 0, 0.3) });
  }
  return out;
}

// ---- the homestead ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
const FACES = /** @type {Record<string, { d: number, yaw: number }>} */ ({ W: { d: 1.9, yaw: -Math.PI / 2 }, E: { d: 1.9, yaw: Math.PI / 2 }, N: { d: 1.6, yaw: Math.PI }, S: { d: 1.6, yaw: 0 } });
/** A box in a wall's own terms: u along the wall, y up, n out from the wall plane; yawed to the wall. */
function onWall(/** @type {string} */ face, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ n, /** @type {number} */ du, /** @type {number} */ dy, /** @type {number} */ dn, /** @type {number} */ colour, jit = 0, /** @type {{ roll?: number }} */ o = {}) {
  const F = FACES[face], hx = P.STATION.x + 4, hz = P.STATION.z - 4, c = Math.cos(F.yaw), s = Math.sin(F.yaw);
  const off = F.d + n, g = new THREE.BoxGeometry(du, dy, dn);
  if (o.roll) g.rotateZ(o.roll);
  g.rotateY(F.yaw);
  g.translate(hx + s * off + c * u, y, hz + c * off - s * u);
  return paint(g, colour, jit);
}
/** A shutter leaf (two stiles, two slats) swung open about its hinge at wall position `hu`, on the `sx` side of its window. */
function leaf(/** @type {string} */ face, /** @type {number} */ hu, /** @type {number} */ sx) {
  const F = FACES[face], hx = P.STATION.x + 4, hz = P.STATION.z - 4, c = Math.cos(F.yaw), s = Math.sin(F.yaw), off = F.d + 0.1;
  const bx = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ hh, /** @type {number} */ col) => paint(new THREE.BoxGeometry(w, hh, 0.03).translate(sx * x, y, 0), col, y * 3);
  const g = mergeGeometries([bx(0.02, 0, 0.04, 0.96, 0x5b7a64), bx(0.38, 0, 0.04, 0.96, 0x5b7a64), bx(0.2, 0.28, 0.36, 0.2, 0x4f6c58), bx(0.2, -0.04, 0.36, 0.2, 0x56755f), bx(0.2, -0.34, 0.36, 0.2, 0x4f6c58)]);
  g.rotateY(-sx * 0.8);
  g.rotateY(F.yaw);
  g.translate(hx + s * off + c * hu, 1.4, hz + c * off - s * hu);
  return g;
}
/** One window's frame (back-set glass, frame, a mullion, a projecting sill) and, on `shut`, a louvred shutter hung open at an angle. */
function windowPieces(/** @type {string} */ face, /** @type {number} */ u, /** @type {boolean} */ glass, /** @type {number} */ shutter) {
  const FR = 0xf0e8d2, parts = [
    ...(glass ? [() => onWall(face, u, 1.4, 0.02, 0.7, 0.9, 0.06, 0x3d4a52)] : []),
    () => onWall(face, u - 0.385, 1.4, 0.1, 0.07, 1.04, 0.09, FR, 1), () => onWall(face, u + 0.385, 1.4, 0.1, 0.07, 1.04, 0.09, FR, 2),
    () => onWall(face, u, 1.92, 0.1, 0.84, 0.08, 0.09, FR, 3), () => onWall(face, u, 1.4, 0.07, 0.7, 0.04, 0.05, FR, 0),
    () => onWall(face, u, 0.94, 0.15, 0.98, 0.07, 0.2, 0xa89878, 1),
  ];
  if (shutter) parts.push(() => leaf(face, u + shutter * 0.42, shutter)); // a louvred leaf hung open on its hinge
  return parts.map((f) => ({ kind: 'window', geo: f }));
}

function houseParts() {
  const S = P.STATION, hx = S.x + 4, hz = S.z - 4, out = /** @type {Piece[]} */ ([]);
  const add = (/** @type {string} */ kind, /** @type {() => THREE.BufferGeometry} */ geo) => out.push({ kind, geo });
  for (const p of [...windowPieces('W', -0.9, false, 0), ...windowPieces('W', 0.9, false, 1), ...windowPieces('N', -0.55, true, -1), ...windowPieces('E', 0.2, true, 1)]) add('window', p.geo);
  for (const [x, z, w, d] of [[0, -1.65, 3.9, 0.1], [0, 1.65, 3.9, 0.1], [-1.95, 0, 0.1, 3.4], [1.95, 0, 0.1, 3.4]]) add('footing', () => paint(place(new THREE.BoxGeometry(w, 0.16, d), hx + x, 0.08, hz + z), 0xb9a58a, 1)); // a dusty concrete footing the boards stand on
  for (const sz of [-1, 1]) {
    add('eave', () => paint(place(new THREE.BoxGeometry(4.5, 0.16, 0.04), hx, 2.34, hz + sz * 1.97), 0xe0d6bc, 1)); // fascia board
    add('eave', () => paint(place(new THREE.BoxGeometry(4.6, 0.07, 0.1), hx, 2.43, hz + sz * 2.03), 0x9aa09c, 2)); // gutter
  }
  add('roof', () => paint(place(new THREE.BoxGeometry(4.6, 0.1, 0.24), hx, 3.43, hz), 0x7d8884)); // ridge cap
  add('chimney', () => paint(place(new THREE.BoxGeometry(0.62, 0.12, 0.62), hx + 0.4, 3.84, hz - 0.3), 0x7a5040)); // corbel
  add('chimney', () => paint(place(new THREE.BoxGeometry(0.68, 0.07, 0.68), hx + 0.4, 3.945, hz - 0.3), 0x93503a)); // cap slab
  add('chimney', () => paint(place(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 6), hx + 0.4, 4.09, hz - 0.3), 0x5d4a42)); // the flue pot
  add('chimney', () => paint(place(new THREE.BoxGeometry(0.66, 0.05, 0.66), hx + 0.4, 3.27, hz - 0.3), 0x8f9490)); // flashing
  add('pipe', () => paint(place(new THREE.CylinderGeometry(0.04, 0.04, 2.35, 5), hx + 1.93, 1.2, hz - 1.65), 0x9aa09c)); // the downpipe
  // the veranda: the bearer under the roof's edge and the end braces (no deck: the track runs up to the veranda, so nothing lies on the ground there)
  add('deck', () => paint(place(new THREE.BoxGeometry(0.12, 0.2, 4.3), hx - 3.7, 2.29, hz), 0x6e5440));
  for (const sz of [-1, 1]) add('deck', () => paint(place(new THREE.BoxGeometry(0.07, 0.6, 0.07), hx - 3.7, 2.0, hz + sz * 1.7, { pitch: sz * 0.7 }), 0x6e5440));
  // the trough: a raised rim of boards and the water that was hidden inside the slab
  const tx = S.x + 2, tz = S.z + 8;
  for (const sz of [-1, 1]) add('trough', () => paint(place(new THREE.BoxGeometry(2.46, 0.13, 0.07), tx, 0.6, tz + sz * 0.37), 0x6e5440, sz));
  for (const sx of [-1, 1]) add('trough', () => paint(place(new THREE.BoxGeometry(0.07, 0.13, 0.8), tx + sx * 1.195, 0.6, tz), 0x6e5440, sx));
  add('trough', () => paint(place(new THREE.PlaneGeometry(2.3, 0.66).rotateX(-Math.PI / 2), tx, 0.575, tz), P.LOOK.water));
  return out;
}

/** The plan: every piece with its kind; LOW keeps every second piece of each kind, LITE none. */
export function wallsPlan(level = 'high') {
  if (level === 'lite') return /** @type {Piece[]} */ ([]);
  const all = [...rockPieces(), ...houseParts()];
  if (level !== 'low') return all;
  const seen = /** @type {Record<string, number>} */ ({});
  return all.filter((p) => { seen[p.kind] = (seen[p.kind] ?? -1) + 1; return seen[p.kind] % 2 === 0; });
}
/** The merged geometry of a plan (the shutter leaf is a list of pieces). */
export function wallsGeometry(/** @type {Piece[]} */ plan) {
  const geos = plan.flatMap((p) => { const g = p.geo(); return Array.isArray(g) ? g : [g]; });
  return geos.length ? mergeGeometries(geos) : new THREE.BufferGeometry();
}

/** Adds the walls and the stone to a life object by chaining dispose onto it (every other member kept). LITE adds nothing. */
export function addWalls(/** @type {{ dispose: () => void }} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier } | undefined} */ ctx) {
  const plan = wallsPlan(wallsLevel(ctx?.tier));
  if (!plan.length || !ctx?.scene) return life;
  const geo = wallsGeometry(plan), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'wattle:walls';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const scene = ctx.scene;
  scene.add(mesh);
  let done = false;
  return {
    ...life,
    walls: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
