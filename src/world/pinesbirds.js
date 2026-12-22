// The Pines, beauty pass "birds and insects": nature kit only (docs/nature-kit/birds.md), no shape of our own. Two groups, two draw calls, no light, no collider, no shadow:
//   BIRDS: a loose flock of four PINE SISKINS (the kit's songbird: streaked olive and yellow, a dark cap) feeding on the seeds the pines drop, 6 to 9 m east of the truce path just ahead of
//   the arrival, and one BLUE JAY (the kit's crow, in blue, white and black: the jay whose feather is the Great Pine's find) on the open ground west of the path. Siskins feed in loose flocks on
//   conifer seed and jays work the ground under pines, so both really live in a pine wood. A group of one kind beats lone species, and nothing is nearer the path than 2.2 m.
//   INSECTS: two BUMBLEBEES, one on each bank's wood anemones (the very flowers pinesdrifts.js plants; the bee loops its flower, dips, works it). No butterflies: the pines are too dark and wet.
// The kit's own motion: clock-driven, the birds look up at 6 m and flutter off at 3 m and come back (nothing is chased or hurt), reduced motion holds one pleasant frame, LOW draws about half
// (every other bird; the list puts the jay where LOW keeps it), LITE none. Seeded only (the kit's seed, hash01 in the placement), no Math.random, no clock of its own.
// Part of the Pines' lazy stage: pinesdrifts.js draws it with the undergrowth.
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { segDist } from '../segdist.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ x: number, z: number, scale: number }} Tree */
/** The budget (up to 4,000 triangles for this theme on HIGH; HIGH draws about 3,700) and the places. */
export const BIRDS = Object.freeze({ seed: 17, insectSeed: 19, pathGap: 2.2, trunkGap: 0.9, beeHeight: 0.24, beeScale: 2.2 });
/** The siskins' feeding ground, the jay's, and how far from home a bird may stray: [x, z, radius]. */
export const HOMES = Object.freeze({ siskins: Object.freeze([-20.5, 38, 3.5]), jay: Object.freeze([-31.5, 40, 3]) });

/** The pine siskin: olive-streaked back, a yellow belly, a dark cap, black wings (the kit's songbird at a size a child sees from the path). */
export const SISKIN = Object.freeze({ size: 2.6, colours: [0x7c8040, 0xd6cf78, 0x3b3a2c, 0x23231c], beakColour: 0xb5a78a, legColour: 0x4a3e34 });
/** The blue jay: blue above, a pale grey breast, black and white wing tips and tail end (the kit's crow, a little over its 27 cm). */
export const JAY = Object.freeze({ size: 1.6, colours: [0x4a76bf, 0xdadee4, 0x4a76bf, 0x1d2744], beakColour: 0x1f2024, legColour: 0x2b2b2b });

/**
 * The spot rule: ground the world allows, off every path, off every trunk, near one of the homes (so a flutter's landing is never on a path or in a tree).
 * @param {Tree[]} trees @param {readonly (readonly number[])[]} paths @param {(x: number, z: number) => boolean} fits
 */
export const birdOk = (trees, paths, fits) => (/** @type {number} */ x, /** @type {number} */ z) =>
  Object.values(HOMES).some((h) => Math.hypot(x - h[0], z - h[1]) <= h[2] + 2) && fits(x, z) && paths.every((p) => segDist(x, z, p[0], p[1], p[2], p[3]) >= BIRDS.pathGap)
  && trees.every((t) => Math.hypot(x - t.x, z - t.z) >= BIRDS.trunkGap * t.scale);

/**
 * Where the five birds start: siskins spread over a loose group (a body's length or more apart), the jay alone; each moved to the nearest allowed spot on a seeded ring if its first choice is refused.
 * @param {(x: number, z: number) => boolean} ok @returns {{ kind: 'songbird' | 'crow', x: number, z: number, yaw: number, look: typeof SISKIN }[]}
 */
export function birdPlacements(ok) {
  /** @type {{ kind: 'songbird' | 'crow', x: number, z: number, yaw: number, look: typeof SISKIN }[]} */ const out = [];
  const put = (/** @type {'songbird' | 'crow'} */ kind, /** @type {readonly number[]} */ home, /** @type {number} */ n, /** @type {typeof SISKIN} */ look, /** @type {number} */ salt) => {
    for (let k = 0; k < 40 && out.filter((b) => b.look === look).length < n; k++) {
      const a = hash01(home[0] + k, home[1], salt) * Math.PI * 2, r = (0.6 + hash01(home[1], home[0] + k, salt + 1)) * home[2] * 0.5;
      const x = Math.round((home[0] + Math.cos(a) * r) * 100) / 100, z = Math.round((home[1] + Math.sin(a) * r) * 100) / 100;
      if (ok(x, z) && out.every((b) => Math.hypot(b.x - x, b.z - z) >= 0.9)) out.push({ kind, x, z, yaw: Math.round(hash01(x, z, salt + 2) * 628) / 100, look });
    }
  };
  put('songbird', HOMES.siskins, 2, SISKIN, 71);
  put('crow', HOMES.jay, 1, JAY, 75);
  put('songbird', HOMES.siskins, 4, SISKIN, 79); // the rest of the flock: ordered so that LOW (every other bird) keeps a siskin, the jay and a siskin
  return out;
}

/**
 * The two groups, as the world's life holds them. `anemones` are the plants pinesdrifts.js stands (the bees' flowers).
 * @param {{ scene: import('three').Scene, trees: Tree[], paths: readonly (readonly number[])[], fits: (x: number, z: number) => boolean, anemones: { x: number, z: number }[], tier?: unknown, reducedMotion?: boolean }} a
 */
export function createPinesBirds({ scene, trees, paths, fits, anemones, tier, reducedMotion = false }) {
  const rung = /** @type {{ rung?: number, bare?: boolean } | null | undefined} */ (tier);
  const quality = rung?.bare ? 'lite' : birdTier(rung?.rung ?? 0);
  const ok = birdOk(trees, paths, fits), still = !!reducedMotion;
  const placed = birdPlacements(ok);
  // the list order: siskin, siskin, jay, siskin, siskin: LOW keeps the 1st, 3rd and 5th (a siskin, the jay, a siskin)
  const sis = placed.filter((b) => b.kind === 'songbird'), order = [...sis.slice(0, 2), ...placed.filter((b) => b.kind === 'crow'), ...sis.slice(2)];
  const birds = order.length ? makeBirds({
    birds: order.map((b) => ({ kind: b.kind, x: b.x, z: b.z, y: 0, yaw: b.yaw, look: b.look })),
    seed: BIRDS.seed, quality, reducedMotion: still, ground: () => 0, ok, name: 'pines:birds',
  }) : null;
  const beePlaces = anemones.length ? [anemones[0], anemones[Math.min(anemones.length - 1, Math.ceil(anemones.length / 2))]] : [];
  const insects = beePlaces.length ? makeInsects({
    insects: beePlaces.map((p) => ({ kind: /** @type {'bee'} */ ('bee'), x: p.x, z: p.z, y: BIRDS.beeHeight, scale: BIRDS.beeScale })),
    sites: anemones.map((p) => [p.x, BIRDS.beeHeight, p.z]), seed: BIRDS.insectSeed, quality, reducedMotion: still, name: 'pines:insects',
  }) : null;
  const parts = [birds, insects].filter((p) => p !== null);
  for (const p of parts) { p.object.userData.noCast = true; scene.add(p.object); }
  return {
    parts,
    info: { triangles: parts.reduce((s, p) => s + p.info.triangles, 0), drawCalls: parts.reduce((s, p) => s + p.info.drawCalls, 0) },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat ?? null); },
    dispose() { for (const p of parts) { scene.remove(p.object); p.dispose(); } parts.length = 0; },
  };
}
