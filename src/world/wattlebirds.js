// =============================================================================
// WATTLE CREEK, BEAUTY PASS: BIRDS AND INSECTS. Built from the shared nature kit (naturebirds.js, natureinsects.js; docs/nature-kit/birds.md): an Australian magpie (black and white, a bluish-white
// beak) and a galah (grey back, rose-pink breast and face) walking and pecking on the red plain beside the worn track, and two butterflies (a dark one with pale spots and a sulphur-yellow one)
// and a native bee working the dry shrubs on the billabong's bank. All four are real in this kind of bush: magpies and galahs feed on open ground and plain edges, the yellow and the dark butterflies
// are common bush ones. The kit owns the shapes and the movement (one merged mesh per group, so 2 draw calls and at most 2,456 triangles on HIGH, about half on LOW, none on LITE); this file only
// says WHICH birds, WHERE and in WHAT colours. Placement is seeded (hash01), clear of the paths, the water and every collider; the kit hands birds away from the cat and back again by itself, nothing is
// chased or hurt. Reduced motion holds the kit's one pleasant frame. Part of the lazy stage (wattlelife.js creates it); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects, BUTTERFLY_COLOURS } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import * as P from './wattleplan.js';

const SEED = 0x3a77;
/** The Australian magpie: the kit's crow, white back and nape, black head, breast and wing tips, a bluish-white beak, black legs. */
const MAGPIE = Object.freeze({ size: 1.1, beak: { len: 0.07, depth: 0.02, curve: 0.08, wide: 0.9 }, tail: { len: 0.17, width: 0.065 }, colours: [0x16171b, 0x16171b, 0x16171b, 0x16171b], mark: 0xeeeee8, beakColour: 0xc9ced2, legColour: 0x222226 });
/** The galah: the kit's crow, stocky and short-tailed, a grey back, a rose-pink breast and face, a pale beak. */
const GALAH = Object.freeze({ size: 0.9, beak: { len: 0.045, depth: 0.024, curve: 0.5, wide: 0.9 }, tail: { len: 0.11, width: 0.06 }, colours: [0x8d949c, 0xdc5478, 0xea7c9a, 0x6a7077], beakColour: 0xddd6c6, legColour: 0x7a746c });
/** The two bush butterflies: a dark one with pale spots (a crow butterfly) and a sulphur-yellow one (a grass yellow). */
const DARK = Object.freeze([0x3a2c24, 0x1c1410, 0xf4efe0]);

/** Where the birds feed: a box each on the plain beside the worn track (the first stretch the walk sees), and the first seeded spot in it that is off every path, collider and pool. */
const HOMES = Object.freeze([
  { look: MAGPIE, scale: 2, x0: -34, x1: -29, z0: 6.8, z1: 8.6 },
  { look: GALAH, scale: 2, x0: -24.5, x1: -22.8, z0: 6.6, z1: 7.6 },
  { look: GALAH, scale: 2, x0: -22, x1: -20.4, z0: 7.4, z1: 8.4 },
  { look: GALAH, scale: 1.9, x0: -20, x1: -18.4, z0: 6.6, z1: 7.6 },
]);
/** The dry shrubs on the billabong's bank where the insects work (the plan's own shrubs; the bloom is the kit's insects' business, they only need the height of the bush). */
const SHRUB_SITES = Object.freeze([[-27.4, 18.12, 0.6], [-27.49, 20.36, 0.85], [-20.23, 31.38, 0.52], [-26.69, 36.14, 0.83]]);

const colliders = () => P.wattleColliders();
/** May a bird stand at (x, z)? On the plain, off every path, off the water, clear of anything solid. */
const clearOf = (/** @type {{ x: number, z: number, r: number }[]} */ solid, /** @type {number} */ m) => (/** @type {number} */ x, /** @type {number} */ z) => {
  const B = P.WATTLE_BOUNDS;
  return x > B.minX + 3 && x < B.maxX - 3 && z > B.minZ + 3 && z < B.maxZ - 3 && P.pathGap(x, z) > m && !P.inWater(x, z) && !solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + m);
};

/** The seeded places of the birds (a pure function: the contract test reads it). */
export function birdPlaces() {
  const free = clearOf(colliders(), 1.5);
  return HOMES.map((h, i) => {
    let x = (h.x0 + h.x1) / 2, z = (h.z0 + h.z1) / 2;
    for (let k = 0; k < 30; k++) {
      const cx = h.x0 + hash01(k, i, SEED) * (h.x1 - h.x0), cz = h.z0 + hash01(i, k, SEED + 1) * (h.z1 - h.z0);
      if (free(cx, cz)) { x = cx; z = cz; break; }
    }
    return { kind: 'crow', x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y: 0, yaw: hash01(i, 7, SEED) * Math.PI * 2, look: h.look, scale: h.scale };
  });
}
/** The shrubs' flower sites [x, y, z] and the insects that work them (two butterflies and a bee). */
export function insectPlaces() {
  const sites = SHRUB_SITES.map(([x, z, s]) => [x, 0.5 + 0.5 * s, z]);
  const insects = /** @type {import('./natureinsects.js').InsectPlace[]} */ ([
    { kind: /** @type {const} */ ('butterfly'), x: sites[0][0], z: sites[0][2], y: sites[0][1], scale: 2.6, colours: [...DARK] },
    { kind: /** @type {const} */ ('butterfly'), x: sites[1][0], z: sites[1][2], y: sites[1][1], scale: 2.6, colours: [...BUTTERFLY_COLOURS[1]] },
    { kind: /** @type {const} */ ('bee'), x: sites[1][0], z: sites[1][2], y: sites[1][1], scale: 3 },
  ]);
  return { sites, insects };
}

export function createWattleBirds(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, reducedMotion = !!ctx.reducedMotion;
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0);
  const solid = colliders().filter((c) => c.r > 0.5);
  // two groups (3 draw calls with the insects): the magpie at the tier's full shape, the three galahs on the kit's light shape (452 triangles each) so a group of three fits; on LOW the group is left out (half the triangles)
  const [magpie, ...galahs] = birdPlaces();
  const ok = clearOf(solid, 0.9);
  const lite = quality === 'lite';
  const birds = makeBirds({ birds: [magpie], seed: SEED, quality, reducedMotion, ground: () => 0, ok, name: 'wattle:birds' });
  // the kit's 'low' tier keeps every other place, so the three galahs sit at even places with a spare between (the kit drops the spares; a kit fault to report: no light shape at the full count)
  const spare = galahs[0];
  const flock = makeBirds({ birds: quality === 'low' ? [] : [galahs[0], spare, galahs[1], spare, galahs[2]], seed: SEED + 5, quality: lite ? 'lite' : 'low', reducedMotion, ground: () => 0, ok, name: 'wattle:galahs' });
  const { sites, insects } = insectPlaces();
  const bugs = makeInsects({ insects, sites, seed: SEED, quality, reducedMotion, near: 30, name: 'wattle:insects' });
  scene.add(birds.object, flock.object, bugs.object);
  let disposed = false;
  return {
    /** @param {number} T the life's one clock (seconds); @param {{ x: number, z: number } | undefined} cat */
    update(T, cat) {
      if (disposed) return;
      const c = cat ?? null;
      birds.update(T, c);
      flock.update(T, c);
      bugs.update(T, c);
    },
    /** Where the two birds stand now (a test and the picture page read it). */
    positions: () => [...birds.birds, ...flock.birds].map((/** @type {{ x: number, z: number }} */ b) => ({ x: b.x, z: b.z })),
    info: () => ({ triangles: birds.info.triangles + flock.info.triangles + bugs.info.triangles, drawCalls: birds.info.drawCalls + flock.info.drawCalls + bugs.info.drawCalls, birds: birds.info.count + flock.info.count, insects: bugs.info.count }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(birds.object, flock.object, bugs.object);
      birds.dispose();
      flock.dispose();
      bugs.dispose();
    },
  };
}
