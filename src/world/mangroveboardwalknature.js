// MANGROVE BOARDWALK: THE ROOTS AND THE PLACES DRAWN (stage b). The root tops in the three gaps, the thickets (a wall of low roots and a leaf canopy west and north), the crab burrows on the mud flat, the Landing's sand, bench and sign,
// the Heron Bend's post and bench, the Fork, and the Stilt Hut with its lantern and hammock. Every number is mangroveboardwalkplan.js's; pieces are painted and merged by bucket (hollowkit.js).
import * as THREE from 'three';
import * as P from './mangroveboardwalkplan.js';
import * as G from './mangroveboardwalkground.js';
import * as K from './hollowkit.js';

const DY = P.DECK_Y;
const WOOD = 0x7a6244, BENCH = 0x9a7c52, LEAF = [0x4f7a3a, 0x5b8a40, 0x426a34];

const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, o = {}) => K.place(new THREE.BoxGeometry(w, h, d), x, y, z, o);
const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, seg = 6, o = {}) => K.place(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, o);

/** The root top in each gap: a stump from the mud up to just under the planks, wider at the foot, with three prop roots. */
function drawGapRoots(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const sp of P.SPANS) [...sp.lowRoots, ...sp.highRoots].forEach(([x, z], i) => {
    const top = G.ROOT_TOP, col = P.LOOK.root;
    kit.put('roots', M.paint, K.paint(cyl(1.0, 0.7, top + 0.35, x, (top - 0.35) / 2, z, 8), col, (i % 3) - 1));
    for (let a = 0; a < 3; a++) {
      const ang = a * 2.1 + i, rx = x + Math.cos(ang) * 0.8, rz = z + Math.sin(ang) * 0.8;
      kit.put('roots', M.paint, K.paint(cyl(0.1, 0.2, 1.2, rx, 0.25, rz, 5, { roll: Math.cos(ang) * 0.5, pitch: -Math.sin(ang) * 0.5 }), col, 0.5));
    }
  });
}

/** A thicket: a short trunk, five prop roots leaning in to it (all under 2.2 m, so she sees over them; the whole clump stands inside its collider) and a leaf canopy well above her eye. */
function drawThickets(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.thickets().forEach((t, i) => {
    const r = 0.4 * t.s;
    kit.put('roots', M.paint, K.paint(cyl(r * 0.5, r, 2.1, t.x, 0.7, t.z, 6), t.colour, (i % 3) - 1));
    for (let a = 0; a < 5; a++) {
      const ang = a * 1.26 + i, ox = Math.cos(ang), oz = Math.sin(ang);
      kit.put('roots', M.paint, K.paint(cyl(0.05 * t.s, 0.1 * t.s, 1.5 * t.s, t.x + ox * r * 0.9, 0.55 - 0.2, t.z + oz * r * 0.9, 4, { roll: ox * 0.35, pitch: -oz * 0.35 }), t.colour, 0.5));
    }
    kit.put('leaves', M.paint, K.paint(K.blob(t.x, 3.1 * Math.min(1.2, t.s), t.z, 1.5 * t.s, 40 + i, { detail: 1 }), LEAF[i % 3], (i % 3) - 1));
  });
}

function drawBurrows(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const b of P.crabBurrows()) kit.put('burrow', M.paint, K.paint(cyl(0.12 * b.s, 0.14 * b.s, 0.02, b.x, P.MUD_FLAT.y + 0.011, b.z, 7), 0x3a3022, 0), { noCast: true });
}

const bench = (/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
  kit.put('wood', M.paint, K.paint(box(1.5, 0.08, 0.5, x, y + 0.45, z), BENCH, 0));
  kit.put('wood', M.paint, K.paint(box(1.5, 0.4, 0.06, x, y + 0.72, z - 0.22), BENCH, 0.3));
  for (const dx of [-0.65, 0.65]) kit.put('wood', M.paint, K.paint(box(0.08, 0.45, 0.45, x + dx, y + 0.22, z), WOOD, 0));
};

function drawLanding(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  kit.put('sand', M.paint, K.paint(cyl(G.LANDING_R + 0.6, G.LANDING_R + 1.4, 0.37, P.LANDING.x, -0.165, P.LANDING.z, 20), P.LOOK.sand, 0), { noCast: true });
  bench(kit, M, P.LANDING.bench.x, 0.02, P.LANDING.bench.z);
  const s = P.LANDING.sign;
  kit.put('wood', M.paint, K.paint(cyl(0.08, 0.1, 1.5, s.x, 0.77, s.z, 6), WOOD, 0));
  kit.put('wood', M.paint, K.paint(box(1.1, 0.5, 0.06, s.x, 1.35, s.z), BENCH, 0.4)); // a plain board: the words are a later slice
}

function drawHeronBend(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const p = P.HERON_BEND.post;
  kit.put('wood', M.paint, K.paint(cyl(0.2, 0.26, 1.5, p.x, DY + 0.75, p.z, 7), WOOD, -0.4));
  kit.put('wood', M.paint, K.paint(cyl(0.22, 0.2, 0.08, p.x, DY + 1.52, p.z, 7), 0x8a7452, 0));
  bench(kit, M, P.HERON_BEND.bench.x, DY, P.HERON_BEND.bench.z);
}

function drawHut(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.Material} */ glow) {
  const S = P.STILT_HUT, h = P.HUT_HOUSE;
  kit.put('wood', M.paint, K.paint(box(2.5, 2.1, 2.9, h.x, DY + 1.05, h.z), 0xa08460, 0.2));
  kit.put('wood', M.paint, K.paint(K.place(new THREE.ConeGeometry(2.4, 1.1, 4), h.x, DY + 2.65, h.z, { yaw: Math.PI / 4, sx: 1.05, sz: 1.25 }), 0x6f5a3e, 0));
  kit.put('wood', M.paint, K.paint(box(0.05, 1.1, 0.7, h.x - 1.27, DY + 0.65, h.z), 0x4a3a2a, 0)); // the door, on the walk's side
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.put('piles', M.paint, K.paint(cyl(0.14, 0.17, DY + 0.4, h.x + dx * 1.1, (DY - 0.4) / 2, h.z + dz * 1.3, 5), 0x5a4a38, 0));
  const l = S.lantern;
  kit.put('wood', M.paint, K.paint(cyl(0.07, 0.09, 1.7, l.x, DY + 0.85, l.z, 6), WOOD, 0));
  kit.put('glow', glow, K.paint(new THREE.SphereGeometry(0.16, 8, 6).translate(l.x, DY + 1.82, l.z), P.LOOK.lantern, 0), { noCast: true });
  const hm = S.hammock; // two posts and a sagging sling between them
  for (const dx of [-1.2, 1.2]) kit.put('wood', M.paint, K.paint(cyl(0.06, 0.08, 1.3, hm.x + dx, DY + 0.65, hm.z, 5), WOOD, 0));
  kit.put('cloth', M.paint, K.paint(box(2.2, 0.06, 0.7, hm.x, DY + 0.7, hm.z, { roll: 0 }), 0xc87a5a, 0));
  kit.put('cloth', M.paint, K.paint(box(0.7, 0.06, 0.7, hm.x - 0.75, DY + 0.8, hm.z, { roll: -0.3 }), 0xc87a5a, 0.3));
  kit.put('cloth', M.paint, K.paint(box(0.7, 0.06, 0.7, hm.x + 0.75, DY + 0.8, hm.z, { roll: 0.3 }), 0xc87a5a, 0.3));
}

/** The roots, the thickets, the burrows and the five places, into `kit`. */
export function drawNature(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.Material} */ glow) {
  drawGapRoots(kit, M); drawThickets(kit, M); drawBurrows(kit, M); drawLanding(kit, M); drawHeronBend(kit, M); drawHut(kit, M, glow);
}
