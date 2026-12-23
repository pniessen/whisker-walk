// THE ZINC QUAYS: THE IRON TOWER, DRAWN (its own lazy stage: paristowerlife.js fetches it as she walks into the garden). Four curved
// lattice legs on stone feet, a great arch on each side, two railed platforms, the stair, the cat-only girders, and a narrowing top
// with a small cabin and a spire. Every bar is a box in a merged bucket (hollowkit.js): a handful of meshes for thousands of bars, never
// one mesh a bar. Warm brown iron, darker low; plates and rivets at a cat's eye height on the feet. Every number is paristowerplan.js's.
// UNLIT on purpose (spec section 4): one lit vertex-colour material, no self-lit colour, no map, no lamp anywhere in it, so at night it stands
// as dark as the sky. The fine lattice (the ties and small diagonals) casts nothing and is hidden far off, where the big bars read alone.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as T from './paristowerplan.js';

const TW = T.TOWER;
const IRON_LOW = new THREE.Color(0x3d2a1e), IRON_HIGH = new THREE.Color(0x8b6444), _c = new THREE.Color();
/** The iron's tone at height y: dark at the feet, warm brown up the legs. */
export function ironHex(/** @type {number} */ y) {
  return _c.copy(IRON_LOW).lerp(IRON_HIGH, Math.min(1, Math.max(0, y / 48)) ** 0.8).getHex();
}
const DECK = 0x5d5046, RAIL = 0x2e231b, STONE = 0xb7ab94, PAVING = 0xa99c86;
const LEG_SECTIONS = [1.4, 4, 7, 10.5, 14, 17.5, 21, 24.5, 28, 32, 36, 40.5, 45, 49, 53, 56.5];
export const FINE_FAR = 90; // past this many metres the fine lattice is hidden (its bars are under a pixel)

const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4();
/** A world point from the tower's frame. */
const W = (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ v) => new THREE.Vector3(TW.x + u, y, TW.z + v);

/** A box from A to B, `w` across and `h` deep (its top `drop` below the line: 0 centres it), painted `hex`. */
function beam(/** @type {THREE.Vector3} */ A, /** @type {THREE.Vector3} */ B, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ hex, drop = 0) {
  _f.subVectors(B, A); const len = _f.length(); _f.normalize();
  _r.crossVectors(_up, _f); if (_r.lengthSq() < 1e-6) _r.set(1, 0, 0); _r.normalize();
  _u.crossVectors(_f, _r).normalize();
  const g = new THREE.BoxGeometry(w, h, len);
  g.applyMatrix4(_m.makeBasis(_r, _u, _f));
  g.translate((A.x + B.x) / 2 - _u.x * drop, (A.y + B.y) / 2 - _u.y * drop, (A.z + B.z) / 2 - _u.z * drop);
  return K.paint(g, hex, hash01(A.x + B.x, A.z + B.z, 3) - 0.5);
}

/** The drawing's buckets: `put(key, geo)` (the low tier leaves out the fine ones), and `mesh(key)` merges one bucket into one mesh. */
function buckets(/** @type {THREE.Material} */ mat, /** @type {boolean} */ low) {
  /** @type {Map<string, THREE.BufferGeometry[]>} */ const geos = new Map();
  const FINE = new Set(['fine', 'rivets']);
  const NOCAST = new Set(['fine', 'rivets', 'rail', 'props', 'paving']);
  return {
    keys: () => [...geos.keys()],
    put(/** @type {string} */ key, /** @type {THREE.BufferGeometry} */ geo) {
      if (low && FINE.has(key)) { geo.dispose(); return; }
      const list = geos.get(key) ?? []; list.push(geo); geos.set(key, list);
    },
    mesh(/** @type {string} */ key) {
      const list = geos.get(key) ?? [];
      const m = new THREE.Mesh(list.length === 1 ? list[0] : mergeGeometries(list), mat);
      if (list.length > 1) for (const g of list) g.dispose();
      m.name = `paristower:${key}`;
      m.castShadow = !NOCAST.has(key); m.receiveShadow = true;
      Object.assign(m.userData, { noContactShadow: true, noMerge: true, noCast: NOCAST.has(key) });
      return m;
    },
  };
}
/** @typedef {ReturnType<typeof buckets>} Buckets */

/** A leg's corner at height y: the leg at (su, sv), its corner (du, dv). */
const corner = (/** @type {number} */ su, /** @type {number} */ sv, /** @type {number} */ du, /** @type {number} */ dv, /** @type {number} */ y) => {
  const c = T.legAt(y), h = T.legHalf(y);
  return W(su * (c + du * h), y, sv * (c + dv * h));
};
const SIGNS = /** @type {[number, number][]} */ ([[-1, -1], [1, -1], [1, 1], [-1, 1]]);

/** One of the four legs: chords, a ring at each section, an X on each face; plates and rivets low on the inner faces. */
function leg(/** @type {Buckets} */ B, /** @type {number} */ su, /** @type {number} */ sv) {
  {
    B.put('stone', K.paint(K.place(new THREE.BoxGeometry(4.6, 1.4, 4.6), TW.x + su * TW.foot, 0.7, TW.z + sv * TW.foot), STONE, 0));
    B.put('stone', K.paint(K.place(new THREE.BoxGeometry(5.0, 0.3, 5.0), TW.x + su * TW.foot, 0.15, TW.z + sv * TW.foot), 0x9d917c, 0));
    for (let i = 0; i < LEG_SECTIONS.length; i++) {
      const y = LEG_SECTIONS[i], w = y < 28 ? 0.34 : 0.26;
      for (let k = 0; k < 4; k++) { const [a, b] = SIGNS[k], [c, d] = SIGNS[(k + 1) % 4]; B.put('iron', beam(corner(su, sv, a, b, y), corner(su, sv, c, d, y), w * 0.7, w * 0.7, ironHex(y))); }
      if (i === LEG_SECTIONS.length - 1) continue;
      const y2 = LEG_SECTIONS[i + 1], hex = ironHex((y + y2) / 2);
      for (const [du, dv] of SIGNS) B.put('iron', beam(corner(su, sv, du, dv, y), corner(su, sv, du, dv, y2), w, w, hex));
      for (const d of [-1, 1]) { // the X on each face
        B.put('iron', beam(corner(su, sv, d, -1, y), corner(su, sv, d, 1, y2), w * 0.45, w * 0.45, hex));
        B.put('iron', beam(corner(su, sv, d, 1, y), corner(su, sv, d, -1, y2), w * 0.45, w * 0.45, hex));
        B.put('iron', beam(corner(su, sv, -1, d, y), corner(su, sv, 1, d, y2), w * 0.45, w * 0.45, hex));
        B.put('iron', beam(corner(su, sv, 1, d, y), corner(su, sv, -1, d, y2), w * 0.45, w * 0.45, hex));
        const ym = (y + y2) / 2; // the fine lattice: a mid tie and a small lozenge on each face
        B.put('fine', beam(corner(su, sv, d, -1, ym), corner(su, sv, d, 1, ym), 0.08, 0.08, hex));
        B.put('fine', beam(corner(su, sv, -1, d, ym), corner(su, sv, 1, d, ym), 0.08, 0.08, hex));
      }
    }
    rivetPlates(B, su, sv);
  }
}

/** Two iron plates low on each leg's inner faces (where a cat's eye is), each with three rows of rivet heads. */
function rivetPlates(/** @type {Buckets} */ B, /** @type {number} */ su, /** @type {number} */ sv) {
  const y = 2.3, c = T.legAt(y), h = T.legHalf(y), face = c - h;
  for (const along of ['u', 'v']) {
    const across = along === 'u' ? sv : su; // the face looks at the middle: its normal points along -s
    for (let row = 0; row < 3; row++) for (let k = 0; k < 8; k++) {
      const t = -h * 0.85 + (k / 7) * h * 1.7, ry = 1.75 + row * 0.55;
      const p = along === 'u' ? W(su * (c + t), ry, sv * (face - 0.06)) : W(su * (face - 0.06), ry, sv * (c + t));
      B.put('rivets', K.paint(K.place(new THREE.BoxGeometry(0.07, 0.07, 0.07), p.x, p.y, p.z, { yaw: 0.785 }), 0x6a4b33, 0));
    }
    const P = along === 'u' ? W(su * c, y, sv * (face - 0.02)) : W(su * (face - 0.02), y, sv * c);
    B.put('iron', K.paint(K.place(new THREE.BoxGeometry(along === 'u' ? 2 * h * 0.95 : 0.05, 1.7, along === 'u' ? 0.05 : 2 * h * 0.95), P.x, P.y, P.z), 0x4a3324, across * 0.2));
  }
}

/** The great arch on each side: two ribs, a zigzag between them, and verticals up to the first platform's band. */
function arches(/** @type {Buckets} */ B) {
  const y0 = 3, R = 8.7, H = 9.2, N = 14;
  for (let side = 0; side < 4; side++) {
    const at = (/** @type {number} */ s, /** @type {number} */ y) => { const v = -T.legAt(y); return side === 0 ? W(s, y, v) : side === 1 ? W(-v, y, s) : side === 2 ? W(-s, y, -v) : W(v, y, -s); };
    const rib = (/** @type {number} */ r, /** @type {number} */ hh, /** @type {number} */ k) => { const a = (k / N) * Math.PI; return at(r * Math.cos(a), y0 + hh * Math.sin(a)); };
    for (let k = 0; k < N; k++) {
      const hex = ironHex(8);
      B.put('iron', beam(rib(R, H, k), rib(R, H, k + 1), 0.42, 0.5, hex));
      B.put('iron', beam(rib(R - 0.8, H - 0.8, k), rib(R - 0.8, H - 0.8, k + 1), 0.3, 0.36, hex));
      B.put('fine', beam(rib(R, H, k), rib(R - 0.8, H - 0.8, k + 1), 0.1, 0.1, hex));
    }
    for (let s = -7.5; s <= 7.6; s += 1.5) { // the spandrels: from the rib up to the band under the deck
      const a = Math.acos(Math.max(-1, Math.min(1, s / R))), y = y0 + H * Math.sin(a);
      if (y < TW.p1.y - 2.1) B.put('fine', beam(at(s, y), at(s, TW.p1.y - 1.9), 0.12, 0.12, ironHex(11)));
    }
  }
}

/** A square band under a platform's edge (half `o`, from y - deep to y), with short ribs every 1.5 m. */
function band(/** @type {Buckets} */ B, /** @type {number} */ o, /** @type {number} */ y, /** @type {number} */ deep) {
  const hex = ironHex(y);
  for (const [a, b] of [[[-o, -o], [o, -o]], [[o, -o], [o, o]], [[o, o], [-o, o]], [[-o, o], [-o, -o]]]) {
    B.put('iron', beam(W(a[0], y - deep / 2, a[1]), W(b[0], y - deep / 2, b[1]), 0.22, deep, hex));
    const n = Math.round((2 * o) / 1.5);
    for (let k = 1; k < n; k++) { const t = k / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; B.put('fine', beam(W(u, y - deep, v), W(u, y - 0.25, v), 0.14, 0.14, hex)); }
  }
}

/** Joists under a ring platform, running across it every 2.4 m: the view up from under the arches. */
function joists(/** @type {Buckets} */ B, /** @type {number} */ o, /** @type {number} */ i, /** @type {number} */ y) {
  for (let s = -o + 1; s < o; s += 2.4) for (const [x0, z0, x1, z1] of [[s, -o, s, -i], [s, o, s, i], [-o, s, -i, s], [o, s, i, s]]) {
    B.put('iron', beam(W(x0, y - 0.55, z0), W(x1, y - 0.55, z1), 0.2, 0.5, ironHex(y)));
  }
}

/** The floors (paristowerplan.js towerFloors): decks as slabs, the flights with treads, the girders as deep beams. */
function floors(/** @type {Buckets} */ B) {
  for (const s of T.towerFloors()) {
    const len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0);
    if (len < 0.01) continue;
    if (s.y !== undefined) {
      if (s.y === 0) continue; // the paving under the tower is drawn whole
      B.put('deck', beam(new THREE.Vector3(s.x0, s.y, s.z0), new THREE.Vector3(s.x1, s.y, s.z1), s.width, 0.3, DECK, 0.15));
      continue;
    }
    const A = new THREE.Vector3(s.x0, s.y0, s.z0), Bp = new THREE.Vector3(s.x1, s.y1, s.z1);
    if (s.scramble) { B.put('iron', beam(A, Bp, s.width, 0.5, ironHex(A.y), 0.25)); B.put('iron', beam(A, Bp, 0.3, 1.2, ironHex(A.y), 0.6)); continue; }
    B.put('deck', beam(A, Bp, s.width, 0.25, DECK, 0.3));
    const n = Math.round(len / 0.5), rise = (/** @type {number} */ (s.y1) - /** @type {number} */ (s.y0)) / n;
    for (let k = 0; k < n; k++) { // the treads: a little saw of steps over the slab
      const t = (k + 0.5) / n, x = s.x0 + (s.x1 - s.x0) * t, z = s.z0 + (s.z1 - s.z0) * t, y = /** @type {number} */ (s.y0) + rise * (k + 1);
      B.put('deck', K.paint(K.place(new THREE.BoxGeometry(Math.abs(s.x1 - s.x0) > 0.1 ? len / n : s.width, 0.12, Math.abs(s.x1 - s.x0) > 0.1 ? s.width : len / n), x, y - 0.06, z), 0x6b5d50, (k % 2) * 0.4));
    }
  }
  B.put('paving', K.paint(K.place(new THREE.BoxGeometry(2 * TW.half, 0.06, 2 * TW.half), TW.x, 0.01, TW.z), PAVING, 0));
  const S = T.STAIR; // posts under the stair's landings
  for (const L of [S.landW, S.landE]) for (const u of [L.u0 + 0.3, L.u1 - 0.3]) for (const v of [S.laneA.v0 + 0.3, S.laneB.v1 - 0.3]) B.put('iron', beam(W(u, 0, v), W(u, 11.6, v), 0.22, 0.22, ironHex(4)));
}

/** A rail along a line in the tower's frame from height y0 to y1 (a flight's slope): top bar, mid bar, a post every 1.6 m at most. */
function rail(/** @type {Buckets} */ B, /** @type {number} */ u0, /** @type {number} */ v0, /** @type {number} */ u1, /** @type {number} */ v1, /** @type {number} */ y0, y1 = y0) {
  const r = TW.rail, len = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.ceil(len / 1.6));
  B.put('rail', beam(W(u0, y0 + r, v0), W(u1, y1 + r, v1), 0.07, 0.07, RAIL));
  B.put('rail', beam(W(u0, y0 + r * 0.5, v0), W(u1, y1 + r * 0.5, v1), 0.045, 0.045, RAIL));
  for (let k = 0; k <= n; k++) { const t = k / n, u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t, y = y0 + (y1 - y0) * t; B.put('rail', beam(W(u, y, v), W(u, y + r, v), 0.06, 0.06, RAIL)); }
}
/** A square of rails (half o) at y, leaving `gaps` ([side, from, to]; side 0 north, 1 east, 2 south, 3 west) open. */
function railSquare(/** @type {Buckets} */ B, /** @type {number} */ o, /** @type {number} */ y, /** @type {[number, number, number][]} */ gaps = []) {
  const sides = /** @type {[number, number, number, number][]} */ ([[-o, -o, o, -o], [o, -o, o, o], [-o, o, o, o], [-o, -o, -o, o]]);
  sides.forEach(([u0, v0, u1, v1], side) => {
    const cuts = gaps.filter((g) => g[0] === side).map((g) => [g[1], g[2]]).sort((a, b) => a[0] - b[0]);
    let from = side % 2 === 0 ? u0 : v0;
    const to = side % 2 === 0 ? u1 : v1;
    for (const [a, b] of [...cuts, [to, to]]) {
      if (a - from > 0.3) side % 2 === 0 ? rail(B, from, v0, a, v0, y) : rail(B, u0, from, u0, a, y);
      from = b;
    }
  });
}
function rails(/** @type {Buckets} */ B) {
  const S = T.STAIR, R = T.STAIR_RISE, p1 = TW.p1, p2 = TW.p2;
  for (let f = 0; f < S.flights; f++) {
    const lane = f % 2 === 0 ? S.laneB : S.laneA, east = f % 2 === 0, y0 = f * R, y1 = (f + 1) * R;
    const [ua, ub] = east ? [S.u0, S.u1] : [S.u1, S.u0];
    rail(B, ua, lane.v0 + 0.05, ub, lane.v0 + 0.05, y0, y1);
    rail(B, ua, lane.v1 - 0.05, ub, lane.v1 - 0.05, y0, y1);
    if (f < S.flights - 1) { const L = east ? S.landE : S.landW, ue = east ? L.u1 : L.u0; rail(B, ue, S.laneA.v0, ue, S.laneB.v1, y1); rail(B, L.u0, S.laneA.v0, L.u1, S.laneA.v0, y1); rail(B, L.u0, S.laneB.v1, L.u1, S.laneB.v1, y1); }
  }
  railSquare(B, p1.outer - 0.1, p1.y);
  railSquare(B, p1.inner + 0.1, p1.y, [[0, -4.6 - 0.8, -4.6 + 0.8], [2, -4, 6.4]]); // open where the first girder leaves, and over the stairwell (its own rails below)
  const H = T.STAIRWELL; // the stairwell's edges in the first platform, open where the top flight arrives (lane A at its west end)
  rail(B, H.u1 + 0.1, H.v0, H.u1 + 0.1, H.v1 + 0.1, p1.y); rail(B, H.u0, H.v1 + 0.1, H.u1 + 0.1, H.v1 + 0.1, p1.y); rail(B, H.u0 - 0.1, S.laneB.v0, H.u0 - 0.1, H.v1 + 0.1, p1.y);
  railSquare(B, p2.outer - 0.1, p2.y);
  railSquare(B, p2.well + 0.1, p2.y, [[2, -2 - 0.8, -2 + 0.8]]); // open where the last girder arrives
}

/** Above the second platform: ties between the legs, a little cabin and the spire. */
function top(/** @type {Buckets} */ B) {
  for (const y of [28, 36, 45, 53]) {
    const c = T.legAt(y), h = T.legHalf(y), hex = ironHex(y);
    for (const [su, sv] of SIGNS) {
      B.put('iron', beam(W(su * (c - h), y, sv * c), W(su * (c - h), y, -sv * c), 0.22, 0.3, hex));
      if (y > 28) B.put('fine', beam(W(su * (c - h), y, sv * (c - h)), W(-su * (c - h), y + 4, sv * (c - h)), 0.08, 0.08, hex));
    }
  }
  B.put('iron', K.paint(K.place(new THREE.BoxGeometry(2.6, 1.6, 2.6), TW.x, 57.3, TW.z), 0x7a573b, 0));
  B.put('iron', K.paint(K.place(new THREE.BoxGeometry(3.2, 0.2, 3.2), TW.x, 56.5, TW.z), 0x6a4a33, 0));
  B.put('iron', K.paint(K.place(new THREE.CylinderGeometry(0.06, 0.22, TW.top - 58.1, 6), TW.x, (TW.top + 58.1) / 2, TW.z), 0x7a573b, 0));
}

/** The lift: two guide rails up the north side, from the lawn to each platform. */
function liftGuides(/** @type {Buckets} */ B) {
  const s = T.LIFT.stops;
  for (let k = 0; k < s.length - 1; k++) for (const du of [-0.95, 0.95, 2.4]) B.put('iron', beam(new THREE.Vector3(s[k].x + du, s[k].y, s[k].z), new THREE.Vector3(s[k + 1].x + du, s[k + 1].y + 2.4, s[k + 1].z), 0.12, 0.12, ironHex(s[k].y)));
}

/** The still props on the first platform and by the look spot: the planted corner, the bench, the saucer, the painter's things, the telescope's post, a rug. */
function props(/** @type {Buckets} */ B) {
  const y = TW.p1.y, P = T.P1_PROPS;
  B.put('props', K.paint(K.place(new THREE.BoxGeometry(1.4, 0.6, 2.4), P.planter.x, y + 0.3, P.planter.z), 0x7b6a58, 0));
  for (let k = 0; k < 3; k++) B.put('props', K.paint(K.blob(P.planter.x + (hash01(k, 1, 2) - 0.5) * 0.6, y + 0.95, P.planter.z - 0.8 + k * 0.8, 0.5, 60 + k, { detail: 1, squash: 0.8 }), k === 1 ? 0x6f8f4a : 0x5d7d3f, k - 1));
  B.put('props', K.paint(K.place(new THREE.BoxGeometry(0.5, 0.08, 1.8), P.bench.x, y + 0.45, P.bench.z), 0x6a4f38, 0));
  B.put('props', K.paint(K.place(new THREE.BoxGeometry(0.08, 0.45, 1.8), P.bench.x + 0.25, y + 0.75, P.bench.z), 0x6a4f38, 0));
  for (const dz of [-0.8, 0.8]) B.put('props', K.paint(K.place(new THREE.BoxGeometry(0.45, 0.42, 0.08), P.bench.x, y + 0.21, P.bench.z + dz), RAIL, 0));
  B.put('props', K.paint(K.place(new THREE.CylinderGeometry(0.2, 0.15, 0.06, 12), P.saucer.x, y + 0.03, P.saucer.z), 0xf2ede2, 0));
  const pt = T.TOWER_SPOTS.find((s) => s.id === 'paint') ?? T.TOWER_SPOTS[0];
  B.put('props', K.paint(K.place(new THREE.BoxGeometry(2.2, 0.06, 0.4), pt.x, y + 0.3, pt.z - 0.7), 0x9a8466, 0));
  B.put('props', K.paint(K.place(new THREE.CylinderGeometry(0.16, 0.14, 0.26, 10), pt.x - 0.6, y + 0.46, pt.z - 0.7), 0x5b4030, 0));
  for (const dx of [-0.9, 0.9]) B.put('props', K.paint(K.place(new THREE.BoxGeometry(0.1, 0.3, 0.36), pt.x + dx, y + 0.15, pt.z - 0.7), 0x7a6650, 0));
  const sc = T.TOWER_SPOTS.find((s) => s.id === 'telescope') ?? T.TOWER_SPOTS[0];
  B.put('props', K.paint(K.place(new THREE.CylinderGeometry(0.06, 0.12, 1, 8), sc.x + 0.5, y + 0.5, sc.z), RAIL, 0));
  const lk = T.TOWER_SPOTS.find((s) => s.id === 'look') ?? T.TOWER_SPOTS[0];
  B.put('props', K.paint(K.place(new THREE.BoxGeometry(1.4, 0.03, 1.0), lk.x, TW.p2.y + 0.015, lk.z), 0x8a4b3a, 0));
}

/** One small moving piece: its own mesh (the life moves it), lit like the rest, never self-lit. */
function piece(/** @type {THREE.Material} */ mat, /** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ geos) {
  const g = geos.length === 1 ? geos[0] : mergeGeometries(geos);
  const m = new THREE.Mesh(g, mat);
  m.name = `paristower:${name}`;
  m.castShadow = false; m.receiveShadow = true;
  m.userData.noCast = true;
  return m;
}

/** The moving pieces, each centred on its own pivot: the lift basket and its weight, two pigeons, the rivet, the paper bird, the telescope's tube, the painter's brush and its dab. */
function movers(/** @type {THREE.Material} */ mat) {
  const p = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, /** @type {number} */ x = 0, /** @type {number} */ y = 0, /** @type {number} */ z = 0, o = {}) => K.paint(K.place(g, x, y, z, o), hex, 0);
  const basket = piece(mat, 'basket', [
    p(new THREE.BoxGeometry(1.7, 0.1, 1.5), 0x4a3324, 0, 0.05, 0),
    ...[[-0.83, 0], [0.83, 0]].map(([x, z]) => p(new THREE.BoxGeometry(0.05, 0.7, 1.5), 0x6b4a32, x, 0.4, z)),
    p(new THREE.BoxGeometry(1.7, 0.7, 0.05), 0x6b4a32, 0, 0.4, -0.73),
    p(new THREE.BoxGeometry(1.7, 0.08, 0.08), RAIL, 0, 2.3, 0),
    ...[[-0.83, -0.73], [0.83, -0.73], [-0.83, 0.73], [0.83, 0.73]].map(([x, z]) => p(new THREE.BoxGeometry(0.06, 2.3, 0.06), RAIL, x, 1.15, z)),
  ]);
  const weight = piece(mat, 'weight', [p(new THREE.BoxGeometry(0.7, 1.4, 0.5), 0x3a2b22, 0, 0.7, 0)]);
  const pigeon = (/** @type {number} */ k) => piece(mat, 'pigeon' + k, [
    p(new THREE.SphereGeometry(0.16, 8, 6), k ? 0x8d929b : 0x7d838d, 0, 0.15, 0, { sx: 1, sy: 0.85, sz: 1.35 }),
    p(new THREE.SphereGeometry(0.085, 8, 6), 0x6e7480, 0, 0.27, 0.13),
    p(new THREE.BoxGeometry(0.16, 0.03, 0.14), 0x6a707a, 0, 0.13, -0.24),
  ]);
  const rivet = piece(mat, 'rivet', [p(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 8), 0x8a6a4c, 0, 0, 0, { pitch: Math.PI / 2 })]);
  const bird = piece(mat, 'bird', [
    p(new THREE.ConeGeometry(0.16, 0.36, 3), 0xf1ead8, 0, 0.06, 0, { pitch: Math.PI / 2, sy: 1, sx: 1.6, sz: 0.4 }),
    p(new THREE.BoxGeometry(0.5, 0.01, 0.14), 0xe8e0cc, 0, 0.1, 0.02),
  ]);
  const scope = piece(mat, 'scope', [p(new THREE.CylinderGeometry(0.07, 0.1, 0.8, 8), 0x5a4a3a, 0, 0, 0.1, { pitch: Math.PI / 2 }), p(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 8), 0x7b6a52, 0, 0, 0.5, { pitch: Math.PI / 2 })]);
  const brush = piece(mat, 'brush', [p(new THREE.BoxGeometry(0.04, 0.04, 0.5), 0x9b7d5a, 0, 0, 0), p(new THREE.BoxGeometry(0.1, 0.06, 0.1), 0x4a3324, 0, 0, 0.28)]);
  const dab = piece(mat, 'dab', [p(new THREE.BoxGeometry(0.5, 0.36, 0.02), 0x8b6444, 0, 0, 0)]);
  return { basket, weight, pigeons: [pigeon(0), pigeon(1)], rivet, bird, scope, brush, dab };
}

/** @typedef {{ group: THREE.Group, parts: ReturnType<typeof movers>, fine: THREE.Mesh[], info: Readonly<{ meshes: number, casters: number, triangles: number }>, dispose(): void }} DrawnTower */
/** Draws the tower into `scene` a piece at a time: each `next()` is one short piece of work (a leg, the arches, one bucket's merge),
 * so the life can spread it over frames and no frame freezes. The last step adds the group and returns the drawn tower. */
export function* towerSteps(/** @type {THREE.Scene} */ scene, { low = false } = {}) {
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.82 });
  const B = buckets(mat, low);
  for (const [su, sv] of SIGNS) { leg(B, su, sv); yield; }
  arches(B); yield;
  band(B, TW.p1.outer, TW.p1.y, 1.8); band(B, TW.p1.inner, TW.p1.y, 1.2); joists(B, TW.p1.outer, TW.p1.inner, TW.p1.y);
  band(B, TW.p2.outer, TW.p2.y, 1.4); band(B, TW.p2.well, TW.p2.y, 0.8); joists(B, TW.p2.outer, TW.p2.well, TW.p2.y); yield;
  floors(B); yield;
  rails(B); yield;
  top(B); liftGuides(B); props(B); yield;
  const group = new THREE.Group();
  group.name = 'paristower';
  /** @type {THREE.Mesh[]} */ const meshes = [];
  for (const key of B.keys()) { const m = B.mesh(key); meshes.push(m); group.add(m); yield; }
  const parts = movers(mat);
  for (const m of [parts.basket, parts.weight, ...parts.pigeons, parts.rivet, parts.bird, parts.scope, parts.brush, parts.dab]) group.add(m);
  scene.add(group);
  /** @type {THREE.Mesh[]} */ const all = [];
  group.traverse((o) => { if (o instanceof THREE.Mesh) all.push(o); });
  const tri = (/** @type {THREE.Mesh} */ m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const info = Object.freeze({ meshes: all.length, casters: all.filter((m) => m.castShadow).length, triangles: Math.round(all.reduce((n, m) => n + tri(m), 0)) });
  const fine = meshes.filter((m) => m.name === 'paristower:fine' || m.name === 'paristower:rivets');
  return /** @type {DrawnTower} */ ({
    group, parts, fine, info,
    dispose() { scene.remove(group); for (const m of all) m.geometry.dispose(); mat.dispose(); },
  });
}
/** Draws the whole tower at once (the tests, and a page that is not running frames). */
export function drawTower(/** @type {THREE.Scene} */ scene, opts = {}) {
  const it = towerSteps(scene, opts);
  for (;;) { const r = it.next(); if (r.done) return /** @type {DrawnTower} */ (r.value); }
}
