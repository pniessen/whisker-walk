// The Camp's leader's rock (split out of camp.js): the Highrock the family's
// camps have and the High Stone of a word set that answers
// wordRule('stoneSeat'), with their triangle budgets (re-exported by camp.js).
import * as THREE from 'three';
import { hash01 } from './campbake.js';

// What a rock asked for without its own colours gets: the Woods camp's (campLook, camp.js).
const WOODS_ROCK = 0x8a8a80;
const WOODS_MOSS = 0x6f8f3a;


// The Highrock (polish-camps4, layered in polish-camps5): a stepped, layered
// boulder the leader stands on. Built around the origin (x, z 0, its foot at
// y 0) in a frame turned to `away`, the direction from the rock to its back
// (a flat camp's is away from the camp's centre; the Gorge's is +x, inland,
// as its leader looks west over the gorge), and moved to the rock's spot by
// the caller. Four stones, all in one non-indexed, flat-shaded geometry:
//  - the main boulder: ten sides, laid in strata. Each stratum (at y ~0.25
//    and ~0.51) is three rings: a joint ring drawn in under the ledge, the
//    ledge's outer lip a few cm higher and wider (so the band between them
//    faces down: a dark joint), and the ledge's top ring a little higher
//    and 5-6 cm in (a nearly flat ledge, where moss grows); upright bands
//    between strata. Then a rounded shoulder (y 0.72, r 0.5) into the top
//    ring (rock.h, r 0.4) and a flat top cap at exactly rock.h (0.8), where
//    the leader stands. A little wider along the ring round the camp than
//    out from its centre, every corner pushed in or out by up to 6 % (hash01,
//    one push for the rings of a stratum so a ledge keeps its depth; the top
//    ring inward only), drawn in round the steps' side. No bottom cap.
//    HIGHROCK_BOULDER_TRIS triangles, first in the geometry.
//  - a back stone she leans on: a round, hash-jittered icosahedron (detail
//    1, 80 triangles) behind her and turned off to one side (towards the
//    fresh-kill pile), its top under 1.15 m; its corners above 0.82 m all
//    stay more than 0.44 m from the centre (corners only: a face between
//    them can dip a few cm nearer just above the top, where only a paw or
//    the tail could brush it).
//  - two step boulders (the same icosahedra), tops ~0.5 and ~0.25 m,
//    climbing round the side away from the pile, the low one nearer the
//    camp, so the rock reads as a climb up to the top.
// No vertex is further than 0.78 m (x and z) from the centre, none further
// back than 0.68 m along `away` (the Woods camp group stays under the
// contact-shadow scan's MAX_SPAN 6.5) and none below y 0; the collider is
// still the rock's r 0.6. polish-camps6: soft-shaded (softNormals: faces
// meeting under HIGHROCK.crease blend, so the stones and the sides read
// round, while the ledge lips, the joints and the top's rim stay sharp), and
// coloured per corner, not per face (camps5's per-face moss read as a
// harlequin football), a multiplier on the material's look.rock (opts.rock;
// it may pass 1 in a channel). Every term is a function of the corner's
// place and soft normal, so a smooth patch has one colour where its faces
// meet:
//  - grey: dark at the foot (0.70) to light at the top (1.0), mottled by a
//    soft value noise and a little hash, each stone a touch darker (its tint);
//  - facing down (under each ledge): to x 0.6, dark joints;
//  - cracks: one or two zigzag seams of corners up the boulder, x 0.42;
//  - lichen: soft pale 0xc9c79a patches by noise on the sides;
//  - moss: where the soft normal faces up, in noisy patches, olive at a
//    patch's edge into the clan's moss (opts.moss) at its heart, divided
//    channel-wise by look.rock (both linear) so it shows that moss.
// Every hash takes the rock's spot as well, so no two camps' rocks are alike.
const HIGHROCK = {
  // [y, r, stratum]; y null: rock.h. Rings of one stratum share a push.
  rings: /** @type {[number | null, number, number][]} */ ([
    [0, 0.6, 0],
    [0.2, 0.575, 1], [0.25, 0.655, 1], [0.27, 0.6, 1],  // joint, lip, ledge
    [0.46, 0.58, 2], [0.51, 0.64, 2], [0.53, 0.58, 2], // joint, lip, ledge
    [0.72, 0.5, 3],                                     // the shoulder
    [null, 0.4, 4],                                     // the top ring
  ]),
  sides: 10,
  along: 1.05,   // the ring-wise stretch ...
  out: 0.93,     // ... and the outward squash
  push: 0.06,
  tilt: 0.015,   // a stratum's rings rise or fall this much a corner, together
  stepSide: 0.16, // the boulder drawn in this share where the steps climb
  reach: 0.78,   // no vertex further from the centre (x and z)
  back: 0.68,    // nor further back along `away`
  clear: 0.44,   // a corner above clearY stays this far from the centre
  clearY: 0.82,
  stoneDetail: 1, // IcosahedronGeometry detail: 80 triangles a stone
  // stones: [turn off `away` (times side), out, y, rOut, rAlong, rY, tint, salt]
  stones: [
    [-0.9, 0.5, 0.74, 0.27, 0.34, 0.38, 0.95, 31], // the back stone, to the pile's side
    [1.25, 0.5, 0.25, 0.27, 0.3, 0.29, 0.9, 32],    // the high step, top ~0.5
    [2.05, 0.58, 0.12, 0.22, 0.27, 0.15, 0.88, 33], // the low step, top ~0.25
  ],
  base: 0.7,     // the grey at the foot (1.0 at the top)
  mottle: 0.16,  // ± half this by a soft noise, ...
  speck: 0.06,   // ... and ± half this by a hash of the corner
  joint: 0.6,    // facing down (under a ledge)
  crack: 0.42,   // a crack's corners
  crease: 48 * Math.PI / 180, // faces meeting at more than this keep a hard edge
  mossUp: [0.3, 0.8],   // the soft normal's y: no moss below, full above
  mossEdge: [0.66, 0.9], // up * 0.5 + noise * 0.7: bare rock to moss
  mossMax: 0.9,
  mossShade: 0.74,
  facet: 0.35,   // the drawn normal keeps this share of its face's own (low-poly)
  olive: 0x6e7240, // a moss patch's edge (its heart: the clan's moss)
  lichen: 0xc9c79a,
  lichenMax: 0.7,
  lichenShade: 0.95,
};
/** Triangles in the Highrock's main boulder (first in its geometry) and in all. */
export const HIGHROCK_BOULDER_TRIS = (HIGHROCK.rings.length - 1) * 2 * HIGHROCK.sides + HIGHROCK.sides;
export const HIGHROCK_TRIS = HIGHROCK_BOULDER_TRIS + HIGHROCK.stones.length * 20 * (HIGHROCK.stoneDetail + 1) ** 2;

// The High Stone (series switch A3; V2 gave it character, from the owner's
// look at the pictures): the leader's seat in the camps of a word set that
// answers wordRule('stoneSeat'), where the family's camps have the Highrock.
// An old meeting stone in the Highrock's place, inside its limits (HIGHROCK
// reach, back, clearance; the same collider, top and seats), round the origin
// in the same frame. No strata and no ledges:
//  - upright, weathered facets: twelve columns straight up the stone (no
//    half-side turn), each pushed in or out by up to 8 % (hash01) all the way
//    up (the top ring inward only), so the sides read as worn faces;
//  - a flared foot settled in the ground (r 0.6), a gentle waist (0.535 at
//    0.44-0.56 m), then a worn, bevelled rim (its ring dipped up to 2.5 cm
//    and drawn in up to 4 %, corner by corner) into a flat cap at exactly
//    rock.h (0.8), every bend under HIGHROCK.crease so the rim shades round;
//  - a lean of up to 4 cm at the top, mostly back from the camp;
//  - a weathered crack: three more columns (two lips 0.07 rad either side of
//    a seam) on the camp's side, away from the steps; the seam zigzags a
//    little ring by ring, sinks in (a groove, deepest where it notches the
//    rim) and is darkened from just above the foot to the top;
//  - moss on its top in two or three patches (clan's moss at a patch's heart,
//    olive at its ragged edge) that spill over the rim where the normal
//    camera sees them; the middle, where the leader sits, is worn bare, and
//    the sides keep the lichen only.
// The Highrock's two step stones stay as they are (HIGHROCK.stones[1] and [2]:
// the same place, salt and colour), so the climb still reads; its back stone
// goes. Every hash takes the rock's spot, so no two camps' stones are alike.
// HIGH_STONE_BOULDER_TRIS triangles first, then the steps.
const HIGH_STONE = {
  // [y, r]; y null: rock.h
  rings: /** @type {[number | null, number][]} */ ([[0, 0.6], [0.14, 0.58], [0.3, 0.55], [0.44, 0.535], [0.56, 0.535], [0.67, 0.49], [0.75, 0.44], [null, 0.37]]),
  sides: 12,      // the facets; the crack adds three columns
  push: 0.08,
  stepSide: 0.1,  // drawn in this share round the steps' side at the foot, none at the top
  lean: 0.04,     // the top's offset, m
  rimDip: 0.025,  // the worn rim's ring sinks up to this, ...
  rimIn: 0.04,    // ... and is drawn in up to this share
  crackLip: 0.07, // rad either side of the seam
  crackZig: 0.05, // rad the seam moves ring by ring
  // per ring, foot to top: how far the seam sinks (m) and its darkening
  crackDepth: [0, 0.012, 0.022, 0.025, 0.025, 0.028, 0.035, 0.045],
  crackDark: [1, 0.48, 0.42, 0.42, 0.42, 0.42, 0.4, 0.45],
  lipDark: 0.88,
  mossBare: [0.2, 0.3], // the top's middle, from its centre (m): bare, then moss may grow
  mossUp: [0.4, 0.62],  // the soft normal's y: no moss below, full above
  mossShade: 1.1,       // brighter than the Highrock's (0.74), so a patch shows from the camera
  mossHeart: [0.25, 0.75], // and more of it the clan's moss than olive (the Highrock's: 0.55 to 1)
  stones: [HIGHROCK.stones[1], HIGHROCK.stones[2]],
};
const HIGH_STONE_COLUMNS = HIGH_STONE.sides + 3;
/** Triangles in the High Stone's stone (first in its geometry) and in all. */
export const HIGH_STONE_BOULDER_TRIS = (HIGH_STONE.rings.length - 1) * 2 * HIGH_STONE_COLUMNS + HIGH_STONE_COLUMNS;
export const HIGH_STONE_TRIS = HIGH_STONE_BOULDER_TRIS + HIGH_STONE.stones.length * 20 * (HIGHROCK.stoneDetail + 1) ** 2;
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number} */ t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
// A soft value noise in [0, 1): hash01 at the corners of a unit lattice,
// blended with a smoothstep, so patches have soft, wandering edges.
function vnoise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ salt) {
  const xi = Math.floor(x); const yi = Math.floor(y); const zi = Math.floor(z);
  const u = smooth(0, 1, x - xi); const w = smooth(0, 1, y - yi); const t = smooth(0, 1, z - zi);
  const h = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => hash01(xi + a, yi + b, zi + c, salt);
  const l = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;
  return l(
    l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), w),
    l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), w),
    t,
  );
}
// Soft normals for a non-indexed triangle list: each corner takes the
// angle-weighted sum of the face normals round its place (corners within
// 0.1 mm) whose faces meet its own at under `crease`, so the facets of a
// round lump blend and a ledge's edge stays sharp. A face's own normal is
// always in its corners' sums, and every face's corners lie on its side.
export function softNormals(/** @type {ArrayLike<number>} */ pos, /** @type {number} */ crease) {
  const nf = pos.length / 9;
  const fn = new Float32Array(nf * 3);
  const ang = new Float32Array(nf * 3);
  const a = new THREE.Vector3(); const b = new THREE.Vector3(); const c = new THREE.Vector3();
  const e1 = new THREE.Vector3(); const e2 = new THREE.Vector3();
  const at = new Map();
  const key = (/** @type {number} */ i) => `${Math.round(pos[i] * 1e4)},${Math.round(pos[i + 1] * 1e4)},${Math.round(pos[i + 2] * 1e4)}`;
  for (let f = 0; f < nf; f++) {
    const i = f * 9;
    a.fromArray(pos, i); b.fromArray(pos, i + 3); c.fromArray(pos, i + 6);
    e1.subVectors(b, a); e2.subVectors(c, a);
    const n = e1.clone().cross(e2).normalize();
    fn.set([n.x, n.y, n.z], f * 3);
    const corners = [[a, b, c], [b, c, a], [c, a, b]];
    for (let k = 0; k < 3; k++) {
      const [p, q, r] = corners[k];
      ang[f * 3 + k] = e1.subVectors(q, p).angleTo(e2.subVectors(r, p)) || 0;
      const kk = key(i + k * 3);
      if (!at.has(kk)) at.set(kk, []);
      at.get(kk).push(f * 3 + k);
    }
  }
  const cosC = Math.cos(crease);
  const out = new Float32Array(pos.length);
  for (const list of at.values()) {
    for (const ci of list) {
      const f = Math.floor(ci / 3);
      let x = 0; let y = 0; let z = 0;
      for (const cj of list) {
        const g = Math.floor(cj / 3);
        const d = fn[f * 3] * fn[g * 3] + fn[f * 3 + 1] * fn[g * 3 + 1] + fn[f * 3 + 2] * fn[g * 3 + 2];
        if (g !== f && d < cosC) continue;
        x += fn[g * 3] * ang[cj]; y += fn[g * 3 + 1] * ang[cj]; z += fn[g * 3 + 2] * ang[cj];
      }
      const l = Math.hypot(x, y, z) || 1;
      out.set([x / l, y / l, z / l], ci * 3);
    }
  }
  return out;
}

// The drawn normals: the soft ones leaned back `keep` of the way toward each
// face's own, so a stone still shows its facets, softly, in the low-poly
// look of the rest of the camp (the colours keep the soft normals).
function faceted(/** @type {ArrayLike<number>} */ soft, /** @type {ArrayLike<number>} */ pos, /** @type {number} */ keep) {
  const out = new Float32Array(soft.length);
  const a = new THREE.Vector3(); const b = new THREE.Vector3(); const c = new THREE.Vector3();
  const n = new THREE.Vector3(); const v = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 9) {
    a.fromArray(pos, i); b.fromArray(pos, i + 3); c.fromArray(pos, i + 6);
    n.subVectors(b, a).cross(c.sub(a)).normalize();
    for (let k = 0; k < 9; k += 3) {
      v.fromArray(soft, i + k).multiplyScalar(1 - keep).addScaledVector(n, keep);
      if (v.lengthSq() < 1e-12) v.fromArray(soft, i + k);
      v.normalize().toArray(out, i + k);
    }
  }
  return out;
}

// The frame both leader's seats are built in (highrockGeometry,
// highStoneGeometry): the rock's spot, `away` and the steps' side, and the
// triangle list (with each face's tint and each corner's crack) that
// rockStones adds to and rockFinish turns into the geometry.
function rockFrame(/** @type {{ x: number, z: number, h: number }} */ rockSpot, /** @type {number} */ away, /** @type {import('../types/camp.js').RockOpts} */ opts) {
  const ox = rockSpot.x;
  const oz = rockSpot.z;
  const bx = Math.cos(away);
  const bz = Math.sin(away);
  // the step side: away from the pile (side +1 is +90 degrees from `away`)
  const k = opts.kill;
  const side = k && (-bz * k.x + bx * k.z) > 0 ? -1 : 1;
  const f = /** @type {import('../types/camp.js').RockFrame} */ ({
    ox, oz, top: rockSpot.h, away, bx, bz, side,
    // local (u out along away, v round the ring) to x, z
    toXZ: (/** @type {number} */ u, /** @type {number} */ v) => [u * bx - v * bz, u * bz + v * bx],
    pos: /** @type {number[]} */ ([]),
    tints: /** @type {number[]} */ ([]),
    tint: 1,
    // crk: a crack's darkening at each corner (1: none)
    crk: /** @type {number[]} */ ([]),
  });
  f.tri = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r, c = [1, 1, 1]) => { f.pos.push(...p, ...q, ...r); f.tints.push(f.tint); f.crk.push(...c); };
  return f;
}

/**
 * highrockGeometry(rockSpot, away, opts) -> BufferGeometry: the Highrock round
 * the origin. opts.kill: the fresh-kill pile's x, z from the rock (the steps
 * climb the other side); opts.rock, opts.moss: the clan's look.rock and
 * look.nest.moss (hex or THREE.Color; the woods' when absent).
 */
export function highrockGeometry(/** @type {{ x: number, z: number, h: number }} */ rockSpot, /** @type {number} */ away, opts = /** @type {import('../types/camp.js').RockOpts} */ ({})) {
  const f = rockFrame(rockSpot, away, opts);
  const { ox, oz, top, side, toXZ, tri } = f;

  // the main boulder
  const { sides } = HIGHROCK;
  const phase = hash01(ox, 0, oz, 30) * (Math.PI * 2 / sides);
  const rings = HIGHROCK.rings.map(([y0, r, stratum], ri) => {
    const y = y0 ?? top;
    const last = ri === HIGHROCK.rings.length - 1;
    const pts = [];
    for (let j = 0; j < sides; j++) {
      // each ring turned half a side on from the one under it, so the
      // faces are triangles, not upright panels
      const a = phase + ((j + ri / 2) / sides) * Math.PI * 2;
      const h = hash01(ox + j, stratum, oz, 34);
      const push = last ? 1 - h * HIGHROCK.push : 1 + (h * 2 - 1) * HIGHROCK.push;
      const dy = stratum === 1 || stratum === 2 ? (hash01(ox, stratum, oz + j, 35) * 2 - 1) * HIGHROCK.tilt : 0;
      // drawn in round the steps' side, so they stand out of it
      const lean = Math.max(0, Math.cos(a - side * 1.6)) ** 2 * HIGHROCK.stepSide;
      const rr = r * push * (1 - (last ? 0 : lean));
      const [x, z] = toXZ(Math.cos(a) * rr * HIGHROCK.out, Math.sin(a) * rr * HIGHROCK.along);
      pts.push([x, y + dy, z]);
    }
    return pts;
  });
  // the cracks: one or two dark seams, each a column of corners from the
  // foot up to the shoulder that steps a side on at some rings (the rings'
  // half-side turn makes it zigzag), so the dark runs down the corners and
  // fades across the faces either side
  const crackA = Math.floor(hash01(ox, 1, oz, 39) * sides);
  const crackB = hash01(ox, 2, oz, 39) < 0.5 ? (crackA + 3 + Math.floor(hash01(ox, 3, oz, 39) * 4)) % sides : -1;
  const crackAt = rings.map((_, ri) => {
    const step = hash01(ox, ri, oz, 44) < 0.35 ? 1 : 0;
    return ri < rings.length - 1 ? [crackA, crackB].filter((c) => c >= 0).map((c) => (c + step) % sides) : [];
  });
  const cf = (/** @type {number} */ ri, /** @type {number} */ j) => (crackAt[ri].includes(j) ? HIGHROCK.crack : 1);
  for (let ri = 0; ri + 1 < rings.length; ri++) {
    const lo = rings[ri];
    const hi = rings[ri + 1];
    for (let j = 0; j < sides; j++) {
      const n = (j + 1) % sides;
      tri(lo[j], hi[j], lo[n], [cf(ri, j), cf(ri + 1, j), cf(ri, n)]);
      tri(lo[n], hi[j], hi[n], [cf(ri, n), cf(ri + 1, j), cf(ri + 1, n)]);
    }
  }
  const crown = rings[rings.length - 1];
  for (let j = 0; j < sides; j++) {
    tri([0, top, 0], crown[(j + 1) % sides], crown[j]);
  }

  // the back stone and the steps
  rockStones(f, HIGHROCK.stones);
  return rockFinish(f, opts, 0);
}

/**
 * highStoneGeometry(rockSpot, away, opts) -> BufferGeometry: the High Stone
 * round the origin (HIGH_STONE above); the same arguments as highrockGeometry,
 * and like it no Math.random of its own (hash01 only).
 */
export function highStoneGeometry(/** @type {{ x: number, z: number, h: number }} */ rockSpot, /** @type {number} */ away, opts = /** @type {import('../types/camp.js').RockOpts} */ ({})) {
  const f = rockFrame(rockSpot, away, opts);
  const { ox, oz, top, side, toXZ, tri } = f;
  const H = HIGH_STONE;
  const { sides } = H;
  const step = (Math.PI * 2) / sides;
  // the crack: on the camp's side, turned away from the steps
  const crackA = Math.PI - side * (0.35 + 0.3 * hash01(ox, 1, oz, 48));
  // the lean: mostly back from the camp
  const leanA = (hash01(ox, 2, oz, 48) - 0.5) * 1.2;
  const lx = Math.cos(leanA) * H.lean;
  const lz = Math.sin(leanA) * H.lean;
  const facet = (/** @type {number} */ j) => 1 + (hash01(ox + j, 0, oz, 47) * 2 - 1) * H.push;
  const lipPush = (facet(sides - 1) + facet(0)) / 2;
  const last = H.rings.length - 1;
  const rim = last - 1;
  const rings = H.rings.map(([y0, r], ri) => {
    const seam = crackA + (hash01(ox, ri, oz, 51) * 2 - 1) * H.crackZig;
    // the columns in turn round the stone: the crack's lips and seam, then the
    // twelve facets, set symmetric about the crack (all in the local frame)
    const cols = [
      [seam - H.crackLip, lipPush, 0, H.lipDark],
      [seam, lipPush, H.crackDepth[ri], H.crackDark[ri]],
      [seam + H.crackLip, lipPush, 0, H.lipDark],
    ];
    for (let j = 0; j < sides; j++) cols.push([crackA + (j + 0.5) * step, facet(j), 0, 1]);
    const k = (ri === 0 ? 0 : (H.rings[ri][0] ?? top) / top) ** 1.5;
    return cols.map(([a, push, sink, dark], c) => {
      let y = y0 ?? top;
      let rr = r * (ri === last ? 1 - (push - 1 + H.push) / 2 : push);
      if (ri === rim) {
        y -= hash01(ox + c, 3, oz, 52) * H.rimDip;
        rr *= 1 - hash01(ox + c, 4, oz, 52) * H.rimIn;
      }
      rr *= 1 - Math.max(0, Math.cos(a - side * 1.6)) ** 2 * H.stepSide * (1 - y / top);
      rr -= sink;
      const [x, z] = toXZ(Math.cos(a) * rr, Math.sin(a) * rr);
      return { p: [x + lx * k, y, z + lz * k], dark: ri === 0 ? 1 : dark };
    });
  });
  for (let ri = 0; ri < last; ri++) {
    const lo = rings[ri];
    const hi = rings[ri + 1];
    for (let j = 0; j < HIGH_STONE_COLUMNS; j++) {
      const n = (j + 1) % HIGH_STONE_COLUMNS;
      tri(lo[j].p, hi[j].p, lo[n].p, [lo[j].dark, hi[j].dark, lo[n].dark]);
      tri(lo[n].p, hi[j].p, hi[n].p, [lo[n].dark, hi[j].dark, hi[n].dark]);
    }
  }
  const crown = rings[last];
  const mid = [lx, top, lz];
  for (let j = 0; j < HIGH_STONE_COLUMNS; j++) {
    const n = (j + 1) % HIGH_STONE_COLUMNS;
    tri(mid, crown[n].p, crown[j].p, [1, crown[n].dark, crown[j].dark]);
  }
  // the moss on its top: two or three patches round the rim, ragged
  const count = 2 + (hash01(ox, 5, oz, 49) < 0.4 ? 1 : 0);
  // the first patch on the camp's side, where the normal camera sees it
  const a0 = Math.PI + (hash01(ox, 6, oz, 49) - 0.5) * 1.4;
  const patches = /** @type {number[][]} */ ([]);
  for (let i = 0; i < count; i++) {
    patches.push([a0 + (i / count) * Math.PI * 2 + (hash01(ox, 7 + i, oz, 49) - 0.5) * 0.8, (count === 3 ? 0.5 : 0.65) + 0.2 * hash01(ox, 10 + i, oz, 49)]);
  }
  f.moss = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ ny) => {
    const dx = x - lx;
    const dz = z - lz;
    const th = Math.atan2(dz, dx) - away;
    let p = 0;
    for (const [pa, pw] of patches) {
      const d = Math.abs(Math.atan2(Math.sin(th - pa), Math.cos(th - pa)));
      p = Math.max(p, 1 - smooth(pw * 0.55, pw, d));
    }
    const rag = vnoise((x + ox) * 6, y * 6, (z + oz) * 6, 49);
    return smooth(0.4, 0.7, p * (0.7 + 0.6 * rag)) * smooth(H.mossUp[0], H.mossUp[1], ny)
      * smooth(H.mossBare[0], H.mossBare[1], Math.hypot(dx, dz));
  };
  rockStones(f, H.stones);
  return rockFinish(f, opts, HIGH_STONE_BOULDER_TRIS);
}

// HIGHROCK's stones (rows of HIGHROCK.stones), hash-jittered icosahedra, into
// the frame's triangles: the Highrock's three, the High Stone's two steps.
function rockStones(/** @type {import('../types/camp.js').RockFrame} */ f, /** @type {number[][]} */ stones) {
  const { ox, oz, away, side, tri } = f;
  for (const [turn, d, y, rOut, rAlong, rY, stoneTint, salt] of stones) {
    f.tint = stoneTint;
    const a = away + turn * side;
    const cxs = Math.cos(a) * d;
    const czs = Math.sin(a) * d;
    const ico = new THREE.IcosahedronGeometry(1, HIGHROCK.stoneDetail);
    const p = ico.attributes.position;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const yaw = hash01(ox, salt, oz, 36) * Math.PI;
    for (let i = 0; i < p.count; i += 3) {
      const face = [];
      for (let m = 0; m < 3; m++) {
        let ux = p.getX(i + m);
        const uy = p.getY(i + m);
        let uz = p.getZ(i + m);
        const j = 1 + (hash01(ux + ox, uy + salt, uz + oz, 37) * 2 - 1) * 0.12;
        // a turn about y, so no two stones show the same face
        [ux, uz] = [ux * Math.cos(yaw) - uz * Math.sin(yaw), ux * Math.sin(yaw) + uz * Math.cos(yaw)];
        const lo = ux * rOut * j;
        const la = uz * rAlong * j;
        face.push([cxs + lo * ca - la * sa, Math.max(0, y + uy * rY * j), czs + lo * sa + la * ca]);
      }
      tri(face[0], face[1], face[2]);
    }
    ico.dispose();
  }
}

// The frame's triangles as the rock's geometry: held to HIGHROCK's limits
// (reach, back, the leader's clearance), soft-shaded and coloured per corner.
// Whatever faces down is darkened (the Highrock's joints, a stone's
// underside), but not on the first `plain` triangles (the High Stone's own).
function rockFinish(/** @type {import('../types/camp.js').RockFrame} */ frame, /** @type {import('../types/camp.js').RockOpts} */ opts, /** @type {number} */ plain) {
  const { ox, oz, top, bx, bz, pos, tints, crk } = frame;
  // the limits: reach, back, the leader's clearance
  for (let i = 0; i < pos.length; i += 3) {
    let x = pos[i];
    let z = pos[i + 2];
    const back = x * bx + z * bz;
    if (back > HIGHROCK.back) {
      x -= bx * (back - HIGHROCK.back);
      z -= bz * (back - HIGHROCK.back);
    }
    const d = Math.hypot(x, z);
    const want = pos[i + 1] > HIGHROCK.clearY ? Math.max(d, HIGHROCK.clear) : d;
    const s = d > 1e-9 ? Math.min(want, HIGHROCK.reach) / d : 1;
    pos[i] = x * s;
    pos[i + 2] = z * s;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const nrm = softNormals(pos, HIGHROCK.crease);
  geo.setAttribute('normal', new THREE.BufferAttribute(faceted(nrm, pos, HIGHROCK.facet), 3));
  // the colours, per corner, as multipliers on look.rock (linear colours):
  // every term is a function of the corner's place and its soft normal, so
  // the corners a smooth patch shares match and the colour runs across it
  const rockC = new THREE.Color(opts.rock ?? WOODS_ROCK);
  const over = (/** @type {THREE.Color} */ c) => [c.r / Math.max(rockC.r, 1e-4), c.g / Math.max(rockC.g, 1e-4), c.b / Math.max(rockC.b, 1e-4)];
  const clan = over(new THREE.Color(opts.moss ?? WOODS_MOSS));
  const olive = over(new THREE.Color(HIGHROCK.olive));
  const lichen = over(new THREE.Color(HIGHROCK.lichen));
  const col = new Float32Array(pos.length);
  for (let v = 0; v < pos.length; v += 3) {
    const x = pos[v] + ox;
    const y = pos[v + 1];
    const z = pos[v + 2] + oz;
    const ny = nrm[v + 1];
    const f = Math.floor(v / 9);
    // grey: dark at the foot, light at the top, mottled
    const mottle = 1 + (vnoise(x * 4.5, y * 4.5, z * 4.5, 41) - 0.5) * HIGHROCK.mottle
      + (hash01(x, y, z, 38) - 0.5) * HIGHROCK.speck;
    let g = (HIGHROCK.base + (1 - HIGHROCK.base) * Math.min(1, Math.max(0, y / top))) * tints[f] * mottle;
    const own = f < plain; // the High Stone's own faces (its steps are as the Highrock's)
    if (!own) g *= 1 - (1 - HIGHROCK.joint) * smooth(-0.05, -0.5, ny); // under a ledge
    if (!own) g *= crk[v / 3];
    let rgb = [g, g, g];
    // lichen: pale patches on the sides
    const lw = smooth(0.7, 0.86, vnoise(x * 5, y * 5, z * 5, 42)) * smooth(-0.3, 0, ny) * (1 - smooth(0.3, 0.6, ny))
      * HIGHROCK.lichenMax;
    rgb = mix(rgb, lichen.map((c) => c * HIGHROCK.lichenShade * mottle), lw);
    // moss: where the rock faces up, in noisy patches, olive at their edges
    // into the clan's moss in their hearts (the High Stone's: frame.moss)
    const up = smooth(HIGHROCK.mossUp[0], HIGHROCK.mossUp[1], ny);
    const nz = vnoise(x * 4.5, y * 4.5, z * 4.5, 43);
    // (not in the High Stone's crack itself: it stays a dark seam through a patch)
    const mw = own && frame.moss
      ? (crk[v / 3] > 0.6 ? frame.moss(pos[v], y, pos[v + 2], ny) * HIGHROCK.mossMax : 0)
      : smooth(HIGHROCK.mossEdge[0], HIGHROCK.mossEdge[1], up * 0.5 + nz * 0.7) * up * HIGHROCK.mossMax;
    if (mw > 0) {
      const [h0, h1] = own ? HIGH_STONE.mossHeart : [0.55, 1.0];
      const heart = smooth(h0, h1, mw / HIGHROCK.mossMax * (0.55 + 0.45 * vnoise(x * 7, y * 7, z * 7, 45)));
      const shade = (own ? HIGH_STONE.mossShade : HIGHROCK.mossShade) * (0.92 + 0.16 * hash01(x, y, z, 46));
      rgb = mix(rgb, mix(olive, clan, heart).map((c) => c * shade), mw);
    }
    // the High Stone's crack, over its lichen and moss too, so the seam stays dark
    if (own) rgb = rgb.map((c) => c * crk[v / 3]);
    col[v] = rgb[0];
    col[v + 1] = rgb[1];
    col[v + 2] = rgb[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
