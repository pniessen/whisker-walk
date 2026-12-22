// CASTLE HILL: BIRDS AND INSECTS, the plan. PURE DATA (no THREE, no clock, no Math.random): where the kit's birds and insects (naturebirds.js, natureinsects.js) live and how they are coloured.
// What truly lives on a hill meadow with an old garden-castle in a temperate country: jackdaws feeding in the courtyard (they nest in the old masonry above it), a blackbird and a robin on the lawn at the foot of the hill,
// and over the ditch's daisies, buttercups and violets: a tortoiseshell, a brimstone, a common blue and one honey bee. North is -z, metres.
import * as P from './castlehillplan.js';
import { LEAF_PILES } from './castlehilllifeplan.js';
import { hash01 } from './hashmath.js';

const freeze = Object.freeze;
/** The jackdaw: the kit's crow, a grey nape and cheeks on glossy black, a short dark beak, dark legs (the pale eye is too small to draw). */
export const JACKDAW = freeze({ size: 0.82, roam: 1, beak: freeze({ len: 0.05, depth: 0.0175, curve: 0.12, wide: 0.9 }), colours: freeze([0x24262c, 0x3a3d45, 0x8d939c, 0x17181c]), beakColour: 0x1d1d20, legColour: 0x25252a });
/** The blackbird: a small black crow-shape with a bright orange-yellow beak. */
export const BLACKBIRD = freeze({ size: 0.72, beak: freeze({ len: 0.056, depth: 0.014, curve: 0.04, wide: 0.9 }), tail: freeze({ len: 0.2, width: 0.06 }), colours: freeze([0x1f1d1c, 0x2a2826, 0x1f1d1c, 0x151413]), beakColour: 0xe9a21e, legColour: 0x4a3a2c });
/** The robin: brown back, an orange face and breast. */
export const ROBIN = freeze({ size: 1.25, roam: 1, colours: freeze([0x7b5b3d, 0xd9672c, 0xd9672c, 0x5a4330]), beakColour: 0x3a2e24, legColour: 0x6e5646 });

/** @typedef {{ kind: 'songbird' | 'crow' | 'soarer', x: number, z: number, y: number, yaw: number, scale: number, look: object }} Bird */
const YARD_Y = P.HILL.y;

/** The courtyard's floor where a jackdaw may feed: 2.5 m in from the walls, 1.5 m off every path, 1 m off any solid and 1.4 m off the leaf piles. */
export const onYard = (/** @type {number} */ x, /** @type {number} */ z) => {
  const C = P.COURTYARD;
  return x > C.minX + 2.5 && x < C.maxX - 2.5 && z > C.minZ + 2.5 && z < C.maxZ - 4 && P.pathGap(x, z) > 1.5 && !P.castleHillColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1) && !LEAF_PILES.some((p) => Math.hypot(x - p.x, z - p.z) < 1.4);
};

/** The lawn at the hill's foot: the meadow's grass, 2.2 m or more off a path, 1 m off any solid, in front of the hill. */
export const onLawn = (/** @type {number} */ x, /** @type {number} */ z) => {
  const B = P.CASTLEHILL_BOUNDS;
  return x > B.minX + 4 && x < B.maxX - 4 && z > 14 && z < B.maxZ - 4 && P.pathGap(x, z) > 2.2 && !P.castleHillColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1);
};

/** The six birds, fixed: four jackdaws in the courtyard (the kit's crow), then the lawn's blackbird and robin. */
export const BIRDS = /** @type {readonly Bird[]} */ (freeze([
  { kind: 'crow', x: -14, z: -10, y: YARD_Y, yaw: 0.6, scale: 1.8, look: JACKDAW },
  { kind: 'crow', x: 12, z: -18, y: YARD_Y, yaw: -2, scale: 1.8, look: JACKDAW },
  { kind: 'crow', x: -6, z: -22.5, y: YARD_Y, yaw: 2.4, scale: 1.8, look: JACKDAW },
  { kind: 'crow', x: 10, z: -5, y: YARD_Y, yaw: -0.5, scale: 1.8, look: JACKDAW },
  { kind: 'crow', x: -3.5, z: 30.5, y: 0, yaw: 0.8, scale: 2.1, look: BLACKBIRD },
  { kind: 'songbird', x: 4.5, z: 15.7, y: 0, yaw: -2.3, scale: 2.1, look: ROBIN },
  { kind: 'crow', x: -15, z: -17, y: YARD_Y, yaw: 1.4, scale: 1.8, look: JACKDAW }, // the fifth and sixth jackdaws (the life's old six, all back)
  { kind: 'crow', x: 16, z: -23, y: YARD_Y, yaw: -1.1, scale: 1.8, look: JACKDAW },
].map((b) => freeze(b))));

/** The swallow: the kit's soarer drawn slim and swept: long narrow wings, a deeply forked tail, a small flat beak, blue-black above, cream below, a rust-red throat. */
export const SWALLOW = freeze({ size: 0.5, span: 0.95, roam: 4, speed: 5.5, rate: 15, beak: freeze({ len: 0.03, depth: 0.012, curve: 0.1, wide: 1 }), tail: freeze({ len: 0.34, fork: 0.55, width: 0.1 }), legLen: 0.04, colours: freeze([0x1f2f52, 0xf0e6d6, 0x9a4a30, 0x141c33]), beakColour: 0x1c1c1e, legColour: 0x2a2a2e });
/** The four swallows over the courtyard, as the life's own: a home each (the life's spots) and the height above the floor they circle at (the fourth low, by the gate arch). `y` is the ABSOLUTE height they fly at. */
export const SWALLOWS = /** @type {readonly Bird[]} */ (freeze([[0, -10, 8.4], [-8, -14, 8.7], [8, -18, 8.2], [0, -2.5, 7.6]].map((/** @type {number[]} */ [x, z, y], i) => freeze({ kind: 'soarer', x, z, y, yaw: i * 1.7, scale: 1.7, look: i === 3 ? freeze({ ...SWALLOW, roam: 2.6 }) : SWALLOW }))));

/** The ditch's flowers as the stage draws them (castlehillparts.js growth(): the same hash), as [x, bloom height, z]: the sites the butterflies and the bee visit. */
export function flowerSites() {
  const dit = P.DITCH, out = /** @type {number[][]} */ ([]);
  for (let i = 0; i < 90; i++) {
    const x = dit.minX + 1 + hash01(i, 1, 31) * (dit.maxX - dit.minX - 2), z = dit.minZ + 1 + hash01(i, 2, 31) * 1.7;
    if (Math.abs(x) < 1.8 || Math.abs(x) > 14) continue;
    out.push([Math.round(x * 100) / 100, Math.round((P.hillY(x, z) + 0.3) * 100) / 100, Math.round(z * 100) / 100]);
  }
  return out;
}
/** Three butterflies and one honey bee, homed at ditch flowers (x, z, y are a flower's). */
export function insectHomes() {
  const sites = flowerSites(), pick = (/** @type {number} */ k) => sites[Math.floor(hash01(k, 3, 77) * sites.length) % sites.length];
  return [
    { kind: /** @type {const} */ ('butterfly'), colours: [0xe8742a, 0x2a1810, 0xf4efe0], s: pick(1), scale: 2.8 }, // tortoiseshell
    { kind: /** @type {const} */ ('butterfly'), colours: [0xf3d84a, 0x6b5a1e, 0xe8742a], s: pick(2), scale: 2.8 }, // brimstone
    { kind: /** @type {const} */ ('butterfly'), colours: [0x5b8fe0, 0x23283a, 0xf4efe0], s: pick(3), scale: 2.8 }, // common blue
    { kind: /** @type {const} */ ('bee'), colours: undefined, s: pick(4), scale: 3 },
  ].map(({ s, ...r }) => ({ ...r, x: s[0], y: s[1], z: s[2] }));
}
