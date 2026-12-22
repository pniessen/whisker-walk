// NATURE KIT, PLANTS: THE MEADOW. makeMeadow fills ground cheaply: natural drifts of mixed grass and flowers over an area, one instanced draw. It scatters its own tufts (seeded) inside `area` wherever `ok(x, z)`
// says yes: dense in the middle of the patch and thinning out toward its edges, in drifts (a soft seeded noise), taller toward `back` (the side away from the path). Every tuft is the same small plant
// of about 38 triangles (seven fanned blades and two little flower heads on stalks); a tuft's heads take its colour: a palette colour for a flowering tuft, a straw or green seed colour for the rest,
// so a bank reads as grass with flowers through it, not as a carpet. HIGH draws them all, LOW about half (fewer blades), LITE a few (about one in seven: the bank is still not bare).
// Pure: hash01 and a seeded stream, no clock, no random number. Docs: docs/nature-kit/plants.md.
import { createMesher, rgb, lerp3, stream, byHeight, arc, clamp } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./natureplantbase.js').PlantOptions} PlantOptions */
/** @typedef {import('./natureplantbase.js').Placement} Placement */
/** @typedef {import('./natureplantgeo.js').V3} V3 */
/**
 * @typedef {{ area: { minX: number, maxX: number, minZ: number, maxZ: number }, ok?: (x: number, z: number) => boolean, clear?: (x: number, z: number) => boolean, count?: number, density?: number, back?: [number, number], edge?: number,
 *   flowers?: number, grass?: number, seedColours?: number[], height?: number, y?: (x: number, z: number) => number }} MeadowOptions
 */
const TAU = Math.PI * 2;
const SEED_HEADS = [0xd6cf9a, 0xbfc48a, 0xc9b98a]; // the grass's own seed heads: straw and pale green

/** A smooth seeded noise in [0, 1] (value noise on a lattice, eased). @param {number} x @param {number} z @param {number} seed */
function drift(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash01(ix, iz, seed), b = hash01(ix + 1, iz, seed), c = hash01(ix, iz + 1, seed), d = hash01(ix + 1, iz + 1, seed);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/** How far (metres, up to 4) from (x, z) to the nearest ground `ok` refuses: probes in eight directions. @param {(x: number, z: number) => boolean} ok @param {number} x @param {number} z */
function edgeDistance(ok, x, z) {
  for (const r of [0.35, 0.7, 1.1, 1.6, 2.2, 3, 4]) {
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + r; if (!ok(x + Math.cos(a) * r, z + Math.sin(a) * r)) return r; }
  }
  return 4;
}

/** One tuft: `blades` broad fanned blades and two flower heads (3 small petals each) on thin stalks. Scale 1 is about 0.5 m tall and 0.9 m across. @param {boolean} hi @param {number} seed @param {number} green */
export function tuft(hi, seed, green) {
  const m = createMesher(), rnd = stream(seed * 31 + 7), blades = hi ? 7 : 5, H = 0.5, bend = byHeight(H);
  for (let i = 0; i < blades; i++) { // blades from one tight root (feet within 4 cm, each foot 4 cm wide), widest a third of the way up, arching far out: one tuft still covers most of a metre of ground
    const a = (i / blades) * TAU + rnd() * 0.7, dx = Math.cos(a), dz = Math.sin(a), h = 0.24 + rnd() * 0.26, lean = h * (0.95 + rnd() * 0.75), r = 0.01 + rnd() * 0.03;
    const base = rgb(green, 0.6 + rnd() * 0.12), tip = lerp3(rgb(green, 1.12), rgb(0xd8cf8a), rnd() * 0.35);
    m.ribbon(arc(h, lean, dx, dz, 3, dx * r, dz * r), (t) => 0.04 * (1 - t) + 0.36 * t * (1 - t) ** 1.5 + 0.003, [-dz, dx], base, tip, bend);
  }
  for (let k = 0; k < 2; k++) { // two heads on thin stalks, tilted so the colour shows from the side
    const a = rnd() * TAU + k * 2.6, dx = Math.cos(a), dz = Math.sin(a), h = H * (k ? 0.8 : 1), r = 0.015 + k * 0.02, top = /** @type {V3} */ ([dx * (r + 0.06), h, dz * (r + 0.06)]);
    m.ribbon([[dx * r, 0, dz * r], top], () => 0.009, [-dz, dx], rgb(green, 0.7), rgb(green, 0.95), bend);
    m.tint = 1;
    for (let j = 0; j < 3; j++) {
      const b = a + (j / 3) * TAU, bx = Math.cos(b), bz = Math.sin(b), s = 0.07;
      m.tri(top, [top[0] + bx * s - bz * s * 0.45, top[1] + 0.012 + (bx * dx + bz * dz) * 0.02, top[2] + bz * s + bx * s * 0.45], [top[0] + bx * s + bz * s * 0.45, top[1] + 0.012 + (bx * dx + bz * dz) * 0.02, top[2] + bz * s - bx * s * 0.45], [0.82, 0.8, 0.8], [1, 1, 1], [1, 1, 1], bend);
    }
    m.tint = 0;
  }
  return m.build();
}

/**
 * Where the tufts stand: seeded, inside `area` where `ok` allows, thinning toward the edges, in drifts, taller toward `back`. Exported for the tests and for a world that wants the same spots.
 * @param {MeadowOptions & { seed?: number, colours?: number[] }} o @returns {Placement[]}
 */
export function meadowPlacements(o) {
  const A = o.area, ok = o.ok ?? (() => true), seed = o.seed ?? 1, rnd = stream(seed * 37 + 11), w = A.maxX - A.minX, d = A.maxZ - A.minZ;
  const target = Math.max(1, Math.round(o.count ?? w * d * (o.density ?? 0.8))), fade = o.edge ?? 2.2, flowers = o.flowers ?? 0.4, palette = o.colours?.length ? o.colours : [0xf2d23c, 0xf4f1e6, 0xc98ad0];
  const seedC = o.seedColours?.length ? o.seedColours : SEED_HEADS;
  const [bx, bz] = o.back ?? [0, 0], bl = Math.hypot(bx, bz);
  const corners = [[A.minX, A.minZ], [A.maxX, A.minZ], [A.minX, A.maxZ], [A.maxX, A.maxZ]].map(([x, z]) => (bl ? (x * bx + z * bz) / bl : 0));
  const p0 = Math.min(...corners), p1 = Math.max(...corners);
  /** @type {Placement[]} */ const out = [];
  for (let i = 0; i < target * (o.clear ? 22 : 14) && out.length < target; i++) {
    const x = A.minX + rnd() * w, z = A.minZ + rnd() * d, roll = rnd();
    if (!ok(x, z)) continue;
    const inner = clamp(edgeDistance(ok, x, z) / fade, 0, 1), n = drift(x / 3.2, z / 3.2, seed + 3);
    if (roll > (0.1 + 0.9 * inner * inner * (3 - 2 * inner)) * (0.3 + 0.85 * n)) continue; // thin toward the edge, and in drifts
    const back = bl && p1 > p0 ? ((x * bx + z * bz) / bl - p0) / (p1 - p0) : 0.5;
    const scale = (o.height ?? 1) * (0.62 + 0.45 * inner) * (0.8 + 0.55 * back) * (0.85 + 0.3 * rnd());
    const bloom = hash01(x, z, seed + 17) < flowers * (0.5 + n);
    const colour = bloom ? palette[Math.floor(hash01(Math.floor(x / 2.5), Math.floor(z / 2.5), seed + 19) * palette.length * 0.999 + rnd() * 0.6) % palette.length] : seedC[Math.floor(rnd() * seedC.length) % seedC.length];
    if (o.clear?.(x, z) !== false) out.push({ x, z, y: o.y ? o.y(x, z) : 0, scale, colour }); // `clear`: skip a spot without thinning its neighbours
  }
  return out;
}

/**
 * A meadow over an area: { area, ok?, count? (tufts; or density per square metre, default 0.8), back? ([x, z]: the side that grows taller), edge? (metres of thinning, default 2.2), flowers? (share of
 * flowering tufts, default 0.4), colours? (the flowers), grass? (the blade green), seedColours?, height?, y? (the ground's height) } plus the kit's usual seed, tier, reducedMotion, near.
 * About 38 triangles a tuft on HIGH, 30 on LOW; one draw call. LOW draws about half the tufts, LITE about one in seven.
 * @param {Omit<PlantOptions, 'placements'> & MeadowOptions} o
 */
export function makeMeadow(o) {
  const tier = tierName(o.tier), all = meadowPlacements(o);
  const placements = tier === 'lite' ? all.filter((_, i) => i % 7 === 3) : all; // LITE: one tuft in seven, spread over the whole patch
  return assemble({ ...o, placements, keep: tier === 'lite' ? 'all' : undefined, kind: 'meadow', geometry: tuft(tier === 'high', o.seed ?? 1, o.grass ?? 0x6a9a4c), amp: 0.13, push: 0.14, reach: 0.7 });
}
