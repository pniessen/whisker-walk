// =============================================================================
// THE SEASIDE'S NATURE CORNERS (beauty pass, 2026-12-22). Three small scenes on the dry sand a few metres from the boardwalk's kerb, at the cat's height,
// each one thing a child can name, with marram grass rooted at its foot (the plant kit, olive-straw on the pale sand):
//   driftwood  a long bleached log half sunk in the sand, grain painted into its surface (silver, with dark cracks), its root end split into
//              stubs, a few barnacle cones and cockle shells where it meets the sand
//   stump      an upright weathered root-stump with buttress roots running out into the sand
//   nest       a gull's nest in the marram: a woven bowl of dry grass and weed with three speckled eggs, a short log beside it, shells at its foot
// Everything is ONE merged vertex-coloured mesh (one draw call) plus the kit's one grass draw; no light, no collider, nothing hangs: every piece is
// sunk into the sand or rests on it. Seeded only (hash01 of the place), no Math.random, no clock of its own. LOW draws the first rank (driftwood and nest), LITE
// none; the kit grass thins itself. Reduced motion: the kit holds one still frame, the wood and eggs never move.
// Part of the Seaside's chunk (seasidelife.js makes it with the walk's life, so the world's own files stay as they were).
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { makeGrassClump, tierName } from './natureplant.js';
import { withLocalUuids } from './localuuids.js';

/** @typedef {{ id: string, rank: number, x: number, z: number, yaw: number, len?: number, marram: number[][] }} Corner */
/** The three corners, hand-placed 1.5 to 4 m from the boardwalk's kerb (x 18), clear of the towel, the umbrella, the billboard and the castles. Yaw turns the log's long axis (local +x). */
export const SEASIDE_CORNERS = Object.freeze(/** @type {readonly Corner[]} */ ([
  { id: 'driftwood', rank: 0, x: 15.9, z: 39.7, yaw: 0.64, len: 2.5, marram: [[14.75, 41.0], [17.1, 38.35]] },
  { id: 'stump', rank: 1, x: 13.9, z: 37.0, yaw: 0.3, marram: [[14.45, 36.6]] },
  { id: 'nest', rank: 0, x: 14.75, z: 31.1, yaw: 1.3, len: 1.5, marram: [[15.9, 31.3], [13.9, 31.5]] },
]));
/** The sand's dusk tint (seaside.js SAND_DUSK_TINT, copied: that file imports this one's life), so the pale wood dims with the beach and never glows under a night sky. */
const DUSK_TINT = Object.freeze({ desat: 0.3, dark: 0.54, cool: Object.freeze([0.9, 0.97, 1.1]) });
/** Where a corner's own pieces reach, for the checks (metres from its x, z). */
export const CORNER_REACH = 1.6;

const _c = new THREE.Color();
/** @param {number} hex @param {number} k */
const shade = (hex, k) => { _c.setHex(hex); return [_c.r * k, _c.g * k, _c.b * k]; };
/** @param {number[]} a @param {number[]} b @param {number} k */
const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** A smooth indexed piece with the four attributes every piece shares. @param {number[]} pos @param {number[]} col @param {number[]} idx */
function finish(pos, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

/**
 * A tube along a path: rings of `around` points, the radius from `radius(ring, angle)`, the colour from `colour(ring, around index)`. Both ends are closed with a centre point
 * (a radius of 0 makes a point). `ref` is the up the rings are turned by.
 * @param {number[][]} pts @param {number} around @param {(i: number, a: number) => number} radius @param {(i: number, k: number) => number[]} colour @param {number[]} [capCol]
 */
function tube(pts, around, radius, colour, capCol) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const n = pts.length, T = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    U.crossVectors(T, Math.abs(T.y) > 0.92 ? side : up).normalize();
    V.crossVectors(T, U).normalize();
    for (let k = 0; k < around; k++) {
      const ang = (k / around) * Math.PI * 2, r = radius(i, ang), cs = Math.cos(ang) * r, sn = Math.sin(ang) * r;
      pos.push(pts[i][0] + U.x * cs + V.x * sn, pts[i][1] + U.y * cs + V.y * sn, pts[i][2] + U.z * cs + V.z * sn);
      col.push(...colour(i, k));
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < around; k++) {
    const a = i * around + k, b = i * around + ((k + 1) % around), c = a + around, d = b + around;
    idx.push(a, b, c, b, d, c);
  }
  for (const [ring, flip] of /** @type {[number, boolean][]} */ ([[0, true], [n - 1, false]])) {
    const mid = pos.length / 3;
    pos.push(...pts[ring]); col.push(...(capCol ?? colour(ring, 0)));
    for (let k = 0; k < around; k++) {
      const a = ring * around + k, b = ring * around + ((k + 1) % around);
      idx.push(...(flip ? [mid, a, b] : [mid, b, a]));
    }
  }
  return finish(pos, col, idx);
}

/** A bowl, dome or cone turned about the vertical: profile points [radius, height] bottom to top. @param {number[][]} prof @param {number} around @param {(j: number, k: number) => number[]} colour */
function lathe(prof, around, colour) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  for (let j = 0; j < prof.length; j++) for (let k = 0; k < around; k++) {
    const ang = (k / around) * Math.PI * 2;
    pos.push(Math.cos(ang) * prof[j][0], prof[j][1], Math.sin(ang) * prof[j][0]);
    col.push(...colour(j, k));
  }
  for (let j = 0; j < prof.length - 1; j++) for (let k = 0; k < around; k++) {
    const a = j * around + k, b = j * around + ((k + 1) % around), c = a + around, d = b + around;
    idx.push(a, c, b, b, c, d);
  }
  return finish(pos, col, idx);
}

/** @param {THREE.BufferGeometry} g @param {number} yaw @param {number} x @param {number} y @param {number} z */
const place = (g, yaw, x, y, z) => g.rotateY(yaw).translate(x, y, z);

// --- the wood ---------------------------------------------------------------
const WOOD_LIGHT = 0xe4d9c0, WOOD_MID = 0xc9bca0, WOOD_DARK = 0x5c4c38;
/** The grain of weathered driftwood, painted: lengthwise streaks by the angle (the same column keeps its colour all along), a slow change along it, dark cracks in a few columns, the sand-wet foot darker. @param {number} seed @param {number} around */
function woodColour(seed, around) {
  return (/** @type {number} */ i, /** @type {number} */ k) => {
    const streak = hash01(k, 3.1, seed), fine = hash01(k * 3 + 1, 5.7, seed), check = hash01(i, k * 1.3, seed + 8), slow = hash01(Math.floor(i / 2), k * 0.37, seed + 4);
    let c = lerp3(shade(WOOD_MID, 0.85), shade(WOOD_LIGHT, 1.1), streak > 0.5 ? 0.55 + 0.45 * slow : 0.45 * slow); // pale silver ridges beside darker grey-brown ones
    if (fine > 0.66) c = lerp3(c, shade(WOOD_DARK, 1), 0.7); // the dark cracks, one column wide, the whole length
    if (check > 0.8) c = lerp3(c, shade(WOOD_DARK, 1), 0.6); // short checks across the grain
    const low = Math.sin((k / around) * Math.PI * 2); // the underside (ring angle a is down by sin a for a log along +x)
    return low > 0.5 ? c.map((v) => v * 0.9) : c;
  };
}
/** A log lying along local +x, half sunk, centred on its own middle. @param {number} len @param {number} r0 @param {number} r1 @param {number} seed @param {boolean} rootEnd */
function logGeometry(len, r0, r1, seed, rootEnd) {
  const rings = 7, around = 14, pts = [];
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), r = r0 + (r1 - r0) * t;
    pts.push([(t - 0.5) * len, r * 0.6, 0.1 * Math.sin(t * Math.PI + seed) * len * 0.2]);
  }
  const wood = woodColour(seed, around);
  // the cross-section is not round: a slow oval, a flat where it lay, and a burl or two (always the same for the same seed)
  const g = tube(pts, around, (i, a) => {
    const t = i / (rings - 1), base = r0 + (r1 - r0) * t, wob = 1 + 0.09 * Math.sin(2 * a + seed + t * 2) + 0.05 * Math.sin(3 * a + seed * 2 + t * 5);
    const flare = rootEnd ? 1 + 0.2 * Math.max(0, 1 - t * 4) ** 2 : 1; // the root end swells
    return base * wob * flare * (i === 0 || i === rings - 1 ? 0.96 : 1);
  }, wood, shade(0xd6c9ae, 1));
  return g;
}

/** A broken stub standing out of a log or stump: a tapering stick that begins inside it. @param {number[]} from @param {number[]} to @param {number} r @param {number} seed */
function stub(from, to, r, seed) {
  const pts = [0, 1].map((t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t]);
  return tube(pts, 5, (i) => r * (1 - i * 0.4), woodColour(seed, 5), shade(0xd6c9ae, 1));
}

// --- the corners' own pieces -------------------------------------------------
/** @param {Corner} c @returns {THREE.BufferGeometry[]} */
function driftwoodPieces(c, big = true) {
  const len = c.len ?? 2.4, r0 = big ? 0.24 : 0.17, r1 = big ? 0.15 : 0.11, seed = 3 + Math.floor(hash01(c.x, c.z, 5) * 40);
  const parts = [logGeometry(len, r0, r1, seed, true)];
  // the split root end: three broken stubs, each begun inside the log
  const e = -len / 2;
  parts.push(stub([e + 0.15, r0 * 0.7, 0], [e - 0.12, r0 * 1.9, 0.1], r0 * 0.34, seed + 1));
  parts.push(stub([e + 0.2, r0 * 0.8, 0.02], [e + 0.02, r0 * 2.2, -0.18], r0 * 0.3, seed + 2));
  if (big) parts.push(stub([len * 0.15, r0 * 1.2, 0.04], [len * 0.2, r0 * 2.3, 0.2], r0 * 0.22, seed + 4)); // a branch stub
  return parts.map((g) => place(g, c.yaw, c.x, 0, c.z));
}

/** A barnacle or limpet: a small pale cone sunk a little into what it sits on. @param {number} r @param {number} h @param {number} tone */
function cone(r, h, tone) {
  return lathe([[r, -0.004], [r * 0.5, h * 0.7], [0.0001, h]], 5, (j) => lerp3(shade(tone, 0.82), shade(tone, 1.05), j / 2));
}
/** A cockle: a ribbed squat dome, ribs alternate in two tones, sunk edge-down in the sand. @param {number} r @param {number} tone */
function cockle(r, tone) {
  const g = lathe([[r, -0.006], [r * 0.7, r * 0.36], [0.0001, r * 0.54]], 8, (j, k) => shade(tone, (k % 2 ? 1.06 : 0.84) * (0.9 + j * 0.05)));
  return g;
}
/** A whelk: a small spiral cone lying on its side. @param {number} h */
function whelk(h) {
  const g = lathe([[0.002, 0], [h * 0.42, h * 0.35], [h * 0.15, h * 0.85], [0.0001, h]], 5, (j, k) => shade(k % 2 ? 0xe2cfb4 : 0xc9ae8c, 0.85 + j * 0.04));
  return g.rotateZ(1.2);
}

/** @param {Corner} c @returns {THREE.BufferGeometry[]} */
function stumpPieces(c) {
  const seed = 11, rings = 5, around = 14, H = 0.85, pts = [];
  for (let i = 0; i < rings; i++) pts.push([0.03 * Math.sin(i), -0.05 + (i / (rings - 1)) * H, 0.02 * i]);
  const wood = woodColour(seed, around);
  const trunk = tube(pts, around, (i, a) => {
    const t = i / (rings - 1), flare = 1 + 0.7 * Math.max(0, 1 - t * 3) ** 2, wob = 1 + 0.12 * Math.sin(2 * a + 1) + 0.06 * Math.sin(3 * a + 2 + t * 4);
    return (0.27 - 0.08 * t) * flare * wob;
  }, wood, shade(0xd6c9ae, 1));
  const parts = [trunk];
  // buttress roots: five tapering arms that start inside the flared foot, run out over the sand and dip into it
  for (let k = 0; k < 4; k++) {
    const a = k * 1.6 + hash01(c.x, c.z, k) * 0.5, len = 0.38 + hash01(c.x, c.z, k + 9) * 0.3;
    const arm = [0, 0.4, 1].map((t) => [Math.cos(a) * (0.1 + len * t), 0.3 * (1 - t) ** 1.6 + 0.04 * Math.sin(t * 3) - 0.02 * t, Math.sin(a) * (0.1 + len * t)]);
    parts.push(tube(arm, 6, (i) => 0.15 * (1 - i * 0.27), woodColour(seed + k, 6), shade(0xd6c9ae, 1)));
  }
  // a broken-off top with a split: a short upright stub on its rim
  parts.push(stub([0.06, H - 0.12, 0], [0.12, H + 0.22, 0.04], 0.07, seed + 8));
  return parts.map((g) => place(g, c.yaw, c.x, 0, c.z));
}

/** @param {Corner} c @returns {THREE.BufferGeometry[]} */
function nestPieces(c) {
  const parts = driftwoodPieces({ ...c, x: c.x - 1.05, z: c.z - 0.1 }, false);
  // the nest: a woven bowl of dry grass and weed, rim a little rolled; colours by thread (the same angle keeps its tone), straw to weed-brown
  const seed = 5, around = 14, straw = shade(0xc7b078, 1), weed = shade(0x8a7448, 1), dark = shade(0x4c3f2a, 1);
  const bowl = lathe([[0.12, -0.02], [0.21, 0.03], [0.235, 0.09], [0.2, 0.115], [0.13, 0.07], [0.0001, 0.05]], around, (j, k) => {
    const thread = hash01(k, 1.7, seed), ring = hash01(j, k * 0.5, seed + 2);
    let col = lerp3(weed, straw, 0.4 + 0.6 * thread * (0.6 + 0.4 * ring));
    if (j <= 1) col = lerp3(col, dark, 0.35);
    if (j >= 4) col = lerp3(col, dark, 0.45); // the cup's inside is in shade
    return col;
  });
  parts.push(place(bowl, 0, c.x, 0, c.z));
  // straws and weed ends sticking out of the rim
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + hash01(c.x, c.z, 20 + k) * 0.5, r = 0.2 + 0.03 * hash01(c.x, c.z, 30 + k), len = 0.12 + 0.07 * hash01(c.x, c.z, 40 + k);
    const from = [Math.cos(a) * r, 0.08, Math.sin(a) * r], to = [Math.cos(a) * (r + len), 0.1 + len * 0.5 * (k % 2), Math.sin(a) * (r + len)];
    parts.push(place(tube([from, to], 3, (i) => 0.011 * (1 - i * 0.4), () => (k % 2 ? straw : weed), straw), 0, c.x, 0, c.z));
  }
  // three speckled eggs resting in the cup, one tilted: buff-olive with dark freckles painted by vertex
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + 0.4, egg = lathe([[0.0001, 0], [0.036, 0.03], [0.036, 0.075], [0.0001, 0.112]], 7, (j, v) => {
      const fleck = hash01(j * 7 + v, k, seed + 9) > 0.7;
      return fleck ? shade(0x4e4026, 1) : lerp3(shade(0xbfae7f, 1), shade(0xa3996a, 1), hash01(j, v, k));
    });
    egg.translate(0, -0.056, 0).rotateZ(Math.PI / 2 - 0.35 * (k - 1)).rotateY(a + 1.2);
    parts.push(place(egg, 0, c.x + Math.cos(a) * 0.06, 0.09, c.z + Math.sin(a) * 0.06));
  }
  return parts;
}

/** Shells and barnacles by a corner: seeded spots round and on the wood. @param {Corner} c @param {number} count */
function shellPieces(c, count) {
  const out = /** @type {THREE.BufferGeometry[]} */ ([]);
  for (let k = 0; k < count; k++) {
    const a = hash01(c.x, c.z, 60 + k) * 6.283, d = 0.35 + hash01(c.x, c.z, 70 + k) * 0.7, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
    const g = k % 3 === 2 ? whelk(0.05 + 0.02 * hash01(x, z, 1)) : cockle(0.03 + 0.025 * hash01(x, z, 2), k % 2 ? 0xe9d6c4 : 0xdcc0a6);
    out.push(place(g.rotateY(hash01(x, z, 3) * 6.28), 0, x, 0.004, z));
  }
  return out;
}
/** Barnacles on the log's flanks, clustered towards the root end: each cone's axis points out of the wood. @param {Corner} c @param {number} count */
function barnaclePieces(c, count) {
  const out = /** @type {THREE.BufferGeometry[]} */ ([]);
  const len = c.len ?? 2.4;
  for (let k = 0; k < count; k++) {
    const t = 0.05 + 0.4 * hash01(c.x, c.z, 80 + k), r = 0.2 + (0.12 - 0.2) * t, a = (k % 2 ? 0 : Math.PI) + (hash01(c.x, c.z, 90 + k) - 0.5) * 0.9;
    const g = cone(0.012 + 0.008 * hash01(c.x, c.z, 100 + k), 0.014 + 0.01 * hash01(c.x, c.z, 110 + k), 0xe3ddd0);
    g.rotateX(a + Math.PI / 2).translate((t - 0.5) * len, r * 0.6 - Math.sin(a) * r * 0.96, Math.cos(a) * r * 0.96);
    out.push(g.rotateY(c.yaw).translate(c.x, 0, c.z));
  }
  return out;
}

/** All of one corner's wood, shells and nest, merged. @param {Corner} c */
export function cornerParts(c) {
  const parts = c.id === 'driftwood' ? [...driftwoodPieces(c), ...barnaclePieces(c, 7), ...shellPieces({ ...c, x: c.x + 0.2, z: c.z + 0.65 }, 4)]
    : c.id === 'stump' ? [...stumpPieces(c), ...shellPieces(c, 3)]
    : [...nestPieces(c), ...shellPieces({ ...c, x: c.x - 0.1, z: c.z + 0.2 }, 3)];
  return parts;
}

/**
 * The Seaside's corners for one walk: ONE merged mesh and the kit's marram. ctx: { scene, tier (the game's tier object), reducedMotion }. Returns { update(t, cat), dispose(), info }.
 * @param {{ scene: THREE.Object3D, tier?: { rung?: number, name?: string, bare?: boolean } | string | null, reducedMotion?: boolean, corners?: readonly Corner[] }} ctx
 */
export function makeSeasideCorners(ctx) {
  const tier = tierName(ctx.tier), corners = (ctx.corners ?? SEASIDE_CORNERS).filter((c) => tier === 'high' || (tier === 'low' && c.rank === 0));
  if (tier === 'lite' || !corners.length) return { update() {}, dispose() {}, info: { triangles: 0, drawCalls: 0, corners: 0 } };
  const geo = withLocalUuids('seaside-corners', () => mergeGeometries(corners.flatMap((c) => cornerParts(c).map((g) => (g.index ? g.toNonIndexed() : g)))));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 });
  const mesh = new THREE.Mesh(/** @type {THREE.BufferGeometry} */ (geo), mat);
  mesh.name = 'seasideCorners'; mesh.userData.duskLawnTint = DUSK_TINT; mesh.castShadow = false; mesh.receiveShadow = true;
  // the marram: kit clumps at kit size, packed in twos and threes at each corner's foot, olive-straw like the grass on this sand
  const grass = makeGrassClump({ placements: corners.flatMap((c) => c.marram.map(([x, z]) => ({ x, z }))), blade: 0x879050, dry: 0.8, seed: 31, tier: ctx.tier, reducedMotion: ctx.reducedMotion });
  ctx.scene.add(mesh, grass.object); // (ctx.scene: any parent that stands at the origin: the Seaside hangs them on its gulls' mesh)
  const triangles = /** @type {THREE.BufferGeometry} */ (geo).attributes.position.count / 3;
  let gone = false;
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { if (!gone) grass.update(t, cat); },
    dispose() { if (gone) return; gone = true; ctx.scene.remove(mesh, grass.object); geo?.dispose(); mat.dispose(); grass.dispose(); },
    info: { triangles: triangles + grass.stats.count * grass.stats.trianglesEach, drawCalls: 2, corners: corners.length },
  };
}
