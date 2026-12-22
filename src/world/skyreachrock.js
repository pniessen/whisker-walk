// Skyreach beauty pass "rock and bark" (round two): the stone, the cloud rim and the wood of the place, made with the place's life (skyreachlife.js), so a lite phone never builds them.
//   * ROCK (one merged, flat-shaded mesh): under each island, a hanging body of layered rock (turf and earth on top, then sandstone, limestone, iron-stained rust, pale
//     sandstone, dark basalt) with hard strata that stand out and soft ones that are cut back, ribs running down the face, moss on the side the sun misses and lichen on the
//     ledges; and a few low mossy stones half sunk in the grass. It wraps the pale cloud body that was there before, which stays as the mist round its tip.
//   * SOFT (one smooth-shaded mesh): the cloud rim, rounded puffs of different sizes along each island's edge, white on top and shaded underneath; and the bell's arch as
//     round, weathered timber.
// Only still geometry from fixed numbers (hash01 below, no stream, no Math.random): the same every walk, and it holds still under reduced motion. No light, no collider.
// Budget (the owner's pass): up to 2,500 triangles and 2 draw calls; LOW builds about half the triangles, LITE none.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './skyreachplan.js';

/** How much of the rock and bark a rung gets: 1 full, 0.5 on LOW, 0 on LITE. @param {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} tier */
export function rockDetail(tier) {
  if (!tier) return 1;
  if (tier.name === 'lite') return 0;
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
}

export const ROCK_CAPS = Object.freeze({ triangles: 2500, drawCalls: 2 });
const SUN = new THREE.Vector3(-36, 15, -24).normalize(); // render/rig.js SUN_POSITION: the moss grows on the side facing away from it

export const hash01 = (/** @type {number} */ n) => { const s = Math.sin(n * 12.9898 + 37.719) * 43758.5453; return s - Math.floor(s); };
const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));

// the strata, top to bottom: [colour, how far the hard layer stands out]
const STRATA = [
  { c: col(0x5a432e), out: 0.0 }, // turf roots and earth under the grass
  { c: col(0xcaa46e), out: 0.08 }, // warm sandstone (hard)
  { c: col(0xb2afa4), out: -0.02 }, // limestone, cut back
  { c: col(0x9c4f2e), out: 0.09 }, // iron-stained rust (hard)
  { c: col(0xe2d2b0), out: -0.01 }, // pale sandstone
  { c: col(0x45434a), out: 0.05 }, // dark basalt at the bottom
];
const DEPTHS = [0, 0.5, 1.7, 2.6, 3.8, 4.9, 6.6]; // metres below the grass: the ring where each stratum starts, and the last where the body ends
const MOSS = col(0x5f7f3a);
const LICHEN = col(0xb4b070);
const GREEN = col(0x6d9a46);
const cone = (/** @type {number} */ d) => 0.98 * (1 - d / 7); // the old cloud body's radius, as a share of the island's (skyreach.js): the rock stays outside it

/** Move a unit-ish direction's ring vertex: radial wobble from a few waves (the ribs) and per-vertex noise. */
const wob = (/** @type {number} */ a, /** @type {number} */ seed, /** @type {number} */ k, /** @type {number} */ d) => { const g = Math.min(1, d / 1.4); return 1.02 + g * (0.07 + 0.07 * Math.sin(3 * a + seed) + 0.05 * Math.sin(7 * a + seed * 2.3) + 0.035 * Math.sin(11 * a + seed) + 0.05 * (hash01(seed * 31 + k) - 0.5)); }; // the top lip hugs the rim; lower down the rock stands out of the cloud body

/** @param {THREE.BufferGeometry} g */
function bare(g) {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute('uv');
  out.deleteAttribute('normal');
  return out;
}

/** Paint a geometry by a colour function of each vertex (position, face-less). @param {THREE.BufferGeometry} g @param {(p: THREE.Vector3, i: number) => THREE.Color} f */
function paintBy(g, f) {
  const pos = g.getAttribute('position');
  const a = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); f(v, i).toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

/**
 * The hanging rock of one island: rings of vertices (two for each stratum, one at its top lip, one at its foot) joined into faces and ledges, closed by a point at the bottom.
 * @param {P.Island} isl @param {number} segs how many sides round @param {number} seed
 */
export function islandRock(isl, segs, seed) {
  const pos = /** @type {number[]} */ ([]);
  const colr = /** @type {number[]} */ ([]);
  const idx = /** @type {number[]} */ ([]);
  const rings = /** @type {number[][]} */ ([]);
  const push = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color} */ c) => { pos.push(x, y, z); colr.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  for (let s = 0; s < STRATA.length; s++) {
    for (let side = 0; side < 2; side++) { // 0: the stratum's top lip (stands out), 1: its foot (tucked in a little)
      const d = side === 0 ? DEPTHS[s] + (s === 0 ? 0.0 : 0.06) : DEPTHS[s + 1] - 0.05;
      const ring = [];
      for (let k = 0; k < segs; k++) {
        const a = (k / segs) * Math.PI * 2;
        const sh = hash01(seed + s * 17 + k * 0.37 + side * 5);
        const fr = (cone(d) + 0.02 + 0.055 * Math.sin((Math.PI * d) / 6.9) + STRATA[s].out * (side === 0 ? 1 : 0.4)) * wob(a, seed, s * 40 + k + side * 977, d);
        const y = -d + (side === 0 && s > 0 ? (sh - 0.5) * 0.3 : 0); // the ledges wander up and down a little
        const x = isl.x + Math.cos(a) * isl.rx * fr;
        const z = isl.z + Math.sin(a) * isl.rz * fr;
        // the shaded side (away from the sun) is mossy where the strata are soft and high; ledges carry lichen; the lower strata are darker and wetter-looking
        const away = -(Math.cos(a) * SUN.x + Math.sin(a) * SUN.z) / Math.hypot(SUN.x, SUN.z); // 1 on the side the sun misses
        let c = STRATA[s].c.clone().multiplyScalar(0.86 + 0.28 * hash01(seed * 3 + s * 9 + k * 1.7));
        if (s === 0) c = mix(c, GREEN, side === 0 ? 0.9 : 0.2 + 0.5 * hash01(k + seed)); // the turf's own fringe hangs green over the earth
        else {
          c = mix(c, MOSS, Math.max(0, away - 0.15) * (1 - s * 0.14) * (0.5 + hash01(seed + k * 2.9 + s)) * (side === 1 ? 0.8 : 0.5));
          if (side === 0 && hash01(seed * 7 + s * 13 + k) > 0.74) c = mix(c, LICHEN, 0.55); // lichen blooms on the lip of a ledge
          if (side === 1) c.multiplyScalar(0.8); // the cut-back foot sits in its own shadow
        }
        ring.push(push(x, y, z, c));
      }
      rings.push(ring);
    }
  }
  // faces (top lip -> foot) and ledges (foot -> next lip): quads between neighbouring rings
  for (let r = 0; r + 1 < rings.length; r++) {
    for (let k = 0; k < segs; k++) {
      const a = rings[r][k], b = rings[r][(k + 1) % segs], c = rings[r + 1][k], d = rings[r + 1][(k + 1) % segs];
      idx.push(a, b, c, b, d, c);
    }
  }
  const last = rings[rings.length - 1];
  const tip = push(isl.x + (hash01(seed) - 0.5) * 0.6, -DEPTHS[DEPTHS.length - 1] - 0.5, isl.z, STRATA[STRATA.length - 1].c.clone().multiplyScalar(0.7));
  for (let k = 0; k < segs; k++) idx.push(last[k], last[(k + 1) % segs], tip);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx);
  return g;
}

/** A smooth-shaded puff of cloud: a squashed, lumpy dome, white on top and blue-grey underneath. 8 sides, 4 rings (the plain puff it replaces had 7). @param {{ x: number, y: number, z: number, r: number }} p @param {number} seed */
export function cloudPuff(p, seed) {
  const g = new THREE.SphereGeometry(1, 8, 4);
  const pos = g.getAttribute('position');
  const colr = new Float32Array(pos.count * 3);
  const ph = seed * 1.37;
  for (let v = 0; v < pos.count; v++) {
    const ux = pos.getX(v), ny = pos.getY(v), uz = pos.getZ(v);
    const k = 1 + 0.07 * Math.sin(2 * ux + ph) + 0.06 * Math.sin(2.6 * uz + ph * 1.7) + 0.04 * Math.sin(3 * ny + ux + ph); // a smooth function of the place: the seam and the poles agree, so the shape stays closed
    pos.setXYZ(v, ux * p.r * k, ny * p.r * 0.7 * (ny < 0 ? 0.8 : 1), uz * p.r * k);
    const t = Math.min(1, Math.max(0, (ny + 0.75) / 1.35)); // 0 at the underside, 1 on top
    mix(col(0x8496bd), col(0xfdfdff), t * t * (3 - 2 * t)).toArray(colr, v * 3);
  }
  g.translate(p.x, p.y, p.z);
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  g.deleteAttribute('uv');
  return g;
}

/** The cloud rim: a soft, rounded puff where the old plain rim drew one (every second collider puff), in many sizes, some sunk low, a few bold ones standing a little out over the edge, each shaded underneath. */
export function cloudRim() {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  P.ISLANDS.forEach((isl, n) => {
    P.rimPuffs(isl).filter((_, i) => i % 2 === 0).forEach((p, i) => {
      const big = hash01(n * 99 + i * 2.3) > 0.78;
      const r = big ? 1.55 + 0.35 * hash01(i + n * 7) : 0.95 + 0.5 * hash01(n * 31 + i * 1.9); // 0.95 to 1.9 m, a few bold ones among the small
      const out_ = Math.max(0, r - 1.15) + (big ? 0.2 : 0); // a big puff leans out over the edge so it never reaches far in over the grass
      const dx = (p.x - isl.x) / isl.rx, dz = (p.z - isl.z) / isl.rz, dl = Math.hypot(dx, dz) || 1;
      out.push(cloudPuff({ x: p.x + (dx / dl) * out_, y: 0.05 + 0.3 * hash01(i * 11 + n) - (big ? 0 : 0.08), z: p.z + (dz / dl) * out_, r }, n * 400 + i));
    });
  });
  return out;
}

/** Low mossy stones half sunk in the grass: [island, x, z, radius], each clear of the path (z = 0), the pads and the story spots. */
export const STONES = Object.freeze([
  ['A', -6.2, 3.7, 0.7], ['A', -1.0, -3.9, 0.55], ['A', 2.6, 3.8, 0.8], ['A', 6.4, -3.7, 0.65], ['A', 9.6, 3.9, 0.55], ['A', -12.5, 6.4, 0.6],
  ['A', 4.2, 7.2, 0.7], ['A', 10.6, -6.4, 0.6], ['A', -13.6, -3.4, 0.5], ['A', -0.5, 10.4, 0.5], ['B', 33.2, 4.0, 0.5], ['B', 41.2, 3.3, 0.55],
].map((s) => Object.freeze(s)));

/** One stone: a half-buried, rounded dome (smooth-shaded, lumpy), grey stone at the foot and moss over the top, thicker on the side the sun misses. @param {readonly (string | number)[]} s @param {number} k */
export function stone(s, k) {
  const [sx, sz, r] = [/** @type {number} */ (s[1]), /** @type {number} */ (s[2]), /** @type {number} */ (s[3])];
  const g = new THREE.SphereGeometry(1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2);
  g.deleteAttribute('uv');
  const pos = g.getAttribute('position');
  for (let v = 0; v < pos.count; v++) {
    const m = 1 + 0.1 * Math.sin(2.3 * pos.getX(v) + k * 3.1) + 0.08 * Math.sin(2.9 * pos.getZ(v) + k * 1.3); // smooth by place: no cracks at the seam
    pos.setXYZ(v, pos.getX(v) * r * 1.2 * m, Math.max(0, pos.getY(v)) * r * 0.62 * (0.85 + 0.3 * hash01(k + 3)), pos.getZ(v) * r * m);
  }
  g.rotateY(hash01(k * 5) * 6);
  g.translate(sx, -0.02, sz);
  const grey = hash01(k * 9) > 0.5 ? 0x7d7b75 : 0x9a9082;
  return paintBy(g, (p) => {
    const hgt = Math.min(1, Math.max(0, p.y) / (r * 0.55));
    const away = -((p.x - sx) * SUN.x + (p.z - sz) * SUN.z) / (Math.hypot(SUN.x, SUN.z) * r + 1e-6);
    const h = hash01(k * 3 + p.x * 7.1 + p.z * 5.3); // by place, so a welded corner keeps one colour
    let c = col(grey).multiplyScalar(0.85 + 0.25 * h);
    c = mix(c, MOSS, 0.3 + 0.5 * hgt * hgt + 0.2 * Math.max(0, away)); // moss over most of it, grey showing at the foot and on the sunny side
    if (h > 0.82) c = mix(c, LICHEN, 0.3);
    if (hgt < 0.05) c.multiplyScalar(0.7); // the foot sits in the dark of the grass
    return c;
  });
}

/** One weathered post or beam: a furrowed, slightly twisted round timber from `a` to `b`, thicker at the foot, with bark ridges (alternating dark and pale), moss and lichen. @param {THREE.Vector3} a @param {THREE.Vector3} b @param {number} r @param {number} seed @param {boolean} post @param {boolean} [half] */
export function timber(a, b, r, seed, post, half = false) {
  const sides = half ? 6 : 8, rows = half ? 3 : 4;
  const axis = b.clone().sub(a);
  const len = axis.length();
  const up = axis.clone().normalize();
  const side1 = new THREE.Vector3().crossVectors(up, Math.abs(up.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  const side2 = new THREE.Vector3().crossVectors(up, side1);
  const pos = [], colr = [], idx = [];
  for (let j = 0; j < rows; j++) {
    const t = j / (rows - 1);
    const flare = post ? Math.max(0, 1 - t / 0.25) ** 2 * 0.05 : 0; // the roots spread at the foot
    const burl = Math.abs(t - 0.55) < 0.12 ? 0.018 : 0; // a knot
    for (let k = 0; k < sides; k++) {
      const ang = (k / sides) * Math.PI * 2 + seed; // a true round section: every side the same radius, the grain only shows in the colour
      const rad = (r * (half ? 1.1 : 1.04) + flare + burl) * (1 - t * 0.1);
      const p = a.clone().addScaledVector(up, t * len).addScaledVector(side1, Math.cos(ang) * rad).addScaledVector(side2, Math.sin(ang) * rad);
      pos.push(p.x, p.y, p.z);
      const grain = 0.5 + 0.5 * Math.sin(ang * 2 + t * 3 + seed * 5); // smooth bands of paler and darker wood round the stem, no hard stripes
      let c = mix(col(0x6a563f), col(0x8d7860), grain).multiplyScalar(0.92 + 0.16 * Math.sin(seed * 9 + j * 2 + k * 0.9));
      if (post) c = mix(c, MOSS, Math.max(0, 1 - t / 0.5) * (0.3 + 0.3 * Math.sin(ang + seed) ** 2)); // moss climbs from the foot
      const lich = Math.max(0, Math.sin(ang * 3 + t * 5 + seed * 2) - 0.6) * 1.2; // lichen, in soft grey-green patches
      c = mix(c, col(0xb8c29a), Math.min(0.45, lich));
      colr.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j + 1 < rows; j++) {
    for (let k = 0; k < sides; k++) {
      const p = j * sides + k, q = j * sides + ((k + 1) % sides), n = (j + 1) * sides + k, m = (j + 1) * sides + ((k + 1) % sides);
      idx.push(p, q, n, q, m, n); // outward-facing
    }
  }
  // close both ends with a fan to the centre, so no open tube shows
  /** @type {[number, THREE.Vector3, boolean][]} */ const ends = [[0, a, true], [rows - 1, b, false]];
  for (const [row, end, flip] of ends) {
    const ci = pos.length / 3;
    pos.push(end.x, end.y, end.z);
    const o = row * sides * 3;
    colr.push(colr[o] * 0.7, colr[o + 1] * 0.7, colr[o + 2] * 0.7);
    for (let k = 0; k < sides; k++) { const p = row * sides + k, q = row * sides + ((k + 1) % sides); if (flip) idx.push(ci, q, p); else idx.push(ci, p, q); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx);
  return g;
}

/** The bell's arch as weathered timber, smooth-shaded and round (the colliders stay the plan's two posts). Indexed, so it can share one smooth mesh with the cloud rim. @param {boolean} [half] */
export function barkGeometry(half = false) {
  const top = 2.3;
  const [p1, p2] = P.BELL_POSTS;
  const parts = [
    timber(new THREE.Vector3(p1.x, 0, p1.z), new THREE.Vector3(p1.x, top - 0.1, p1.z), 0.12, 1.1, true, half),
    timber(new THREE.Vector3(p2.x, 0, p2.z), new THREE.Vector3(p2.x, top - 0.1, p2.z), 0.115, 2.7, true, half),
    timber(new THREE.Vector3(p1.x, top, p1.z - 0.17), new THREE.Vector3(p2.x, top, p2.z + 0.17), 0.105, 4.2, false, half),
  ];
  return mergeGeometries(parts, false);
}

/** The rock mesh's geometry: the layered island rock (flat-shaded). @param {number} detail 1 full, 0.5 low */
export function rockGeometry(detail) {
  const half = detail < 1;
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  P.ISLANDS.forEach((isl) => {
    const seed = (isl.id === 'B' ? 2 : 1) * 11; // the seeds round one drew with
    parts.push(bare(islandRock(isl, (isl.id === 'A' ? 30 : 20) / (half ? 2 : 1), seed)));
  });
  return mergeGeometries(parts.map((g) => { g.deleteAttribute('normal'); return g.index ? g.toNonIndexed() : g; }), false);
}

/** The smooth mesh's geometry: the arch timber and the low mossy stones, indexed and welded so the normals blend. @param {number} detail */
export function softGeometry(detail) {
  const half = detail < 1;
  const parts = [barkGeometry(half), ...STONES.filter((_, i) => !half || i % 3 === 0).map((st) => stone(st, STONES.indexOf(st)))].map((g) => { g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; });
  return mergeVertices(mergeGeometries(parts, false), 1e-4);
}

/**
 * Build the rock, the stones, the cloud rim and the bark into the scene. `detail` comes from rockDetail(tier): 0 builds nothing.
 * @param {THREE.Object3D} scene @param {number} detail
 */
export function createRockAndBark(scene, detail) {
  /** @type {THREE.Mesh[]} */ const meshes = [];
  if (detail <= 0) return { meshes, triangles: 0, dispose() {} };
  const mk = (/** @type {THREE.BufferGeometry} */ geo, /** @type {string} */ name, /** @type {boolean} */ flat) => {
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, litMaterial(0xffffff, { roughness: 1, vertexColors: true, flatShading: flat }));
    m.name = name;
    m.userData.noCast = true;
    scene.add(m);
    meshes.push(m);
    return m;
  };
  mk(rockGeometry(detail), 'skyreach:rock', true);
  mk(softGeometry(detail), 'skyreach:bark', false);
  // the cloud rim: the plain rim mesh (skyreach.js) gets soft, shaded, varied puffs in place of its own, a few more triangles (counted in the cap) and the same draw call; lite never gets here and keeps the plain one
  const plain = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('skyreach:rim'));
  const soft = plain ? { geometry: mergeVertices(mergeGeometries(cloudRim().map((g) => { g.deleteAttribute('normal'); return g; }), false), 1e-4), material: litMaterial(0xffffff, { roughness: 1, vertexColors: true, emissive: 0xe6ebf5, emissiveIntensity: 0.18 }) } : null;
  const was = plain && soft ? { geometry: plain.geometry, material: plain.material } : null;
  if (plain && soft) { soft.geometry.computeVertexNormals(); plain.geometry = soft.geometry; plain.material = soft.material; }
  const tri = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
  const triangles = meshes.reduce((n, m) => n + tri(m.geometry), 0);
  return {
    meshes,
    triangles,
    dispose() { if (plain && soft && was) { plain.geometry = was.geometry; plain.material = was.material; soft.geometry.dispose(); soft.material.dispose(); } for (const m of meshes) { scene.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } },
  };
}
