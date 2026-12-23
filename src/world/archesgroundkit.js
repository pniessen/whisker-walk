// Arches: the painted ground (the shared nature kit's ground, src/world/natureground*.js; lazy, with the stage). The red-rock plane keeps its mesh; its material is swapped for the kit's painted red earth, read by
// world x and z, so the whole 120 m floor, edge to edge, is no longer one red: broad drifts of pale wind-laid sand pooled in the hollows and at the fins' feet, darker iron-stained red between them, the light
// slickrock of the landing shelf and the bowl floor, the dark crust gardens, bare slickrock pads beside the lines cut by thin dark joint cracks (SLABS, JOINTS), a pale silt halo round each pothole, rubble at the north wall, trodden dry sand along the slickrock lines and a worn verge beside them.
// Then a sprinkle of half-sunk sandstone stones, pebbles and a few dry bunch-grass tufts (galleta, ricegrass) in the life. No light, no collider, no see-through layer, nothing moves (reduced motion is the same picture).
// Made at build (HIGH: no tier is known yet); the life sets the tier (LOW: less grain and half the dressing; LITE: the colours only, no dressing).
import * as P from './archesplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const B = P.ARCHES_BOUNDS, H = 60; // the drawn plane is 120 m square
const dim = (/** @type {number} */ c, k = 0.88) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | (((c & 255) * k) | 0);
const POTS = P.potholes(), GARDENS = P.CRUST_GARDENS;
/** The slickrock lines as the kit's paths. */
export const ARCHES_PATH_GROUPS = Object.freeze(P.PATHS.map((g) => Object.freeze({ w: g.w, segs: g.segs })));

/** Distance to the fins' feet (a capsule along each ridge; negative inside). */
const finGap = (/** @type {number} */ x, /** @type {number} */ z) => {
  let d = Infinity;
  for (const f of P.FINS) { const dx = Math.abs(x - f.x) - f.r, dz = Math.max(f.z0 - z, z - f.z1, 0); d = Math.min(d, dz > 0 ? Math.hypot(Math.max(dx, 0), dz) : dx); }
  return d;
};
const potGap = (/** @type {number} */ x, /** @type {number} */ z) => POTS.reduce((d, p) => Math.min(d, Math.hypot(x - p.x, z - p.z) - p.across / 2), Infinity);
const gardenGap = (/** @type {number} */ x, /** @type {number} */ z) => GARDENS.reduce((d, g) => Math.min(d, Math.hypot(x - g.x, z - g.z) - g.r), Infinity);
const slickGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(Math.hypot(x - P.LANDING.x, z - P.LANDING.z) - 5, Math.hypot(x - P.BOWL.x, z - P.BOWL.z) - P.BOWL.across / 2);
/** Bare slickrock pads between the sand (ellipses, the same every time) and the joints that crack them: two sets of straight cracks, the long set 4.2 m apart, short cross cracks between. */
export const SLABS = Object.freeze(P.PATHS.flatMap((g) => g.segs).flatMap((s, i) => [0.2, 0.55, 0.85].map((t, j) => { // three pads along each line, beside it, side to side, so the walk crosses bare rock
  const L = Math.hypot(s[2] - s[0], s[3] - s[1]), side = (i + j) % 2 ? 1 : -1, off = 2.6 + hash01(i, j, 82) * 2.5;
  return Object.freeze({ x: s[0] + (s[2] - s[0]) * t + ((s[3] - s[1]) / L) * off * side, z: s[1] + (s[3] - s[1]) * t - ((s[2] - s[0]) / L) * off * side, rx: 4 + hash01(i, j, 83) * 4, rz: 3.5 + hash01(i, j, 84) * 3 });
})).concat(Array.from({ length: 8 }, (_, i) => Object.freeze({ x: -54 + hash01(i, 1, 81) * 108, z: -50 + hash01(i, 2, 81) * 100, rx: 5 + hash01(i, 3, 81) * 6, rz: 4 + hash01(i, 4, 81) * 5 }))));
const slabGap = (/** @type {number} */ x, /** @type {number} */ z) => SLABS.reduce((d, s) => Math.min(d, (Math.hypot((x - s.x) / s.rx, (z - s.z) / s.rz) - 1) * Math.min(s.rx, s.rz)), slickGap(x, z) - 1);
export const JOINTS = Object.freeze((() => {
  /** @type {number[][]} */ const segs = [];
  const ux = Math.cos(0.6), uz = Math.sin(0.6), vx = -uz, vz = ux, on = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(x) < 59 && Math.abs(z) < 59 && slabGap(x, z) < -0.6;
  const add = (/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1) => { if (on(x0, z0) && on(x1, z1)) segs.push([x0, z0, x1, z1]); };
  for (let k = -20; k <= 20; k++) for (let t = -84, n = 0; t < 84; n++) {
    const off = k * 4.2, len = 2.2 + hash01(k, n, 62) * 4, w0 = (hash01(k, n, 64) - 0.5) * 0.6, w1 = (hash01(k, n + 1, 64) - 0.5) * 0.6;
    add(ux * t + vx * (off + w0), uz * t + vz * (off + w0), ux * (t + len) + vx * (off + w1), uz * (t + len) + vz * (off + w1));
    if (hash01(k, n, 65) < 0.45) add(ux * (t + len) + vx * (off + w1), uz * (t + len) + vz * (off + w1), ux * (t + len * 0.8) + vx * (off + 4.2), uz * (t + len * 0.8) + vz * (off + 4.2)); // a cross crack to the next joint
    t += len + 0.3 + hash01(k, n, 63) * 1.6;
  }
  return [Object.freeze({ w: 0.12, segs: Object.freeze(segs.map((s) => Object.freeze(s))) })];
})());
/** Distance to the north wall's foot, and to the south and east rims' feet (negative: inside). */
const wallGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(z - (B.minZ - 0.5), B.maxZ + 0.5 - z, B.maxX + 0.5 - x);

/** The recipe: the 120 m floor, edge to edge (the zones are this place's, in its own reds; the path is painted last, so it is the calmest strip). */
export const ARCHES_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('redEarth'),
  box: Object.freeze({ minX: -H, maxX: H, minZ: -H, maxZ: H }),
  size: 512, // 23 cm a texel over 120 m: the zones are metres wide; the clods and the grit are the repeating tile's
  seed: 41,
  colours: Object.freeze([dim(P.LOOK.rock, 0.87), dim(0xbf6c46, 0.87), dim(0xa65a3a, 0.87), dim(0xc27650, 0.87)]),
  angle: 0.35, // the drifts' ripple crests run across the westerly wind
  defaults: false,
  paths: ARCHES_PATH_GROUPS,
  zones: /** @type {Zone[]} */ ([
    { near: () => -1, within: 1, colour: 0xbf6c46, amount: 0, mode: 0.08, wobble: 0 }, // the base is smooth red sand (clods and ripples turned down everywhere; the zones below bring a little back)
    { near: 'noise', scale: 24, within: 0.45, colour: 0x80402a, amount: 0.3, mode: 0.1, modeAmount: 0.4 }, // iron-stained, darker red in broad belts
    { near: 'noise', scale: 11, within: 0.55, colour: 0xb06846, amount: 0.3, mode: 0.08, modeAmount: 0.8, wobble: 2 }, // pale wind-laid sand pooled in the hollows, smooth
    { near: 'noise', scale: 9, within: 0.84, colour: 0x9a5338, amount: 0.12, mode: 0.45, modeAmount: 0.5, wobble: 2 }, // a few dry hollows with faint cracks (the only place the clod pattern shows)
    { near: 'noise', scale: 5, within: 0.3, colour: 0xb07450, amount: 0.25, mode: 0.1, modeAmount: 0.4 }, // small lighter bare-rock patches
    { near: (x, z) => finGap(x, z), from: 0.3, within: 3.2, colour: 0xb86f4b, amount: 0.4, mode: 0.08, modeAmount: 0.8, wobble: 1.4 }, // sand drifted against the fins' feet
    { near: (x, z) => wallGap(x, z), from: 0.4, within: 5, colour: 0x9c5a3e, amount: 0.5, mode: 1, modeAmount: 0.65, wobble: 1.5 }, // red rubble at the foot of the north wall and the rims (fallen sandstone, not grey scree)
    { near: (x, z) => slabGap(x, z), from: -0.5, within: 1.6, colour: 0xc27a50, amount: 0.7, mode: 0.3, modeAmount: 0.6, wobble: 1.4 }, // bare slickrock pads, pale and smooth, between the drifts
    { near: JOINTS, from: 0, within: 0.1, colour: 0x6a3020, amount: 0.7, mode: 0.6, wobble: 0.06 }, // the joints that crack them: thin dark lines
    { near: (x, z) => slickGap(x, z), from: 0, within: 2.4, colour: dim(P.LOOK.slickrock, 0.82), amount: 0.65, mode: 0.1, wobble: 0.9 }, // the landing shelf and the bowl floor: light, smooth slickrock
    { near: (x, z) => potGap(x, z), from: 0.2, within: 1.1, colour: 0xb88a68, amount: 0.55, mode: 0.1, wobble: 0.4 }, // a pale silt halo round each pothole
    { near: (x, z) => gardenGap(x, z), from: 0.2, within: 1.2, colour: P.LOOK.crust, amount: 0.55, modeAmount: 0.6, wobble: 0.6 }, // the dark crust, a little wider than its drawn patch
    { near: 'path', from: 0.2, within: 1.6, colour: 0xa8744e, amount: 0.4, mode: 0.2, wobble: 0.5 }, // the worn verge beside the slickrock lines
    { near: 'path', from: -0.1, within: 0.8, colour: dim(P.LOOK.path, 0.9), amount: 0.8, mode: 0.14, wobble: 0.3 }, // the lines: trodden dry sand, calm and clear
  ]),
  key: 'arches',
});

/** The tinted red-rock plane: the 120 m square, found by what it is (builder.js ground()). */
const plane = (/** @type {import('three').Scene} */ scene) => /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => c.userData.ground === true && /** @type {import('three').Mesh<import('three').PlaneGeometry>} */ (c).geometry?.parameters?.width === 120));

/** Paints the plane. Returns the kit's handle, or null when there is none. */
export function paintArchesGround(/** @type {import('three').Scene} */ scene) {
  const rock = plane(scene);
  return rock ? makePaintedGround({ ...ARCHES_GROUND_RECIPE, onto: rock, grain: 0.5 }) : null;
}

const SOLID = P.archesColliders();
/** The dressing's places: sandstone stones and pebbles, a few dry tufts; thicker at the slickrock lines' edges; never on a line, on a collider, in a pothole, a garden, the bowl or the landing shelf. Same every time. */
export function archesDressingPlacements() {
  return dressingPlacements({
    box: { minX: B.minX + 2, maxX: B.maxX - 2, minZ: B.minZ + 2, maxZ: B.maxZ - 2 },
    seed: 53, tufts: 14, stones: 34, pebbles: 110,
    paths: ARCHES_PATH_GROUPS, walls: (x, z) => finGap(x, z), edge: 0.6,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || potGap(x, z) < r + 0.4 || gardenGap(x, z) < r + 1.2 || slickGap(x, z) < r + 0.3 || finGap(x, z) < r + 0.4 || Math.hypot(x - P.ARCHES_SPAWN.x, z - P.ARCHES_SPAWN.z) < 2.5,
  });
}
export const SANDSTONE = Object.freeze([0xa8643f, 0xc28a5c, 0x93594a, 0xd2a574, 0x7a4a38, 0xb98862]);
export const DRY_TUFTS = Object.freeze([0xb5a35e, 0xa39560, 0x8d9560, 0xc2b27a]);

/** Wraps a life's maker so the painted ground gets the life's tier and its stones and tufts come and go with the life. @template {{ group: import('three').Object3D, dispose: () => void }} L @template {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} C @param {(ctx: C) => L} createLife @param {WeakMap<import('three').Scene, NonNullable<ReturnType<typeof paintArchesGround>>>} painted */
export function withArchesGround(createLife, painted) {
  return (/** @type {C} */ ctx) => {
    const life = createLife(ctx);
    const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx?.tier), paint = painted.get(ctx?.scene) ?? null;
    paint?.setTier(tier);
    const dress = makeGroundDressing({ placements: archesDressingPlacements(), colours: SANDSTONE, tuftColours: DRY_TUFTS, seed: 53, tier, reducedMotion: !!ctx?.reducedMotion });
    life.group.add(dress.object); // rides in the life group, as the big plants do
    const done = life.dispose;
    life.dispose = () => { dress.dispose(); paint?.dispose(); done.call(life); };
    return life;
  };
}
