// =============================================================================
// THE NATURE KIT, ANIMALS (body): ONE body builder. A kind's recipe (natureanimalkinds.js: about twenty numbers and its markings) becomes a short table of
// rings along the spine, from the tail's tip (when the tail is part of the body, as a lizard's or an otter's is) through rump, hips, waist, chest, neck and
// head to the nose, lofted as ONE smooth skin (natureanimalskin.js). Legs, ears, a separate tail and the kind's extras grow out of it (natureanimalparts.js).
// Every vertex is painted from the recipe's soft markings and carries two bones, so the walk bends it without seams (natureanimalpose.js).
// Faces +z, feet at y 0, metres. Plain numbers, no THREE, no clock, no random draw: the same recipe gives the same animal.
// =============================================================================
import { skin, join, loft, sampleKnots, mixHex, smooth, trianglesOf } from './natureanimalskin.js';
import { BONE, BONE_COUNT, tailSkin, earSkin, eyes, shellSkin, spineCoat, hornSkin, tuftSkin, toes, clawSkin, stalkSkin, legSkins } from './natureanimalparts.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./natureanimalskin.js').Knot} Knot */
/** @typedef {import('./natureanimalparts.js').LegPlan} LegPlan */
/** A soft marking: where (`on` a region: body, neck, head, tail, trunk = body and neck, legs, foreleg, hindleg, ear, all), along it (`u` from .. to), round it (`a`: 0 the top .. 1 underneath), its colour, how soft its edge, and `spots` (a share of the vertices only: dapples, warts). */
/** @typedef {{ on: string, u?: number[], a?: number[], hex: number, soft?: number, spots?: number, side?: number }} Mark */
/** @typedef {{ shell?: number[], spines?: number[], horns?: { len: number, r: number, hex: number }, beard?: number, crest?: number, toes?: number, claws?: number[], stalks?: number, warts?: number }} Extra */
/** @typedef {'quad' | 'bird' | 'lizard' | 'frog' | 'turtle' | 'crab'} Form */
/** @typedef {{ form: Form, len: number, girth: number, wide: number, hips: number, waist: number, deep: number, lean: number, legLen: number, hindLen: number, legR: number, hindR: number, foot: number, hindFoot: number, splay: number, neckLen: number, neckUp: number, neckS: number, headLen: number, headR: number, headW: number, snout: number, snoutR: number, snoutDrop: number, headDown: number, earLen: number, earW: number, earBack: number, earOut: number, earTip: number, tailLen: number, tailR: number, tailUp: number, tailBush: number, tailCurl: number, tailJoin: boolean, tailFlat: number, tailDroop: number, eye: number, eyeUp: number, eyeFwd: number, eyeHex: number, eyeRing: number, coat: number, belly: number, marks: Mark[], extra: Extra }} Body */
/** What the walk needs to know of a built body. */
/** @typedef {{ len: number, height: number, hipY: number, chestY: number, legLen: number, hindLen: number, frontZ: number, hindZ: number, spread: number, headY: number, splay: number }} Size */
/** @typedef {{ hex: number[], pos: Float32Array, index: number[], bone: Uint8Array, wt: Float32Array, pivots: number[][], axes: ('x' | 'y')[], triangles: number, size: Size }} Template */

const add = (/** @type {number[]} */ a, /** @type {number[]} */ b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (/** @type {number[]} */ a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** The two bones and weight of a spine ring at `s` (tail -1 .. 0, body 0 .. 1, neck 1 .. 2, head 2 .. 3). */
export function spineBones(/** @type {number} */ s) {
  if (s < -0.6) return [BONE.tail2, BONE.tail2, 0];
  if (s < -0.4) return [BONE.tail1, BONE.tail2, smooth(-0.4, -0.6, s)];
  if (s < -0.15) return [BONE.tail1, BONE.tail1, 0];
  if (s < 0.05) return [BONE.hind, BONE.tail1, smooth(0.05, -0.15, s)];
  if (s < 0.4) return [BONE.hind, BONE.hind, 0];
  if (s < 0.75) return [BONE.hind, BONE.front, smooth(0.4, 0.75, s)];
  if (s < 1) return [BONE.front, BONE.front, 0];
  if (s < 1.95) return [BONE.front, BONE.head, smooth(1, 1.95, s)];
  return [BONE.head, BONE.head, 0];
}

/** Which marking regions a region belongs to. */
const IN = /** @type {Record<string, string[]>} */ ({ body: ['body', 'trunk', 'all'], neck: ['neck', 'trunk', 'all'], head: ['head', 'all'], tail: ['tail', 'all'], 'leg-f': ['leg-f', 'foreleg', 'legs', 'all'], 'leg-h': ['leg-h', 'hindleg', 'legs', 'all'], ear: ['ear', 'all'] });
const band = (/** @type {number} */ x, /** @type {number[] | undefined} */ r, /** @type {number} */ s) => (!r ? 1 : (r[0] <= 0 ? 1 : smooth(r[0] - s, r[0] + s, x)) * (r[1] >= 1 ? 1 : 1 - smooth(r[1] - s, r[1] + s, x)));

/** The recipe's colour at a vertex: the coat, its marks laid on in order (soft edges), and a faint per-vertex grain, so fur and scales are not flat paint. */
export function paintFor(/** @type {Body} */ sp) {
  return (/** @type {string} */ region, /** @type {number} */ u, /** @type {number} */ around, /** @type {number} */ side, /** @type {number} */ seed) => {
    let hex = sp.coat;
    const regions = IN[region] ?? [region];
    for (const m of sp.marks) {
      if (!regions.includes(m.on)) continue;
      if (m.side && side && m.side !== side) continue;
      const s = m.soft ?? 0.08;
      let k = band(u, m.u, s) * band(around, m.a, s);
      if (m.spots && k > 0) k *= hash01(Math.round(u * 37) + seed * 0.37, Math.round(around * 19) * (side || 1) + 0.5, 17) > 1 - m.spots ? 1 : 0;
      hex = mixHex(hex, m.hex, k);
    }
    const g = hash01(u * 53.1 + seed, around * 29.7 * (side || 1), 5);
    return mixHex(hex, g > 0.5 ? 0xffffff : 0x000000, Math.abs(g - 0.5) * 0.12);
  };
}

/** The spine's knots, the pivots and where the eyes and ears go, for every form. */
function spine(/** @type {Body} */ sp) {
  const L = sp.len, G = sp.girth, Gh = G * sp.hips, Wc = G * sp.wide, Wh = Gh * sp.wide;
  const yc = sp.legLen + G * sp.deep, yh = sp.hindLen + Gh * 0.95;
  const lean = (/** @type {number} */ z) => z * sp.lean;
  const zHip = -L / 2 + Gh * 0.9, zChest = L / 2 - G * 1.0;
  const under = sp.form === 'turtle'; // its chest and neck stay low, inside the shell
  /** @type {Knot[]} */
  const body = [
    { p: [0, yh + Gh * 0.08 + lean(-L / 2 + Gh * 0.3), -L / 2 + Gh * 0.3], w: Wh * 0.55, h: Gh * 0.55, lo: 0.9, s: 0.02 },
    { p: [0, yh + Gh * 0.04 + lean(-L / 2 + Gh * 0.45), -L / 2 + Gh * 0.45], w: Wh * 0.86, h: Gh * 0.88, lo: 0.92, s: 0.08 },
    { p: [0, yh + lean(zHip), zHip], w: Wh, h: Gh, lo: 0.95, s: 0.22 },
    { p: [0, (yh + yc) / 2 + G * 0.04 + lean((zHip + zChest) / 2), (zHip + zChest) / 2], w: ((Wh + Wc) / 2) * sp.waist, h: ((Gh + G) / 2) * sp.waist, lo: 0.88, s: 0.5 },
    { p: [0, yc + lean(zChest), zChest], w: Wc, h: G, lo: 1, s: 0.78 },
    { p: [0, yc + G * (under ? 0 : 0.1) + lean(L / 2 - G * 0.4), L / 2 - G * 0.4], w: Wc * 0.88, h: G * (under ? 0.7 : 0.9), lo: 0.95, s: 0.92 },
  ];
  // the tail, as part of the body (tip first), or a rounded rump for a separate tail
  const tail = /** @type {Knot[]} */ ([]);
  const tailRoot = [0, yh + Gh * (sp.tailJoin ? 0.05 : 0.45) + lean(-L / 2), -L / 2 + Gh * (sp.tailJoin ? 0.3 : 0.35)];
  if (sp.tailJoin && sp.tailLen > 0) {
    let y = tailRoot[1], z = tailRoot[2], ang = sp.tailUp;
    const n = sp.tailLen > sp.tailR * 5 ? 5 : 3, pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      pts.push({ y, z, u });
      ang += (sp.tailCurl / n) - sp.tailDroop * u * 0.4;
      y += Math.sin(ang) * (sp.tailLen / n); z -= Math.cos(ang) * (sp.tailLen / n);
    }
    for (let i = n; i >= 1; i--) {
      const { y: py, z: pz, u } = pts[i], r = sp.tailR * (1 - 0.88 * u) * (1 + sp.tailBush * Math.sin(Math.PI * Math.min(1, u * 1.2)));
      const ty = Math.max(py, r * 0.9 * sp.tailFlat);
      tail.push({ p: [0, ty, pz], w: Math.max(0.002, r), h: Math.max(0.0015, r * sp.tailFlat), s: -u });
    }
    body[0] = { p: [0, yh + Gh * 0.02 + lean(-L / 2 + Gh * 0.15), -L / 2 + Gh * 0.15], w: Math.max(sp.tailR * 1.15, Wh * 0.62), h: Math.max(sp.tailR * sp.tailFlat * 1.1, Gh * 0.62), lo: 0.9, s: -0.04 };
  } else {
    body.unshift({ p: [0, yh + Gh * 0.12 + lean(-L / 2), -L / 2], w: Wh * 0.2, h: Gh * 0.2, s: 0 });
  }
  // the neck: from the shoulders along `neckUp`, with an S for a heron
  const root = under ? 0.44 : 0.78, rootW = under ? 0.42 : 0.74;
  const N0 = [0, yc + G * (under ? -0.02 : 0.38) + lean(L / 2), L / 2 - G * 0.05], d = [0, Math.sin(sp.neckUp), Math.cos(sp.neckUp)];
  const neck = /** @type {Knot[]} */ ([]);
  const nn = sp.neckLen > G * 2.5 ? 4 : 2, headR = sp.headR, headW = sp.headW;
  for (let i = 0; i <= nn; i++) {
    const u = i / nn, r = G * root + (headR * 0.82 - G * root) * Math.pow(u, 0.7), w = Wc * rootW + (headW * 0.82 - Wc * rootW) * Math.pow(u, 0.7);
    const sway = sp.neckS * sp.neckLen * Math.sin(u * Math.PI * 2) * 0.16;
    neck.push({ p: add(N0, [0, -sway * Math.sin(sp.neckUp) * 0, -sway], 1).map((c, k) => c + d[k] * sp.neckLen * u), w, h: r, lo: 1, s: 1 + u * 0.9 });
  }
  if (sp.neckLen < G * 0.2) neck.splice(1, nn - 1);
  const N1 = neck[neck.length - 1].p;
  // the head: skull then muzzle (or beak), nose down by headDown
  const dh = [0, -Math.sin(sp.headDown), Math.cos(sp.headDown)], U = [0, Math.cos(sp.headDown), Math.sin(sp.headDown)];
  const skull = sp.headLen * (1 - sp.snout), muz = sp.headLen * sp.snout, hb = add(N1, d, headR * 0.3);
  const at = (/** @type {number} */ f, /** @type {number} */ drop) => add(add(hb, dh, f), U, -drop * headR);
  const sr = sp.snoutR, drop = sp.snoutDrop;
  const head = [
    { p: at(0, 0), w: headW * 0.86, h: headR * 0.9, lo: 0.95, s: 2 },
    { p: at(skull * 0.4, 0), w: headW, h: headR, lo: 0.95, s: 2.2 },
    { p: at(skull * 0.85, drop * 0.25), w: headW * (0.55 + sr * 0.42), h: headR * (0.55 + sr * 0.38), lo: 0.95, s: 2.4 },
    { p: at(skull + muz * 0.4, drop), w: headW * sr * 1.02, h: headR * sr, lo: 0.95, s: 2.65 },
    { p: at(skull + muz * 0.82, drop * 1.08), w: headW * sr * 0.82, h: headR * sr * 0.78, lo: 0.9, s: 2.85 },
    { p: at(skull + muz, drop * 1.1), w: headW * sr * 0.36, h: headR * sr * 0.36, lo: 1, s: 3 },
  ];
  const eyeAt = (/** @type {number} */ s) => {
    const up = sp.eyeUp, c = Math.sqrt(Math.max(0, 1 - up * up)), f = skull * sp.eyeFwd, wAt = headW * (f < skull * 0.4 ? 1 : 1 - 0.3 * (f / skull - 0.4)), hAt = headR * (f < skull * 0.4 ? 1 : 0.95);
    const out = unit([s * c, U[1] * up + dh[1] * 0.25, U[2] * up + dh[2] * 0.25]);
    return { p: add(add(add(hb, dh, f), [s * c * wAt * 0.92, 0, 0]), U, up * hAt * 0.92), out };
  };
  const earAt = (/** @type {number} */ s) => ({
    p: add(add(add(hb, dh, skull * 0.22), [s * headW * 0.5, 0, 0]), U, headR * 0.72),
    dir: unit(add(add(U, dh, -Math.tan(sp.earBack)), [s * sp.earOut, 0, 0])),
  });
  return { knots: [...tail, ...body, ...neck, ...head], yc, yh, zHip, zChest, N0, hb, dh, U, tailRoot, eyeAt, earAt, Wc, Wh, Gh, headTop: Math.max(...head.map((k) => k.p[1] + k.h)) };
}

/** Each form's legs. */
function legPlans(/** @type {Body} */ sp, /** @type {ReturnType<typeof spine>} */ S) {
  const G = sp.girth, r = sp.legR, rh = sp.hindR, plans = /** @type {LegPlan[]} */ ([]);
  const leg = (/** @type {number} */ bone, /** @type {number} */ parent, /** @type {'x' | 'y'} */ axis, /** @type {string} */ region, /** @type {number[][]} */ pts, /** @type {number} */ sides) => plans.push({ bone, parent, axis, region, sides, knots: pts.map((p, i) => ({ p: [p[0], p[1], p[2]], w: p[3], h: p[4] ?? p[3], s: i / (pts.length - 1) })) });
  for (const s of [-1, 1]) {
    const fz = S.zChest + G * 0.15, fx = s * S.Wc * 0.5, hz = S.zHip + S.Gh * 0.05, hx = s * S.Wh * 0.56, F = sp.legLen, H = sp.hindLen, ft = sp.foot, hf = sp.hindFoot;
    const fb = s < 0 ? BONE.legFL : BONE.legFR, hb = s < 0 ? BONE.legHL : BONE.legHR;
    if (sp.form === 'quad') {
      leg(fb, BONE.front, 'x', 'leg-f', [[fx, S.yc, fz, r * 1.9], [fx * 1.04, F + G * 0.25, fz, r * 1.55], [fx, F * 0.55, fz - r * 0.3, r * 1.05], [fx, r * 1.2 + ft * 0.15, fz + r * 0.1, r * 0.78], [fx, r * 0.55, fz + ft * 0.45, r * 0.85, r * 0.55], [fx, r * 0.35, fz + ft, r * 0.45, r * 0.35]], 6);
      leg(hb, BONE.hind, 'x', 'leg-h', [[hx, S.yh, hz, rh * 2.2], [hx * 1.08, S.yh - S.Gh * 0.55, hz + S.Gh * 0.3, rh * 1.9], [hx, H * 0.62, hz + S.Gh * 0.32, rh * 1.15], [hx, H * 0.3, hz - S.Gh * 0.22, rh * 0.8], [hx, rh * 0.75, hz - S.Gh * 0.1 + hf * 0.1, rh * 0.75], [hx, rh * 0.5, hz + hf * 0.55, rh * 0.85, rh * 0.5], [hx, rh * 0.35, hz + hf, rh * 0.45, rh * 0.35]], 6);
    } else if (sp.form === 'bird') {
      const lz = S.zHip * 0.15, lx = s * S.Wh * 0.35;
      leg(hb, BONE.hind, 'x', 'leg-h', [[lx, S.yh, lz, rh * 3.2], [lx, H + G * 0.05, lz + G * 0.1, rh * 2.2], [lx, H * 0.55, lz - rh * 1.5, rh * 1.05], [lx, H * 0.1, lz + rh * 0.5, rh * 0.9], [lx, 0.006, lz + rh, rh * 0.85]], 5);
    } else if (sp.form === 'frog') {
      leg(fb, BONE.front, 'x', 'leg-f', [[fx * 0.8, S.yc - G * 0.2, fz, r * 1.6], [fx * 1.3, F * 0.6, fz + r, r * 1.1], [fx * 1.45, r * 0.8, fz + r * 2, r * 0.85], [fx * 1.6, r * 0.4, fz + r * 2 + ft, r * 1.1, r * 0.4], [fx * 1.75, r * 0.3, fz + r * 2 + ft * 1.6, r * 0.5, r * 0.25]], 6);
      const L = sp.len;
      leg(hb, BONE.hind, 'x', 'leg-h', [[hx * 0.8, S.yh, hz, rh * 1.9], [hx * 1.7 + s * L * 0.3, rh * 1.6, hz + L * 0.42, rh * 1.6], [hx * 1.9 + s * L * 0.32, rh * 0.9, hz - L * 0.08, rh * 0.95], [hx * 1.7 + s * L * 0.3, rh * 0.45, hz + hf * 0.5, rh * 1.05, rh * 0.45], [hx * 1.6 + s * L * 0.28, rh * 0.3, hz + hf, rh * 0.8, rh * 0.25]], 6);
    } else if (sp.form === 'lizard' || sp.form === 'turtle') {
      const sx = s * sp.splay, turtle = sp.form === 'turtle';
      leg(fb, BONE.front, 'y', 'leg-f', [[fx * 0.6, S.yc - G * 0.1, fz, r * 1.6], [fx + sx * 0.5, F + r * 0.6, fz + r * 0.6, r * 1.15], [fx + sx, F * 0.75, fz + r * 1.2, r * 0.9], [fx + sx * 1.15, r * 0.6, fz + r * 1.6 + ft * 0.3, turtle ? r * 1.2 : r * 0.75, r * 0.45], [fx + sx * 1.35, r * 0.3, fz + r * 1.6 + ft, r * 0.45, r * 0.25]], 6);
      leg(hb, BONE.hind, 'y', 'leg-h', [[hx * 0.6, S.yh - S.Gh * 0.1, hz, rh * 1.7], [hx + sx * 0.55, H + rh * 0.6, hz - rh * 0.3, rh * 1.2], [hx + sx * 1.05, H * 0.75, hz - rh * 0.9, rh * 0.95], [hx + sx * 1.25, rh * 0.6, hz - rh * 0.6 + hf * 0.2, turtle ? rh * 1.25 : rh * 0.8, rh * 0.45], [hx + sx * 1.5, rh * 0.3, hz - rh * 0.4 + hf, rh * 0.45, rh * 0.25]], 6);
    } else if (sp.form === 'crab') {
      const W = S.Wc;
      [0.3, 0.05, -0.2, -0.42].forEach((f, k) => {
        const z = f * sp.len * 1.1, bone = k % 2 === 0 ? fb : hb, sw = sp.splay * (1 - 0.08 * k), tilt = 1.3 * f;
        leg(bone, BONE.front, 'y', 'leg-h', [[s * W * 0.7, S.yc, z, r * 1.3], [s * (W + sw * 0.5), S.yc + G * 0.55, z + tilt * sw * 0.5, r * 1.15], [s * (W + sw * 1.0), F * 0.55, z + tilt * sw * 1.0, r * 0.85], [s * (W + sw * 1.3), 0.003, z + tilt * sw * 1.3, r * 0.3]], 4);
      });
    }
  }
  return plans;
}

/**
 * Build a kind's body: one skin (spine), its legs, ears, eyes, tail and extras, joined into one indexed piece with two bones a vertex.
 * @param {Body} sp @param {{ low?: boolean, seed?: number }} [opts]
 * @returns {Template}
 */
export function buildBody(sp, { low = false, seed = 1 } = {}) {
  const S = spine(sp), paint = paintFor(sp), m = skin(), K = S.knots;
  const regionOf = (/** @type {number} */ s) => (s < 0 ? 'tail' : s < 1 ? 'body' : s < 2 ? 'neck' : 'head');
  // a long stretch of back or neck gets a ring between its knots (so the outline is a curve, not a polyline); a short one, around the head, does not
  const per = (/** @type {number} */ i) => (low || K[i].s < 0 || K[i + 1].s > 2 ? 1 : Math.hypot(K[i + 1].p[1] - K[i].p[1], K[i + 1].p[2] - K[i].p[2]) > 1.25 * (K[i].h + K[i + 1].h) / 2 ? 2 : 1);
  const ss = /** @type {number[]} */ ([]), spRings = sampleKnots(K, per, spineBones, ss);
  const ranges = /** @type {Record<string, number[]>} */ ({ tail: [-1, 0], body: [0, 1], neck: [1, 1.95], head: [2, 3] });
  join(m, loft(spRings, sp.form === 'crab' ? (low ? 8 : 10) : low ? 6 : 9, (_u, around, side, _x, _y, _z, ring) => {
    const s = ss[ring], reg = regionOf(s), [r0, r1] = ranges[reg] ?? [0, 1];
    return paint(reg, reg === 'tail' ? -s : Math.min(1, Math.max(0, (s - r0) / (r1 - r0))), around, side, seed);
  }, { poleOut: 0.7 }));
  const plans = legPlans(sp, S);
  join(m, legSkins(plans, paint, low, seed));
  if (!sp.tailJoin && sp.tailLen > 0) {
    const bush = sp.tailBush, R = sp.tailR, puff = sp.tailLen < R * 4; // a short tail (a rabbit's scut) is a round puff, a long one tapers
    const r = puff ? (/** @type {number} */ u) => R * (0.55 + 0.75 * Math.sin(Math.PI * (0.12 + 0.8 * u))) : (/** @type {number} */ u) => R * (0.7 + 0.3 * Math.min(1, u * 4)) * (1 - 0.85 * Math.pow(u, 1.6)) * (1 + bush * Math.sin(Math.PI * Math.min(1, u * 1.15)));
    join(m, tailSkin(S.tailRoot, { len: sp.tailLen, up: sp.tailUp, curl: sp.tailCurl, droop: sp.tailDroop, sides: low ? 4 : bush > 0.5 ? 7 : 6, per: 1, r }, paint, seed));
  }
  const ears = [S.earAt(-1), S.earAt(1)];
  if (sp.earLen > 0) ears.forEach((e, i) => join(m, earSkin(e.p, e.dir, sp.earLen, sp.earW, sp.earTip, i ? BONE.earR : BONE.earL, low ? 3 : 4, paint, seed, i ? 1 : -1)));
  if (sp.eye > 0) { const e = [S.eyeAt(-1), S.eyeAt(1)]; join(m, eyes(e.map((x) => add(x.p, x.out, -sp.eye * 0.35)), sp.eye, sp.eyeHex, sp.eyeRing, low, e.map((x) => x.out))); }
  const X = sp.extra;
  if (X.shell) join(m, shellSkin(sp.len * 1.25, S.Wc * 1.5, sp.girth * 1.7, S.yc - sp.girth * 0.35, (S.zHip + S.zChest) / 2, X.shell, low));
  if (X.spines) join(m, spineCoat(sp.len * 1.08, S.Wc * 1.22, sp.girth * 1.22, S.yc - sp.girth * 0.12, (S.zHip + S.zChest) / 2 - sp.len * 0.04, sp.girth * 0.55, X.spines, low));
  if (X.horns) join(m, hornSkin(add(add(S.hb, S.dh, sp.headLen * 0.12), S.U, sp.headR * 0.75).map((c, k) => (k === 0 ? sp.headW * 0.36 : c)), X.horns.len, X.horns.r, 0.9, X.horns.hex, low));
  if (X.beard !== undefined) join(m, tuftSkin(add(add(S.hb, S.dh, sp.headLen * 0.62), S.U, -sp.headR * 0.55), [0, -0.9, -0.3], sp.headLen * 0.32, sp.headR * 0.22, X.beard, BONE.head, low));
  if (X.crest !== undefined) join(m, tuftSkin(add(add(S.hb, S.dh, sp.headLen * 0.05), S.U, sp.headR * 0.6), unit([0, 0.15, -1]), sp.headLen * 0.55, sp.headR * 0.3, X.crest, BONE.head, low));
  if (X.toes !== undefined) for (const p of plans) { const last = p.knots[p.knots.length - 1].p; join(m, toes([last[0], 0.012, last[2]], sp.hindFoot, sp.hindR * 0.55, X.toes, p.bone)); }
  if (X.claws) for (const s of [-1, 1]) join(m, clawSkin([s * S.Wc * 0.65, S.yc, S.zChest + sp.girth * 0.8], s, sp.len * 0.75, X.claws, low));
  if (X.stalks !== undefined) join(m, stalkSkin([S.Wc * 0.22, S.yc + sp.girth * 0.6, sp.len / 2 - sp.girth * 0.2], sp.girth * 1.2, sp.girth * 0.16, X.stalks, low));
  if (X.warts) for (let v = 0; v < m.pos.length / 3; v++) if (hash01(v, seed, 23) < X.warts && m.bone[v * 2] <= BONE.head) { m.pos[v * 3 + 1] += sp.girth * 0.03; m.hex[v] = mixHex(m.hex[v], 0x3a2e1e, 0.35); }
  const pivots = Array.from({ length: BONE_COUNT }, () => [0, 0, 0]);
  pivots[BONE.hind] = [0, S.yh, S.zHip];
  pivots[BONE.front] = [0, S.yh - S.Gh * 0.4, S.zHip + S.Gh * 0.3];
  pivots[BONE.head] = S.N0;
  pivots[BONE.tail1] = S.tailRoot;
  pivots[BONE.tail2] = [0, S.tailRoot[1] + Math.sin(sp.tailUp) * sp.tailLen * 0.45, S.tailRoot[2] - Math.cos(sp.tailUp) * sp.tailLen * 0.45];
  const axes = /** @type {('x' | 'y')[]} */ (['x', 'x', 'x', 'x']);
  for (const p of plans) { if (p.bone >= BONE.legFL && p.bone <= BONE.legHR) { pivots[p.bone] = p.knots[0].p.slice(); axes[p.bone - BONE.legFL] = p.axis; } }
  pivots[BONE.earL] = ears[0].p; pivots[BONE.earR] = ears[1].p;
  let top = 0;
  for (let i = 1; i < m.pos.length; i += 3) top = Math.max(top, m.pos[i]);
  return {
    hex: m.hex, pos: new Float32Array(m.pos), index: m.index, bone: new Uint8Array(m.bone), wt: new Float32Array(m.wt), pivots, axes, triangles: trianglesOf(m),
    size: { len: sp.len + sp.headLen + sp.neckLen * Math.cos(sp.neckUp), height: top, hipY: S.yh, chestY: S.yc, legLen: sp.legLen, hindLen: sp.hindLen, splay: sp.splay, frontZ: S.zChest + sp.girth * 0.15, hindZ: S.zHip, spread: S.Wc * 0.5 + (sp.form === 'lizard' || sp.form === 'turtle' || sp.form === 'crab' ? sp.splay : 0), headY: S.headTop },
  };
}
