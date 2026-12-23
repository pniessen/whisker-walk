// A pine's shape numbers, shared by the pine builders (plants.js), the leafy pine (treepines.js) and the old pine (treesold.js).
// A pine's shape, shared by `pine` and `pineStand` so the two can never drift
// apart: trunk radii, length and centre height, then each cone's
// [radius, height, centre height]. Exported (frozen) so test/pines.test.js can
// rebuild a pine's solid shape and keep the chase camera out of it.
export const PINE_TRUNK = Object.freeze({ rTop: 0.18, rBottom: 0.26, h: 1.6, y: 0.8 });
export const PINE_CONES = Object.freeze([[1.3, 1.8, 2.0], [1.0, 1.6, 2.9], [0.65, 1.3, 3.7]].map((c) => Object.freeze(c)));
export const PINE_TRUNK_COLOR = 0x7a5230;
export const PINE_FOLIAGE_COLOR = 0x2f5a3a;
export const PINE_TRUNK_SIDES = 6;
// Hem points per bough tier, bottom to top (the long drooping points and the
// short raised notches alternate, so each is even). One tier is 2 x sides
// triangles: its top skirt and its underside.
export const PINE_CONE_SIDES = Object.freeze([10, 10, 8, 8, 6]);
// The five bough tiers inside the three PINE_CONES (unleaned, scale 1): the
// height of the long points' hem, their radius, and the tier's apex. A long
// point never sits below its cone's foot (under it the solid is only the
// trunk) and never wider than the cone at its height, less a margin for the
// lean. Tiers 0 and 2 hang from the feet of cones 0 and 1, tier 4 from cone
// 2's and runs up to the tip; 1 and 3 hang half way up the cone below.
export const PINE_TIERS = [
  { hemY: 1.12, r: 1.22, apexY: 2.15 },
  { hemY: 1.55, r: 0.92, apexY: 2.6 },
  { hemY: 2.12, r: 0.93, apexY: 3.0 },
  { hemY: 2.6, r: 0.64, apexY: 3.45 },
  { hemY: 3.07, r: 0.59, apexY: 4.3 },
];

