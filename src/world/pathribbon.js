import * as THREE from 'three';
import { litMaterial, tileMetres } from '../render/materials.js';
import { path } from './builderlate.js';
import { deckDistance, onDeck, waterGap } from './water.js';
import { withLocalUuids } from './localuuids.js';

/** @typedef {typeof TRAIL_LOOK & { pebbleDark?: number[], pebbleDarkShare?: number, fleckFade?: number[], edgeLine?: number[], edgeLineSoft?: number, edgeLineTint?: number[] }} Look */
/** @typedef {{ x1: number, z1: number, x2: number, z2: number, halfW: number, minX: number, maxX: number, minZ: number, maxZ: number }} Deck */
/** @typedef {Look | string | null | undefined} LookArg */
/** @typedef {{ x1: number, z1: number, x2: number, z2: number, h: number }} TrailSeg */
/** @typedef {{ segs: readonly (readonly number[])[], w: number }} TrailGroup */
/** @typedef {[number, number, number, number]} SegEnds */
/** @typedef {Parameters<typeof waterGap>[0]} TrailWater */
/** @typedef {NonNullable<ReturnType<typeof tuckFor>>} TuckSeg */

// SOFT, JOINED TRAILS (polish-paths, survey-4 pass 4A-1).
//
// A wild map's paths used to be one flat rectangle per segment: hard cut-out
// edges, a notch at every bend, square ends. Here the whole network is ONE
// alpha-blended mesh whose fragment shader evaluates a signed-distance union of
// capsules (one per segment), so joins are round, ends are round, the edge
// wobbles gently and feathers into whatever ground is under it (macro patches,
// the Moor's crest tint — a true blend is the only edge that matches them all).
//
// Each segment draws one quad that covers its own capsule plus the wobble and
// the feather. Quads overlap at joins, so every fragment works out which
// segment OWNS it (the nearest wobbled capsule surface) and is discarded unless that
// is its own quad, so every pixel is blended once (with a soft hand-over in a
// 5 mm strip on the tie line — see the ownership comment in the fragment).
//
// The old 'path' meshes stay, hidden (builder.js path({ footprint: true })):
// grass.js, pawprints.js, walk.js and several tests read them as data.
//
// trailField() is the CPU twin of the shader's coverage math, used by tests.
// It follows the same formulas; bit-equality with the GPU is not a goal.

// Every number the trail's look is made of, in ONE place, read by both the CPU
// field and the GLSL (the shader text is generated from it). Lengths are in
// metres; the `*A*` wobble amplitudes are fractions of the half-width h.
// Edit and reload to tune: the shader is rebuilt from these on load.
export const TRAIL_LOOK = {
  // Width wobble: a gentle long swell plus a short ragged edge.
  wobbleA1: 0.14, wobbleL1: 6.0,
  wobbleA2: 0.06, wobbleL2: 0.9,
  // A finer bite on top, so the edge reads ragged and worn rather than blurred.
  wobbleA3: 0.035, wobbleL3: 0.32,
  // Feather, in signed distance from the wobbled edge: fully opaque at
  // featherIn (inside), alpha 0 at featherOut (outside).
  featherIn: -0.13, featherOut: 0.11,
  // The darker, slightly damp/greener band just inside the edge.
  edgeBand: 0.45, edgeTint: [0.80, 0.85, 0.74],
  // The worn centre line, a touch lighter (fraction, peaks on the centreline).
  centreLift: 0.08,
  // Low-frequency blotches, +/- fraction, at this wavelength.
  blotch: 0.06, blotchL: 1.6,
  // Sparse pebbles: one chance per square cell; lighter grey-tan multiplier
  // with a faint dark rim; only where the trail is mostly opaque.
  pebbleCell: 0.45, pebbleChance: 0.12, pebbleRMin: 0.035, pebbleRMax: 0.075,
  pebbleTint: [1.30, 1.26, 1.16], pebbleRim: 0.72, pebbleMinAlpha: 0.6,
};

// The City Park's tended gravel walk (polish-park2). Same keys as TRAIL_LOOK,
// plus two optional ones only this look defines (the shader emits their GLSL
// only when a look has them, so TRAIL_LOOK's text never changes):
//   edgeLine / edgeLineSoft / edgeLineTint — a thin darker edging line, a band
//     of signed distance just inside the edge (sd in [edgeLine[0], edgeLine[1]],
//     each end softened by edgeLineSoft), drawn over the stones;
//   pebbleDark / pebbleDarkShare — that share of the stones (a hash split per
//     cell) takes the darker tint instead of pebbleTint.
// A tidy edge (small wobble, crisp feather), no damp band, fine dense stones.
export const GRAVEL_LOOK = {
  wobbleA1: 0.03, wobbleL1: 6.0,
  wobbleA2: 0.015, wobbleL2: 0.9,
  wobbleA3: 0.008, wobbleL3: 0.32,
  featherIn: -0.06, featherOut: 0.05,
  edgeBand: 0.3, edgeTint: [0.96, 0.95, 0.93],
  centreLift: 0.04,
  blotch: 0.04, blotchL: 1.6,
  pebbleCell: 0.16, pebbleChance: 0.4, pebbleRMin: 0.018, pebbleRMax: 0.04,
  pebbleTint: [1.16, 1.13, 1.06], pebbleRim: 0.8, pebbleMinAlpha: 0.6,
  pebbleDark: [0.74, 0.71, 0.66], pebbleDarkShare: 0.45,
  edgeLine: [-0.17, -0.07], edgeLineSoft: 0.02, edgeLineTint: [0.62, 0.60, 0.56],
};

// The Fairground's midway and plaza (fair beauty pass): trodden earth with
// sawdust strewn on it. Bigger, stronger blotches than a country trail (dry
// and scuffed patches), a darker trodden margin where it meets the grass,
// and dense small flecks: golden sawdust chips, a share of them dark crumbs
// of earth. Same keys as GRAVEL_LOOK, no edging line, and one only it has:
//   fleckFade — [full, gone], in fleck radii: a fleck shows in full while a
//     screen pixel spans less ground than `full` of its radii, and is gone
//     once a pixel spans `gone` (fleckFade() below). So the flecks fade with
//     distance (and from a higher, steeper zoom later, and on a smaller
//     screen sooner): far down the midway, where a fleck would be smaller
//     than a pixel, they never sparkle.
export const SAWDUST_LOOK = {
  wobbleA1: 0.16, wobbleL1: 6.0,
  wobbleA2: 0.07, wobbleL2: 0.9,
  wobbleA3: 0.04, wobbleL3: 0.32,
  featherIn: -0.13, featherOut: 0.11,
  edgeBand: 0.6, edgeTint: [0.8, 0.79, 0.66],
  centreLift: 0.05,
  blotch: 0.15, blotchL: 2.4,
  pebbleCell: 0.2, pebbleChance: 0.34, pebbleRMin: 0.02, pebbleRMax: 0.05,
  pebbleTint: [1.15, 1.07, 0.86], pebbleRim: 0.93, pebbleMinAlpha: 0.5,
  pebbleDark: [0.8, 0.7, 0.56], pebbleDarkShare: 0.35,
  fleckFade: [1, 3],
};

export const TRAIL_LOOKS = { trail: TRAIL_LOOK, gravel: GRAVEL_LOOK, sawdust: SAWDUST_LOOK };

// A look given by name or as an object, and its name ('custom' if unlisted).
/** @returns {Look} */
function lookOf(/** @type {LookArg} */ look) {
  return typeof look === 'string' ? /** @type {Record<string, Look>} */ (TRAIL_LOOKS)[look] ?? TRAIL_LOOK : look ?? TRAIL_LOOK;
}
function lookName(/** @type {LookArg} */ look) {
  const looks = /** @type {Record<string, Look>} */ (TRAIL_LOOKS);
  if (typeof look === 'string') return looks[look] ? look : 'trail';
  return Object.keys(looks).find((k) => looks[k] === (look ?? TRAIL_LOOK)) ?? 'custom';
}

// How much of a fleck (a look's pebble) of radius `r` shows where one screen
// pixel spans `px` metres of ground (the shader's length(fwidth(xz))): 1
// while the pixel is small beside it, 0 once it is too small to draw, a
// smoothstep between (the shader's own sum); 1 always for a look without
// fleckFade.
export function fleckFade(/** @type {number} */ px, /** @type {number} */ r, /** @type {LookArg} */ look = TRAIL_LOOK) {
  const F = lookOf(look).fleckFade;
  if (!F) return 1;
  const t = Math.min(1, Math.max(0, (px - F[0] * r) / ((F[1] - F[0]) * r)));
  return 1 - t * t * (3 - 2 * t);
}

const JOIN_SLACK = 0.05;
// See addTrails: strictly below every ground decal in the transparent pass.
export const TRAIL_RENDER_ORDER = -4;
// Width of the soft ownership hand-over (see the fragment body). The quads'
// QUAD_PAD must stay well above it.
export const OWNER_BAND = 0.005;
// Far enough that the rounded tip lies out past the bounds under the haze, not
// in view as a blob where the trail leaves the map (2 m read as a dead end).
export const EDGE_EXTEND = 8;
const MIN_LEN = 0.1;
const QUAD_PAD = 0.05;

function segDist(/** @type {number} */ px, /** @type {number} */ pz, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ x2, /** @type {number} */ z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const l2 = dx * dx + dz * dz;
  let t = l2 > 1e-12 ? ((px - x1) * dx + (pz - z1) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - x1 - dx * t, pz - z1 - dz * t);
}

function flatten(/** @type {TrailGroup[]} */ groups) {
  const out = /** @type {{ s: SegEnds, h: number }[]} */ ([]);
  for (const g of groups) for (const s of g.segs) out.push({ s: /** @type {SegEnds} */ (s), h: g.w / 2 });
  return out;
}

// Each segment's two ends, classed 'joined' | 'edge' | 'free' (see
// trailSegments). Returned as [[kindOfEnd1, kindOfEnd2], ...] in input order.
export function endKinds(/** @type {TrailGroup[]} */ groups, /** @type {{ edge?: number }} */ { edge = 50 } = {}) {
  const all = flatten(groups);
  const kindOf = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ z) => {
    for (let j = 0; j < all.length; j++) {
      if (j === i) continue;
      if (segDist(x, z, ...all[j].s) <= all[j].h + JOIN_SLACK) return 'joined';
    }
    if (Math.abs(x) >= edge - 0.01 || Math.abs(z) >= edge - 0.01) return 'edge';
    return 'free';
  };
  return all.map(({ s }, i) => [kindOf(i, s[0], s[1]), kindOf(i, s[2], s[3])]);
}

// Trail tucks (polish-crossings, ruling R2). Path data leaves a bridge or a
// ford as a GAP between two segments, so a free end there used to stop 1-2 m
// short of the log or stones with a round cap on the grass. A free end within
// DECK_REACH of a deck instead keeps its full length and gets one extra
// segment (same width) running to a point on the deck's crossing axis placed
// so the capsule's round tip lies TUCK inside the deck's nearer short end,
// hidden under the log / stones / plank.
export const TUCK = 0.5;
export const DECK_REACH = 2.5;

// A deck's crossing frame: its two short-end midpoints and the unit axis a->b.
// A rect crosses along its long side; a strip deck along x1,z1 -> x2,z2.
function deckFrame(/** @type {Deck} */ d) {
  if (Number.isFinite(d.x1)) {
    const len = Math.hypot(d.x2 - d.x1, d.z2 - d.z1);
    return { ax: d.x1, az: d.z1, bx: d.x2, bz: d.z2, ux: (d.x2 - d.x1) / len, uz: (d.z2 - d.z1) / len };
  }
  const cx = (d.minX + d.maxX) / 2;
  const cz = (d.minZ + d.maxZ) / 2;
  return d.maxX - d.minX >= d.maxZ - d.minZ
    ? { ax: d.minX, az: cz, bx: d.maxX, bz: cz, ux: 1, uz: 0 }
    : { ax: cx, az: d.minZ, bx: cx, bz: d.maxZ, ux: 0, uz: 1 };
}

// One tuck segment from (x, z) whose round tip lies `tuck` inside the deck end
// (mx, mz) along the inward axis (ix, iz). Never shorter than MIN_LEN: an end
// already level with the tip point starts MIN_LEN back from it instead.
function tuckSeg(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ mx, /** @type {number} */ mz, /** @type {number} */ ix, /** @type {number} */ iz, /** @type {number} */ tuck) {
  const x2 = mx + ix * (tuck - h);
  const z2 = mz + iz * (tuck - h);
  if (Math.hypot(x2 - x, z2 - z) >= MIN_LEN) return { x1: x, z1: z, x2, z2, h };
  return { x1: x2 - ix * MIN_LEN, z1: z2 - iz * MIN_LEN, x2, z2, h };
}

// Does any point of the segment's widest capsule (trailReach) that is not on a
// deck lie in open water? Sampled on a TUCK_STEP grid in the segment's frame.
const TUCK_STEP = 0.05;
const TUCK_STEPS = [0.2, 0.1, TUCK_STEP];
// `dry` is `waters` with the decks stripped (built once per trailSegments
// call); the cheap open-water test runs first, the deck test only on a hit.
function tuckWet(/** @type {TrailSeg} */ s, /** @type {TrailWater[]} */ waters, /** @type {TrailWater[]} */ dry, step = TUCK_STEP, look = TRAIL_LOOK) {
  const R = trailReach(s.h, look);
  const len = Math.hypot(s.x2 - s.x1, s.z2 - s.z1);
  // waterGap is 1-Lipschitz, so a water whose gap at the capsule's centre
  // exceeds the capsule's half-extent cannot be wet anywhere in it.
  const mx = (s.x1 + s.x2) / 2;
  const mz = (s.z1 + s.z2) / 2;
  const near = dry.filter((w) => waterGap(w, mx, mz) <= len / 2 + R);
  if (!near.length) return false;
  const ux = (s.x2 - s.x1) / len;
  const uz = (s.z2 - s.z1) / len;
  for (let a = -R; a <= len + R; a += step) {
    for (let c = -R; c <= R; c += step) {
      if (Math.hypot(Math.max(-a, a - len, 0), c) > R) continue;
      const x = s.x1 + ux * a - uz * c;
      const z = s.z1 + uz * a + ux * c;
      if (!near.some((w) => waterGap(w, x, z) < 0)) continue;
      if (waters.some((w) => onDeck(w, x, z))) continue;
      return true;
    }
  }
  return false;
}

// The tuck segment for a free end at (x, z), or null when no deck is within
// DECK_REACH. With `waters`, a tuck whose capsule would paint open water beside
// a narrow deck (the trail is wider than any deck) is drawn in, TUCK_STEP at a
// time, down to a tip level with the deck end; still wet there, no tuck (the
// end is pulled back as before).
function tuckFor(/** @type {Deck[]} */ decks, /** @type {TrailWater[] | null} */ waters, /** @type {TrailWater[]} */ dry, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, look = TRAIL_LOOK) {
  let deck = /** @type {Deck | null} */ (null);
  let gap = DECK_REACH;
  for (const d of decks) {
    const g = deckDistance([{ decks: [d] }], x, z);
    if (g <= gap) { gap = g; deck = d; }
  }
  if (!deck) return null;
  const f = deckFrame(deck);
  const t = (x - (f.ax + f.bx) / 2) * f.ux + (z - (f.az + f.bz) / 2) * f.uz;
  // Only a free end facing a SHORT end of the deck tucks: its projection on
  // the axis is past the deck's span, or it lies within the deck's width (+h).
  const half = Math.hypot(f.bx - f.ax, f.bz - f.az) / 2;
  const lat = Math.abs(-(x - (f.ax + f.bx) / 2) * f.uz + (z - (f.az + f.bz) / 2) * f.ux);
  const halfW = Number.isFinite(deck.x1) ? deck.halfW
    : (Math.abs(f.ux) > 0.5 ? deck.maxZ - deck.minZ : deck.maxX - deck.minX) / 2;
  if (Math.abs(t) <= half && lat > halfW + h) return null;
  // Nearer short end, and the axis pointing from it into the deck.
  const [mx, mz, ix, iz] = t <= 0 ? [f.ax, f.az, f.ux, f.uz] : [f.bx, f.bz, -f.ux, -f.uz];
  if (!waters) return tuckSeg(x, z, h, mx, mz, ix, iz, TUCK);
  for (let k = 0; k <= Math.round(TUCK / TUCK_STEP); k++) {
    const seg = tuckSeg(x, z, h, mx, mz, ix, iz, TUCK - k * TUCK_STEP);
    // Each coarser grid is a subset of the next finer one: wet there is wet
    // there, so most rejects cost the cheap pass; an accepted candidate has
    // passed every grid down to TUCK_STEP.
    if (!TUCK_STEPS.some((st) => tuckWet(seg, waters, dry, st, look))) return seg;
  }
  return null;
}

// The segments the trail is drawn from: [{ x1, z1, x2, z2, h }], flat, in
// input order. Ends that meet another segment stay put (the capsule union
// rounds the join); ends on the map edge run opts.extend (default
// EDGE_EXTEND, 8 m) further out so the trail
// leaves the map instead of stopping at it; free ends (dead ends, and the gaps
// left for a bridge or stepping stones) are pulled back by h so the rounded
// cap's tip lands on the authored end, never shortening a segment below 0.1 m.
// With `decks` (the area's water decks), a free end within DECK_REACH of one
// is not pulled back and gets a tuck segment (see TUCK), APPENDED after all
// the input segments so segment i is still input segment i. With `waters`
// too, each tuck is drawn in until it paints no open water (tuckFor), using
// opts.look's reach (default TRAIL_LOOK).
export function trailSegments(/** @type {TrailGroup[]} */ groups, opts = /** @type {{ edge?: number, extend?: number, look?: LookArg, decks?: Deck[], waters?: TrailWater[] | null }} */ ({})) {
  const all = flatten(groups);
  const kinds = endKinds(groups, opts);
  const extend = opts.extend ?? EDGE_EXTEND;
  const look = lookOf(opts.look);
  const decks = opts.decks ?? [];
  const waters = opts.waters ?? null;
  const dry = waters ? waters.map((w) => ({ ...w, decks: [] })) : null;
  const tucks = /** @type {TuckSeg[]} */ ([]);
  const out = all.map(({ s, h }, i) => {
    const [x1, z1, x2, z2] = s;
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 1e-9) return { x1, z1, x2, z2, h };
    const ends = [[x1, z1], [x2, z2]];
    const move = kinds[i].map((k, e) => {
      if (k === 'edge') return -extend;
      if (k !== 'free') return 0;
      const tuck = decks.length ? tuckFor(decks, waters, /** @type {TrailWater[]} */ (dry), .../** @type {[number, number]} */ (ends[e]), h, look) : null;
      if (tuck) { tucks.push(tuck); return 0; }
      return h;
    });
    const ux = (x2 - x1) / len;
    const uz = (z2 - z1) / len;
    // Positive = pull this end in, negative = push it out.
    const pull = move.reduce((a, m) => a + (m > 0 ? m : 0), 0);
    const avail = len - move.reduce((a, m) => a + (m < 0 ? m : 0), 0) - MIN_LEN;
    if (pull > avail) {
      const k = Math.max(0, avail) / pull;
      for (let e = 0; e < 2; e++) if (move[e] > 0) move[e] *= k;
    }
    return {
      x1: x1 + ux * move[0], z1: z1 + uz * move[0],
      x2: x2 - ux * move[1], z2: z2 - uz * move[1],
      h,
    };
  });
  return tucks.length ? out.concat(tucks) : out;
}

// ---- the shared field ------------------------------------------------------
// Integer-lattice value noise over the same sin-hash builder.js's hash01 uses.
// The GLSL below is the same formula, line for line.
//
// The lattice coordinate is wrapped into [-144, 144] (period HASH_PERIOD)
// before it is hashed, so the sin argument stays bounded (|arg| < ~13.5k)
// wherever the trail runs, instead of growing with world position and the
// finest wobble's 1/0.32 m lattice — a mobile GPU's sin loses the hash bits
// first on large arguments. Inside the wrap range it is the identity, so the
// look is unchanged; outside it the pattern repeats every 289 cells (92 m at
// the finest wobble, more for everything else).
export const HASH_PERIOD = 289;
const HASH_HALF = 144;

function fract(/** @type {number} */ v) { return v - Math.floor(v); }
export function wrapLattice(/** @type {number} */ i) {
  return i - HASH_PERIOD * Math.floor((i + HASH_HALF) / HASH_PERIOD);
}
function hash(/** @type {number} */ ix, /** @type {number} */ iz, /** @type {number} */ salt) {
  const wx = wrapLattice(ix);
  const wz = wrapLattice(iz);
  return fract(Math.sin(wx * 12.9898 + wz * 78.233 + salt * 37.719) * 43758.5453);
}
function vnoise(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz, salt);
  const b = hash(ix + 1, iz, salt);
  const c = hash(ix, iz + 1, salt);
  const d = hash(ix + 1, iz + 1, salt);
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uz;
}
function smoothstep(/** @type {number} */ e0, /** @type {number} */ e1, /** @type {number} */ x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

const wobbleSum = (/** @type {Look} */ L) => L.wobbleA1 + L.wobbleA2 + L.wobbleA3;
// The width wobble at (x, z), unitless (a fraction of the half-width), in
// [-wobbleSum, wobbleSum] of the look (default TRAIL_LOOK). ONE value per
// point, shared by every segment: segment i's wobbled edge distance is
// e_i = d_i - h_i * (1 + W).
export function trailWobble(/** @type {number} */ x, /** @type {number} */ z, /** @type {LookArg} */ look = TRAIL_LOOK) {
  const L = lookOf(look);
  return L.wobbleA1 * (2 * vnoise(x / L.wobbleL1, z / L.wobbleL1, 1) - 1)
    + L.wobbleA2 * (2 * vnoise(x / L.wobbleL2, z / L.wobbleL2, 2) - 1)
    + L.wobbleA3 * (2 * vnoise(x / L.wobbleL3, z / L.wobbleL3, 8) - 1);
}
const maxWobble = (/** @type {number} */ h, /** @type {LookArg} */ look) => h * wobbleSum(lookOf(look));
// The furthest a segment's wobbled edge can reach from its centreline (the
// alpha = 0.5 line, before the outer feather). grass.js masks this capsule.
export const trailReach = (/** @type {number} */ h, /** @type {LookArg} */ look = TRAIL_LOOK) => h * (1 + wobbleSum(lookOf(look)));

// CPU twin of the fragment shader's coverage: which segment owns (x, z), the
// wobbled signed distance from the trail edge (negative inside), and the
// feathered alpha. `d` is the distance to the owner's centreline.
//
// Ownership and sd both use the WOBBLED distance e_i = d_i - h_i (1 + W):
// sd = min_i e_i is then one continuous field. (Owning by the unwobbled
// d_i - h_i but wobbling by the owner's h stepped the edge where a 3 m path
// meets a 2 m trail: the owner flips on a line where the two wobbles differ.)
export function trailField(/** @type {TrailSeg[]} */ segs, /** @type {number} */ x, /** @type {number} */ z, /** @type {LookArg} */ look = TRAIL_LOOK) {
  const L = lookOf(look);
  let owner = -1;
  let best = Infinity;
  let d = Infinity;
  const k = 1 + trailWobble(x, z, L);
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const di = segDist(x, z, s.x1, s.z1, s.x2, s.z2);
    const e = di - s.h * k;
    if (e < best) { best = e; owner = i; d = di; }
  }
  if (owner < 0) return { owner, sd: Infinity, alpha: 0, d };
  const sd = best;
  const alpha = 1 - smoothstep(L.featherIn, L.featherOut, sd);
  return { owner, sd, alpha, d };
}

// Half-size of a segment's quad across (and past each end): the capsule
// radius, grown by the most the wobble can widen it, the outer feather and a
// little slack.
export const quadRadius = (/** @type {number} */ h, /** @type {LookArg} */ look = TRAIL_LOOK) => h + maxWobble(h, look) + lookOf(look).featherOut + QUAD_PAD;

// One quad (two triangles, non-indexed) per segment, in world coordinates at
// y = 0.01 (the mesh stays at the identity transform). uv = world (x, z) over
// the surface's tile size, so the map tiles continuously across every quad.
export function trailGeometry(/** @type {TrailSeg[]} */ segs, { surface, look } = /** @type {any} */ ({})) {
  const tile = tileMetres(surface) ?? 1;
  const n = segs.length;
  const pos = new Float32Array(n * 18);
  const nor = new Float32Array(n * 18);
  const uv = new Float32Array(n * 12);
  const id = new Float32Array(n * 6);
  let v = 0;
  segs.forEach((s, i) => {
    const R = quadRadius(s.h, look);
    const len = Math.hypot(s.x2 - s.x1, s.z2 - s.z1);
    const ux = len > 1e-9 ? (s.x2 - s.x1) / len : 1;
    const uz = len > 1e-9 ? (s.z2 - s.z1) / len : 0;
    const nx = -uz;
    const nz = ux;
    const ax = s.x1 - ux * R;
    const az = s.z1 - uz * R;
    const bx = s.x2 + ux * R;
    const bz = s.z2 + uz * R;
    const c = [
      [ax + nx * R, az + nz * R], [ax - nx * R, az - nz * R],
      [bx - nx * R, bz - nz * R], [bx + nx * R, bz + nz * R],
    ];
    for (let [p, q, r] of [[0, 1, 2], [0, 2, 3]]) {
      // Face +y: (q - p) x (r - p) has y = dz1*dx2 - dx1*dz2.
      const cy = (c[q][1] - c[p][1]) * (c[r][0] - c[p][0]) - (c[q][0] - c[p][0]) * (c[r][1] - c[p][1]);
      if (cy < 0) [q, r] = [r, q];
      for (const k of [p, q, r]) {
        pos[v * 3] = c[k][0]; pos[v * 3 + 1] = 0.01; pos[v * 3 + 2] = c[k][1];
        nor[v * 3 + 1] = 1;
        uv[v * 2] = c[k][0] / tile; uv[v * 2 + 1] = c[k][1] / tile;
        id[v] = i;
        v++;
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('trailSeg', new THREE.BufferAttribute(id, 1));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

// ---- the shader ------------------------------------------------------------

const f = (/** @type {number} */ x) => {
  const s = String(x);
  return /[.eE]/.test(s) ? s : s + '.0';
};
const v3 = (/** @type {number[]} */ a) => `vec3(${a.map(f).join(', ')})`;

const VERT_DECL = `
attribute float trailSeg;
varying vec2 vTrailXZ;
varying float vTrailSegId;
`;
const VERT_BODY = `
vTrailXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
vTrailSegId = trailSeg;
`;

function fragDecl(/** @type {number} */ n) {
  return `
#define TRAIL_N ${n}
uniform vec4 trailSegs[TRAIL_N];
uniform float trailHalf[TRAIL_N];
varying vec2 vTrailXZ;
varying float vTrailSegId;
float trailHash(vec2 i, float salt) {
  // Wrapped into [-${HASH_HALF}, ${HASH_HALF}] first: see wrapLattice().
  i = i - ${f(HASH_PERIOD)} * floor((i + ${f(HASH_HALF)}) / ${f(HASH_PERIOD)});
  return fract(sin(i.x * 12.9898 + i.y * 78.233 + salt * 37.719) * 43758.5453);
}
float trailNoise(vec2 p, float salt) {
  vec2 i = floor(p);
  vec2 fr = p - i;
  vec2 u = fr * fr * (3.0 - 2.0 * fr);
  float a = trailHash(i, salt);
  float b = trailHash(i + vec2(1.0, 0.0), salt);
  float c = trailHash(i + vec2(0.0, 1.0), salt);
  float d = trailHash(i + vec2(1.0, 1.0), salt);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float trailSegDist(vec2 p, vec4 s) {
  vec2 ab = s.zw - s.xy;
  float l2 = dot(ab, ab);
  float t = l2 > 1e-12 ? clamp(dot(p - s.xy, ab) / l2, 0.0, 1.0) : 0.0;
  return length(p - s.xy - ab * t);
}
`;
}

function fragBody(/** @type {LookArg} */ look = TRAIL_LOOK) {
  const L = lookOf(look);
  // Emitted only for a look that defines the keys (see GRAVEL_LOOK), so the
  // default look's text is unchanged.
  const pebbleTint = L.pebbleDark
    ? `(trailHash(tCell, 9.0) < ${f(L.pebbleDarkShare ?? 0.5)} ? ${v3(L.pebbleDark)} : ${v3(L.pebbleTint)})`
    : v3(L.pebbleTint);
  // The flecks fade out as a pixel grows beside them (fleckFade above). The
  // pixel's ground span is taken at the top, before any discard or branch,
  // where a derivative is always defined.
  const fleckPx = L.fleckFade ? '\n  float tPx = length(fwidth(tp));' : '';
  const fleckFar = L.fleckFade
    ? `\n      * (1.0 - smoothstep(${f(L.fleckFade[0])} * pr, ${f(L.fleckFade[1])} * pr, tPx))`
    : '';
  const soft = L.edgeLineSoft ?? 0.02;
  const r4 = (/** @type {number} */ x) => f(+x.toFixed(4));
  const edgeLine = L.edgeLine ? `
  // The edging line: a thin darker band just inside the edge, over the stones.
  float tLine = smoothstep(${r4(L.edgeLine[0] - soft)}, ${r4(L.edgeLine[0] + soft)}, tSd)
    * (1.0 - smoothstep(${r4(L.edgeLine[1] - soft)}, ${r4(L.edgeLine[1] + soft)}, tSd));
  look *= mix(vec3(1.0), ${v3(L.edgeLineTint ?? [0.6, 0.6, 0.6])}, tLine);` : '';
  return `
{
  vec2 tp = vTrailXZ;${fleckPx}
  // Ownership. Quads overlap at joins, and blending one pixel twice would
  // darken the feather there. A hard "am I the nearest?" test does not work:
  // two quads interpolate the same pixel's world (x, z) differently by
  // ~1e-4 m, so on the tie line each quad handed the pixel to the other and
  // both discarded it — a dotted seam through every join (seen in a render).
  // So ownership is a soft partition: this quad's weight runs 0..1 across an
  // OWNER_BAND-wide strip around the tie with its nearest rival, the two
  // weights sum to 1, and each quad blends alpha 1 - (1 - a)^w, which
  // composes to exactly a. Off the strip it is the plain nearest-capsule test.
  // Distances are the WOBBLED ones, e_i = d_i - h_i (1 + W), with one W per
  // pixel, so tSd = min e_i is continuous where two widths meet (trailField).
  float tWk = 1.0 + ${f(L.wobbleA1)} * (2.0 * trailNoise(tp / ${f(L.wobbleL1)}, 1.0) - 1.0)
    + ${f(L.wobbleA2)} * (2.0 * trailNoise(tp / ${f(L.wobbleL2)}, 2.0) - 1.0)
    + ${f(L.wobbleA3)} * (2.0 * trailNoise(tp / ${f(L.wobbleL3)}, 8.0) - 1.0);
  float tOther = 1e9;
  float tBest = 1e9;
  float tD = 0.0;
  float tH = 1.0;
  for (int i = 0; i < TRAIL_N; i++) {
    float di = trailSegDist(tp, trailSegs[i]);
    float e = di - trailHalf[i] * tWk;
    if (abs(float(i) - vTrailSegId) < 0.5) { tBest = e; tD = di; tH = trailHalf[i]; }
    else tOther = min(tOther, e);
  }
  float tW = clamp(0.5 + (tOther - tBest) / ${f(2 * OWNER_BAND)}, 0.0, 1.0);
  if (tW <= 0.0) discard;
  float tSd = tBest;
  float tAlpha = 1.0 - smoothstep(${f(L.featherIn)}, ${f(L.featherOut)}, tSd);
  if (tAlpha < 0.002) discard;
  vec3 look = vec3(1.0);
  float tC = clamp(1.0 - tD / tH, 0.0, 1.0);
  look *= 1.0 + ${f(L.centreLift)} * tC * tC;
  float tBand = 1.0 - smoothstep(0.0, ${f(L.edgeBand)}, -tSd);
  look *= mix(vec3(1.0), ${v3(L.edgeTint)}, tBand);
  look *= 1.0 + ${f(L.blotch)} * (2.0 * trailNoise(tp / ${f(L.blotchL)}, 7.0) - 1.0);
  vec2 tCell = floor(tp / ${f(L.pebbleCell)});
  if (trailHash(tCell, 3.0) < ${f(L.pebbleChance)}) {
    float span = ${f(L.pebbleCell)} - 2.0 * ${f(L.pebbleRMax)};
    vec2 pc = tCell * ${f(L.pebbleCell)} + ${f(L.pebbleRMax)}
      + span * vec2(trailHash(tCell, 4.0), trailHash(tCell, 5.0));
    float pr = mix(${f(L.pebbleRMin)}, ${f(L.pebbleRMax)}, trailHash(tCell, 6.0));
    float q = length(tp - pc);
    float disk = (1.0 - smoothstep(pr - 0.01, pr, q))
      * smoothstep(${f(L.pebbleMinAlpha)}, ${f(L.pebbleMinAlpha + 0.1)}, tAlpha)${fleckFar};
    vec3 pebble = ${pebbleTint} * mix(1.0, ${f(L.pebbleRim)}, smoothstep(0.55 * pr, pr, q));
    look = mix(look, pebble, disk);
  }${edgeLine}
  diffuseColor.rgb *= look;
  diffuseColor.a *= tW >= 1.0 ? tAlpha : 1.0 - pow(max(1.0 - tAlpha, 1e-6), tW);
}
`;
}

const ANCHOR_COMMON = '#include <common>';
const ANCHOR_VERT = '#include <begin_vertex>';
const ANCHOR_FRAG = '#include <color_fragment>';

function makeUniforms(/** @type {TrailSeg[]} */ segs) {
  return {
    trailSegs: { value: segs.map((s) => new THREE.Vector4(s.x1, s.z1, s.x2, s.z2)) },
    trailHalf: { value: segs.map((s) => s.h) },
  };
}

// Installs the trail field on a MeshStandardMaterial. The uniforms are made
// once and shared by every clone (weather.js's rain swap and dusk.js's lawn
// tint both clone a ground material, and Material.copy() does not carry
// onBeforeCompile, customProgramCacheKey or an overridden clone()).
// `look` (name or object, default TRAIL_LOOK) picks the generated GLSL; the
// program cache key is 'trail' + n for the default look, '<name>' + n else.
export function installTrailShader(/** @type {import('three').MeshStandardMaterial} */ material, /** @type {TrailSeg[]} */ segs, uniforms = makeUniforms(segs), /** @type {LookArg} */ look = TRAIL_LOOK) {
  const n = segs.length;
  const L = lookOf(look);
  const name = lookName(look);
  material.transparent = true;
  material.depthWrite = false;
  material.onBeforeCompile = (/** @type {import('three').WebGLProgramParametersWithUniforms} */ shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(ANCHOR_COMMON, `${ANCHOR_COMMON}\n${VERT_DECL}`)
      .replace(ANCHOR_VERT, `${ANCHOR_VERT}\n${VERT_BODY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace(ANCHOR_COMMON, `${ANCHOR_COMMON}\n${fragDecl(n)}`)
      .replace(ANCHOR_FRAG, `${ANCHOR_FRAG}\n${fragBody(L)}`);
  };
  material.customProgramCacheKey = () => name + n;
  const baseClone = Object.getPrototypeOf(material).clone;
  material.clone = function clone() {
    return installTrailShader(baseClone.call(this), segs, uniforms, L);
  };
  return material;
}

export function trailMaterial(/** @type {number} */ color, /** @type {string | undefined} */ surface, /** @type {TrailSeg[]} */ segs, /** @type {LookArg} */ look = TRAIL_LOOK) {
  return installTrailShader(litMaterial(color, { surface, repeat: [1, 1] }), segs, undefined, look);
}

// Adds an area's paths: the hidden 1x1 'path' data strips (one per segment,
// in order — exactly the objects path() always made, so the build's
// Math.random draws do not move), then the one visible trail mesh, built
// under withLocalUuids so it draws nothing from the real Math.random.
// `groups` = [{ segs, w }], `style` = path()'s { surface, color }, `key`
// names the uuid stream (the area id).
// `edge` (default 50) is where a map-edge end is recognised: every wild map
// is +/-50 today (test/trails.test.js pins that, so a map with other bounds
// fails loudly instead of growing blobs at its border).
// `decks` (optional) are the area's water decks: free ends near one tuck
// under it, kept off open water by `waters` (see trailSegments). The mesh's
// userData.trail is the full list, tucks included; the hidden strips stay one
// per INPUT segment.
// `style.look` (a TRAIL_LOOKS key, default 'trail') picks the trail's look;
// it lands in mesh.userData.trailLook. `extend` (default EDGE_EXTEND) is how
// far a map-edge end runs on.
export function addTrails(/** @type {import('three').Object3D} */ scene, /** @type {TrailGroup[]} */ groups, style = /** @type {{ look?: string, surface?: string, color?: number }} */ ({}), key = 'trail', { edge, decks, waters, extend } = /** @type {any} */ ({})) {
  const { look: lookKey = 'trail', ...pathStyle } = style;
  for (const g of groups) {
    for (const s of g.segs) scene.add(path(...(/** @type {[number, number, number, number]} */ (s)), g.w, { ...pathStyle, footprint: true }));
  }
  const look = lookOf(lookKey);
  const opts = /** @type {{ edge?: number, extend?: number, look?: Look, decks?: Deck[], waters?: TrailWater[] }} */ ({});
  if (edge !== undefined) opts.edge = edge;
  if (decks !== undefined) opts.decks = decks;
  if (waters !== undefined) opts.waters = waters;
  if (extend !== undefined) opts.extend = extend;
  if (look !== TRAIL_LOOK) opts.look = look;
  const segs = trailSegments(groups, opts);
  if (segs.length === 0) return { mesh: null, segs };
  const mesh = withLocalUuids('trail-uuids-' + key, () => {
    const m = new THREE.Mesh(
      trailGeometry(segs, { surface: style.surface, look }),
      trailMaterial(style.color ?? 0xcbb8a0, style.surface, segs, look),
    );
    m.name = 'pathTrail';
    m.userData.trailLook = lookName(lookKey);
    // Joins walk.js's wet and dusk ground lists (they filter scene.children
    // by userData.ground || name === 'path').
    m.userData.ground = true;
    m.userData.trail = segs;
    // First in the transparent pass: below waterdress.js's shore band (-3),
    // pawprints.js's prints (-2) and contactshadows.js's blobs (-1), so all
    // of them draw over it, as they did over the old opaque path strips.
    m.renderOrder = TRAIL_RENDER_ORDER;
    m.castShadow = false;
    m.receiveShadow = true;
    return m;
  });
  scene.add(mesh);
  return { mesh, segs };
}
