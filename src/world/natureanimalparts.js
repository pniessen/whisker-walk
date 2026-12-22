// =============================================================================
// THE NATURE KIT, ANIMALS (parts): the lofts that grow out of the one body (natureanimalbody.js): legs, ears, a separate tail, eyes, and the few extras that
// make a kind itself (a turtle's shell, a hedgehog's spines, a goat's horns and beard, a heron's crest and toes, a crab's claws and eye stalks).
// Each part's first ring lies buried in the body on the body's bone and its second is shared half and half, so it grows out with no gap and no ball.
// Plain numbers, no THREE.
// =============================================================================
import { skin, join, loft, egg, sampleKnots, mixHex, smooth } from './natureanimalskin.js';
import { hash01 } from './hashmath.js';

/** The bones every animal has (natureanimalpose.js moves them). Legs: front left, front right, hind left, hind right. */
export const BONE = Object.freeze({ hind: 0, front: 1, head: 2, tail1: 3, tail2: 4, legFL: 5, legFR: 6, legHL: 7, legHR: 8, earL: 9, earR: 10 });
export const BONE_COUNT = 11;

/** @typedef {import('./natureanimalskin.js').Skin} Skin */
/** @typedef {import('./natureanimalskin.js').Knot} Knot */
/** @typedef {(region: string, u: number, around: number, side: number, seed: number) => number} Colour */
/** One leg as the body asks for it: its knots (first one buried), its bone and its parent's, how it swings ('x' fore and aft, 'y' a sprawled sweep). */
/** @typedef {{ knots: Knot[], bone: number, parent: number, axis: 'x' | 'y', region: string, sides: number }} LegPlan */

/** A leg, a tail, an ear: a loft whose first knot is on `parent` and the rest on `bone` (the second knot half and half), painted by region. */
export function limb(/** @type {Knot[]} */ knots, /** @type {number} */ parent, /** @type {number} */ bone, /** @type {number} */ sides, /** @type {number} */ per, /** @type {string} */ region, /** @type {Colour} */ colour, /** @type {number[]} */ ref, /** @type {number} */ seed) {
  const s1 = knots.length > 1 ? knots[1].s : 1;
  const rings = sampleKnots(knots, per, (s) => (s <= 0 ? [parent, parent, 0] : s >= s1 ? [parent, bone, 1] : [parent, bone, smooth(0, s1, s)]));
  return loft(rings, sides, (u, around, side) => colour(region, u, around, side, seed), { ref, capStart: false });
}

/** A two-bone tail (root bone, tip bone) from root point `at` along a curling path: `len`, `up` (rise of its first part, radians), `curl` (how far it turns over its length), radius profile `r(u)`. */
export function tailSkin(/** @type {number[]} */ at, /** @type {{ len: number, up: number, curl: number, r: (u: number) => number, sides: number, per: number, droop: number }} */ t, /** @type {Colour} */ colour, /** @type {number} */ seed) {
  const n = t.len < t.r(0.5) * 5 ? 3 : 6, knots = /** @type {Knot[]} */ ([]);
  let y = at[1], z = at[2], ang = t.up;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    knots.push({ p: [0, y, z], w: t.r(u), h: t.r(u), s: u });
    const step = t.len / n;
    ang += (t.curl / n) * (0.4 + 1.2 * u) - t.droop * u;
    y += Math.sin(ang) * step; z -= Math.cos(ang) * step;
  }
  knots[0].w *= 0.9;
  const rings = sampleKnots(knots, t.per, (s) => (s < 0.12 ? [BONE.hind, BONE.tail1, smooth(0, 0.12, s)] : s < 0.45 ? [BONE.tail1, BONE.tail1, 0] : s < 0.65 ? [BONE.tail1, BONE.tail2, smooth(0.45, 0.65, s)] : [BONE.tail2, BONE.tail2, 0]));
  return loft(rings, t.sides, (u, around, side) => colour('tail', u, around, side, seed), { ref: [1, 0, 0], capStart: false, poleOut: 0.6 });
}

/** An ear: a flat leaf from `root` along `dir`, `len` long and `wid` wide at its widest, thin front to back, pointed (`tip` 0) or round (`tip` 0.6). */
export function earSkin(/** @type {number[]} */ root, /** @type {number[]} */ dir, /** @type {number} */ len, /** @type {number} */ wid, /** @type {number} */ tip, /** @type {number} */ bone, /** @type {number} */ sides, /** @type {Colour} */ colour, /** @type {number} */ seed, /** @type {number} */ side) {
  const at = (/** @type {number} */ k) => [root[0] + dir[0] * len * k, root[1] + dir[1] * len * k, root[2] + dir[2] * len * k];
  const th = Math.max(0.12, Math.min(0.32, 0.03 / Math.max(0.03, len))) * wid;
  const knots = [
    { p: at(-0.15), w: wid * 0.55, h: th * 1.4, s: 0 },
    { p: at(0.1), w: wid * 0.8, h: th * 1.1, s: 0.25 },
    { p: at(0.45), w: wid, h: th, s: 0.5 },
    { p: at(0.8), w: wid * (0.45 + tip * 0.5), h: th * 0.8, s: 0.8 },
    { p: at(1), w: wid * (0.06 + tip * 0.3), h: th * 0.5, s: 1 },
  ];
  return limb(knots, BONE.head, bone, sides, 1, 'ear', (r, u, around, sd, sdd) => colour(r, u, around, sd * side, sdd), [1, 0, 0], seed);
}

/** Two eyes on the head: dark, a little proud of the skin, `r` their radius; `ring` a pale or gold iris round a frog's or a gecko's. */
export function eyes(/** @type {number[][]} */ at, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ ring, /** @type {boolean} */ low, /** @type {number[][]} */ out) {
  const m = skin();
  at.forEach((c, i) => {
    if (ring >= 0) join(m, egg(c, [r, r, r * 0.8], ring, BONE.head, low ? 4 : 6, out[i], 3));
    const d = ring >= 0 ? r * 0.45 : 0;
    join(m, egg([c[0] + out[i][0] * d, c[1] + out[i][1] * d, c[2] + out[i][2] * d], ring >= 0 ? [r * 0.62, r * 0.62, r * 0.6] : [r, r, r * 0.75], hex, BONE.head, low ? 4 : 5, out[i], 3));
  });
  return m;
}

/** A turtle's shell: a high dome with a flat underside, its plates drawn as darker seams between paler centres (and a rim), on the hind bone. */
export function shellSkin(/** @type {number} */ len, /** @type {number} */ wid, /** @type {number} */ high, /** @type {number} */ y0, /** @type {number} */ z0, /** @type {number[]} */ hues, /** @type {boolean} */ low) {
  const n = low ? 5 : 7, knots = /** @type {Knot[]} */ ([]);
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = (u - 0.5) * Math.PI, c = Math.cos(a);
    knots.push({ p: [0, y0, z0 + Math.sin(a) * len / 2], w: Math.max(0.002, wid * Math.pow(c, 0.55)), h: Math.max(0.002, high * Math.pow(c, 0.7)), lo: 0.18, s: u });
  }
  const [plate, seam, rim] = hues;
  const rings = sampleKnots(knots, 1, () => [BONE.hind, BONE.hind, 0]);
  return loft(rings, low ? 9 : 14, (u, around, _side, _x, _y, _z, ring, i) => {
    if (around > 0.42) return around > 0.52 ? mixHex(rim, 0x2a2418, 0.35) : rim;
    const cell = (ring % 2 === 0) !== (Math.floor((i + (ring % 4 < 2 ? 0 : 1)) / 2) % 2 === 0);
    const top = around < 0.12 ? (ring % 2 === 0 ? seam : plate) : cell ? plate : seam;
    return mixHex(top, 0xffffff, 0.06 * hash01(ring, i, 3));
  }, { ref: [1, 0, 0], poleOut: 0.1 });
}

/** A hedgehog's coat: a dark dome over the back bristling with quills, each a thin three-sided cone, dark at the root and pale at the tip, swept back. */
export function spineCoat(/** @type {number} */ len, /** @type {number} */ wid, /** @type {number} */ high, /** @type {number} */ y0, /** @type {number} */ z0, /** @type {number} */ spike, /** @type {number[]} */ hues, /** @type {boolean} */ low) {
  const n = low ? 4 : 6, knots = /** @type {Knot[]} */ ([]);
  const domeAt = (/** @type {number} */ u) => { const a = (u - 0.5) * Math.PI, c = Math.cos(a); return { z: z0 + Math.sin(a) * len / 2, w: Math.max(0.002, wid * Math.pow(c, 0.5)), h: Math.max(0.002, high * Math.pow(c, 0.6)) }; };
  for (let i = 0; i <= n; i++) { const u = i / n, d = domeAt(u); knots.push({ p: [0, y0, d.z], w: d.w, h: d.h, lo: 0.35, s: u }); }
  const bone = (/** @type {number} */ s) => (s > 0.8 ? [BONE.hind, BONE.front, smooth(0.8, 1, s)] : [BONE.hind, BONE.hind, 0]);
  const m = loft(sampleKnots(knots, 1, bone), low ? 7 : 8, (_u, around) => mixHex(hues[0], 0x000000, around > 0.5 ? 0.2 : 0), { ref: [1, 0, 0], poleOut: 0.1 });
  const count = low ? 22 : 44, r0 = spike * 0.16;
  for (let q = 0; q < count; q++) {
    const u = 0.06 + 0.9 * ((q * 0.6180339) % 1), ang = (hash01(q, 3, 31) * 2 - 1) * 1.45, d = domeAt(u);
    const sx = Math.sin(ang), cy = Math.cos(ang), base = [sx * d.w * 0.96, y0 + cy * d.h * 0.96, d.z];
    const out = [sx / d.w, cy / d.h, (u - 0.5) * 1.6 / len], ol = Math.hypot(out[0], out[1], out[2]), k = spike * (0.8 + 0.45 * hash01(q, 5, 31));
    const dir = [out[0] / ol, out[1] / ol * 0.85, out[2] / ol - 0.75], dl = Math.hypot(dir[0], dir[1], dir[2]);
    const tip = [base[0] + (dir[0] / dl) * k, base[1] + (dir[1] / dl) * k, base[2] + (dir[2] / dl) * k], at = m.pos.length / 3, [a, b, w] = bone(u);
    const side = Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [dir[2], 0, -dir[0]], sl = Math.hypot(side[0], side[2]) || 1, up = [dir[1] * side[2] / sl, dir[2] * side[0] / sl - dir[0] * side[2] / sl, -dir[1] * side[0] / sl];
    for (let i = 0; i < 3; i++) {
      const t = (i / 3) * Math.PI * 2, cs = Math.cos(t) * r0, sn = Math.sin(t) * r0;
      m.pos.push(base[0] + (side[0] / sl) * cs + up[0] * sn, base[1] + up[1] * sn, base[2] + (side[2] / sl) * cs + up[2] * sn); m.hex.push(hues[0]); m.bone.push(a, b); m.wt.push(w);
    }
    m.pos.push(tip[0], tip[1], tip[2]); m.hex.push(hues[1]); m.bone.push(a, b); m.wt.push(w);
    m.index.push(at, at + 1, at + 3, at + 1, at + 2, at + 3, at + 2, at, at + 3);
  }
  return m;
}

/** A goat's horns: two ridged lofts sweeping up and back from the crown, curving down at the ends. */
export function hornSkin(/** @type {number[]} */ root, /** @type {number} */ len, /** @type {number} */ r, /** @type {number} */ sweep, /** @type {number} */ hex, /** @type {boolean} */ low) {
  const m = skin();
  for (const s of [-1, 1]) {
    const knots = /** @type {Knot[]} */ ([]);
    for (let i = 0; i <= 3; i++) {
      const u = i / 3, a = 1.25 - sweep * u * 1.4;
      knots.push({ p: [s * (root[0] + len * 0.18 * u), root[1] + Math.sin(a) * len * u * 0.62 + (i === 0 ? -r : 0), root[2] - len * u * 0.62 * (0.3 + u * 0.75)], w: r * (1 - 0.82 * u), h: r * (1 - 0.82 * u), s: u });
    }
    join(m, limb(knots, BONE.head, BONE.head, low ? 4 : 5, 1, 'horn', (_r, u) => mixHex(hex, 0x3a3226, u * 0.5) , [1, 0, 0], 0));
  }
  return m;
}

/** A thin tuft hanging from `root` (a goat's beard) or swept back from it (a heron's crest), `dir` its way. */
export function tuftSkin(/** @type {number[]} */ root, /** @type {number[]} */ dir, /** @type {number} */ len, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ bone, /** @type {boolean} */ low) {
  const knots = [0, 0.35, 0.7, 1].map((u) => ({ p: [root[0] + dir[0] * len * u, root[1] + dir[1] * len * u - len * 0.12 * u * u, root[2] + dir[2] * len * u], w: r * (1 - 0.85 * u) + 0.0005, h: r * (1 - 0.85 * u) * 0.7 + 0.0005, s: u }));
  return limb(knots, bone, bone, low ? 3 : 4, 1, 'tuft', () => hex, [1, 0, 0], 0);
}

/** A bird's foot: three toes forward and one back, thin lofts from the ankle at `at`. */
export function toes(/** @type {number[]} */ at, /** @type {number} */ len, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ bone) {
  const m = skin();
  for (const a of [-0.55, 0, 0.55, Math.PI]) {
    const l = a === Math.PI ? len * 0.55 : len, d = [Math.sin(a), 0, Math.cos(a)];
    const knots = [0, 0.5, 1].map((u) => ({ p: [at[0] + d[0] * l * u, at[1] * (1 - u) + 0.004, at[2] + d[2] * l * u], w: r * (1 - 0.6 * u), h: r * (1 - 0.6 * u) * 0.7, s: u }));
    join(m, limb(knots, bone, bone, 4, 1, 'toe', () => hex, [0, 1, 0], 0));
  }
  return m;
}

/** A crab's claw: an arm out from the shell's front corner and a big hand with a pincer, on `bone`. */
export function clawSkin(/** @type {number[]} */ root, /** @type {number} */ s, /** @type {number} */ size, /** @type {number[]} */ hues, /** @type {boolean} */ low) {
  const [shell, tip] = hues, sides = low ? 5 : 6, m = skin();
  const arm = [
    { p: root, w: size * 0.16, h: size * 0.12, s: 0 },
    { p: [root[0] + s * size * 0.35, root[1] + size * 0.12, root[2] + size * 0.2], w: size * 0.14, h: size * 0.11, s: 0.3 },
    { p: [root[0] + s * size * 0.5, root[1] + size * 0.2, root[2] + size * 0.5], w: size * 0.2, h: size * 0.16, s: 0.55 },
    { p: [root[0] + s * size * 0.48, root[1] + size * 0.24, root[2] + size * 0.8], w: size * 0.27, h: size * 0.2, s: 0.75 },
    { p: [root[0] + s * size * 0.42, root[1] + size * 0.22, root[2] + size * 1.08], w: size * 0.1, h: size * 0.08, s: 0.92 },
    { p: [root[0] + s * size * 0.4, root[1] + size * 0.2, root[2] + size * 1.2], w: size * 0.02, h: size * 0.02, s: 1 },
  ];
  join(m, limb(arm, BONE.front, BONE.head, sides, 1, 'claw', (_r, u) => mixHex(shell, tip, smooth(0.8, 1, u)), [0, 1, 0], 0));
  const finger = [0, 0.5, 1].map((u) => ({ p: [root[0] + s * size * (0.56 - 0.1 * u), root[1] + size * (0.16 - 0.02 * u), root[2] + size * (0.82 + 0.34 * u)], w: size * 0.08 * (1 - 0.7 * u), h: size * 0.06 * (1 - 0.7 * u), s: u }));
  join(m, limb(finger, BONE.head, BONE.head, 4, 1, 'claw', (_r, u) => mixHex(shell, tip, u), [0, 1, 0], 0));
  return m;
}

/** A crab's two eyes on stalks at the shell's front edge. */
export function stalkSkin(/** @type {number[]} */ root, /** @type {number} */ len, /** @type {number} */ r, /** @type {number} */ hex, /** @type {boolean} */ low) {
  const m = skin();
  for (const s of [-1, 1]) {
    const knots = [0, 0.6, 1].map((u) => ({ p: [s * (root[0] + len * 0.15 * u), root[1] + len * u, root[2] + len * 0.2 * u], w: r, h: r, s: u }));
    join(m, limb(knots, BONE.front, BONE.front, 4, 1, 'stalk', () => hex, [1, 0, 0], 0));
    join(m, egg([s * (root[0] + len * 0.17), root[1] + len * 1.05, root[2] + len * 0.22], [r * 1.8, r * 1.8, r * 1.8], 0x15120e, BONE.front, low ? 4 : 5, [0, 1, 0]));
  }
  return m;
}

/** Legs from their plans. */
export function legSkins(/** @type {LegPlan[]} */ legs, /** @type {Colour} */ colour, /** @type {boolean} */ low, /** @type {number} */ seed) {
  const m = skin();
  legs.forEach((l, i) => {
    const ref = l.axis === 'y' ? [0, 0, 1] : [1, 0, 0];
    const knots = low && l.knots.length > 5 ? l.knots.filter((_, k) => k !== l.knots.length - 3) : l.knots; // LOW: one knot fewer (the wrist or hock)
    join(m, limb(knots, l.parent, l.bone, low ? Math.max(3, l.sides - 2) : l.sides, 1, l.region, colour, ref, seed + i));
  });
  return m;
}
