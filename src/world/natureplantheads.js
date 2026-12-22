// NATURE KIT, PLANTS: THE WILDFLOWER HEADS for makeFlowers (natureplantflora.js). Each draws one plant into the mesher at the origin and is chosen by the `head` word:
//   'open'    a low open flower: 5 or 6 broad rounded petals round a raised eye (buttercup, poppy, saxifrage, primrose, wild rose); `petals`, `eye` by option
//   'daisy'   a daisy: a ring of narrow white rays round a raised golden eye (daisy, ox-eye, chamomile, aster with a coloured ray)
//   'sprig'   a small spike: a tuft of thin stems, each topped with a coloured spike of florets (lavender, heather, small lupin, speedwell)
//   'clover'  a round head of tiny florets over three-lobed leaves (red or white clover, chive, thrift)
//   'thistle' a purple tuft on a spiny green bulb, on a tall stem with spiny leaves (thistle, knapweed, cornflower in blue)
// The faces of the open flowers and daisies are TILTED toward the side (about 40 degrees above the horizon) and every plant carries two heads facing different ways, so a flower reads as a flower from the
// path and from the side, never as a white line seen edge-on. Petals take the instance colour (the palette); eyes, stems and leaves do not. Pure: the mesher and a seeded stream, no clock, no random number.
import { rgb, lerp3, byHeight, arc } from './natureplantgeo.js';

/** @typedef {import('./natureplantgeo.js').V3} V3 */
/** @typedef {ReturnType<typeof import('./natureplantgeo.js').createMesher>} Mesher */
/** @typedef {{ m: Mesher, hi: boolean, rnd: () => number, green: V3, stemC: V3, H: number, la: number, petals?: number, eye?: number }} HeadCtx */
const TAU = Math.PI * 2;
const WHITE = /** @type {V3} */ ([1, 1, 1]), SHADE = /** @type {V3} */ ([0.8, 0.77, 0.77]);

/** The scale-1 height of each head here (metres). */
export const HEAD_HEIGHT = Object.freeze({ open: 0.24, daisy: 0.3, sprig: 0.4, clover: 0.2, thistle: 0.62 });

/** A unit vector from yaw a and elevation e. @param {number} a @param {number} e @returns {V3} */
const facing = (a, e) => [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
/** Two unit vectors across `n` (the face's plane). @param {V3} n @returns {[V3, V3]} */
function across(n) {
  const k = Math.abs(n[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
  let u = /** @type {V3} */ ([n[1] * k[2] - n[2] * k[1], n[2] * k[0] - n[0] * k[2], n[0] * k[1] - n[1] * k[0]]);
  const l = Math.hypot(u[0], u[1], u[2]) || 1;
  u = [u[0] / l, u[1] / l, u[2] / l];
  return [u, [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]];
}

/** A few low leaves round the root (`segs` bends each; `teeth` makes the edge spiny). @param {HeadCtx} c @param {number} n @param {number} len @param {number} wid @param {number} [teeth] */
function basal(c, n, len, wid, teeth = 0) {
  const { m, rnd, green, H } = c, dark = lerp3(green, rgb(0x000000), 0.28);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd() * 0.7, dx = Math.cos(a), dz = Math.sin(a), l = len * (0.8 + rnd() * 0.4);
    m.ribbon(arc(l * 0.55, l * 0.85, dx, dz, teeth ? 6 : 3, dx * 0.01, dz * 0.01, 0.005), (t) => wid * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)) * (teeth && Math.round(t * 5) % 2 ? 0.45 : 1) + 0.003, [-dz, dx], dark, green, byHeight(H), 0.15);
  }
}

/** A stem from near the root to `top`, 3-sided. @param {HeadCtx} c @param {V3} top @param {number} r @param {number} [segs] */
function stem(c, top, r, segs = 2) {
  const h = top[1], d = Math.hypot(top[0], top[2]) || 1e-6, pts = arc(h, d, top[0] / d, top[2] / d, segs + 1);
  c.m.tube(pts, (t) => r * (1 - 0.35 * t), 3, c.stemC, c.stemC, byHeight(c.H));
}

/**
 * A flower face round `at`, facing `n`: `count` petals `len` long and `wid` half-wide (round-tipped when `round`), cupped by `cup`, and a raised eye of radius `eyeR` in `eye`.
 * @param {HeadCtx} c @param {V3} at @param {V3} n @param {{ count: number, len: number, wid: number, cup: number, round: boolean, eyeR: number, eye: V3, rot: number }} f
 */
function face(c, at, n, f) {
  const { m, H } = c, [u, v] = across(n), bend = byHeight(H);
  /** @param {number} a @param {number} r @param {number} w @param {number} lift @returns {V3} */
  const p = (a, r, w, lift) => { const ca = Math.cos(a), sa = Math.sin(a); return [at[0] + (u[0] * ca + v[0] * sa) * r + (-u[0] * sa + v[0] * ca) * w + n[0] * lift, at[1] + (u[1] * ca + v[1] * sa) * r + (-u[1] * sa + v[1] * ca) * w + n[1] * lift, at[2] + (u[2] * ca + v[2] * sa) * r + (-u[2] * sa + v[2] * ca) * w + n[2] * lift]; };
  m.tint = 1;
  for (let i = 0; i < f.count; i++) {
    const a = f.rot + (i / f.count) * TAU, L = f.len, lift = (/** @type {number} */ s) => f.cup * L * s * s;
    const b = p(a, f.eyeR * 0.7, 0, 0.002), l = p(a, L * 0.5, -f.wid, lift(0.5)), r = p(a, L * 0.5, f.wid, lift(0.5));
    m.tri(b, l, r, SHADE, lerp3(SHADE, WHITE, 0.6), lerp3(SHADE, WHITE, 0.6), bend);
    if (f.round) { // a blunt, rounded tip: two more triangles across the outer half
      const tl = p(a, L * 0.94, -f.wid * 0.6, lift(0.94)), tr = p(a, L * 0.94, f.wid * 0.6, lift(0.94));
      m.tri(l, tl, r, WHITE, WHITE, WHITE, bend); m.tri(r, tl, tr, WHITE, WHITE, WHITE, bend);
    } else m.tri(l, p(a, L, 0, lift(1)), r, WHITE, WHITE, WHITE, bend);
  }
  m.tint = 0;
  const apex = p(0, 0, 0, f.eyeR * 0.75), dark = lerp3(f.eye, rgb(0x000000), 0.35);
  for (let i = 0; i < 6; i++) m.tri(apex, p((i / 6) * TAU, f.eyeR, 0, 0.004), p(((i + 1) / 6) * TAU, f.eyeR, 0, 0.004), f.eye, dark, dark, bend);
}

/** Two heads per plant on their own stems, facing different ways: the taller one along the plant's lean, the other turned well round. @param {HeadCtx} c @param {(at: V3, n: V3, k: number) => void} draw @param {number} [elev] */
function twoHeads(c, draw, elev = 0.72) {
  for (let k = 0; k < 2; k++) {
    const a = c.la + k * 2.5 + (c.rnd() - 0.5) * 0.4, h = c.H * (k ? 0.72 : 0.97), lean = c.H * (0.1 + 0.1 * k), at = /** @type {V3} */ ([Math.cos(a) * lean, h, Math.sin(a) * lean]);
    stem(c, at, 0.0055);
    draw(at, facing(a, elev), k);
  }
}

/** The low open flower: 5 (or 6) broad round petals, a raised eye. @param {HeadCtx} c */
function openFlower(c) {
  basal(c, c.hi ? 3 : 2, c.H * 0.55, 0.045);
  const count = c.petals === 6 ? 6 : 5, eye = rgb(c.eye ?? 0xc9a018);
  twoHeads(c, (at, n, k) => face(c, at, n, { count, len: 0.065 * (k ? 0.85 : 1), wid: 0.03, cup: 0.35, round: true, eyeR: 0.015, eye, rot: c.rnd() }));
}

/** The daisy: narrow white rays round a raised golden eye. @param {HeadCtx} c */
function daisy(c) {
  basal(c, c.hi ? 4 : 3, c.H * 0.4, 0.03);
  const eye = rgb(c.eye ?? 0xf0b820), count = c.hi ? 14 : 10;
  twoHeads(c, (at, n, k) => face(c, at, n, { count, len: 0.075 * (k ? 0.85 : 1), wid: 0.011, cup: 0.12, round: false, eyeR: 0.02, eye, rot: c.rnd() }), 0.78);
}

/** The small spike: thin stems in a tuft, each with a coloured spike of florets in whorls. @param {HeadCtx} c */
function sprig(c) {
  const { m, rnd, H } = c, n = c.hi ? 7 : 4, bend = byHeight(H);
  basal(c, c.hi ? 3 : 2, H * 0.35, 0.012);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd() * 0.8, d = 0.02 + rnd() * 0.03, lean = 0.04 + rnd() * 0.08, h = H * (0.75 + rnd() * 0.3), dx = Math.cos(a), dz = Math.sin(a);
    const base = /** @type {V3} */ ([dx * d, 0, dz * d]), top = /** @type {V3} */ ([dx * (d + lean), h, dz * (d + lean)]), s0 = 0.55;
    const mid = /** @type {V3} */ ([base[0] + (top[0] - base[0]) * s0, h * s0, base[2] + (top[2] - base[2]) * s0]);
    m.tube([base, mid], () => 0.0035, 3, c.stemC, c.stemC, bend);
    m.tint = 1;
    /** @type {V3[]} */ const spike = [];
    for (let k = 0; k <= 4; k++) { const t = s0 + (1 - s0) * (k / 4); spike.push([base[0] + (top[0] - base[0]) * t, h * t, base[2] + (top[2] - base[2]) * t]); }
    m.tube(spike, (t) => (0.012 + (Math.round(t * 4) % 2 ? 0 : 0.004)) * (1 - 0.6 * t) + 0.002, 3, SHADE, WHITE, bend); // whorls: the spike swells and narrows
    m.tint = 0;
  }
}

/** The round clover head over three-lobed leaves. @param {HeadCtx} c */
function clover(c) {
  const { m, rnd, H, green } = c, bend = byHeight(H), leafs = c.hi ? 3 : 2;
  for (let i = 0; i < leafs; i++) { // the trefoil: three round leaflets on a short stalk
    const a = (i / leafs) * TAU + rnd(), r = 0.06 + rnd() * 0.04, y = 0.05 + rnd() * 0.04, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    m.tube([[Math.cos(a) * 0.01, 0, Math.sin(a) * 0.01], [cx, y, cz]], () => 0.0025, 3, c.stemC, c.stemC, bend);
    for (let k = 0; k < 3; k++) {
      const b = a + (k / 3) * TAU, lx = Math.cos(b), lz = Math.sin(b), s = 0.026, w = 0.016, tilt = 0.012, at = /** @type {V3} */ ([cx, y, cz]);
      const tip = /** @type {V3} */ ([cx + lx * s, y + tilt, cz + lz * s]), side = (/** @type {number} */ g) => /** @type {V3} */ ([cx + lx * s * 0.55 - lz * w * g, y + tilt * 0.7, cz + lz * s * 0.55 + lx * w * g]);
      m.tri(at, side(1), tip, lerp3(green, rgb(0x000000), 0.2), green, lerp3(green, WHITE, 0.15), bend);
      m.tri(at, tip, side(-1), lerp3(green, rgb(0x000000), 0.2), lerp3(green, WHITE, 0.15), green, bend);
    }
  }
  for (let k = 0; k < 2; k++) {
    const a = c.la + k * 2.6, h = H * (k ? 0.75 : 1) - 0.025, lean = H * 0.15, at = /** @type {V3} */ ([Math.cos(a) * lean, h, Math.sin(a) * lean]);
    stem(c, at, 0.004);
    m.tint = 1;
    m.blob([at[0], at[1] + 0.012, at[2]], [0.028, 0.03, 0.028], 70 + k, WHITE, SHADE, bend, { jitter: 0.35, lowest: 0.8 }); // a fuzzy ball of florets
    m.tint = 0;
  }
}

/** The thistle: a spiny green bulb with a coloured brush on top, on a tall stem with spiny leaves. @param {HeadCtx} c */
function thistle(c) {
  const { m, rnd, H, green } = c, bend = byHeight(H), heads = c.hi ? 2 : 1;
  basal(c, c.hi ? 3 : 2, H * 0.45, 0.06, 1);
  const bulbC = lerp3(green, rgb(0x000000), 0.12);
  for (let k = 0; k < heads; k++) {
    const a = c.la + k * 2.4 + rnd() * 0.3, h = H * (k ? 0.8 : 1) - 0.06, lean = H * (0.06 + 0.1 * k), at = /** @type {V3} */ ([Math.cos(a) * lean, h, Math.sin(a) * lean]);
    stem(c, at, 0.007, 3);
    const bulb = /** @type {V3[]} */ ([at, [at[0], at[1] + 0.025, at[2]], [at[0], at[1] + 0.05, at[2]]]);
    m.tube(bulb, (t) => 0.012 + 0.016 * Math.sin(Math.PI * (0.25 + t * 0.6)), 5, bulbC, green, bend);
    for (let i = 0; i < 5; i++) { // the bulb's spines, pointing out and down
      const b = (i / 5) * TAU + 0.3, sx = Math.cos(b), sz = Math.sin(b), y = at[1] + 0.02;
      m.tri([at[0] + sx * 0.022, y + 0.008, at[2] + sz * 0.022], [at[0] + sx * 0.022 - sz * 0.006, y - 0.004, at[2] + sz * 0.022 + sx * 0.006], [at[0] + sx * 0.042, y - 0.012, at[2] + sz * 0.042], bulbC, bulbC, green, bend);
    }
    m.tint = 1; // the brush: a fan of thin florets bursting up out of the bulb's top
    const top = /** @type {V3} */ ([at[0], at[1] + 0.05, at[2]]), n = c.hi ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const b = (i / n) * TAU, sx = Math.cos(b), sz = Math.sin(b), r = 0.026, up = 0.04;
      m.tri([top[0] + sx * 0.012 - sz * 0.006, top[1], top[2] + sz * 0.012 + sx * 0.006], [top[0] + sx * 0.012 + sz * 0.006, top[1], top[2] + sz * 0.012 - sx * 0.006], [top[0] + sx * r, top[1] + up, top[2] + sz * r], SHADE, SHADE, WHITE, bend);
    }
    m.tint = 0;
  }
}

/** The wildflower head builders, by `head` word. */
export const WILD_HEADS = Object.freeze({ open: openFlower, daisy, sprig, clover, thistle });
export const isWild = (/** @type {string} */ head) => Object.prototype.hasOwnProperty.call(WILD_HEADS, head);
/** Draws one wild plant of kind `head` into the context's mesher. @param {keyof typeof WILD_HEADS} head @param {HeadCtx} c */
export const drawWild = (head, c) => WILD_HEADS[head](c);
