// =============================================================================
// THE NATURE KIT, BIRDS (shape): ONE well-shaped bird body, shaped by a few words (size, beak, tail, legs, neck, up to four colour zones), so a small songbird,
// a crow, a duck, a wader and a soaring bird read as different birds at a glance. Plain data and no THREE (like gullshape.js, whose helpers and wing blend it
// reuses): naturebirds.js draws it, naturebirdmove.js moves it.
//
// A bird faces +z with its feet at y 0. Pieces (each indexed, smooth, closed, wound outward): body (trunk and tail), head (neck, head, beak, eyes: it turns on the
// neck's base), wingR and wingL (two shapes with the same vertices, open and FOLDED along the body: gullBlend() moves between them), legR and legL (a leg and
// its foot, webbed or not), and for a swimmer the wake (a flat pale V that lies on the water).
// Colour zones: [back, belly, head, accent]; the accent is the wing tips and the tail's end (a magpie's black, a drake's blue patch).
// =============================================================================
import { normals, outward, join, empty } from './gullshape.js';

/** @typedef {import('./gullshape.js').GullPiece} Piece */
/** @typedef {{ y: number, z: number, rx: number, rn: number }} Knot */
/** @typedef {{ len: number, depth: number, curve: number, wide: number }} BeakSpec */
/** @typedef {{ len: number, fork: number, width: number }} TailSpec */
/** @typedef {'hop' | 'walk' | 'swim' | 'soar'} MoveKind */
/** @typedef {{ len: number, girth: number, legLen: number, neck: number, neckFwd: number, head: number, lean: number, rx: number, ry: number, span: number, chord: number, tip: number, beak: BeakSpec, tail: TailSpec, colours: number[], mark?: number, beakColour: number, legColour: number, webbed: boolean, move: MoveKind, rate: number, speed: number, roam: number, peck: number, lift?: number }} Spec */
/** @typedef {{ size?: number, len?: number, girth?: number, belly?: number, legLen?: number, neck?: number, head?: number, span?: number, tip?: number, beak?: Partial<BeakSpec>, tail?: Partial<TailSpec>, colours?: number[], mark?: number, beakColour?: number, legColour?: number, webbed?: boolean, move?: MoveKind }} Look */
/** @typedef {{ pieces: Piece[], wake: Piece | null, joints: { head: number[], wingR: number[], wingL: number[], legR: number[], legL: number[] }, triangles: number, height: number }} Template */

/** The five kits of bird. Metres. `len` is the trunk (without tail, neck and beak), `girth` its radius. */
export const SPECIES = /** @type {Record<string, Spec>} */ (Object.freeze({
  songbird: { len: 0.115, girth: 0.036, legLen: 0.05, neck: 0.012, neckFwd: 0, head: 0.026, lean: 0.34, rx: 0.9, ry: 0.95, span: 0.115, chord: 0.05, tip: 0.45, beak: { len: 0.016, depth: 0.0065, curve: 0, wide: 0.9 }, tail: { len: 0.085, fork: 0, width: 0.03 }, colours: [0x8a6a48, 0xe9e1d2, 0x8a6a48, 0x4b3a2a], beakColour: 0x4a3a2c, legColour: 0x7a6250, webbed: false, move: 'hop', rate: 52, speed: 0.4, roam: 1.6, peck: 1.0 },
  crow: { len: 0.27, girth: 0.065, legLen: 0.07, neck: 0.035, neckFwd: 0, head: 0.044, lean: 0.14, rx: 0.88, ry: 0.95, span: 0.34, chord: 0.14, tip: 0.8, beak: { len: 0.066, depth: 0.019, curve: 0.2, wide: 0.85 }, tail: { len: 0.17, fork: 0, width: 0.065 }, colours: [0x1d1f26, 0x2c2e36, 0x1d1f26, 0x14151a], beakColour: 0x16171b, legColour: 0x1e1e22, webbed: false, move: 'walk', rate: 24, speed: 0.55, roam: 2.4, peck: 1.1 },
  duck: { len: 0.36, girth: 0.085, legLen: 0.035, neck: 0.075, neckFwd: 0.02, head: 0.04, lean: 0.06, rx: 1.0, ry: 0.78, span: 0.4, chord: 0.15, tip: 0.55, beak: { len: 0.052, depth: 0.014, curve: -0.05, wide: 1.5 }, tail: { len: 0.075, fork: 0, width: 0.04 }, colours: [0x8f7550, 0xcdbf9f, 0x1f7a52, 0x2c5ab0], beakColour: 0xe3bf2a, legColour: 0xee9532, webbed: true, move: 'swim', rate: 32, speed: 0.45, roam: 4, peck: 1.0 },
  wader: { len: 0.4, girth: 0.062, legLen: 0.52, neck: 0.4, neckFwd: 0.1, head: 0.034, lean: 0.38, rx: 0.8, ry: 1.0, span: 0.62, chord: 0.2, tip: 0.65, beak: { len: 0.15, depth: 0.0155, curve: 0.02, wide: 0.9 }, tail: { len: 0.09, fork: 0, width: 0.045 }, colours: [0x8c9aa9, 0xe3e7ea, 0xf0f1f0, 0x22272d], beakColour: 0xdcae3a, legColour: 0x8a7a4a, webbed: false, move: 'walk', rate: 14, speed: 0.35, roam: 2.2, peck: 1.2 },
  soarer: { len: 0.44, girth: 0.09, legLen: 0.15, neck: 0.05, neckFwd: 0, head: 0.05, lean: 0.45, rx: 0.9, ry: 0.95, span: 0.78, chord: 0.34, tip: 0.85, beak: { len: 0.055, depth: 0.026, curve: 0.55, wide: 0.8 }, tail: { len: 0.27, fork: 0, width: 0.12 }, colours: [0x5a4631, 0x9a8466, 0x8a7458, 0x2a2926], beakColour: 0xe0b840, legColour: 0xe0b840, webbed: false, move: 'soar', rate: 11, speed: 5, roam: 24, peck: 1.0 },
}));
/** The birds the kit names. */
export const KINDS = Object.freeze(Object.keys(SPECIES));
/** Ready looks (a `kind` and its `look`). A round ground bird is a deep `belly`, a small `head` and a short `tail`: the guineafowl, slate grey with a blue face. */
export const RECIPES = Object.freeze({
  guineafowl: Object.freeze({ kind: 'crow', look: Object.freeze({ size: 1.15, belly: 1.55, girth: 0.085, head: 0.024, neck: 0.03, legLen: 0.075, beak: Object.freeze({ len: 0.028, depth: 0.014, curve: 0.3, wide: 1 }), tail: Object.freeze({ len: 0.06, width: 0.05 }), colours: Object.freeze([0x3b414e, 0x4a5060, 0x86a9c9, 0x262a33]), beakColour: 0xcfb07a, legColour: 0x55565a }) }),
});

const ss = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Mix two 0xrrggbb colours. */
export function lerpHex(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) {
  const ch = (/** @type {number} */ s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/**
 * A kind's spec with the look's words laid over it (size scales every length). Same words, same bird.
 * @param {string} kind @param {Look} [look]
 * @returns {Spec}
 */
export function birdSpec(kind, look = {}) {
  const b = SPECIES[kind] ?? SPECIES.songbird, z = look.size ?? 1;
  /** @type {Spec} */
  const sp = { ...b, ...look, beak: { ...b.beak, ...look.beak }, tail: { ...b.tail, ...look.tail }, colours: look.colours ? [...look.colours, ...b.colours].slice(0, 4) : b.colours };
  for (const k of /** @type {const} */ (['len', 'girth', 'legLen', 'neck', 'neckFwd', 'head', 'span', 'chord', 'roam'])) sp[k] = sp[k] * z;
  if (look.belly) { sp.ry = b.ry * look.belly; sp.lift = sp.girth * (sp.ry - b.ry) * 0.8; } // a deeper, rounder body, lifted so the legs keep their length
  if (look.span !== undefined && look.size === undefined) sp.chord = b.chord * (look.span / b.span);
  sp.beak.len *= z; sp.beak.depth *= z; sp.tail.len *= z; sp.tail.width *= z;
  return sp;
}

/**
 * A smooth closed tube through knots in the bird's y/z plane (a ring is an ellipse: rx across x, rn across the way the path bends), capped at both ends.
 * colour: one hex, or a function of the vertex and its knot's index.
 * @param {Knot[]} path @param {number} sides @param {number | ((x: number, y: number, z: number, k: number) => number)} colour @param {number} [x0]
 */
export function tube(path, sides, colour, x0 = 0) {
  const m = empty();
  const put = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ k) => { m.pos.push(x + x0, y, z); m.hex.push(typeof colour === 'number' ? colour : colour(x, y, z, k)); };
  for (let k = 0; k < path.length; k++) {
    const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)], r = path[k];
    let ty = b.y - a.y, tz = b.z - a.z; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l;
    for (let i = 0; i < sides; i++) {
      const an = (i / sides) * Math.PI * 2, c = Math.cos(an) * r.rn;
      put(Math.sin(an) * r.rx, r.y + c * tz, r.z - c * ty, k);
    }
  }
  for (let k = 0; k + 1 < path.length; k++) {
    for (let i = 0; i < sides; i++) {
      const a = k * sides + i, b = k * sides + ((i + 1) % sides), c = a + sides, d = b + sides;
      m.index.push(a, b, c, b, d, c);
    }
  }
  for (const k of [0, path.length - 1]) {
    const at = m.pos.length / 3;
    put(0, path[k].y, path[k].z, k);
    for (let i = 0; i < sides; i++) {
      const a = k * sides + i, b = k * sides + ((i + 1) % sides);
      if (k === 0) m.index.push(at, b, a); else m.index.push(at, a, b);
    }
  }
  return outward(m);
}
/** A small ball or egg at `at`, radii `r`, along z. */
const blob = (/** @type {number[]} */ at, /** @type {number[]} */ r, /** @type {number} */ colour, sides = 6, steps = 4) => {
  const path = [];
  for (let i = 1; i < steps; i++) { const a = (i / steps) * Math.PI; path.push({ y: at[1], z: at[2] - Math.cos(a) * r[2], rx: Math.sin(a) * r[0], rn: Math.sin(a) * r[1] }); }
  return tube(path, sides, colour, at[0]);
};

const FR = [0, 0.08, 0.22, 0.38, 0.55, 0.7, 0.84, 0.94, 1], MR = [0.24, 0.5, 0.76, 0.93, 1, 0.94, 0.76, 0.46, 0.14];

/** The trunk's knots, tail end to breast. */
function trunkPath(/** @type {Spec} */ sp) {
  const cy = sp.legLen + sp.girth * 0.8 + (sp.lift ?? 0);
  return FR.map((f, k) => ({ y: cy + sp.len * sp.lean * (f - 0.5), z: -sp.len / 2 + f * sp.len, rx: MR[k] * sp.girth * sp.rx, rn: MR[k] * sp.girth * sp.ry }));
}
/** The trunk's ellipse at z (for a folded wing to lie on); never thinner than a third of the girth, so the wing rides over the tail root. */
function trunkAt(/** @type {Knot[]} */ path, /** @type {number} */ z, /** @type {number} */ girth) {
  let i = 1;
  while (i < path.length - 1 && path[i].z < z) i++;
  const a = path[i - 1], b = path[i], k = Math.min(1, Math.max(0, (z - a.z) / (b.z - a.z)));
  return { y: a.y + (b.y - a.y) * k, rx: Math.max(girth * 0.3, a.rx + (b.rx - a.rx) * k), ry: Math.max(girth * 0.3, a.rn + (b.rn - a.rn) * k) };
}

/** The height of the tail's upper sheet at z (the rump in front of it). */
function tailTop(/** @type {Spec} */ sp, /** @type {Knot[]} */ path, /** @type {number} */ z) {
  const root = path[0], f = Math.min(1, Math.max(0, (root.z + 0.07 * sp.len - z) / sp.tail.len));
  return root.y - f * sp.tail.len * 0.16 + 0.004 * sp.girth / 0.05;
}

/** The tail: two thin sheets, a fan that widens then rounds off, notched when `fork` is set; the end takes the accent colour. */
function tailMesh(/** @type {Spec} */ sp, /** @type {Knot[]} */ path, /** @type {number} */ cols) {
  const m = empty(), T = sp.tail, root = path[0], st = 4;
  for (const under of [false, true]) {
    const base = m.pos.length / 3;
    for (let s = 0; s <= st; s++) {
      const f = s / st, hw = T.width * (0.3 + 0.7 * Math.sin(Math.min(1, f * 1.4) * Math.PI / 2));
      for (let c = 0; c < cols; c++) {
        const cc = (c / (cols - 1)) * 2 - 1;
        m.pos.push(cc * hw, root.y - f * T.len * 0.16 + (under ? -0.004 : 0.004) * sp.girth / 0.05, root.z + 0.07 * sp.len - f * T.len + T.fork * T.len * (1 - Math.abs(cc)) * f * f * f);
        const tone = sp.mark === undefined ? lerpHex(sp.colours[0], sp.colours[3], ss(0.35, 1, f)) : lerpHex(sp.mark, sp.colours[3], ss(0.5, 0.8, f)); // `mark`: a pale tail base
        m.hex.push(under ? lerpHex(tone, 0x000000, 0.12) : tone);
      }
    }
    for (let s = 0; s < st; s++) {
      for (let c = 0; c + 1 < cols; c++) {
        const a = base + s * cols + c, b = a + cols, d = a + 1, e = b + 1;
        if (under) m.index.push(a, d, b, d, e, b); else m.index.push(a, b, d, d, b, e);
      }
    }
  }
  return m;
}

/** Neck, head, beak and eyes: one piece that turns on the neck's base. -> { mesh, base: [x, y, z] } */
function headMesh(/** @type {Spec} */ sp, /** @type {Knot[]} */ path, /** @type {boolean} */ low) {
  const [back, belly, headC] = sp.colours, g = sp.girth, last = path[path.length - 1];
  const bz = sp.len / 2 - g * 0.35, by = trunkAt(path, bz, g).y + g * sp.ry * 0.5;
  const hy = by + sp.neck * 0.92 + sp.head * 0.25, hz = bz + sp.neckFwd + sp.head * 0.45 + sp.neck * 0.2;
  const sides = low ? 6 : 8, hd = sp.head;
  const neckKnots = [];
  const nn = sp.neck > 0.2 ? 8 : 3;
  for (let k = 0; k <= nn; k++) {
    const t = k / nn, r = g * 0.6 + (hd * (sp.neck > 0.2 ? 0.7 : 0.88) - g * 0.6) * t;
    neckKnots.push({ y: by + (hy - by) * t, z: bz + (hz - bz) * t - (sp.neck > 0.2 ? sp.neck * 0.22 * Math.sin(Math.PI * t) : 0), rx: r * 0.9, rn: r });
  }
  const neckCol = (/** @type {number} */ k) => (sp.mark !== undefined && sp.neck <= 0.2 && k > 0 && k < nn ? sp.mark : lerpHex(sp.neck > 0.2 ? belly : back, headC, ss(0.1, 0.9, k / nn))); // `mark`: a pale nape
  const m = tube(neckKnots, sides, (_x, _y, _z, k) => neckCol(k));
  const hk = [[-0.95, 0.42], [-0.55, 0.9], [0, 1], [0.5, 0.82], [0.95, 0.44]].map(([dz, r]) => ({ y: hy + (dz > 0.6 ? -hd * 0.06 : 0), z: hz + dz * hd, rx: hd * r, rn: hd * r * 0.95 }));
  join(m, tube(hk, sides, headC));
  const B = sp.beak, bz0 = hz + hd * 0.78, by0 = hy - hd * 0.1;
  const bk = [0, 1, 2, 3].map((k) => { const t = k / 3, r = B.depth * (1 - 0.8 * t ** 1.3) + 0.0008; return { y: by0 - B.curve * B.len * t * t * 0.55, z: bz0 + B.len * t, rx: r * B.wide, rn: r }; });
  join(m, tube(bk, low ? 5 : 6, sp.beakColour));
  if (!low) for (const s of [-1, 1]) join(m, blob([s * hd * 0.8, hy + hd * 0.14, hz + hd * 0.32], [hd * 0.13, hd * 0.15, hd * 0.15], 0x14120e, 6, 4));
  void last; void back;
  return { mesh: m, base: [0, by, bz] };
}

// a bird's foot: a flat star of toes (webbed: the web fills the valleys), with an instep and a sole
function footMesh(/** @type {number} */ x, /** @type {number} */ z0, /** @type {number} */ toe, /** @type {boolean} */ webbed, /** @type {number} */ colour, /** @type {number} */ rise) {
  const rv = toe * (webbed ? 0.62 : 0.2), pts = [[-0.55, toe], [-0.275, rv], [0, toe * 1.05], [0.275, rv], [0.55, toe], [1.85, rv], [Math.PI, toe * 0.5], [-1.85, rv]];
  const m = empty(), n = pts.length;
  for (const [a, r] of pts) { m.pos.push(x + Math.sin(a) * r, 0.001, z0 + Math.cos(a) * r); m.hex.push(colour); }
  m.pos.push(x, rise, z0); m.hex.push(colour);
  m.pos.push(x, 0, z0 + toe * 0.1); m.hex.push(colour);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.index.push(n, i, j, n + 1, j, i); }
  return outward(m);
}
function legMesh(/** @type {Spec} */ sp, /** @type {number} */ cy, /** @type {number} */ s, /** @type {boolean} */ low) {
  const g = sp.girth, hx = g * sp.rx * 0.45, hipY = cy - g * sp.ry * 0.55, rt = Math.min(0.012, Math.max(0.0035, g * 0.1)), toe = Math.max(0.022, g * 0.95), hz = sp.len * 0.02;
  const path = [{ y: hipY + g * 0.2, z: hz, rx: rt * 2.2, rn: rt * 2.2 }, { y: hipY * 0.62, z: hz - hipY * 0.05, rx: rt * 1.1, rn: rt * 1.1 }, { y: hipY * 0.2, z: hz + hipY * 0.02, rx: rt, rn: rt }, { y: 0.004, z: hz + toe * 0.12, rx: rt, rn: rt }];
  const m = tube(path, low ? 4 : 5, (_x, _y, _z, k) => (k === 0 ? sp.colours[1] : sp.legColour), s * hx);
  return join(m, footMesh(s * hx, hz + toe * 0.15, toe, sp.webbed, sp.legColour, rt * 1.3));
}

// THE WINGS: six stations from shoulder to tip, [u, chord factor, folded angle from the back's top: leading edge, trailing edge]
const WU = [0, 0.18, 0.42, 0.66, 0.85, 1], WCH = [0.8, 1, 1, 0.86, 0.58, 0.14], WAL = [1.5, 1.75, 1.8, 1.6, 1.1, 0.4], WAT = [0.55, 0.3, 0.2, 0.15, 0.12, 0.1];
function wingMeshes(/** @type {Spec} */ sp, /** @type {Knot[]} */ path, /** @type {number} */ s, /** @type {boolean} */ low) {
  const g = sp.girth, cy = path[4].y, sx = g * sp.rx * 0.8, sy = cy + g * sp.ry * 0.55, sz = sp.len * 0.1, c = sp.chord, J = low ? 3 : 4;
  const chm = (/** @type {number} */ i) => (i === 5 ? 0.02 + 0.1 * (1 - sp.tip) : i === 4 ? 0.5 + 0.18 * (1 - sp.tip) : WCH[i]);
  const foldLen = Math.min(sp.span * 0.9, sp.len * 0.95 + sp.tail.len * 0.3), [back, belly, , accent] = sp.colours;
  const open = empty(), shut = empty();
  for (const under of [false, true]) {
    const base = open.pos.length / 3;
    for (let i = 0; i < 6; i++) {
      const u = WU[i], lead = sz + 0.35 * c - u ** 1.6 * sp.span * 0.3 * sp.tip, trail = lead - c * chm(i);
      const tone = sp.mark !== undefined && i <= 1 ? sp.mark : i <= 3 ? back : lerpHex(back, accent, i === 4 ? 0.5 : 1), pale = i <= 3 ? belly : accent;
      for (let j = 0; j < J; j++) {
        const v = j / (J - 1), arch = Math.sin(Math.PI * v), th = under ? 0 : 0.05 * c * arch * (1 - 0.8 * u);
        open.pos.push(s * (sx + u * sp.span), sy + sp.span * (0.07 * Math.sin(Math.PI * u * 0.85) - 0.03 * u * u) + th, lead + (trail - lead) * v);
        const w = sz + 0.05 * sp.len - u * foldLen - 0.02 * c * (v - 0.5) * (i < 5 ? 1 : 0), b = trunkAt(path, w, g), ang = WAL[i] + (WAT[i] - WAL[i]) * v;
        const out = g * (under ? 0.05 : 0.1 + 0.08 * arch), tail = Math.min(1, Math.max(0, (-sp.len * 0.3 - w) / (sp.len * 0.5)));
        // past the rump the folded wing lies down on the tail, the two tips together over its middle (not raised apart like scissors)
        const on = ss(0, 1, (path[0].z + sp.len * 0.08 - w) / (sp.len * 0.25)), ty = tailTop(sp, path, w) + g * (under ? 0.1 : 0.14 + 0.05 * arch);
        const sx0 = Math.sin(ang) * (b.rx + out) * (1 - 0.35 * tail), sy0 = b.y + Math.cos(ang) * (b.ry + out) + g * 0.12 * tail;
        shut.pos.push(s * Math.max(0.003, sx0 * (1 - 0.8 * on)), sy0 + (Math.min(sy0, ty) - sy0) * on, w);
        const hex = under ? pale : (j === J - 1 && i > 0 && i < 5 ? lerpHex(tone, belly, 0.4) : tone);
        open.hex.push(hex); shut.hex.push(hex);
      }
    }
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j + 1 < J; j++) {
        const a = base + i * J + j, b = a + J, d = a + 1, e = b + 1, quad = [a, b, d, b, e, d];
        if ((s < 0) !== under) { const k = quad[1]; quad[1] = quad[2]; quad[2] = k; const q = quad[4]; quad[4] = quad[5]; quad[5] = q; }
        open.index.push(...quad);
      }
    }
  }
  shut.index = open.index;
  return { open, shut, joint: [s * sx, sy, sz] };
}

/** The swimmer's wake, a flat pale V behind it and a short trail between (unit size: the bird's length scales it; naturebirds.js lays it on the water). */
function wakeMesh() {
  const m = empty();
  const strip = (/** @type {number} */ sg, /** @type {number[][]} */ pts) => {
    const b = m.pos.length / 3;
    pts.forEach(([x, z, w], k, a) => {
      const nx = a[Math.min(a.length - 1, k + 1)][0] - a[Math.max(0, k - 1)][0], nz = a[Math.min(a.length - 1, k + 1)][1] - a[Math.max(0, k - 1)][1], l = Math.hypot(nx, nz) || 1;
      for (const o of [-1, 1]) { m.pos.push(sg * x + o * w * (nz / l) * (sg || 1), 0, z - o * w * (nx / l) * (sg || 1)); m.hex.push(0xe2f0f2); }
    });
    for (let k = 0; k + 1 < pts.length; k++) m.index.push(b + k * 2, b + k * 2 + 1, b + k * 2 + 2, b + k * 2 + 1, b + k * 2 + 3, b + k * 2 + 2);
  };
  for (const sg of [-1, 1]) strip(sg, [[0.07, 0.5, 0.035], [0.4, -0.25, 0.06], [0.8, -1.2, 0.03], [1.05, -1.9, 0.005]]); // the V opens at the breast
  strip(0, [[0, -0.5, 0.12], [0, -1.0, 0.08], [0, -1.6, 0.01]]);
  for (let t = 0; t < m.index.length; t += 3) { // every triangle faces up
    const [a, b, c] = [m.index[t] * 3, m.index[t + 1] * 3, m.index[t + 2] * 3];
    if ((m.pos[b + 2] - m.pos[a + 2]) * (m.pos[c] - m.pos[a]) - (m.pos[b] - m.pos[a]) * (m.pos[c + 2] - m.pos[a + 2]) < 0) { const q = m.index[t + 1]; m.index[t + 1] = m.index[t + 2]; m.index[t + 2] = q; }
  }
  const nor = new Float32Array(m.pos.length);
  for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
  return /** @type {Piece} */ ({ name: 'body', pos: new Float32Array(m.pos), nor, hex: m.hex, index: m.index });
}

/** A swimmer's water line above its feet: a third of the way up the belly (the legs and feet hang under the water). */
export function floatLine(/** @type {Spec} */ sp) {
  const mid = trunkPath(sp)[4];
  return mid.y - mid.rn + (2 * mid.rn) / 3;
}

const piece = (/** @type {Piece['name']} */ name, /** @type {import('./gullshape.js').Mesh0} */ m) => /** @type {Piece} */ ({ name, pos: new Float32Array(m.pos), nor: normals(m.pos, m.index), hex: m.hex, index: m.index });

/**
 * A bird's pieces, in the order body, head, wingR, wingL, legR, legL (and the wake last, for a swimmer). `low`: fewer sides and rings.
 * @param {Spec} sp @param {{ low?: boolean }} [opts]
 * @returns {Template}
 */
export function birdPieces(sp, { low = false } = {}) {
  const path = trunkPath(sp), cy = path[4].y, sides = low ? 8 : 12, [back, belly] = sp.colours;
  const rings = low ? path.filter((_, k) => k % 2 === 0 || k === 7) : path;
  const body = tube(rings, sides, (_x, y, _z, k) => lerpHex(back, belly, ss(-0.15, 0.6, (rings[k].y - y) / (rings[k].rn || 1e-6))));
  join(body, tailMesh(sp, path, low ? 3 : 5));
  const head = headMesh(sp, path, low);
  const wing = (/** @type {Piece['name']} */ name, /** @type {number} */ s) => {
    const { open, shut, joint } = wingMeshes(sp, path, s, low);
    return { p: { ...piece(name, open), shut: { pos: new Float32Array(shut.pos), nor: normals(shut.pos, shut.index) } }, joint };
  };
  const wr = wing('wingR', 1), wl = wing('wingL', -1);
  const pieces = [piece('body', body), piece('head', head.mesh), wr.p, wl.p, piece('legR', legMesh(sp, cy, 1, low)), piece('legL', legMesh(sp, cy, -1, low))];
  const g = sp.girth, hipY = cy - g * sp.ry * 0.55, hx = g * sp.rx * 0.45, hz = sp.len * 0.02;
  return {
    pieces, wake: sp.move === 'swim' ? wakeMesh() : null, triangles: pieces.reduce((n, p) => n + p.index.length / 3, 0) + (sp.move === 'swim' ? 14 : 0),
    joints: { head: head.base, wingR: wr.joint, wingL: wl.joint, legR: [hx, hipY, hz], legL: [-hx, hipY, hz] },
    height: head.base[1] + sp.neck + sp.head,
  };
}
