// Tidepool Cove: the beach's small things (drawn by tidepoolcovestageb.js inside the world's withLocalUuids). Wet ripples in the sand along the sea's edge (and on under the shallow water),
// the tide line of weed and broken shell at the high-water mark and a fresher one just above today's edge, and the stones in families: a low boulder with smaller ones huddled on
// its lee side, the loose pebbles kept only near a family. Nothing here is solid (the boulders are knee-low, like the tall stones). No random number: hash01 of each place.
import * as THREE from 'three';
import * as P from './tidepoolcoveplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

const HIGH_WATER = -4.3; // the sea's edge at tide 1 (tidepoolcovetide.js: 16 - 20 x level), where the wrack is left
const RIPPLE = [0xa38b66, 0x9c8562, 0xaa936d];
const WRACK = [0x4d5636, 0x5f5a36, 0x6b5a3a, 0x3f4a30];
const SHELL_BIT = [0xf1e6d6, 0xe8cdb8, 0xdedad0];
const BOULDER = [0x77746f, 0x8c8a85, 0x6c6964, 0x9d9a91];

/** The boulder families: { x, z, r, lee } each, on the shelf and the shingle's foot, clear of paths, pools and stones. Seeded by place: the same every walk. */
export function stoneFamilies() {
  /** @type {{ x: number, z: number, r: number, lee: number }[]} */ const out = [];
  for (let k = 0; k < 90 && out.length < 15; k++) {
    const x = -24 + hash01(k, 1, 901) * 48, z = -20 + hash01(k, 2, 901) * 34, r = 0.42 + hash01(k, 3, 901) * 0.22;
    if (P.scatterGap(x, z) < r + 1.2 || out.some((f) => Math.hypot(f.x - x, f.z - z) < 6)) continue;
    out.push({ x, z, r, lee: hash01(k, 4, 901) * 6.28 });
  }
  return out;
}

/** Whether a loose pebble at (x, z) is drawn: only near a family, so the stones gather rather than dot the beach evenly. */
export function keepPebble(/** @type {{ x: number, z: number }[]} */ fams, /** @type {number} */ x, /** @type {number} */ z) {
  return fams.some((f) => Math.hypot(f.x - x, f.z - z) < 3);
}

/** One ripple: a low ridge `len` long across x at (x, z), wavering in z, three segments; its two faces catch the sun differently, so it reads at a glance. */
function rippleGeo(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ len, /** @type {number} */ salt) {
  /** @type {number[]} */ const pos = [];
  const pt = (/** @type {number} */ t) => [x + t * len, z + Math.sin(t * 3 + salt) * 0.12];
  for (let s = 0; s < 3; s++) {
    const [ax, az] = pt(s / 3), [bx, bz] = pt((s + 1) / 3), wa = s ? 0.09 : 0.03, wb = s < 2 ? 0.09 : 0.03, ha = s ? 0.035 : 0.012, hb = s < 2 ? 0.035 : 0.012, y = 0.012;
    pos.push(ax, y, az - wa, bx, y, bz - wb, ax, y + ha, az, bx, y, bz - wb, bx, y + hb, bz, ax, y + ha, az); // the north face (towards the land)
    pos.push(ax, y + ha, az, bx, y + hb, bz, ax, y, az + wa * 1.6, bx, y + hb, bz, bx, y, bz + wb * 1.6, ax, y, az + wa * 1.6); // the longer south face
  }
  for (let t = 0; t < pos.length; t += 9) for (let c = 0; c < 3; c++) { const v = pos[t + 3 + c]; pos[t + 3 + c] = pos[t + 6 + c]; pos[t + 6 + c] = v; } // wound so each face looks up
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  return g;
}

/** Ripples in the wet band, from 6 m above the sea's edge to 3 m under it (seen through the shallow water), across the cove, not on paths, pools or stones. */
function drawRipples(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ shore) {
  const B = P.TIDEPOOLCOVE_BOUNDS;
  for (let z = Math.max(-10, shore - 6); z < Math.min(B.maxZ - 1, shore + 3); z += 0.42) {
    for (let x = B.minX + 1 + hash01(z, 1, 910) * 1.5; x < B.maxX - 3;) {
      const len = 1.6 + hash01(x, z, 911) * 2, zz = z + (hash01(x, z, 912) - 0.5) * 0.15;
      const clear = [0, 0.5, 1].every((t) => P.scatterGap(x + t * len, zz) > 0.3);
      if (clear && hash01(x, z, 913) < 0.8) kit.put('poolshelf', M.paint, K.paint(rippleGeo(x, zz, len, hash01(x, z, 914) * 6), RIPPLE[Math.floor(hash01(x, z, 915) * 3)], hash01(x, z, 916) * 2 - 1), { noCast: true });
      x += len + 0.3 + hash01(x, z, 917) * 1.2;
    }
  }
}

/** A tide line along z = `z0`: dark weed strands and pale broken shell, in clumps with gaps, kept off paths and pools. */
function drawWrack(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ z0, /** @type {number} */ salt) {
  const B = P.TIDEPOOLCOVE_BOUNDS;
  for (let x = B.minX + 1.5; x < B.maxX - 1.5; x += 0.55) {
    if (Math.sin(x * 0.45 + salt) + hash01(x, salt, 920) < 0.1) continue; // the gaps between clumps
    const z = z0 + Math.sin(x * 0.21 + salt) * 0.5 + (hash01(x, salt, 921) - 0.5) * 0.4;
    if (P.scatterGap(x, z) < 0.2) continue;
    const shell = hash01(x, salt, 922) < 0.3;
    const geo = K.place(new THREE.OctahedronGeometry(shell ? 0.07 : 0.16, 0), x, 0.02, z, shell ? { sy: 0.4 } : { sx: 2.4, sy: 0.18, yaw: hash01(x, salt, 923) * 6.28 });
    kit.put('weed', M.paint, K.paint(geo, shell ? SHELL_BIT[Math.floor(hash01(x, salt, 924) * 3)] : WRACK[Math.floor(hash01(x, salt, 925) * 4)], hash01(x, salt, 926) * 2 - 1), { noCast: true });
  }
}

/** The stone families: a low boulder (a squashed, half-sunk rock under 0.3 m, so she steps over it), and three to five smaller stones huddled on its lee side, smallest farthest. */
function drawFamilies(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {ReturnType<typeof stoneFamilies>} */ fams) {
  fams.forEach((f, i) => {
    kit.put('rock', M.paint, K.paint(K.blob(f.x, -f.r * 0.05, f.z, f.r, 930 + i, { detail: 1, squash: 0.46 }), BOULDER[i % 4], hash01(f.x, f.z, 931) * 2 - 1));
    const n = 3 + Math.floor(hash01(f.x, f.z, 932) * 3);
    for (let k = 0; k < n; k++) {
      const a = f.lee + (hash01(k, f.x, 933) - 0.5) * 1.6, d = f.r * (1.1 + k * 0.45), s = f.r * (0.55 - k * 0.08);
      kit.put('rock', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(s, 0), f.x + Math.cos(a) * d, s * 0.2, f.z + Math.sin(a) * d, { sy: 0.5, yaw: k + i }), BOULDER[(i + k + 1) % 4], hash01(k, f.z, 934) * 2 - 1));
    }
  });
}

/** Draws the beach's small things into the kit for today's sea edge `cove.shore`. @param {K.Kit} kit @param {K.Mats} M @param {{ shore: number }} cove @param {ReturnType<typeof stoneFamilies>} fams */
export function drawBeach(kit, M, cove, fams) {
  drawRipples(kit, M, cove.shore);
  drawWrack(kit, M, HIGH_WATER - 0.4, 1); // the high-water mark: the old line, at every tide
  if (cove.shore > HIGH_WATER + 2.5) drawWrack(kit, M, cove.shore - 0.7, 2); // today's fresh line, just above the edge
  drawFamilies(kit, M, fams);
}
