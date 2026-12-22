// NATURE KIT, PLANTS: THE HANGING VINE. makeVine is a climber on a wall (bougainvillea, and with other colours a wisteria-like or a rambling rose): a woody twisting stem up the wall, two woody arms along the
// top, and over them an UNEVEN hanging mass: dark leaf lumps at different depths, small leaves, and many clusters of three small papery bracts (each cluster its own little cup, turned its own way, never
// one plate), thinning to a ragged lower edge, with a few loose ends trailing below. The bracts take the instance colour (the palette, or the placement's `colour`); the wood and the leaves do not.
// One instanced draw, like the other builders (natureplantbase.js). Pure: the mesher and a seeded stream, no clock, no random number. Docs: docs/nature-kit/plants.md.
import { createMesher, rgb, lerp3, stream, clamp } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { shadowShape } from './natureplantfar.js';

/** @typedef {import('./natureplantbase.js').PlantOptions} PlantOptions */
/** @typedef {import('./natureplantgeo.js').V3} V3 */
const TAU = Math.PI * 2;
const SHADE = /** @type {V3} */ ([0.72, 0.68, 0.7]), WHITE = /** @type {V3} */ ([1, 1, 1]);

/** Two unit vectors across `n`. @param {V3} n @returns {[V3, V3]} */
function basis(n) {
  const k = Math.abs(n[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
  let u = /** @type {V3} */ ([n[1] * k[2] - n[2] * k[1], n[2] * k[0] - n[0] * k[2], n[0] * k[1] - n[1] * k[0]]);
  const l = Math.hypot(u[0], u[1], u[2]) || 1;
  u = [u[0] / l, u[1] / l, u[2] / l];
  return [u, [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]];
}

/**
 * A vine on a wall. The placement is the stem's foot against the wall; the wall is the plane behind it (local z 0) and the vine grows out of it toward local +z, which `yaw` turns to face (sin yaw, cos yaw).
 * Scale 1: 2.6 m to the top of the arms, 1.8 m wide, the mass hanging to about 1.3 m off the ground and its loose ends lower. `colours` are the bracts (default a bougainvillea magenta), `leaf` the leaves,
 * `wood` the stem. About 660 triangles on HIGH, 346 on LOW; LITE draws none (or all, in the LOW shape, with keep: 'all'). `shadow: true` casts from one flat lump.
 * @param {PlantOptions & { leaf?: number, wood?: number, width?: number, height?: number }} o
 */
export function makeVine(o) {
  const hi = tierName(o.tier) === 'high', rnd = stream((o.seed ?? 1) * 41 + 3), m = createMesher();
  const Ht = o.height ?? 2.6, W = o.width ?? 1.8, wood = rgb(o.wood ?? 0x6b5640), woodDk = rgb(o.wood ?? 0x6b5640, 0.7), leaf = o.leaf ?? 0x3f6e32;
  const hang = (/** @type {number} */ _x, /** @type {number} */ y) => clamp((Ht + 0.2 - y) / 1.6, 0.05, 1) * 0.7;
  // the stem: a woody, twisting trunk from the foot to the top, rigid
  /** @type {V3[]} */ const trunk = [];
  const segs = hi ? 5 : 4;
  for (let i = 0; i <= segs; i++) { const t = i / segs; trunk.push([Math.sin(t * 5.5 + 0.4) * 0.07, -0.03 + t * Ht * 0.9, 0.07 + Math.cos(t * 4.2) * 0.025]); }
  m.tube(trunk, (t) => 0.05 * (1 - 0.45 * t), hi ? 5 : 4, woodDk, wood, 0);
  const crown = trunk[segs];
  for (const s of [-1, 1]) { // the arms along the top of the wall
    const len = W / 2 * (0.85 + rnd() * 0.25);
    m.tube([crown, [s * len * 0.45, Ht + 0.05, 0.1], [s * len, Ht - 0.05 - rnd() * 0.15, 0.12]], (t) => 0.035 * (1 - 0.6 * t), hi ? 4 : 3, wood, woodDk, 0);
  }
  // the hanging mass: leaf lumps at uneven depths along the arms (deeper in the middle, ragged at the ends)
  /** @type {{ at: V3, r: V3 }[]} */ const lumps = [];
  const nl = hi ? 6 : 4;
  for (let i = 0; i < nl; i++) {
    const u = (i + 0.5) / nl - 0.5, deep = 0.35 + (1 - Math.abs(u) * 1.6) * 0.35 + rnd() * 0.25, at = /** @type {V3} */ ([u * W * 0.95 + (rnd() - 0.5) * 0.15, Ht - deep * 0.6 - (i % 2) * 0.22, 0.2 + (i % 2) * 0.07 + rnd() * 0.05]); // two staggered rows, the lower one a little forward
    const r = /** @type {V3} */ ([W / nl * 0.95 + rnd() * 0.1, deep * 0.55, 0.17 + rnd() * 0.05]);
    lumps.push({ at, r });
    const g = rgb(leaf, 0.72 + rnd() * 0.2);
    m.blob(at, r, 80 + i, g, rgb(leaf, 0.35), hang, { jitter: 0.3, lowest: 0.9 });
  }
  /** A spot on the front of a lump: the point and its outward direction. @param {number} i */
  const onFront = (i) => {
    const k = lumps[i % lumps.length], a = (rnd() - 0.5) * 2.4, e = -1.0 + rnd() * 1.9;
    const n = /** @type {V3} */ ([Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]);
    return { p: /** @type {V3} */ ([k.at[0] + n[0] * k.r[0] * 0.98, k.at[1] + n[1] * k.r[1] * 0.98, k.at[2] + n[2] * k.r[2] * 0.98]), n };
  };
  const leaves = hi ? 20 : 12;
  for (let i = 0; i < leaves; i++) { // small leaves breaking the lumps' outline
    const { p, n } = onFront(i * 3 + 1), [u, v] = basis(n), s = 0.05 + rnd() * 0.03, c = rgb(leaf, 0.8 + rnd() * 0.45);
    m.tri([p[0] - u[0] * s * 0.5, p[1] - u[1] * s * 0.5, p[2] - u[2] * s * 0.5], [p[0] + u[0] * s * 0.5, p[1] + u[1] * s * 0.5, p[2] + u[2] * s * 0.5], [p[0] + v[0] * s * 1.4 + n[0] * 0.02, p[1] + v[1] * s * 1.4 - 0.02, p[2] + v[2] * s * 1.4 + n[2] * 0.02], lerp3(c, rgb(0x000000), 0.3), c, c, hang);
  }
  /** A cluster of three papery bracts at p, facing n (a little open cup). @param {V3} p @param {V3} n @param {number} s */
  const bracts = (p, n, s) => {
    const [u, v] = basis(n), rot = rnd() * TAU;
    m.tint = 1;
    for (let j = 0; j < 3; j++) {
      const a = rot + (j / 3) * TAU, ca = Math.cos(a), sa = Math.sin(a), b = a + 0.55, cb = Math.cos(b), sb = Math.sin(b), d = a - 0.55, cd = Math.cos(d), sd = Math.sin(d);
      /** @param {number} x @param {number} y @param {number} up @returns {V3} */ const at = (x, y, up) => [p[0] + u[0] * x + v[0] * y + n[0] * up, p[1] + u[1] * x + v[1] * y + n[1] * up, p[2] + u[2] * x + v[2] * y + n[2] * up];
      m.tri(at(0, 0, 0), at(cb * s * 0.8, sb * s * 0.8, s * 0.35), at(cd * s * 0.8, sd * s * 0.8, s * 0.35), SHADE, WHITE, lerp3(SHADE, WHITE, 0.7), hang);
      m.tri(at(cb * s * 0.8, sb * s * 0.8, s * 0.35), at(ca * s * 1.15, sa * s * 1.15, s * 0.5), at(cd * s * 0.8, sd * s * 0.8, s * 0.35), WHITE, WHITE, lerp3(SHADE, WHITE, 0.7), hang);
    }
    m.tint = 0;
  };
  const clusters = hi ? 60 : 28;
  for (let i = 0; i < clusters; i++) { const { p, n } = onFront(i); bracts(p, n, 0.075 + rnd() * 0.035); }
  // loose ends: thin trailing shoots below the mass, each with a leaf and a cluster or two near its tip
  const ends = hi ? 5 : 3;
  for (let i = 0; i < ends; i++) {
    const k = lumps[(i * 2 + 1) % lumps.length], x0 = k.at[0] + (rnd() - 0.5) * k.r[0] * 1.2, y0 = k.at[1] - k.r[1] * 0.5, len = 0.35 + rnd() * 0.45, sway = (rnd() - 0.5) * 0.25;
    /** @type {V3[]} */ const pts = [[x0, y0, k.at[2] + 0.05], [x0 + sway * 0.5, y0 - len * 0.55, k.at[2] + 0.12], [x0 + sway, y0 - len, k.at[2] + 0.1]];
    m.ribbon(pts, (t) => 0.018 * (1 - 0.6 * t), [1, 0], rgb(leaf, 0.6), rgb(leaf, 0.9), hang);
    bracts(pts[2], [0.2 * Math.sign(sway || 1), -0.3, 0.93], 0.05);
    if (hi) bracts(pts[1], [0, 0.2, 0.98], 0.045);
  }
  return assemble({ ...o, kind: 'vine', colours: o.colours?.length ? o.colours : [0xd0338c], geometry: m.build(), amp: 0.06, push: 0, reach: 0, shadowGeometry: o.shadow ? shadowShape('vine') : null });
}
