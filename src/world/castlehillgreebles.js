// CASTLE HILL: THE WALK'S SMALL THINGS. What a lived-in wall walk keeps, set where she walks: arrow slits through the outer parapet, unlit torches in iron
// brackets, iron rings, a stone rain spout, a rope coil and a bucket hung on pegs, a stack of roof tiles and pots of herbs on the inner parapet's top, ivy
// trailing over it, swallows' mud nests under the outer coping. All of it hangs on a parapet's face or sits on its top, never on the walk's floor, and stands
// no further into the walk than GREEBLE_REACH, inside the band CLEAR keeps every cat out of: nothing here is solid, nothing is a find, nothing moves.
// Merged into the stage's existing buckets (no new draws).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import * as P from './castlehillplan.js';

/** @typedef {import('./castlehillstone.js').Kit} Kit */
/** @typedef {import('./castlehillstone.js').Mats} Mats */
const IRON = 0x3b3631, CHAR = 0x2a2420, TORCH = 0x6b4f33, ROPE = 0xb59a6a, STAVE = 0x7a5a3a, POT = 0xa8573a, HERB = [0x6f8f4a, 0x86a05a, 0x5e7d48], TILE = 0xb4573c, MUD = 0x8a7258, IVY = 0x56703f, SLIT = 0x1e1a17;
/** How far from a walk's centre line the parapet's inner face is (PARAPET.lat less half its thickness), and the nearest any greeble comes to the centre line. */
export const FACE = P.PARAPET.lat - P.PARAPET.w / 2;
export const GREEBLE_REACH = FACE - 0.13;
/** The kinds, in the order the stations take them: one cycle for the outer parapet (the one with merlons, the castle's outside behind it), one for the inner. */
const OUTER = /** @type {const} */ (['slit', 'ring', 'spout', 'torch', 'nest', 'slit', 'ring']);
const INNER = /** @type {const} */ (['herbs', 'torch', 'tiles', 'rope', 'ivy', 'bucket', 'herbs', 'ivy', 'torch']);
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
const cyl = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n);

/** @typedef {{ kind: typeof OUTER[number] | typeof INNER[number], x: number, z: number, nx: number, nz: number, y: number, outer: boolean, seed: number }} CHGreeble x, z: the parapet's inner face; n: from the walk into the parapet; y: the walk */
/** Where every greeble goes: along each level stretch of the wall's walk, clear of its ends, a station every 4 m on each parapet (the inner one's half a stride on), none where a side is open. */
export function greebleSpots() {
  /** @type {CHGreeble[]} */
  const out = [];
  const mid = (P.WALL.ring.minZ + P.WALL.ring.maxZ) / 2, n = { outer: 0, inner: 0 };
  for (const p of P.castlePieces()) {
    if (p.kind !== 'wall' || p.rubble || p.y0 !== p.y1) continue;
    const dx = p.x1 - p.x0, dz = p.z1 - p.z0, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    for (const s of [-1, 1]) {
      const nx = -uz * s, nz = ux * s, side = nz > 0.5 ? 's' : nz < -0.5 ? 'n' : nx > 0.5 ? 'e' : 'w';
      if ((p.open ?? '').includes(side)) continue;
      const outer = nx * (p.x0 + dx / 2) + nz * (p.z0 + dz / 2 - mid) > 0, list = outer ? OUTER : INNER;
      for (let t = outer ? 1.6 : 1.6 + Math.min(2, Math.max(0, (len - 2.8) / 2)); t < len - 1.2; t += 4) {
        const i = outer ? n.outer++ : n.inner++, cx = p.x0 + ux * t, cz = p.z0 + uz * t;
        out.push({ kind: list[i % list.length], x: cx + nx * FACE, z: cz + nz * FACE, nx, nz, y: p.y0, outer, seed: i * 2 + (outer ? 1 : 0) });
      }
    }
  }
  return out;
}

/** One greeble, drawn in its own frame: local z runs from the walk into the parapet (0 is the inner face, -z is over the walk), local y from the walk up. */
function draw(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {CHGreeble} */ g) {
  const yaw = Math.atan2(g.nx, g.nz), T = P.PARAPET, top = T.wall, k = g.seed * 7 + 3;
  const put = (/** @type {string} */ bucket, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, j = 0) => {
    geo.translate(x, y, z).rotateY(yaw);
    kit.put(bucket, M.paint, paint(place(geo, g.x, g.y, g.z), hex, j), { noCast: true });
  };
  const along = (hash01(k, 1, 71) - 0.5) * 0.6; // a little this way or that along the wall, so the stations are not in step
  if (g.kind === 'slit') { // through the parapet, splayed wider on the walk's side
    put('dark', box(0.07, 0.42, T.w + 0.02), SLIT, along, 0.42, T.w / 2);
    put('stonelight', box(0.2, 0.05, 0.04), 0xb7a382, along, 0.66, -0.01, 0.2); // its dressed lintel
  } else if (g.kind === 'torch') { // an iron bracket and a burnt-out torch in it: unlit
    put('wood', box(0.08, 0.16, 0.015), IRON, along, 0.5, -0.008);
    put('wood', box(0.02, 0.02, 0.1), IRON, along, 0.5, -0.06);
    put('wood', new THREE.TorusGeometry(0.035, 0.008, 4, 8).rotateX(Math.PI / 2), IRON, along, 0.51, -0.085);
    put('wood', cyl(0.022, 0.016, 0.34, 6), TORCH, along, 0.58, -0.085);
    put('dark', cyl(0.032, 0.026, 0.07, 6), CHAR, along, 0.76, -0.085);
  } else if (g.kind === 'ring') { // a mooring ring for a hoist rope, on a stapled plate
    put('wood', box(0.06, 0.06, 0.012), IRON, along, 0.45, -0.006);
    put('wood', new THREE.TorusGeometry(0.06, 0.01, 4, 10), IRON, along, 0.38, -0.016, 0.3);
  } else if (g.kind === 'rope') { // a coil of rope hung on a peg
    put('wood', cyl(0.015, 0.015, 0.1, 5).rotateX(Math.PI / 2), TORCH, along, 0.62, -0.05);
    for (let r = 0; r < 3; r++) put('wood', new THREE.TorusGeometry(0.11 - r * 0.012, 0.022, 4, 12), ROPE, along + r * 0.008, 0.5 - r * 0.012, -0.03 - r * 0.022, 0.4);
  } else if (g.kind === 'bucket') { // a wooden bucket on an iron hook
    put('wood', box(0.02, 0.02, 0.07), IRON, along, 0.74, -0.035);
    put('wood', cyl(0.06, 0.05, 0.13, 10), STAVE, along, 0.6, -0.064, 0.3);
    for (const h of [0.56, 0.64]) put('wood', cyl(0.062, 0.057, 0.012, 10), IRON, along, h, -0.064);
    put('wood', new THREE.TorusGeometry(0.055, 0.005, 3, 10, Math.PI), IRON, along, 0.67, -0.064);
  } else if (g.kind === 'spout') { // a stone spout through the outer parapet's foot: the walk's rain runs off through it
    put('stonelight', box(0.16, 0.08, T.w + 0.5), 0xb3a07f, along, 0.05, T.w / 2 + 0.22, 0.2);
    put('dark', box(0.08, 0.02, T.w + 0.52), SLIT, along, 0.09, T.w / 2 + 0.22);
  } else if (g.kind === 'nest') { // a swallow's mud cup under the outer coping, seen from below the wall
    const geo = new THREE.SphereGeometry(0.1, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    put('wood', geo, MUD, along, top - 0.12, T.w + 0.07, 0.4);
    put('wood', new THREE.SphereGeometry(0.06, 6, 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), MUD, along + 0.28, top - 0.1, T.w + 0.05, 0.6);
  } else if (g.kind === 'herbs') { // two clay pots on the parapet's top, thyme and rosemary
    for (const [o, r] of [[-0.12, 0.085], [0.12, 0.07]]) {
      put('wood', cyl(r, r * 0.75, r * 1.3, 8), POT, along + o, top + r * 0.65, T.w / 2, 0.3);
      put('ivy', blob(0, 0, 0, r * 1.15, k + o * 10, { detail: 0, squash: 0.7 }), HERB[Math.floor(hash01(k, o * 10, 72) * 3)], along + o, top + r * 1.45, T.w / 2, 0.4);
    }
  } else if (g.kind === 'tiles') { // a stack of spare roof tiles, waiting for the gatehouse's roof
    for (let n = 0; n < 5; n++) put('wood', box(0.2, 0.025, 0.14), TILE, along + (hash01(k, n, 73) - 0.5) * 0.03, top + 0.014 + n * 0.027, T.w / 2 + (hash01(k, n, 74) - 0.5) * 0.03, 0.4);
  } else if (g.kind === 'ivy') { // ivy over the inner parapet's top, trailing down its face to the walk
    for (let n = 0; n < 4; n++) put('ivy', blob(0, 0, 0, 0.16 - n * 0.02, k + n, { detail: 0, squash: 0.5 }), IVY, along + (hash01(k, n, 75) - 0.5) * 0.4, top + 0.04 - n * 0.2, n === 0 ? T.w / 2 : 0.035, 0.5);
  }
}

/** Every greeble on the walk, into the stage's buckets. */
export function castleGreebles(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const g of greebleSpots()) draw(kit, M, g);
}
