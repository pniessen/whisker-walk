// Skyreach beauty pass "rock and bark": the stone and the wood of the place, made with the place's life (skyreachlife.js), so a lite phone never builds them.
//   * ROCK (one merged, flat-shaded mesh): under each island, a hanging body of layered rock (turf and earth on top, then sandstone, limestone, iron-stained rust, pale
//     sandstone, dark basalt) with hard strata that stand out and soft ones that are cut back, ribs running down the face, moss on the side the sun misses, lichen on the
//     ledges and a few spurs hanging from the underside; and on each island's rim a few weathered tors that rise out of the cloud puffs (each one stands on the rim's own
//     colliders, so no new collider is needed). It wraps the pale cloud body that was there before, which stays as the mist round its tip.
//   * BARK (one mesh): the bell's arch drawn as weathered timber: furrowed, twisted posts with root flare, a split and knotted beam, rope lashings, lichen and moss.
// Only still geometry from fixed numbers (hash01 below, no stream, no Math.random): the same every walk, and it holds still under reduced motion. No light, no collider.
// Budget (the owner's pass): up to 2,500 triangles and 2 draw calls; LOW builds about half the triangles, LITE none.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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

/** Spurs of rock that hang from the underside: tapering five-sided points, a few each island. @param {P.Island} isl @param {number} count @param {number} seed */
export function spurs(isl, count, seed) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + hash01(seed + i) * 0.9;
    const f = 0.2 + 0.28 * hash01(seed + i * 3.1);
    const dTop = 3.4 + hash01(seed + i * 7) * 1.6; // where it clings to the face
    const len = Math.min(2.6 + hash01(seed + i * 11) * 2.4, 8.3 - dTop); // never below the cloud tip
    const r = 0.6 + hash01(seed + i * 13) * 0.5;
    const g = bare(new THREE.ConeGeometry(r, len, 5, 1, true).rotateX(Math.PI));
    g.rotateY(hash01(seed + i) * 6);
    const rr = Math.max(f, cone(dTop) * 0.9);
    g.translate(isl.x + Math.cos(a) * isl.rx * rr, -dTop - len / 2, isl.z + Math.sin(a) * isl.rz * rr);
    paintBy(g, (p) => mix(STRATA[4].c, STRATA[5].c, (-p.y - dTop) / len).multiplyScalar(0.9 + 0.2 * hash01(p.x * 3.3 + p.z)));
    out.push(g);
  }
  return out;
}

/** Where the tors stand: on the rim puffs (so each sits on the rim's own colliders), clear of the pads, the path and the places the story uses. @param {P.Island} isl @param {number[]} angles degrees */
export function torSpots(isl, angles) {
  const ring = P.rimPuffs(isl);
  return angles.map((deg) => {
    const want = (deg * Math.PI) / 180;
    let best = ring[0];
    let bd = 9;
    for (const p of ring) {
      const a = Math.atan2((p.z - isl.z) / isl.rz, (p.x - isl.x) / isl.rx);
      const dd = Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want)));
      if (dd < bd) { bd = dd; best = p; }
    }
    // tangent direction at the puff (along the rim), and the inward one
    const a = Math.atan2((best.z - isl.z) / isl.rz, (best.x - isl.x) / isl.rx);
    const tx = -Math.sin(a) * isl.rx, tz = Math.cos(a) * isl.rz;
    const tl = Math.hypot(tx, tz);
    return { x: best.x, z: best.z, r: best.r, tx: tx / tl, tz: tz / tl, a };
  });
}

/** One tor: a stack of weathered boulders along the rim's line (wide along it, narrow across it: they stand inside the rim puffs' colliders), lichen on top, moss at the foot on the shaded side. @param {ReturnType<typeof torSpots>[number]} s @param {number} seed */
export function tor(s, seed) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  const plan = [ // [along the rim, height of its centre, half-length along, half-height, half-width across]
    [-0.7, 0.5, 1.15, 0.7, 0.52], [0.6, 0.45, 1.2, 0.65, 0.54], [-0.2, 1.4, 1.0, 0.75, 0.5], [0.6, 1.85, 0.7, 0.55, 0.42], [-0.45, 2.4, 0.55, 0.45, 0.36],
  ];
  plan.forEach(([along, cy, hl, hh, hw], i) => {
    const g = bare(new THREE.IcosahedronGeometry(1, 0));
    const pos = g.getAttribute('position');
    const memo = new Map();
    for (let v = 0; v < pos.count; v++) { // each corner is nudged the same way in every face it belongs to
      const key = `${pos.getX(v).toFixed(3)},${pos.getY(v).toFixed(3)},${pos.getZ(v).toFixed(3)}`;
      if (!memo.has(key)) memo.set(key, 0.9 + 0.2 * hash01(seed * 5 + i * 13 + memo.size));
      const k = memo.get(key);
      pos.setXYZ(v, pos.getX(v) * k, pos.getY(v) * k, pos.getZ(v) * k);
    }
    g.scale(hl, hh, hw);
    g.rotateY(Math.atan2(-s.tz, s.tx) * 1); // length along the rim
    g.translate(s.x + s.tx * along, cy - 0.12, s.z + s.tz * along);
    const away = -(Math.cos(s.a) * SUN.x + Math.sin(s.a) * SUN.z) / Math.hypot(SUN.x, SUN.z);
    const baseCols = [0xa89878, 0x8a8780, 0xb28a64, 0x7a746c];
    paintBy(g, (p, vi) => {
      const hgt = Math.max(0, p.y);
      const yy = p.y * 3.2; // bedding: the tor is layered, warm sandstone and grey limestone in bands that run right round it
      let c = mix(col(baseCols[Math.floor(yy + seed) & 3]), col(baseCols[(Math.floor(yy + seed) + 1) & 3]), yy - Math.floor(yy)).multiplyScalar(0.85 + 0.2 * hash01(seed + i * 5 + Math.floor(vi / 3) * 0.7));
      c = mix(c, MOSS, Math.max(0, away) * Math.max(0, 1 - hgt / 1.1) * 0.75 + 0.1 * hash01(vi + i)); // moss at the foot, on the shaded side
      if (hash01(seed * 3 + i * 11 + Math.floor(vi / 3)) > 0.7) c = mix(c, LICHEN, 0.3 + 0.15 * hash01(vi)); // splashes of lichen on its faces
      else if (hash01(seed + i * 17 + Math.floor(vi / 3)) > 0.8) c = mix(c, col(0xd8d2c6), 0.5); // a pale grey one
      if (hgt < 0.25) c.multiplyScalar(0.8); // the foot is stained dark by rain and moss
      return c;
    });
    parts.push(g);
  });
  return parts;
}

// where each island's tors stand, in degrees round the rim (0 is east): off the pads (A's at 0, B's at 180), the spawn (west on A) and the path along z = 0
const TORS = Object.freeze({ A: [38, 322, 100, 255, 165, 205], B: [35, 325, 125] });
const TORS_B = Object.freeze({ A: 1, B: 2 }); // seeds

/** The island rocks, the spurs and the tors as one geometry. @param {number} detail 1 full, 0.5 low */
export function rockGeometry(detail) {
  const half = detail < 1;
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  P.ISLANDS.forEach((isl) => {
    const seed = (TORS_B[/** @type {'A' | 'B'} */ (isl.id)] ?? 1) * 11;
    parts.push(bare(islandRock(isl, (isl.id === 'A' ? 30 : 20) / (half ? 2 : 1), seed)));
    parts.push(...spurs(isl, (isl.id === 'A' ? 9 : 5) / (half ? 2 : 1), seed + 3));
    const angles = /** @type {number[]} */ (TORS[/** @type {'A' | 'B'} */ (isl.id)]);
    torSpots(isl, angles.slice(0, isl.id === 'A' ? (half ? 2 : 4) : (half ? 1 : 2))).forEach((s, i) => parts.push(...tor(s, seed + i * 3).slice(0, half ? 3 : 5)));
  });
  return mergeGeometries(parts.map((g) => { g.deleteAttribute('normal'); return g.index ? g.toNonIndexed() : g; }), false);
}

/** One weathered post or beam: a furrowed, slightly twisted round timber from `a` to `b`, thicker at the foot, with bark ridges (alternating dark and pale), moss and lichen. @param {THREE.Vector3} a @param {THREE.Vector3} b @param {number} r @param {number} seed @param {boolean} post @param {boolean} [half] */
export function timber(a, b, r, seed, post, half = false) {
  const sides = half ? 5 : 9, rows = half ? 4 : 7;
  const axis = b.clone().sub(a);
  const len = axis.length();
  const up = axis.clone().normalize();
  const side1 = new THREE.Vector3().crossVectors(up, Math.abs(up.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  const side2 = new THREE.Vector3().crossVectors(up, side1);
  const pos = [], colr = [], idx = [];
  for (let j = 0; j < rows; j++) {
    const t = j / (rows - 1);
    const flare = post ? Math.max(0, 1 - t / 0.12) ** 2 * 0.1 : 0; // the roots spread at the foot
    const burl = Math.abs(t - 0.55) < 0.12 ? 0.018 : 0; // a knot
    for (let k = 0; k < sides; k++) {
      const ang = (k / sides) * Math.PI * 2 + t * 0.5 + seed; // the grain twists a little
      const ridge = k % 2 === 0 ? 1.0 : 0.88; // furrowed bark: ridge, furrow
      const rad = (r * (half ? 1.12 : 1.05) + flare + burl + 0.014 * (hash01(seed + j * 7 + k) - 0.5)) * ridge * (1 - t * 0.12);
      const p = a.clone().addScaledVector(up, t * len).addScaledVector(side1, Math.cos(ang) * rad).addScaledVector(side2, Math.sin(ang) * rad);
      pos.push(p.x, p.y, p.z);
      let c = col(k % 2 === 0 ? 0x8a7458 : 0x4f3f2f).multiplyScalar(0.85 + 0.3 * hash01(seed * 2 + j * 5 + k));
      if (post) c = mix(c, MOSS, Math.max(0, 1 - t / 0.5) * (0.35 + 0.4 * hash01(seed + k * 3))); // moss climbs from the foot
      if (hash01(seed * 9 + j * 3 + Math.floor(k / 2)) > 0.72) c = mix(c, col(0xb8c29a), 0.55); // lichen, in grey-green crusts
      if (j === 0 || j === rows - 1) c.multiplyScalar(0.7); // weathered end grain
      colr.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j + 1 < rows; j++) {
    for (let k = 0; k < sides; k++) {
      const p = j * sides + k, q = j * sides + ((k + 1) % sides), n = (j + 1) * sides + k, m = (j + 1) * sides + ((k + 1) % sides);
      idx.push(p, n, q, q, n, m);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx);
  return g;
}

/** A band of rope round a timber: a thin dark-tan ring a little wider than it. @param {THREE.Vector3} at @param {'x' | 'y' | 'z'} axis @param {number} r */
function lashing(at, axis, r) {
  const g = bare(new THREE.CylinderGeometry(r, r, 0.07, 8, 1, true));
  if (axis === 'z') g.rotateX(Math.PI / 2);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  g.translate(at.x, at.y, at.z);
  return paintBy(g, (p, i) => col(i % 2 === 0 ? 0x9b8458 : 0x6e5c3c));
}

/** The bell's arch as weathered timber (the colliders stay the plan's two posts). */
export function barkGeometry(half = false) {
  const top = 2.3;
  const [p1, p2] = P.BELL_POSTS;
  const parts = [
    timber(new THREE.Vector3(p1.x, 0, p1.z), new THREE.Vector3(p1.x, top - 0.1, p1.z), 0.12, 1.1, true, half),
    timber(new THREE.Vector3(p2.x, 0, p2.z), new THREE.Vector3(p2.x, top - 0.1, p2.z), 0.115, 2.7, true, half),
    timber(new THREE.Vector3(p1.x, top, p1.z - 0.17), new THREE.Vector3(p2.x, top, p2.z + 0.17), 0.105, 4.2, false, half),
  ].map(bare);
  if (half) return mergeGeometries(parts.map((g) => { g.deleteAttribute('normal'); return g.index ? g.toNonIndexed() : g; }), false);
  parts.push(lashing(new THREE.Vector3(p1.x, top - 0.16, p1.z), 'y', 0.15), lashing(new THREE.Vector3(p2.x, top - 0.16, p2.z), 'y', 0.145));
  // a bracket shelf fungus on the north post and a split knot, small and real: two flat half-discs
  const shelf = bare(new THREE.CylinderGeometry(0.16, 0.12, 0.05, 7, 1, false, 0, Math.PI)).rotateY(1.2);
  shelf.translate(p1.x + 0.1, 1.1, p1.z - 0.06);
  parts.push(paintBy(shelf, () => col(0xd9c9a3)));
  return mergeGeometries(parts.map((g) => { g.deleteAttribute('normal'); return g.index ? g.toNonIndexed() : g; }), false);
}

/**
 * Build the rock and the bark into the scene. `detail` comes from rockDetail(tier): 0 builds nothing.
 * @param {THREE.Object3D} scene @param {number} detail
 */
export function createRockAndBark(scene, detail) {
  /** @type {THREE.Mesh[]} */ const meshes = [];
  if (detail <= 0) return { meshes, triangles: 0, dispose() {} };
  const mk = (/** @type {THREE.BufferGeometry} */ geo, /** @type {string} */ name, /** @type {number} */ rough) => {
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, litMaterial(0xffffff, { roughness: rough, vertexColors: true, flatShading: true }));
    m.name = name;
    m.userData.noCast = true;
    scene.add(m);
    meshes.push(m);
    return m;
  };
  mk(rockGeometry(detail), 'skyreach:rock', 1);
  mk(barkGeometry(detail < 1), 'skyreach:bark', 1);
  const triangles = meshes.reduce((n, m) => n + m.geometry.getAttribute('position').count / 3, 0);
  return {
    meshes,
    triangles,
    dispose() { for (const m of meshes) { scene.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } },
  };
}
