// GULL CRATER ISLE: THE FIRST VIEW (a beauty pass on what a child sees from the jetty to the first bend). Look only: ONE merged vertex-coloured mesh (one draw) plus ONE instanced draw of the nature kit's grass.
// What was plain, and what it is now (the arrival view and the two path views after it):
//  - the cove water met the lawn with no shore at all: a ring of wet and dry shingle sand with a ragged outer edge, and half-sunk beach stones along it (real islands have a strand where grass meets the sea);
//  - the boat hut stood on bare lawn: a doorstep apron of flat flagstones and stepping slabs that lead down to the shore;
//  - the worn path ran into the grass with no edge: low field stones lie in twos and threes along both sides of the first 55 m of the loop (what a path across a volcanic island is edged with);
//  - tussocks of the kit's grass (sea-fescue-like, from one root each) at the shore's top, the hut's corners and the path's edge.
// No collider (every stone is under 0.3 m: a prop), no light, no random number and no clock (hash01 of the place), so reduced motion shows the same frame. LOW keeps about half of every piece, LITE (bare, rung 7+) none.
// Part of the lazy stage (windislestageb.js wraps the life slot with addFirstView); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as P from './windisleplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { makeGrassClump } from './natureplantflora.js'; // the exact kit module, not the kit's door (which pulls every plant)
import { rockBarkLevel } from './windislerock.js';

const SAND = 0xd6c79a, SAND_WET = 0xb9a97c, STONES = [0x8a8279, 0x9b9285, 0x77716a, 0xa59c8b], FLAG = 0x9a968c;
const C = P.COVE_WATER, D = P.JETTY.deck, H = P.HUT;
const groundY = (/** @type {number} */ x, /** @type {number} */ z) => P.WINDISLE_GROUND.y(x, z);
const nearDeck = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => x > D.minX - m && x < D.maxX + m && z > D.minZ - m && z < D.maxZ + m;
const nearHut = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => Math.abs(x - H.x) < H.w / 2 + m && Math.abs(z - H.z) < H.d / 2 + m;
/** The strand's outer edge at angle a round the cove: ragged, between about 5.5 and 7.2 m from its centre (the water is 5.1). */
export const shoreOuter = (/** @type {number} */ a) => 6.1 + 0.4 * Math.sin(a * 3 + 1) + 0.15 * Math.sin(a * 7 + 2);
/** True where a small piece may lie: on land, dry, off every path, clear of the hut, the jetty, the trunks and the spawn. */
export function clear(/** @type {number} */ x, /** @type {number} */ z, m = 0.35) {
  if (P.inSea(x, z) || P.inWater(x, z) || P.pathGap(x, z) < m || nearHut(x, z, 0.5) || nearDeck(x, z, 0.6)) return false;
  if (Math.hypot(x - P.WINDISLE_SPAWN.x, z - P.WINDISLE_SPAWN.z) < 2) return false;
  if (Math.hypot(x - P.PENNANT.x, z - P.PENNANT.z) < 1.2) return false;
  return !P.trees().some((t) => Math.hypot(x - t.x, z - t.z) < 0.7 * t.s + 0.5);
}

/** True on the windy hill's drawn mound (no field stones there). */
const onHill = (/** @type {number} */ x, /** @type {number} */ z) => P.hillHeight(Math.hypot(x - P.HILL.x, z - P.HILL.z)) > 0.1;

/** One flat stone: a squashed rough rock sunk into the ground (never above 0.3 m). */
function stone(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ k, /** @type {number} */ hex) {
  const y = groundY(x, z); // its middle at ground level, so only the upper half shows and no dark underside hovers
  return K.paint(K.place(new THREE.IcosahedronGeometry(r, 0), x, y + Math.max(0, r * (0.34 + k * 0.14) - 0.09), z, { sx: 1.1 + k * 0.4, sy: 0.34 + k * 0.14, sz: 0.9 + (1 - k) * 0.3, yaw: k * 9 }), hex, k * 2 - 1);
}

/** The strand: a quad per slice of the ring, wet nearest the water and dry beyond, each slice its own tone so it does not read as a stripe. */
function strand(/** @type {THREE.BufferGeometry[]} */ out, /** @type {number} */ n) {
  const quad = (/** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ r2, /** @type {number} */ r3, /** @type {number} */ y, /** @type {number} */ hex, /** @type {number} */ j) => {
    const p = (/** @type {number} */ a, /** @type {number} */ r) => [C.cx + Math.cos(a) * r, y, C.cz + Math.sin(a) * r];
    const [i0, i1, o0, o1] = [p(a0, r0), p(a1, r1), p(a0, r2), p(a1, r3)];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...i0, ...i1, ...o0, ...o0, ...i1, ...o1], 3));
    g.computeVertexNormals();
    out.push(K.paint(g, hex, j));
  };
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, w0 = 5.35 + 0.15 * Math.sin(a0 * 5), w1 = 5.35 + 0.15 * Math.sin(a1 * 5);
    quad(a0, a1, 4.9, 4.9, w0, w1, 0.022, SAND_WET, hash01(i, 3, 5) * 2 - 1);
    quad(a0, a1, w0, w1, shoreOuter(a0), shoreOuter(a1), 0.02, SAND, hash01(i, 4, 5) * 2 - 1);
  }
}

/** Where the loop's first 55 m (its first three legs) has stones: [x, z] pairs at the path's two edges, in twos and threes. */
export function pathStones() {
  /** @type {{ x: number, z: number, r: number, k: number }[]} */
  const out = [];
  for (const [ax, az, bx, bz] of P.PATHS[0].segs.slice(0, 3)) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, w = P.PATHS[0].w / 2;
    for (let t = 1.5 + hash01(ax, az, 41) * 1.5, n = 0; t < L - 0.5; t += 2.4 + hash01(ax + t, az, 42) * 1.8, n++) {
      for (const s of [-1, 1]) {
        if (hash01(ax + t * 3, az + s, 43) < 0.35) continue;
        const off = w + 0.45 + hash01(ax + t, az + s, 44) * 0.4, count = 1 + Math.floor(hash01(ax + t, az - s, 45) * 3);
        for (let c = 0; c < count; c++) {
          const x = ax + ux * (t + c * 0.42) - uz * s * (off + c * 0.12), z = az + uz * (t + c * 0.42) + ux * s * (off + c * 0.12), k = hash01(x, z, 46);
          if (clear(x, z, 0.3)) out.push({ x, z, r: (c === 0 ? 0.26 : 0.15) + k * 0.1, k });
        }
      }
    }
  }
  return out;
}

/** The flagstones before the hut's door (the door looks to the cove) and the stepping slabs that lead from it to the strand. */
export function flagstones() {
  /** @type {{ x: number, z: number, r: number, k: number }[]} */
  const out = [];
  const door = H.z + H.d / 2;
  for (let i = 0; i < 8; i++) { const row = i < 4 ? 0 : 1; out.push({ x: H.x - 1 + (i % 4) * 0.62 + row * 0.3, z: door + 0.75 + row * 0.62, r: 0.3, k: hash01(i, 8, 9) }); }
  for (const [x, z] of [[H.x - 1.9, door + 1.7], [H.x + 1.2, door + 2.1]]) if (clear(x, z, 0.3)) out.push({ x, z, r: 0.25, k: hash01(x, z, 9) }); // two more slabs that wander off, only where they stand on dry land
  return out;
}

/** The strand's beach stones: along the dry sand, never on the jetty or at the hut. */
export function shoreStones() {
  /** @type {{ x: number, z: number, r: number, k: number }[]} */
  const out = [];
  for (let i = 0; i < 90 && out.length < 34; i++) {
    const a = hash01(i, 1, 51) * Math.PI * 2, r = 5.35 + hash01(i, 2, 51) * (shoreOuter(a) - 5.5), x = C.cx + Math.cos(a) * r, z = C.cz + Math.sin(a) * r, k = hash01(i, 3, 51);
    if (clear(x, z, 0.3)) out.push({ x, z, r: 0.07 + k * k * 0.2, k });
  }
  return out;
}

/** Where the grass tussocks stand (about 10): the strand's top, the hut's corners and the path's edge: [x, z, scale]. */
export function tuftSpots() {
  /** @type {{ x: number, z: number, scale: number }[]} */
  const out = [];
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) => { if (clear(x, z, 0.8) && out.every((o) => Math.hypot(o.x - x, o.z - z) > 1.2)) out.push({ x, z, scale: 1.2 + hash01(x, z, salt) * 0.3 }); };
  for (let i = 0; i < 60 && out.length < 4; i++) { const a = hash01(i, 5, 61) * Math.PI * 2, r = shoreOuter(a) + 0.45; add(C.cx + Math.cos(a) * r, C.cz + Math.sin(a) * r, 62); }
  for (const [dx, dz] of [[-2.5, 1.9], [2.6, 1.9], [2.7, -1.9], [-2.6, -0.4]]) add(H.x + dx, H.z + dz, 63);
  const [ax, az, bx, bz] = P.PATHS[0].segs[0], L = Math.hypot(bx - ax, bz - az);
  for (let i = 0; i < 12 && out.length < 11; i++) { const t = 3 + i * 1.9, s = i % 2 ? 1 : -1; add(ax + ((bx - ax) / L) * t - ((bz - az) / L) * s * 2.6, az + ((bz - az) / L) * t + ((bx - ax) / L) * s * 2.6, 64); }
  return out;
}

/** The one merged geometry of everything built: 'high' draws every piece, 'low' about half of each, 'lite' none. */
export function firstViewGeometry(/** @type {string} */ level) {
  if (level === 'lite') return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3));
  const hi = level === 'high', keep = (/** @type {number} */ x, /** @type {number} */ z) => hi || hash01(x, z, 77) < 0.5;
  /** @type {THREE.BufferGeometry[]} */
  const parts = [];
  strand(parts, hi ? 48 : 24);
  for (const s of shoreStones()) if (keep(s.x, s.z) && !onHill(s.x, s.z)) parts.push(stone(s.x, s.z, s.r, s.k, STONES[Math.floor(s.k * 4) % 4]));
  for (const s of pathStones()) if (keep(s.x, s.z) && !onHill(s.x, s.z)) parts.push(stone(s.x, s.z, s.r, s.k, STONES[Math.floor(s.k * 4) % 4]));
  for (const s of flagstones()) if (keep(s.x, s.z)) parts.push(K.paint(K.place(new THREE.IcosahedronGeometry(s.r * 1.2, 0), s.x, 0.012, s.z, { sx: 1.1 + s.k * 0.4, sy: 0.2 + s.k * 0.05, sz: 1.0 - s.k * 0.25, yaw: s.k * 11 }), FLAG, s.k * 2 - 1)); // irregular flags, flat on top, a hand's breadth thick
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  return g;
}

/**
 * Adds the first view's look to a life object (the birds' wrapper of windislelife.js's) by chaining update and dispose onto it and keeping every other member.
 * @param {{ group?: THREE.Object3D, update?: Function, dispose(): void }} life
 * @param {{ tier?: Parameters<typeof rockBarkLevel>[0], reducedMotion?: boolean } | undefined} ctx
 */
export function addFirstView(life, ctx) {
  const level = rockBarkLevel(ctx?.tier), scene = life?.group?.parent;
  if (level === 'lite' || !scene) return life;
  const geo = firstViewGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.94 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'windisle:firstview';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const still = !!ctx?.reducedMotion;
  const tufts = makeGrassClump({ placements: tuftSpots().map((t) => ({ x: t.x, z: t.z, y: groundY(t.x, t.z), scale: t.scale })), blade: 0x7d9f52, dry: 0.45, seed: 17, tier: level, reducedMotion: still });
  scene.add(mesh, tufts.object);
  let clock = 0, done = false;
  return {
    ...life,
    firstview: mesh, tufts,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) {
      life.update?.(dt, t, cat, ...rest);
      if (!still) clock += Math.min(dt, 0.1);
      tufts.update(clock, cat ?? null);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(mesh, tufts.object);
      tufts.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
