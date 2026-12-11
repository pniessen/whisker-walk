import { mulberry32 } from '../rng.js';
import { waterGap, waterClearance } from '../world/water.js';
/** @import * as W from '../types/water.js' */ /** @import { Bounds } from '../types/render.js' */
// ---------------------------------------------------------------------------
// WATER DRESSING, THE BANK PROFILES — the pure shapes under waterdress.js: the
// seeded noise, the bank's wobble and bite, the shore chains and the
// cross-sections of the band (bank, sea foam, riffle streak). No three.js and
// no state beyond a per-seed phase cache. waterdress.js builds the geometry.
// ---------------------------------------------------------------------------

// Sample spacing along a bank, metres. The wobble's shortest wave is 1.3 m,
// so 0.7 m keeps it a curve rather than a zig-zag.
const STEP = 0.7;
// Heights: the lip rides just over the water, the land side just over the
// ground (the whole stack is described at FILL_LIFT in waterdress.js).
export const LIP_LIFT = 0.004;
const LAND_Y = 0.012;

// The band's cross-section, from the water outwards. `o` is the offset from
// the shore line along the land normal, metres (negative is over the water);
// `lip` rows ride the wobble. Alpha fades to 0 at both ends so there is no
// edge anywhere to read as an outline.
const BAND_ALPHA = { lip: 0.7, shoulder: 0.55 };
const FOAM_ALPHA = 0.5;

// The sea's foam strip ('sea' style). The waterline is where the foam's lace
// edge lies on the sand: SEA_LIP metres up the beach from the slab's edge on
// average, wandering +-(0.28 + 0.14) m on two sines (13 m and 4.6 m), so the
// line reads as little waves and not as a ruler. The strip fades out over
// SEA_FADE at each end and washes SEA_SWASH metres up and back (its reach and
// timing are in waterdress.js).
const SEA_FADE = 8;
const SEA_LIP = 0.5;
const SEA_LIP_AMP = [0.28, 0.14];
const SEA_LIP_WAVES = [13, 4.6];
export const SEA_SWASH = 0.22;
// Never more than this far out over the water (the band-follows-real-shore
// rule is 1 m).
const SEA_OUT_MAX = 0.95;

// The park and wild-area ponds that get a bite (BITES, in waterdress.js).
export const BITE_CIRCLES = Object.freeze({
  park: Object.freeze(['pond']),
  woods: Object.freeze(['pond']),
  river: Object.freeze(['pond', 'pool-1', 'pool-2', 'pool-3']),
});
const STREAM_MAX_W = 6;
// The bite's own long waves (the wobble's are 4.7 / 2.3 / 1.3 m).
const BITE_WAVES = [17, 9.5, 5.3];

const STREAK_ALPHA = 0.45;

export const TAU = Math.PI * 2;
const phaseCache = new Map();
function phases(/** @type {number} */ seed) {
  let p = phaseCache.get(seed);
  if (!p) {
    const r = mulberry32(seed >>> 0);
    p = [r() * TAU, r() * TAU, r() * TAU];
    phaseCache.set(seed, p);
  }
  return p;
}

// Three sines, weights summing to 1, so the result is in -1..1. With a
// `period` each wavelength is snapped to fit it a whole number of times, so a
// closed ring (a bog) meets itself without a step.
const WAVES = [4.7, 2.3, 1.3];
const WEIGHTS = [0.55, 0.3, 0.15];
function smoothNoise(/** @type {number} */ seed, /** @type {number} */ s, /** @type {number} */ period, waves = WAVES) {
  const p = phases(seed);
  let v = 0;
  for (let i = 0; i < 3; i++) {
    let k = TAU / waves[i];
    if (period > 0) k = (TAU * Math.max(1, Math.round(period / waves[i]))) / period;
    v += WEIGHTS[i] * Math.sin(k * s + p[i]);
  }
  return v;
}

/**
 * bankWobble(seed, s[, period]) — how far the bank's lip sits from the true
 * shore line at `s` metres along it: -0.3 (out over the water) to +0.1 (just
 * onto the land), smooth along `s`. Mostly over the water, so the straight
 * edge underneath is hidden.
 */
export function bankWobble(/** @type {number} */ seed, /** @type {number} */ s, period = 0) {
  return -0.1 + 0.2 * smoothNoise(seed, s, period);
}

/**
 * bankBite(seed, s[, period[, kind]]) — how far the visual shore moves into
 * the water at `s` metres along a bank, before tapering: 'stream' 0.15..0.85,
 * 'pond' 0.10..0.60, smooth along `s` (snapped to `period` on a ring).
 */
export function bankBite(/** @type {number} */ seed, /** @type {number} */ s, period = 0, kind = 'stream') {
  const n = smoothNoise(seed, s, period, BITE_WAVES);
  return kind === 'pond' ? 0.35 + 0.25 * n : 0.5 + 0.35 * n;
}

/** isStream(h) — a narrow rect water (min side <= 6 m), not the sea or a bog. */
export function isStream(/** @type {{ style?: string, footprint?: W.WaterShape } | null | undefined} */ h) {
  if (!h || h.style === 'sea' || h.style === 'bog') return false;
  const w = h.footprint;
  return w?.kind === 'rect' && Math.min(w.maxX - w.minX, w.maxZ - w.minZ) <= STREAM_MAX_W;
}

// The bite a water gets in this area: 'stream', 'pond' or null.
export function biteKind(/** @type {string} */ areaId, /** @type {W.WaterHandle} */ h) {
  if (isStream(h)) return 'stream';
  const w = h.footprint;
  if (h.style !== 'sea' && h.style !== 'bog' && w?.kind === 'circle' && /** @type {Readonly<Record<string, readonly string[]>>} */ (BITE_CIRCLES)[areaId]?.includes(/** @type {string} */ (w.id))) return 'pond';
  return null;
}

// The band's reach onto the land, 0.9..1.4 m, on its own slow wobble.
function bankWidth(/** @type {number} */ seed, /** @type {number} */ s, /** @type {number} */ period) {
  return 1.15 + 0.25 * smoothNoise(seed + 1, s, period);
}

// --- shore chains ------------------------------------------------------------

// Join a water's pieces end to end into polylines (shorePieces and bankPieces
// hand them over in outline order); a chain whose end meets its start is a
// ring.
export function chains(/** @type {readonly W.ShorePiece[]} */ pieces) {
  /** @type {W.Chain[]} */ const out = [];
  let cur = /** @type {W.Chain | null} */ (null);
  const near = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => Math.abs(ax - bx) < 1e-6 && Math.abs(az - bz) < 1e-6;
  for (const p of pieces) {
    if (cur) {
      const last = cur.pts[cur.pts.length - 1];
      if (near(last.x, last.z, p.ax, p.az)) { cur.pts.push({ x: p.bx, z: p.bz }); continue; }
    }
    cur = { pts: [{ x: p.ax, z: p.az }, { x: p.bx, z: p.bz }], closed: false };
    out.push(cur);
  }
  // the outline walk can start mid-run: a last chain that ends where the
  // first begins is one run
  if (out.length > 1) {
    const a = out[0], z = out[out.length - 1];
    const za = z.pts[z.pts.length - 1];
    if (near(za.x, za.z, a.pts[0].x, a.pts[0].z)) {
      a.pts = [...z.pts.slice(0, -1), ...a.pts];
      out.pop();
    }
  }
  for (const c of out) {
    const f = c.pts[0], l = c.pts[c.pts.length - 1];
    if (c.pts.length > 2 && near(f.x, f.z, l.x, l.z)) { c.closed = true; c.pts.pop(); }
  }
  return out;
}

// Samples along a chain: every vertex, plus extra ones so no gap exceeds
// STEP. Each carries its arc length `s` and the unit normal pointing onto the
// land (`nx`, `nz`).
export function sampleChain(/** @type {W.Chain} */ chain, /** @type {W.WaterShape} */ w, step = STEP) {
  const { pts, closed } = chain;
  const n = pts.length;
  const segs = closed ? n : n - 1;
  /** @type {W.BankSample[]} */ const raw = [];
  let s = 0;
  for (let i = 0; i < segs; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const k = Math.max(1, Math.ceil(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      raw.push(/** @type {W.BankSample} */ ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, s: s + len * t }));
    }
    s += len;
  }
  if (!closed) raw.push(/** @type {W.BankSample} */ ({ x: pts[n - 1].x, z: pts[n - 1].z, s }));
  const m = raw.length;
  for (let i = 0; i < m; i++) {
    const prev = raw[closed ? (i - 1 + m) % m : Math.max(0, i - 1)];
    const next = raw[closed ? (i + 1) % m : Math.min(m - 1, i + 1)];
    let tx = next.x - prev.x, tz = next.z - prev.z;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    let nx = -tz, nz = tx;
    // which side is land: probe a few centimetres out
    if (waterGap(w, raw[i].x + nx * 0.05, raw[i].z + nz * 0.05) < 0) { nx = -nx; nz = -nz; }
    raw[i].nx = nx; raw[i].nz = nz;
  }
  return { samples: raw, closed, length: s };
}

// Split a sample run where it leaves the box (bounds + HORIZON_M).
export function clipRuns(/** @type {W.Sampled} */ sampled, /** @type {Bounds} */ box) {
  const inside = (/** @type {W.BankSample} */ p) => p.x >= box.minX && p.x <= box.maxX && p.z >= box.minZ && p.z <= box.maxZ;
  const all = sampled.samples.every(inside);
  if (all) return [{ samples: sampled.samples, closed: sampled.closed }];
  /** @type {{ samples: W.BankSample[], closed: boolean }[]} */ const runs = [];
  /** @type {W.BankSample[]} */ let cur = [];
  for (const p of sampled.samples) {
    if (inside(p)) cur.push(p);
    else { if (cur.length > 1) runs.push({ samples: cur, closed: false }); cur = []; }
  }
  if (cur.length > 1) runs.push({ samples: cur, closed: false });
  return runs;
}

// --- the band ----------------------------------------------------------------

// The generic bank's cross-section: six rows per sample. The foam line shares
// the band's strip (its two rows are the strip's water edge), which is a sixth
// fewer triangles than a strip of its own and no seam between them.
export const PER = 6;

export function bankProfile(/** @type {W.BankSample} */ p, /** @type {W.BankCtx} */ ctx) {
  const { seed, period, waterY, colors, undecked } = ctx;
  const strength = colors.alpha ?? 1;
  const wob = bankWobble(seed, p.s, period);
  const width = bankWidth(seed, p.s, period);
  const onLand = Math.max(wob, 0) + 0.05;
  // land-side offsets, pulled back where they would reach into another
  // water (a pond's bank ending at the river it runs into)
  // (a fillet's fill is land to the eye, though the footprint says water)
  // (and a bite's strip is land to the eye: never wet over it)
  const fillets = ctx.fillets;
  const bite = p.bite ?? 0;
  const wet = (/** @type {number} */ k, /** @type {number} */ x, /** @type {number} */ z) => k >= bite && waterClearance(undecked, x, z) < 0.05 && !(fillets && inFilletFill(fillets, x, z));
  const clear = (/** @type {number} */ o) => {
    let k = o;
    while (k > onLand && wet(k, p.x + p.nx * k, p.z + p.nz * k)) k -= 0.1;
    return Math.max(k, onLand);
  };
  const shoulder = clear(onLand + 0.45);
  const outer = Math.max(clear(width), shoulder + 0.05);
  const { wetC, dampC, foamC } = ctx;
  const fa = FOAM_ALPHA * (ctx.foamA ?? 1);
  // A sample bent onto a fillet's arc: its land side lies over the fill,
  // which rides over the water, so those rows ride over the fill.
  const landY = (/** @type {number} */ y) => (p.fillTop === undefined ? y : Math.max(y, p.fillTop));
  // Over a bite the foam row and the lip ride over the fill, wherever the
  // wobble puts them: the fill's water edge (offset 0) lies past the lip or
  // between it and onLand when wob <= 0, between the foam row and the lip when
  // wob > 0 (wob - 0.12 <= -0.02 always), so both ends of the segment crossing
  // it are lifted and the band never dips under the fill there. Only the
  // outer foam feather (wob - 0.34) stays down on the water.
  const lipY = landY(waterY + LIP_LIFT);
  // water side first: the foam line just off the lip, then the lip
  // itself, then up onto the land and out to nothing.
  // [offset, y, colour, alpha, foam flag, swash metres]
  return /** @type {W.BandRow[]} */ ([
    [wob - 0.34, waterY + LIP_LIFT, foamC, 0, 1, 0],
    [wob - 0.12, lipY, foamC, fa, 1, 0],
    [wob, lipY, wetC, BAND_ALPHA.lip * strength, 0, 0],
    [onLand, landY(waterY + LIP_LIFT), wetC, BAND_ALPHA.lip * strength, 0, 0],
    [shoulder, landY(LAND_Y), wetC, BAND_ALPHA.shoulder * strength, 0, 0],
    [outer, landY(LAND_Y), dampC, 0, 0, 0],
  ]);
}

// The Gorge's lighter band (AREA_KNOBS.light): three rows per sample. A mud
// feather 0.3 m out over the water (alpha 0), the wet edge just on the bitten
// line, and gone by the band's width onto the land. No lip wobble: the bite
// already makes the edge wander, and at a 3 m step the wobble's 1.3 m waves
// would only zig-zag.
export const LIGHT_ROWS = 3;
export function lightBankProfile(/** @type {W.BankSample} */ p, /** @type {W.BankCtx} */ ctx) {
  const { waterY, colors, wetC, dampC, foamC } = ctx;
  const strength = colors.alpha ?? 1;
  const width = bankWidth(ctx.seed, p.s, ctx.period);
  const landY = (/** @type {number} */ y) => (p.fillTop === undefined ? y : Math.max(y, p.fillTop));
  return /** @type {W.BandRow[]} */ ([
    [-0.3, waterY + LIP_LIFT, foamC, 0, 1, 0],
    [0.02, landY(waterY + LIP_LIFT), wetC, BAND_ALPHA.lip * strength, 0, 0],
    [width, landY(LAND_Y), dampC, 0, 0, 0],
  ]);
}

/** seaLip(seed, s) — the foam's lace edge, metres up the beach from the slab. */
export function seaLip(/** @type {number} */ seed, /** @type {number} */ s) {
  const p = phases(seed);
  return SEA_LIP
    + SEA_LIP_AMP[0] * Math.sin((TAU * s) / SEA_LIP_WAVES[0] + p[0])
    + SEA_LIP_AMP[1] * Math.sin((TAU * s) / SEA_LIP_WAVES[1] + p[1]);
}

// The sea's cross-section, from out on the water up onto the sand: a faint
// outer line (the next little wave coming in), a thin clear gap, the main
// foam, the lace edge on the sand, gone. All of it white-ish and all of it
// fading to nothing at both sides, so no row reads as an outline. It lies
// just over the sea's surface the whole way, sand side included: a few
// centimetres of float are invisible from the cat's camera, and one height
// means the strip never dips under the slab's edge.
export const SEA_ROWS = 6;
export function seaProfile(/** @type {W.BankSample} */ p, /** @type {W.SeaCtx} */ ctx) {
  const lip = seaLip(ctx.seed, p.s);
  const y = ctx.waterY + LIP_LIFT;
  const fade = ctx.fadeFrom === undefined ? 1
    : smooth01((p.s - ctx.fadeFrom) / SEA_FADE) * smooth01((ctx.fadeTo - p.s) / SEA_FADE);
  const f = ctx.foamC;
  const k = ctx.foamA ?? 1;
  const out = (/** @type {number} */ o) => Math.max(o, -SEA_OUT_MAX);
  return /** @type {W.BandRow[]} */ ([
    [out(lip - 1.15), y, f, 0, 1, SEA_SWASH],
    [out(lip - 0.7), y, f, 0.4 * fade * k, 1, SEA_SWASH],
    [lip - 0.38, y, f, 0.22 * fade * k, 1, SEA_SWASH],
    [lip - 0.12, y, f, 0.85 * fade * k, 1, SEA_SWASH],
    [lip, y, f, 0.9 * fade * k, 1, SEA_SWASH],
    [lip + 0.14, y, f, 0, 1, SEA_SWASH],
  ]);
}

// A riffle's foam streak: three rows across, the middle one pale and the
// sides gone; `p.k` fades it in and out along its length.
export const RIFFLE_ROWS = 3;
export function riffleProfile(/** @type {W.BankSample} */ p, /** @type {W.RiffleCtx} */ ctx) {
  const y = ctx.waterY + LIP_LIFT;
  const c = ctx.foamC;
  const a = STREAK_ALPHA * /** @type {number} */ (p.k) * (ctx.foamA ?? 1);
  return /** @type {W.BandRow[]} */ ([
    [-ctx.halfW, y, c, 0, 1, 0],
    [0, y, c, a, 1, 0],
    [ctx.halfW, y, c, 0, 1, 0],
  ]);
}

export function smooth01(/** @type {number} */ t) {
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  return k * k * (3 - 2 * k);
}

// Is (x, z) in a fillet's fill: inside the square r x r cell at the corner
// and outside the arc?
function inFilletFill(/** @type {readonly W.FilletSpec[]} */ fillets, /** @type {number} */ x, /** @type {number} */ z) {
  for (const f of fillets) {
    const ax = (x - f.x) * f.wx, az = (z - f.z) * f.wz;
    if (ax < 0 || az < 0 || ax > f.r || az > f.r) continue;
    if (Math.hypot(ax - f.r, az - f.r) > f.r) return true;
  }
  return false;
}
