// THE GREAT WALL: BIRDS AND INSECTS (a beauty pass). Built from the shared nature kit (naturebirds.js, natureinsects.js; docs/nature-kit/birds.md), coloured and placed for this ridge.
// True to the place: a pair of AZURE-WINGED MAGPIES (a real bird of northern China's hill country, in small loose parties, grey-fawn with a black cap and sky-blue wings and a long blue tail) forages
// on the south shoulder in front of the wall; over the court's plum in blossom two butterflies (a yellow swallowtail and a white) work the open flowers, and a dragonfly hovers and darts over the pond.
// Budget: ONE bird mesh and ONE insect mesh (two draw calls, no light, no collider, no shadow, nothing see-through), about 2,430 triangles at the high tier; LOW draws every other one (about half),
// LITE (bare, or rung 7 and more) none. Placement is a hash of the place (hash01), no random number; the motion is the kit's, driven by the walk's own seconds; under reduced motion each holds
// one still frame. The birds never leave their patch (`ok`), keep clear of every collider and stair, and notice the cat but are never chased or hurt. Part of the lazy life stage (greatwallstagelife.js).
import { makeBirds } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';
import { stoneLevel } from './greatwallstone.js';
import { pondLevel } from './greatwallplan.js';

/** The azure-winged magpie on the kit's crow: grey-fawn back, pale belly, black cap, sky-blue wings and tail end, a long slim tail, black bill and legs. */
export const AZURE_MAGPIE = Object.freeze({ size: 0.82, beak: { len: 0.05, depth: 0.017, curve: 0.12, wide: 0.85 }, tail: { len: 0.3, width: 0.05 }, colours: [0x8f9fae, 0xd9d1c2, 0x101014, 0x3f86d4], beakColour: 0x1a1a1e, legColour: 0x2a2220 });
/** The two butterflies (wing, margin, spot): a yellow swallowtail, and a white with a dark tip. */
export const WING_COLOURS = Object.freeze([Object.freeze([0xf0d24a, 0x1d1712, 0x5b8fe0]), Object.freeze([0xf5f3ea, 0x23201c, 0xe8742a])]);

/** The patch the magpies keep to: the shoulder in front of the wall, west of the first tower, clear of the Gate, its wings and the pines. */
export const PATCH = Object.freeze({ minX: -45.5, maxX: -33, minZ: 4.6, maxZ: 9.4 });
const SCALE = 2.6, SEED = 29, NEAR = 30;

const jitter = (/** @type {number} */ k, /** @type {number} */ salt) => hash01(k, salt, 17) - 0.5;
/** Where the pair stands (a hash of the place, round an anchor on the grass in view of the Gate's stair). */
export const MAGPIE_SPOTS = Object.freeze([0, 1].map((k) => Object.freeze({ x: Math.round((-42.6 + k * 1.3 + jitter(k, 1) * 0.6) * 100) / 100, z: Math.round((6.9 + k * 0.7 + jitter(k, 2) * 0.6) * 100) / 100 })));

/** Where each of the blossoms' visitors alights: points on the plum crown's court side (the crown is greatwallparts.js court()), and four over the pond for the dragonfly. */
export function flowerSites() {
  const t = P.COURT.plum, cy = P.shoulderY(t.x) + 0.04 + 3.0, p = P.COURT.pond, py = pondLevel() + 0.06;
  const crown = [[2.0, 0.25], [2.5, 0.55], [3.0, 0.3], [3.4, 0.6]].map(([a, e]) => [t.x + 2.0 * Math.cos(a) * Math.cos(e), cy + 1.5 * Math.sin(e) + 0.05, t.z + 2.0 * Math.sin(a) * Math.cos(e)]);
  const pond = [0.5, 2.1, 3.7, 5.2].map((a) => [p.x + Math.cos(a) * 1.5, py, p.z + Math.sin(a) * 1.5]);
  return { crown, pond };
}

/** Is a spot free for a magpie: in its patch and more than a metre from every collider. */
const COLS = P.greatwallColliders().filter((c) => c.x > PATCH.minX - 4 && c.x < PATCH.maxX + 4 && c.z > PATCH.minZ - 4 && c.z < PATCH.maxZ + 4);
export const free = (/** @type {number} */ x, /** @type {number} */ z) => x > PATCH.minX && x < PATCH.maxX && z > PATCH.minZ && z < PATCH.maxZ && !COLS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1);

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/**
 * @param {import('three').Scene} scene @param {Tier} tier @param {boolean} [reducedMotion]
 */
export function addWings(scene, tier, reducedMotion = false) {
  const quality = stoneLevel(tier);
  const birds = makeBirds({ birds: MAGPIE_SPOTS.map((s, i) => ({ kind: 'crow', x: s.x, z: s.z, y: P.shoulderY(s.x), yaw: 1.1 + i * 1.7, scale: SCALE })), look: AZURE_MAGPIE, seed: SEED, quality, reducedMotion, ground: (x) => P.shoulderY(x), ok: free, name: 'greatwall:magpies' });
  const { crown, pond } = flowerSites();
  const c = P.COURT.plum, p = P.COURT.pond;
  const bugs = makeInsects({
    insects: [
      { kind: 'butterfly', x: c.x - 1.2, z: c.z + 1.4, y: crown[0][1], scale: 2.6, colours: [...WING_COLOURS[0]] },
      { kind: 'butterfly', x: c.x - 1.4, z: c.z + 1.0, y: crown[1][1], scale: 2.6, colours: [...WING_COLOURS[1]] },
      { kind: 'dragonfly', x: p.x, z: p.z, y: P.shoulderY(p.x) + 0.3, scale: 2.4 },
    ],
    sites: [...crown, ...pond], seed: SEED, quality, reducedMotion, near: NEAR, name: 'greatwall:insects',
  });
  scene.add(birds.object, bugs.object);
  let clock = 0;
  return {
    birds, bugs,
    info: Object.freeze({ triangles: birds.info.triangles + bugs.info.triangles, drawCalls: birds.info.drawCalls + bugs.info.drawCalls }),
    /** @param {number} dt the frame's seconds @param {{ x: number, z: number } | null | undefined} cat */
    update(dt, cat) {
      if (reducedMotion) return;
      clock += Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
      birds.update(clock, cat);
      bugs.update(clock, cat);
    },
    dispose() { birds.dispose(); bugs.dispose(); },
  };
}
