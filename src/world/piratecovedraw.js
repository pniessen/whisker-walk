// PIRATE COVE: THE DRAWING (slice 1, layout only). Every number is piratecoveplan.js's: the ship's deck line, the stacks, the bridge, the pools, the bench, the dock, the driftwood, the cliffs.
// Flat-shaded pieces painted one colour each (vertex colours), gathered into four merged meshes (wood, rock, props, sea). No canvas, no Math.random, no clock: the small jitters are hash01 of
// the piece's own place, so the cove is the same cove every walk.
import * as THREE from 'three';
import { paint, place, blob, createKit, hollowMaterials } from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './piratecoveplan.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {ReturnType<typeof createKit>} Kit */

const WOOD = [0x8a7352, 0x7b6646, 0x6d5a3e, 0x947c5a]; // weathered planks, light to dark
const DECK = [0xa58a62, 0x9a8058]; // the deck's two plank tones
const ROCK = [0xa59883, 0x968a77, 0xb3a68f]; // the cove's warm grey rock, three tones
const HATCH_RIM = 0xe8b64a; // the hatch's lit rim: bright, so the dark never reads as a pit
const BARREL = 0x7a5a38, HOOP = 0x3f4650;

/** A quad (four corners in order) as two triangles, wound to face `hint`. */
function quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {V3} */ hint, /** @type {number} */ hex) {
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const flip = n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0;
  const p = flip ? [a, d, c, a, c, b] : [a, b, c, a, c, d];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
  g.computeVertexNormals();
  return paint(g, hex);
}
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {Record<string, number>} */ o = {}) =>
  paint(place(new THREE.BoxGeometry(w, h, d), x, y, z, o), hex, hash01(x, z, 3) * 2 - 1);
const cyl = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, seg = 8, /** @type {Record<string, number>} */ o = {}) =>
  paint(place(new THREE.CylinderGeometry(r1, r0, h, seg, 1), x, y, z, o), hex, hash01(x, z, 5) * 2 - 1);

/** A plank slab or a solid ramp: a top that climbs from (x0, z0, y0) to (x1, z1, y1), `w` wide, down to `bottom` (absolute y), its top in strips of two tones. */
function slab(/** @type {Kit} */ kit, /** @type {import('three').Material} */ M, /** @type {string} */ key, /** @type {number[]} */ [x0, z0, y0, x1, z1, y1], /** @type {number} */ w, /** @type {number | ((y: number) => number)} */ bottom, /** @type {number[]} */ tones, strips = 4, { noCast = false } = {}) {
  const len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
  const at = (/** @type {number} */ t, /** @type {number} */ s, /** @type {number} */ y) => /** @type {V3} */ ([x0 + (x1 - x0) * t + nx * s, y, z0 + (z1 - z0) * t + nz * s]);
  const yT = (/** @type {number} */ t) => y0 + (y1 - y0) * t, yB = (/** @type {number} */ t) => (typeof bottom === 'function' ? bottom(yT(t)) : bottom);
  for (let i = 0; i < strips; i++) {
    const a = -w / 2 + (w * i) / strips, b = -w / 2 + (w * (i + 1)) / strips;
    kit.put(key, M, quad(at(0, a, yT(0)), at(0, b, yT(0)), at(1, b, yT(1)), at(1, a, yT(1)), [0, 1, 0], tones[i % tones.length]), { noCast });
  }
  for (const sgn of [-1, 1]) kit.put(key, M, quad(at(0, sgn * w / 2, yT(0)), at(1, sgn * w / 2, yT(1)), at(1, sgn * w / 2, yB(1)), at(0, sgn * w / 2, yB(0)), [nx * sgn, 0, nz * sgn], WOOD[2]), { noCast });
  kit.put(key, M, quad(at(0, -w / 2, yT(0)), at(0, w / 2, yT(0)), at(0, w / 2, yB(0)), at(0, -w / 2, yB(0)), [x0 - x1, 0, z0 - z1], WOOD[2]), { noCast });
  kit.put(key, M, quad(at(1, -w / 2, yT(1)), at(1, w / 2, yT(1)), at(1, w / 2, yB(1)), at(1, -w / 2, yB(1)), [x1 - x0, 0, z1 - z0], WOOD[2]), { noCast });
}

/** The hull: a solid wedge of planked strakes under the tilted deck (parallel to it, darkest low down), the deck in plank strips. */
function drawShip(/** @type {Kit} */ kit, /** @type {import('three').Material} */ M) {
  const zEnd = P.DECK_END_Z, half = P.SHIP.w / 2 - 0.1, yb = -0.1, top = P.deckY;
  const level = (/** @type {number} */ z, /** @type {number} */ o) => Math.max(yb, top(z) - o);
  for (let j = 0; level(zEnd, j * 0.8) > yb; j++) {
    const o1 = j * 0.8, o2 = (j + 1) * 0.8, hex = WOOD[(j + (j > 5 ? 2 : 0)) % WOOD.length];
    for (const sgn of [-1, 1]) {
      const x = sgn * half;
      kit.put('wood', M, quad([x, level(0, o1), 0], [x, level(zEnd, o1), zEnd], [x, level(zEnd, o2), zEnd], [x, level(0, o2), 0], [sgn, 0, 0], hex));
    }
    kit.put('wood', M, quad([-half, level(zEnd, o1), zEnd], [half, level(zEnd, o1), zEnd], [half, level(zEnd, o2), zEnd], [-half, level(zEnd, o2), zEnd], [0, 0, -1], hex)); // the bow
  }
  kit.put('wood', M, quad([-half, top(0), 0], [half, top(0), 0], [half, yb, 0], [-half, yb, 0], [0, 0, 1], WOOD[2])); // the stern, open to the ramp
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = -half + ((2 * half) * i) / n, b = -half + ((2 * half) * (i + 1)) / n;
    kit.put('wood', M, quad([a, top(0), 0], [b, top(0), 0], [b, top(zEnd), zEnd], [a, top(zEnd), zEnd], [0, 1, 0], DECK[i % 2]));
  }
  // the rails: a post at each plan post, a top beam and a low beam along each side
  for (const r of P.deckRails()) kit.put('wood', M, box(0.14, 1, 0.14, r.x, top(r.z) + 0.5, r.z, WOOD[3]));
  const pitch = Math.atan2(top(zEnd) - top(0), -zEnd);
  for (const sgn of [-1, 1]) for (const h of [0.95, 0.5]) {
    const zc = (zEnd + -0.5) / 2;
    kit.put('wood', M, box(0.1, 0.1, Math.hypot(zEnd + 0.5, top(zEnd) - top(0)), sgn * (half - 0.1), top(zc) + h, zc, WOOD[1], { pitch }));
  }
  for (const h of [0.95, 0.5]) kit.put('wood', M, box(half * 2 - 0.1, 0.1, 0.1, 0, top(zEnd) + h, zEnd + 0.05, WOOD[1])); // the bow's cross rails
  // the ramp up from the sand: a solid slope of grey driftwood planks
  slab(kit, M, 'wood', [P.SHIP.x, 5, 0, P.SHIP.x, P.SHIP.sternZ, P.DECK_STERN_Y], 3, -0.05, [WOOD[3], WOOD[0]], 4);
  // the masts: one broken stump with a splintered top, one standing with a lookout hoop
  const [m1, m2] = P.SHIP.masts;
  kit.put('wood', M, cyl(0.3, 0.2, 2.4, m1.x, top(m1.z) + 1.2, m1.z, WOOD[2], 7));
  kit.put('wood', M, cyl(0.2, 0.02, 0.5, m1.x, top(m1.z) + 2.65, m1.z, WOOD[3], 5, { roll: 0.2 }));
  kit.put('wood', M, cyl(0.26, 0.16, 7.2, m2.x, top(m2.z) + 3.6, m2.z, WOOD[2], 8));
  kit.put('wood', M, box(3.4, 0.14, 0.14, m2.x, top(m2.z) + 5.6, m2.z, WOOD[1])); // the yard, bare
  const hoop = new THREE.TorusGeometry(0.75, 0.07, 4, 12); hoop.rotateX(Math.PI / 2);
  kit.put('wood', M, paint(place(hoop, m2.x, top(m2.z) + 6.6, m2.z), WOOD[3]));
  // the hatch: a low coaming with a bright rim and a dark, closed lid (no open hole)
  const h = P.SHIP.hatch, hy = top(h.z);
  kit.put('props', M, box(h.r * 2, 0.3, h.r * 2, h.x, hy + 0.15, h.z, WOOD[2]));
  kit.put('props', M, box(h.r * 2 + 0.16, 0.06, h.r * 2 + 0.16, h.x, hy + 0.32, h.z, HATCH_RIM));
  kit.put('props', M, box(h.r * 2 - 0.2, 0.05, h.r * 2 - 0.2, h.x, hy + 0.35, h.z, 0x5a4a34));
  for (const b of P.SHIP.barrels) {
    kit.put('props', M, cyl(b.r, b.r * 0.9, 0.95, b.x, top(b.z) + 0.43, b.z, BARREL, 9));
    for (const dy of [0.18, 0.72]) kit.put('props', M, cyl(b.r + 0.02, b.r + 0.02, 0.06, b.x, top(b.z) + dy, b.z, HOOP, 9));
  }
}

/** The gull stack's boardwalk: planks on a thin slab, standing on posts, climbing 3.5 m up to the stack's edge. */
function drawBoardwalk(/** @type {Kit} */ kit, /** @type {import('three').Material} */ M) {
  const R = P.GULL_RAMP, rise = (/** @type {number} */ z) => P.PIRATECOVE_GROUND.y(R.x, z);
  slab(kit, M, 'wood', [R.x, R.z0, 0, R.x, R.z1, P.GULL_STACK.h], R.w, (y) => y - 0.25, [DECK[0], DECK[1]], 4);
  for (let z = R.z0 - 1; z >= R.z1; z -= 3) for (const sgn of [-1, 1]) kit.put('wood', M, box(0.22, rise(z) - 0.1, 0.22, R.x + sgn * (R.w / 2 - 0.12), (rise(z) - 0.25) / 2 - 0.05, z, WOOD[2]));
  for (const sgn of [-1, 1]) { // a low kerb along each side, so the edge reads
    const len = Math.hypot(R.z1 - R.z0, P.GULL_STACK.h), zc = (R.z0 + R.z1) / 2;
    kit.put('wood', M, box(0.14, 0.18, len, R.x + sgn * (R.w / 2 - 0.07), P.GULL_STACK.h / 2 + 0.09, zc, WOOD[3], { pitch: Math.atan2(P.GULL_STACK.h, R.z0 - R.z1) }));
  }
}

/** A sea stack: a faceted frustum (jittered by hash01), a flat top, boulders at its foot. */
function drawStack(/** @type {Kit} */ kit, /** @type {import('three').Material} */ M, /** @type {{ x: number, z: number, r: number, h: number, top: number }} */ s) {
  const g = new THREE.CylinderGeometry(s.top + 0.12, s.r + 0.2, s.h + 0.4, 10, 3, false);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i), z = p.getZ(i), edge = y < s.h / 2 + 0.2 - 0.01 ? 1 : 0; // the top ring stays true so the cap is flat
    const k = edge ? 1 + 0.12 * (hash01(s.x + Math.round(x * 4), s.z + Math.round(z * 4), 11 + Math.round(y * 3)) - 0.5) * 2 : 1;
    p.setXYZ(i, x * k, y, z * k);
  }
  g.translate(s.x, (s.h - 0.4) / 2, s.z);
  kit.put('rock', M, paint(g, ROCK[0]));
  kit.put('rock', M, paint(place(new THREE.CylinderGeometry(s.top + 0.12, s.top + 0.12, 0.06, 10), s.x, s.h - 0.03, s.z), ROCK[2])); // the sunlit flat top
  for (let i = 0; i < 4; i++) {
    const a = Math.PI + 0.45 + i * 0.52 + hash01(s.x, i, 21) * 0.2, d = s.r + 0.2 + hash01(s.z, i, 22) * 0.8, // the sea side only (north), clear of the bridge: nothing she can reach
       r = 0.5 + hash01(s.x, i, 23) * 0.5;
    kit.put('rock', M, paint(place(blob(0, 0, 0, r, 40 + i), s.x + Math.cos(a) * d, r * 0.3, s.z + Math.sin(a) * d, { sy: 0.8 }), ROCK[i % 2 + 1]));
  }
}

/** The rope bridge: a plank every half metre between the two tops, a post and two ropes each side (the sway is a later slice). */
function drawBridge(/** @type {Kit} */ kit, /** @type {import('three').Material} */ M) {
  const s0 = P.GULL_STACK.top, s1 = P.BRIDGE.len - P.LOOKOUT_STACK.top, L = s1 - s0;
  const ux = (P.BRIDGE.toX - P.BRIDGE.fromX) / P.BRIDGE.len, uz = (P.BRIDGE.toZ - P.BRIDGE.fromZ) / P.BRIDGE.len, yaw = Math.atan2(ux, uz);
  const y = (/** @type {number} */ s) => P.GULL_STACK.h + (P.LOOKOUT_STACK.h - P.GULL_STACK.h) * ((s - s0) / L), pitch = -Math.atan2(P.LOOKOUT_STACK.h - P.GULL_STACK.h, L);
  for (let s = s0 + 0.25; s < s1; s += 0.5) {
    const c = P.bridgeAt(s);
    kit.put('wood', M, box(P.BRIDGE.w, 0.07, 0.42, c.x, y(s) - 0.035, c.z, DECK[Math.round(s * 2) % 2], { pitch, yaw }));
  }
  const mid = P.bridgeAt((s0 + s1) / 2), len = Math.hypot(L, P.LOOKOUT_STACK.h - P.GULL_STACK.h);
  for (const sgn of [-1, 1]) {
    const off = sgn * (P.BRIDGE.w / 2 + 0.08), nx = -uz * off, nz = ux * off;
    for (let s = s0; s <= s1 + 1e-6; s += L / 6) { const c = P.bridgeAt(s); kit.put('wood', M, box(0.12, 1.1, 0.12, c.x + nx, y(s) + 0.55, c.z + nz, WOOD[3])); }
    for (const h of [0.55, 1.05]) kit.put('wood', M, box(0.05, 0.05, len, mid.x + nx, y((s0 + s1) / 2) + h, mid.z + nz, 0xc9b891, { pitch, yaw }));
    kit.put('wood', M, box(0.07, 0.07, len, mid.x + nx, y((s0 + s1) / 2) - 0.1, mid.z + nz, 0xc9b891, { pitch, yaw })); // the foot rope under the planks' edge
  }
}

/** The cliffs and the far rocks round the cove: a chain of lumpy boulders (hash01-jittered icospheres), so the place has walls to look at. */
function drawRocks(/** @type {Kit} */ kit, /** @type {import('three').Material} */ M) {
  const lump = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ sy, /** @type {number} */ salt) =>
    kit.put('rock', M, paint(place(blob(0, 0, 0, r, salt, { detail: 1, squash: 1 }), x, r * sy * 0.35, z, { sy }), ROCK[Math.floor(hash01(x, z, salt) * 3)], hash01(z, x, salt) * 2 - 1));
  const [w, se] = P.CLIFFS;
  for (let z = w.z1 + 2.5; z <= w.z2 - 2.5; z += 3.2) lump(w.x1 - 1.4 - hash01(z, 1, 2) * 0.6, z, 2.6 + hash01(z, 3, 4) * 0.9, 1.9, 60 + Math.round(z));
  const n = 7;
  for (let i = 1; i < n; i++) {
    const t = i / n, x = se.x1 + (se.x2 - se.x1) * t + 2.2, z = se.z1 + (se.z2 - se.z1) * t;
    lump(x + hash01(i, 5, 6) * 0.5, z, 2.7 + hash01(i, 7, 8) * 0.8, 1.9, 80 + i);
  }
  const far = [];
  for (let z = -52; z <= 40; z += 8) far.push([-47, z], [47, z]);
  for (let x = -40; x <= 40; x += 8) far.push([x, 40]);
  far.forEach(([x, z], i) => lump(x + (hash01(x, z, 9) - 0.5) * 3, z + (hash01(z, x, 10) - 0.5) * 3, 4 + hash01(x, z, 11) * 3, 1.5 + hash01(x, z, 12), 120 + i));
}

/** Driftwood logs (the plan's seeded scatter: short stout logs that fit inside their colliders), the bench, the dock, the tide pools, the foam line. */
function drawBeach(/** @type {Kit} */ kit, /** @type {import('three').Material} */ M) {
  for (const d of P.driftwood()) {
    const len = d.r * 3.2;
    kit.put('props', M, paint(place(new THREE.CylinderGeometry(d.r * 0.55, d.r * 0.5, len, 7), d.x, d.r * 0.5, d.z, { roll: Math.PI / 2 + 0.05, yaw: d.yaw }), d.colour));
    kit.put('props', M, paint(place(new THREE.CylinderGeometry(d.r * 0.12, d.r * 0.2, len * 0.5, 5), d.x + Math.cos(d.yaw) * 0.1, d.r * 0.95, d.z - Math.sin(d.yaw) * 0.1, { roll: 0.9, yaw: d.yaw + 1 }), d.colour));
  }
  const b = P.BENCH;
  kit.put('props', M, box(1.5, 0.08, 0.42, b.x, 0.5, b.z, WOOD[0]));
  kit.put('props', M, box(1.5, 0.5, 0.06, b.x, 0.8, b.z + 0.2, WOOD[1], { roll: 0 }));
  for (const sx of [-0.6, 0.6]) kit.put('props', M, box(0.08, 0.5, 0.38, b.x + sx, 0.25, b.z, WOOD[2]));
  const k = P.DINGHY_DOCK;
  kit.put('wood', M, box(k.w, 0.08, k.d, k.x, 0.04, k.z, DECK[0]));
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.put('wood', M, box(0.16, 0.7, 0.16, k.x + dx * (k.w / 2 - 0.1), 0.35, k.z + dz * (k.d / 2 - 0.1), WOOD[2]));
  for (const t of P.TIDE_POOLS) {
    kit.put('props', M, paint(place(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 14), t.x, 0.03, t.z, { sx: t.w, sz: t.d }), 0x6f9aa6));
    kit.put('props', M, paint(place(new THREE.CylinderGeometry(0.5, 0.5, 0.012, 14), t.x, 0.02, t.z, { sx: t.w + 0.7, sz: t.d + 0.7 }), 0xb9a77c)); // the wet rim
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.28 + hash01(t.x, i, 3), r = 0.18 + hash01(t.z, i, 4) * 0.12;
      kit.put('rock', M, paint(place(blob(0, 0, 0, r, 70 + i, { detail: 0 }), t.x + Math.cos(a) * (t.w / 2 + 0.2), r * 0.2, t.z + Math.sin(a) * (t.d / 2 + 0.2), { sy: 0.55 }), ROCK[1]));
    }
  }
}

/** Draws the whole cove into the scene (stage b): the sea, the foam, the ship, the boardwalk, the stacks, the bridge, the rocks and the beach props. */
export function drawCove(/** @type {import('three').Scene} */ scene) {
  const M = hollowMaterials().paint, kit = createKit('piratecove');
  const W = P.WATERS[0];
  kit.put('sea', M, paint(place(new THREE.PlaneGeometry(400, W.maxZ + 220), 0, 0.04, (W.maxZ - 220) / 2, { pitch: -Math.PI / 2 }), P.LOOK.sea), { noCast: true });
  kit.put('sea', M, paint(place(new THREE.PlaneGeometry(400, 0.7), 0, 0.055, W.maxZ + 0.2, { pitch: -Math.PI / 2 }), 0xf1efe4), { noCast: true }); // the foam at the waterline
  drawShip(kit, M);
  drawBoardwalk(kit, M);
  drawStack(kit, M, P.GULL_STACK);
  drawStack(kit, M, P.LOOKOUT_STACK);
  drawBridge(kit, M);
  drawRocks(kit, M);
  drawBeach(kit, M);
  for (const m of kit.meshes()) { if (m.name.endsWith(':props') || m.name.endsWith(':sea')) m.castShadow = false; scene.add(m); }
}
