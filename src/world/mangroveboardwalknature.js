// MANGROVE BOARDWALK: THE ROOTS AND THE PLACES DRAWN (stage b). The root tops in the three gaps, the thickets (a wall of low roots and a leaf canopy west and north), the crab burrows on the mud flat, the Landing's sand, bench and sign,
// the Heron Bend's post and bench, the Fork, and the Stilt Hut with its lantern and hammock. Every number is mangroveboardwalkplan.js's; pieces are painted and merged by bucket (hollowkit.js).
import * as THREE from 'three';
import * as P from './mangroveboardwalkplan.js';
import * as G from './mangroveboardwalkground.js';
import * as K from './hollowkit.js';

const DY = P.DECK_Y;
const WOOD = 0x7a6244, BENCH = 0x9a7c52;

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

function drawBurrows(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const b of P.crabBurrows()) kit.put('burrow', M.paint, K.paint(cyl(0.12 * b.s, 0.14 * b.s, 0.02, b.x, P.MUD_FLAT.y + 0.011, b.z, 7), 0x3a3022, 0), { noCast: true });
}

const bench = (/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
  kit.put('wood', M.paint, K.paint(box(1.5, 0.08, 0.5, x, y + 0.45, z), BENCH, 0));
  kit.put('wood', M.paint, K.paint(box(1.5, 0.4, 0.06, x, y + 0.72, z - 0.22), BENCH, 0.3));
  for (const dx of [-0.65, 0.65]) kit.put('wood', M.paint, K.paint(box(0.08, 0.45, 0.45, x + dx, y + 0.22, z), WOOD, 0));
};

/** Shade a painted piece by height: `lo` at the foot, `hi` at the top (the Landing's skirt fading into the mud). */
function shadeByY(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ y0, /** @type {number} */ y1) {
  const a = new THREE.Color(lo), b = new THREE.Color(hi), c = new THREE.Color(), pos = g.attributes.position, col = g.attributes.color;
  for (let i = 0; i < pos.count; i++) { c.copy(a).lerp(b, Math.min(1, Math.max(0, (pos.getY(i) - y0) / (y1 - y0)))); col.setXYZ(i, c.r, c.g, c.b); }
  return g;
}

/** The Landing's ground: packed damp sand (not a white sheet), a skirt that sinks into the wet mud, worn planks to the deck, shells, fallen leaves, a coil of rope and a crab. Looks only: she walks on the disc in mangroveboardwalkground.js. */
function drawLandingGround(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const { x: lx, z: lz } = P.LANDING, R = G.LANDING_R;
  kit.put('sand', M.paint, K.paint(cyl(R + 0.4, R + 0.9, 0.37, lx, -0.165, lz, 20), 0x9c8462, 0), { noCast: true });
  [[-55, -3, 2.4, 0x7e6a4e], [-50.5, 3.5, 1.8, 0x7e6a4e], [-57.5, 2.5, 1.6, 0x857052], [-53.5, 4.5, 1.5, 0xb09878], [-51, -4.5, 1.7, 0xb09878], [-56, 0.5, 1.2, 0xa89070]].forEach(([x, z, r, hex], i) =>
    kit.put('sand', M.paint, K.paint(new THREE.CircleGeometry(r, 9).rotateX(-Math.PI / 2).scale(1, 1, 0.7).rotateY(i).translate(x, 0.016 + i * 0.001, z), hex, 0), { noCast: true }));
  kit.put('sand', M.paint, shadeByY(K.paint(new THREE.CylinderGeometry(R + 0.4, R + 3.6, 0.3, 22, 1, true).translate(lx, -0.13, lz), 0, 0), 0x4a3c2a, 0xa38c66, -0.28, 0.02), { noCast: true });
  for (let i = 0; i < 6; i++) kit.put('wood', M.paint, K.paint(box(0.34, 0.05, 2.1 - (i % 2) * 0.3, -49.6 + i * 0.62, 0.035, (i % 3 - 1) * 0.08, { yaw: (i % 3 - 1) * 0.05 }), 0x8f7656, (i % 3) - 1));
  const spots = [[-55.5, -2.8], [-53.2, -4.6], [-57.6, 1.2], [-50.4, -3.9], [-56.1, 4.1], [-48.7, 4.4], [-54.6, -0.9], [-51.2, 5.2], [-58.3, -2.2], [-49.9, 2.6]];
  spots.forEach(([x, z], i) => {
    const shell = i % 2 === 0, hex = shell ? [0xf0e0cc, 0xe8c4b4, 0xdcd0b0][i % 3] : [0x8a8a3a, 0x9a6a32, 0x6e7a34][i % 3];
    const geo = shell ? new THREE.SphereGeometry(0.09, 5, 3, 0, Math.PI * 2, 0, Math.PI / 2) : new THREE.CircleGeometry(0.13, 5).rotateX(-Math.PI / 2);
    kit.put('sand', M.paint, K.paint(K.place(geo, x, 0.025, z, { sx: shell ? 1 : 0.38, sy: shell ? 0.45 : 1, yaw: i * 1.3 }), hex, 0), { noCast: true });
  });
  for (const [r, y] of [[0.3, 0.05], [0.22, 0.1]]) kit.put('cloth', M.paint, K.paint(new THREE.TorusGeometry(r, 0.045, 4, 12).rotateX(Math.PI / 2).translate(-55.4, y, -1.6), 0xb89a68, 0));
  kit.put('cloth', M.paint, K.paint(cyl(0.04, 0.04, 1.6, -54.7, 0.04, -2.2, 4, { roll: Math.PI / 2, yaw: 0.7 }), 0xb89a68, 0));
  const c = { x: -56.8, z: -4.2 }; // a little red crab at the Landing's edge, side-on to the walk
  kit.put('cloth', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.16, 7, 4), c.x, 0.08, c.z, { sy: 0.5, sz: 0.75 }), 0xc8502e, 0));
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) kit.put('cloth', M.paint, K.paint(cyl(0.015, 0.015, 0.22, c.x + s * 0.16, 0.05, c.z - 0.08 + k * 0.08, 3, { roll: s * 1.1 }), 0xa8402a, 0));
    kit.put('cloth', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.06, 5, 3), c.x + s * 0.1, 0.1, c.z + 0.17, { sx: 0.7 }), 0xd8603a, 0));
  }
}

function drawLanding(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  drawLandingGround(kit, M);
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
  drawGapRoots(kit, M); drawBurrows(kit, M); drawLanding(kit, M); drawHeronBend(kit, M); drawHut(kit, M, glow);
}
