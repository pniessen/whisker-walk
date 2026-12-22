// The Pines' island bridge, dressed (landmark and walls pass). The bridge is one bare 2 m slab (lake.js
// islandBridgePlank, the same plank the Woods, River and Moor paint on their horizons), so it is left exactly as it
// is: the deck the cat walks on does not move. This adds, to the Pines' own view of it, what a real footbridge
// of peeled pine has: round piles driven in either side with a lashed rope rail between them, uneven board
// seams across the deck, and a few bank stones where the ends meet the shore. ONE merged, non-casting,
// vertex-coloured mesh, built under local uuids (so the Pines' pinned Math.random count does not move).
// Seeded, no motion (so reduced motion has the same still frame), and tier-aware: LOW draws about half, LITE none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { bridgeEnds, BRIDGE_PLANK } from './lake.js';
import { withLocalUuids } from './localuuids.js';
import { fillGeometry } from './pineslandmarks.js';
import { kit, rgbLin, mixc, shade, hash3, pebble } from './pineskit.js';

/** @typedef {number[]} V3 */
/** @typedef {string | { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

export const BRIDGE_DRESS_CAP = 1000; // triangles, at HIGH

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. @param {Tier} tier */
export function bridgeLevel(tier) {
  if (!tier) return 'high';
  if (typeof tier === 'string') return tier === 'low' ? 'low' : tier === 'lite' ? 'lite' : 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const POST_LOW = [rgbLin(0x4a4f37), rgbLin(0x5a5c40)]; // the wet foot: dark, green with algae
const POST_UP = [rgbLin(0x796650), rgbLin(0x6a5a46), rgbLin(0x8a7658)]; // weathered, peeled pine
const POST_TOP = rgbLin(0x9c8967); // the sawn top, pale
const ROPE = [rgbLin(0xb7a273), rgbLin(0x978356)];
const LASH = rgbLin(0xa08c5c);
const SEAM = rgbLin(0x4a3826);
const BANK = [rgbLin(0x8a8b7a), rgbLin(0x767d6c), rgbLin(0x9a9886)];
const MOSS = rgbLin(0x5f7a3e);
const TRUCE_AT = [[9.0, 3.6], [12.2, 3.6]];

/**
 * The plan: where everything stands, on the bridge's own axis (s along it from the land end, t across), as plain numbers.
 * @param {'high' | 'low'} level
 */
export function bridgeDressPlan(level = 'high') {
  const [island, land] = bridgeEnds('pines');
  const len = Math.hypot(island.x - land.x, island.z - land.z);
  const ux = (island.x - land.x) / len, uz = (island.z - land.z) / len;
  const rnd = mulberry32(seedFromCode('pines-bridge-dress'));
  const half = BRIDGE_PLANK.w / 2;
  const nPost = level === 'low' ? 3 : 6;
  const s0 = 1.4, s1 = len - 0.8;
  const posts = [];
  for (let i = 0; i < nPost; i++) {
    const s = s0 + ((s1 - s0) * i) / (nPost - 1) + (rnd() - 0.5) * 0.3;
    for (const side of [-1, 1]) {
      posts.push({ s, t: side * (half + 0.09 + rnd() * 0.03), r: 0.07 + rnd() * 0.02, top: 0.8 + (rnd() - 0.5) * 0.12, lean: (rnd() - 0.5) * 0.04, seed: rnd() });
    }
  }
  const seams = /** @type {{ s: number, w: number }[]} */ ([]);
  for (let s = 0.12; s < len - 0.1; s += 0.18 + rnd() * 0.17) seams.push({ s, w: 0.006 + rnd() * 0.008 });
  const kept = level === 'low' ? seams.filter((_, i) => i % 2 === 0) : seams;
  // bank stones at the two ends: beside the first and last post, on the shore side
  const stones = /** @type {{ s: number, t: number, r: number, h: number, a: number }[]} */ ([]);
  for (const s of [0.35, 1.6, len - 0.35, len - 1.5]) {
    for (const side of [-1, 1]) {
      const skip = level === 'low' && rnd() < 0.5;
      const st = { s: s + (rnd() - 0.5) * 0.4, t: side * (half + 0.45 + rnd() * 0.4), r: 0.16 + rnd() * 0.12, h: 0.1 + rnd() * 0.1, a: rnd() * 6 };
      const x = land.x + ux * st.s + uz * st.t, z = land.z + uz * st.s - ux * st.t;
      // clear of the two truce stones (pines.js TRUCE_STONES), so no bank stone crowds a standing one
      if (!skip && TRUCE_AT.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 1.1)) stones.push(st);
    }
  }
  return { land, island, len, ux, uz, posts, seams: kept, stones, level, ropeY: 0.62 };
}

/** The dress as triangles (arrays only). @param {ReturnType<typeof bridgeDressPlan>} P */
export function bridgeDressData(P) {
  const K = kit(false);
  const { land, ux, uz } = P;
  const nx = uz, nz = -ux;
  const top = BRIDGE_PLANK.y + BRIDGE_PLANK.thick / 2; // the deck's top: 0.12
  /** @param {number} s @param {number} t @param {number} y @returns {V3} */
  const at = (s, t, y) => [land.x + ux * s + nx * t, y, land.z + uz * s + nz * t];

  // 1. the board seams: thin dark lines across the deck, just proud of its top (4 mm: level for the cat)
  for (const { s, w } of P.seams) {
    const sc = shade(SEAM, 0.85 + 0.3 * hash3(s, 3, 1));
    const inside = at(s, 0, top - 0.2);
    K.quad(at(s, -0.985, top + 0.004), at(s + w, -0.985, top + 0.004), at(s + w, 0.985, top + 0.004), at(s, 0.985, top + 0.004), sc, inside);
  }

  // 2. the piles: five-sided, tapering, a wet green foot below the deck, a lashed band at the rope, a sawn top
  const SIDES = 5;
  for (const p of P.posts) {
    const y0 = -0.4, y1 = top + 0.02, y2 = p.top;
    const sc = [0, 1, 2, 3].map((i) => hash3(p.seed * 91, i, 5));
    const ringAt = (/** @type {number} */ y, /** @type {number} */ rr, /** @type {number} */ k) => {
      const a = (k / SIDES) * Math.PI * 2 + p.seed * 6;
      const j = 1 + (sc[(k + 1) % 4] - 0.5) * 0.18;
      const lean = p.lean * Math.max(0, y - y1);
      return at(p.s + Math.cos(a) * rr * j + lean, p.t + Math.sin(a) * rr * j, y);
    };
    const rings = [[y0, p.r * 1.1], [y1, p.r * 1.05], [p.top * 0.62, p.r], [p.top * 0.84, p.r * 0.95], [y2, p.r * 0.9]];
    const inside = at(p.s, p.t, 0.3);
    for (let b = 0; b + 1 < rings.length; b++) {
      for (let k = 0; k < SIDES; k++) {
        const k1 = (k + 1) % SIDES;
        const lowPart = b === 0;
        const lashed = b === 2;
        let c = lowPart ? mixc(POST_LOW[0], POST_LOW[1], sc[k % 4]) : POST_UP[(k + b) % 3];
        if (lashed) c = mixc(LASH, ROPE[1], sc[(k + 2) % 4]);
        c = shade(c, 0.88 + 0.22 * hash3(p.seed, k, b));
        const a0 = ringAt(rings[b][0], rings[b][1], k), a1 = ringAt(rings[b][0], rings[b][1], k1);
        const b0 = ringAt(rings[b + 1][0], rings[b + 1][1], k), b1 = ringAt(rings[b + 1][0], rings[b + 1][1], k1);
        K.quad(a0, b0, b1, a1, c, inside);
      }
    }
    // the sawn top: a low pale cone, one corner higher
    const cap = at(p.s + p.lean * (y2 - y1), p.t, y2 + 0.035);
    const last = rings[rings.length - 1];
    for (let k = 0; k < SIDES; k++) K.tri(ringAt(last[0], last[1], k), cap, ringAt(last[0], last[1], (k + 1) % SIDES), shade(POST_TOP, 0.9 + 0.15 * hash3(p.seed, k, 9)), at(p.s, p.t, y2 - 0.3));
  }

  // 3. the rope rail: three-sided rope from post to post on each side, sagging between, a little thicker at some spans
  const bySide = [-1, 1].map((side) => P.posts.filter((p) => Math.sign(p.t) === side).sort((a, b) => a.s - b.s));
  for (const row of bySide) {
    for (let i = 0; i + 1 < row.length; i++) {
      const a = row[i], b = row[i + 1];
      const segs = P.level === 'low' ? 2 : 3;
      const span = b.s - a.s;
      const thick = 0.02 + 0.012 * hash3(a.s, a.t, 4);
      const pts = [];
      for (let j = 0; j <= segs; j++) {
        const f = j / segs;
        const sag = 0.075 * 4 * f * (1 - f) * (0.8 + 0.4 * hash3(a.s, 2, 6));
        const ya = a.top - 0.17, yb = b.top - 0.17; // tied a hand below the sawn top
        pts.push(at(a.s + span * f, a.t + (b.t - a.t) * f, ya + (yb - ya) * f - sag));
      }
      const ring = (/** @type {V3} */ p, /** @type {number} */ k, /** @type {number} */ rr) => {
        const ang = (k / 3) * Math.PI * 2 + 0.5;
        return [p[0] + nx * Math.cos(ang) * rr, p[1] + Math.sin(ang) * rr, p[2] + nz * Math.cos(ang) * rr];
      };
      for (let j = 0; j + 1 < pts.length; j++) {
        const rr0 = thick * (1 + 0.15 * Math.sin(j * 1.7 + a.s)), rr1 = thick * (1 + 0.15 * Math.sin((j + 1) * 1.7 + a.s));
        const mid = [(pts[j][0] + pts[j + 1][0]) / 2, (pts[j][1] + pts[j + 1][1]) / 2, (pts[j][2] + pts[j + 1][2]) / 2];
        const c = ROPE[(j + i) % 2];
        for (let k = 0; k < 3; k++) {
          const k1 = (k + 1) % 3;
          K.quad(ring(pts[j], k, rr0), ring(pts[j + 1], k, rr1), ring(pts[j + 1], k1, rr1), ring(pts[j], k1, rr0), shade(c, 0.92 + 0.1 * hash3(j, k, a.s)), mid);
        }
      }
    }
  }

  // 4. bank stones where the bridge meets the shore: half in the ground, mossy on top
  for (const st of P.stones) {
    const [x, , z] = at(st.s, st.t, 0);
    const base = BANK[Math.floor(hash3(st.s, st.t, 2) * 3) % 3];
    pebble(K, x, 0, z, st.r, st.h, st.a, (i, topSide) => shade(topSide ? mixc(base, MOSS, 0.45) : mixc(base, rgbLin(0x464c3e), 0.25), 0.9 + 0.2 * hash3(i, st.a, 7)));
  }
  return K.done();
}

/**
 * Dresses the island bridge in `scene`: one mesh named 'pines:bridgeDress'. Returns it (or null at LITE).
 * @param {THREE.Scene} scene @param {Tier} tier
 */
export function addPinesBridgeDress(scene, tier) {
  const level = bridgeLevel(tier);
  if (level === 'lite') return null;
  return withLocalUuids('pines-bridge-dress-uuids', () => {
    const geo = fillGeometry(new THREE.BufferGeometry(), bridgeDressData(bridgeDressPlan(level)));
    const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, metalness: 0 }));
    mesh.name = 'pines:bridgeDress';
    mesh.castShadow = false;
    mesh.userData.noCast = true;
    scene.add(mesh);
    return mesh;
  });
}
