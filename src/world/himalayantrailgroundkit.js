// Himalayan Trail: the painted ground (the shared nature kit's ground, through natureground.js only; docs/nature-kit/ground.md), the look pass. Two surfaces wear it, each keeping its own mesh,
// so there is no new draw: the gorge floor (the plane far below the walk: grey-brown river gravel in broad patches, scree at every rock foot, cobbles and a damp, faintly green strip along the
// stream), and the trail's own tops (the legs, landings and village flat: the arrival's ground of gravel, packed earth, thin turf and moss, worn darker where feet go, flagstones set into the
// wear, a broken rim of grit and overhanging turf, grass at the house walls and hay by the byre). The trail's tops are one plain base colour, so all of that look is in this map.
// Then, in the life, one merged mesh of stones, pebbles and dry tufts on the gorge floor only (never on the trail, in the stream or at a rock's foot). Seeded; no light, no collider; nothing moves.
// Only the trail's lazy stage imports it (himalayantrailstageb.js), so the start-up does not grow.
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';
import * as P from './himalayantrailplan.js';
import { makeStones } from './naturewaterbed.js';
import { riffles, streamEdges } from './himalayantrailstream.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {ReturnType<typeof makePaintedGround>} Painted */

/** @type {WeakMap<import('three').Scene, Painted[]>} */
const painted = new WeakMap(); // each build's painted surfaces, tiered and disposed by that scene's life

const BOX = { minX: -50, maxX: 50, minZ: -44, maxZ: 44 }; // the world's box and a margin: the map's edge texels run on past it

function segDist(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ x2, /** @type {number} */ z2) {
  const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2));
  return Math.hypot(x - (x1 + dx * t), z - (z1 + dz * t));
}

/** Every piece of the trail's rock as a footprint: strips (and the village flat) and the round landings. */
function footprints() {
  const V = P.VILLAGE_FLAT;
  const strips = [...P.trailStrips(), { x0: V.x0, z0: V.z0, x1: V.x1, z1: V.z1, width: V.width }, ...P.bendFills()];
  /** @type {{ x: number, z: number, r: number }[]} */ const discs = [P.SHELF, P.WEST_RIM_LANDING, P.FAR_LOOKOUT_DISC, ...P.landings()];
  return { strips, discs };
}

/** How far (x, z) is inside the trail's rock (positive inside, negative outside: the distance to its nearest edge). Strips are measured as capsules, which is close enough for paint. */
function inside(/** @type {ReturnType<typeof footprints>} */ F, /** @type {number} */ x, /** @type {number} */ z) {
  let best = -Infinity;
  for (const k of F.strips) best = Math.max(best, k.width / 2 - segDist(x, z, k.x0, k.z0, k.x1, k.z1));
  for (const d of F.discs) best = Math.max(best, d.r - Math.hypot(x - d.x, z - d.z));
  return best;
}

/** How far (x, z) is inside the trail's rock, as a function built once (the yard's rim stones and plants use it). */
export function trailInside() { const F = footprints(); return (/** @type {number} */ x, /** @type {number} */ z) => inside(F, x, z); }

const S = P.STREAM;
const water = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(S.minX - x, 0, x - S.maxX), Math.max(S.minZ - z, 0, z - S.maxZ)) - 0.1;

/** The gorge floor's recipe. Colours multiply the plane's own. */
export function floorRecipe() {
  const F = footprints();
  const walls = (/** @type {number} */ x, /** @type {number} */ z) => -inside(F, x, z) - 0.2;
  return {
    ground: /** @type {const} */ ('packedEarth'),
    box: BOX, size: 512, seed: 83,
    colours: [0xffffff, 0xd8ccbc, 0xfff4e4, 0xc8bcae],
    defaults: false, walls, water,
    zones: /** @type {Zone[]} */ ([
      { near: () => 0, within: 1, colour: 0xffffff, amount: 0, mode: 0.3, modeAmount: 1 }, // the open floor: gravel with grain
      { near: 'noise', scale: 9, within: 0.6, colour: 0xb4b4b2, amount: 0.8, mode: 1, modeAmount: 1 }, // greyer river gravel in broad patches
      { near: 'noise', scale: 4, within: 0.5, colour: 0xfff0d6, amount: 0.6, modeAmount: 0 }, // paler dry silt between
      { near: 'noise', scale: 7, within: 0.55, colour: 0x8c9c68, amount: 0.85, modeAmount: 0.2 }, { near: 'noise', scale: 3, within: 0.3, colour: 0xb8a070, amount: 0.5, modeAmount: 0 }, // thin alpine turf in broad patches, straw-brown dry grass in small ones
      { near: walls, from: 0, within: 3.4, colour: 0xa8a098, amount: 0.8, mode: 1, modeAmount: 1, wobble: 1.4 }, // scree fallen from the rock
      { near: walls, from: 0, within: 1.1, colour: 0x8c8278, amount: 0.7, mode: 1, wobble: 0.6 }, // darker at the very foot
      { near: water, from: 0.2, within: 1.6, colour: 0xc0c0bc, amount: 0.8, mode: 1, modeAmount: 1, wobble: 0.7 }, // round cobbles on the banks
      { near: water, from: 0.2, within: 5, colour: 0xb4c48c, amount: 0.65, modeAmount: 0.15, wobble: 1.8 }, // a damp, faintly green strip beyond them
      { near: water, from: 0, within: 1.2, colour: 0x8c806c, amount: 0.75, modeAmount: 0, wobble: 0.5 }, // darkest at the water's own edge
    ]),
    key: 'himalayantrail-floor',
  };
}

const TOPS_BOX = { minX: -42, maxX: 40, minZ: -24, maxZ: 36 }; // the trail's tops only (legs, landings, shelf, village flat), so the 1024 map is about 8 by 6 cm a texel and a flagstone has its own edge

/** The trodden lines: down every strip, and across the village yard from the trail to the byre, the pen gate and the woodpile. */
export function wornLines() {
  const T = P.TEA_HOUSE, Y = P.YAK_SHED, W = P.FIREWOOD, N = P.PEN;
  const legs = [...P.trailStrips(), P.CORNER_FILL, P.CORNER_FILL_EAST].map((k) => [k.x0, k.z0, k.x1, k.z1]); // (the hairpin's filled corner is trodden too: it is the way cats cut; the necks' worn line is their own strip's)
  const yard = [[20, -12, Y.x - Y.r - 0.3, Y.z + 0.4], [20, -9.5, N.x - N.w / 2, N.z - N.d / 2 + 0.6], [T.x + T.r * 0.7, T.z + T.r * 0.7, W.x - W.r - 0.4, W.z], [Y.x, Y.z + Y.r + 0.2, N.x - 1, N.z - N.d / 2]];
  return { legs, yard };
}

/** Flagstones set into the worn line: short capsules, each its own size and turn, a run of them at every bend and step and on the spur to the tea house door, and odd ones in between. Seeded by hash. */
export function flagstones() {
  /** @type {number[][]} */ const segs = [];
  const stone = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) => {
    const a = hash01(x, z, salt) * Math.PI, l = 0.03 + hash01(z, x, salt + 1) * 0.07;
    segs.push([x - Math.cos(a) * l, z - Math.sin(a) * l, x + Math.cos(a) * l, z + Math.sin(a) * l]);
  };
  const run = (/** @type {number[]} */ s, /** @type {number} */ every, /** @type {number} */ salt) => {
    const len = Math.hypot(s[2] - s[0], s[3] - s[1]), ux = (s[2] - s[0]) / len, uz = (s[3] - s[1]) / len;
    for (let t = 0.3; t < len - 0.2; t += 0.62) {
      const n = Math.floor(t / every), on = hash01(n, salt, 7) < 0.45 || every < 1; // runs of stones with earth between (or every stone, on a short run)
      if (!on) continue;
      const side = (hash01(t, salt, 9) - 0.5) * 0.5;
      stone(s[0] + ux * t - uz * side, s[1] + uz * t + ux * side, salt + Math.round(t * 10));
      if (hash01(salt, t, 11) < 0.35) stone(s[0] + ux * t - uz * (side + (side > 0 ? -0.5 : 0.5)), s[1] + uz * t + ux * (side + (side > 0 ? -0.5 : 0.5)), salt + 300 + Math.round(t * 10)); // a second stone beside it, here and there
    }
  };
  P.trailStrips().forEach((k, i) => run([k.x0, k.z0, k.x1, k.z1], i === 18 ? 0.5 : 3.2, 20 + i * 13));
  for (const d of P.landings()) { stone(d.x, d.z, 3); stone(d.x + 0.45, d.z - 0.3, 4); stone(d.x - 0.4, d.z + 0.35, 5); } // the bends: a small paved patch where every foot turns
  return [{ w: 0.5, segs }];
}

/** The trail tops' recipe: the arrival's ground on every leg, landing and the village yard (gravel, packed earth, thin turf and moss), worn darker where feet go, flagstones set into the wear,
 *  a broken rim of grit and overhanging turf, grass at the house walls and hay by the byre. Colours multiply the tops' one plain base (himalayantrailstageb.js TOP_HEX). */
export function trailRecipe() {
  const F = footprints();
  const edge = (/** @type {number} */ x, /** @type {number} */ z) => inside(F, x, z); // 0 at the rim, growing inward
  const T = P.TEA_HOUSE, Y = P.YAK_SHED, N = P.PEN;
  const walls = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(Math.hypot(x - T.x, z - T.z) - T.r, Math.hypot(x - Y.x, z - Y.z) - Y.r); // the house and byre walls
  const byre = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(Math.hypot(x - Y.x, z - Y.z) - Y.r, Math.hypot(Math.max(Math.abs(x - N.x) - N.w / 2, 0), Math.max(Math.abs(z - N.z) - N.d / 2, 0)));
  const { legs, yard } = wornLines(), worn = [{ w: 0.55, segs: legs }, { w: 0.45, segs: yard }], stones = flagstones();
  return {
    ground: /** @type {const} */ ('packedEarth'),
    box: TOPS_BOX, size: 1024, seed: 89,
    colours: [0xf4ead8, 0xd6c4a8, 0xfaf0e0, 0xc8b496],
    defaults: false,
    zones: /** @type {Zone[]} */ ([
      { near: () => 0, within: 1, colour: 0xffffff, amount: 0, mode: 0.3, modeAmount: 1 }, // packed earth with grain
      { near: 'noise', scale: 3.2, within: 0.5, colour: 0xa6a4a0, amount: 0.85, mode: 1, modeAmount: 1 }, // grey gravel in patches, bedded pebbles
      { near: 'noise', scale: 1.4, within: 0.62, colour: 0x9c8e7c, amount: 0.7, mode: 1, modeAmount: 0.8 }, // small spills of darker grit
      { near: 'noise', scale: 5, within: 0.52, colour: 0xc09c78, amount: 0.6, modeAmount: 0.2 }, // warmer, redder earth drifting through
      { near: 'noise', scale: 4, within: 0.5, colour: 0x7e9458, amount: 0.75, mode: 0.5, modeAmount: 0.6 }, // thin alpine turf in broad patches
      { near: 'noise', scale: 1.6, within: 0.66, colour: 0x5e7a44, amount: 0.85, mode: 0.45, modeAmount: 0.5 }, // moss in small cushions
      { near: walls, from: 0, within: 0.9, colour: 0x6e8c4a, amount: 0.9, mode: 0.5, modeAmount: 0.8, wobble: 0.6 }, // grass grown up against the house and byre walls
      { near: byre, from: 0, within: 2.4, colour: 0xc8ae66, amount: 0.7, mode: 0.45, modeAmount: 0.5, wobble: 1.6 }, // trodden hay and straw about the byre and the pen
      { near: edge, from: 0, within: 0.55, colour: 0x9a9284, amount: 0.8, mode: 1, modeAmount: 1, wobble: 0.5 }, // loose grit along the rim, broken by the wobble
      { near: edge, from: 0, within: 0.75, colour: 0x6c8848, amount: 0.85, mode: 0.5, modeAmount: 0.7, wobble: 1.1 }, // turf creeping over the rim in tongues
      { near: worn, from: 0, within: 0.4, colour: 0x9a8064, amount: 0.75, mode: 0.08, modeAmount: 0.8, wobble: 0.3 }, // the worn line: darker, bare and smooth where feet go
      { near: worn, from: -0.15, within: 0.12, colour: 0x806a52, amount: 0.45, mode: 0.05, modeAmount: 0.6, wobble: 0.2 }, // darkest down its middle
      { near: stones, from: 0, within: 0.06, colour: 0x6e604f, amount: 0.6, mode: 0, modeAmount: 1, wobble: 0.03 }, // the dark joint round each flagstone
      { near: stones, from: -0.06, within: -0.02, colour: 0xb2a898, amount: 0.7, mode: 0.12, modeAmount: 1, wobble: 0.03 }, // the flagstones, grey and smoothed by feet
      { near: stones, from: -0.2, within: -0.1, colour: 0xb4ac9c, amount: 0.35, modeAmount: 0, wobble: 0.08 }, // a hint of wear in each stone's middle
    ]),
    key: 'himalayantrail-trail',
  };
}

/** Lays one recipe on a mesh, keeping its vertex colours and its own base colour. */
function lay(/** @type {import('three').Mesh} */ mesh, /** @type {ReturnType<typeof floorRecipe> | ReturnType<typeof trailRecipe>} */ recipe, /** @type {number} */ lift, /** @type {number} */ grain) {
  const old = /** @type {import('three').MeshStandardMaterial} */ (mesh.material);
  const g = makePaintedGround({ ...recipe, onto: mesh, grain });
  g.material.vertexColors = true;
  g.material.color.copy(old.color).multiplyScalar(lift);
  return g;
}

/** Paints the gorge floor plane and the trail's tops (the kit's merged 'trail' mesh). */
export function paintTrailGround(/** @type {import('three').Scene} */ scene, /** @type {import('three').Mesh | null} */ floor, /** @type {import('three').Mesh | null} */ tops) {
  /** @type {Painted[]} */ const out = [];
  if (floor) out.push(lay(floor, floorRecipe(), 1.08, 1));
  if (tops) out.push(lay(tops, trailRecipe(), 1.06, 0.8));
  painted.set(scene, out);
  return out;
}

/** River stones, grey and buff, and dry high-valley grass. */
export const RIVER_STONES = Object.freeze([0x8f8a84, 0xa39c92, 0x7c7872, 0xb2a896, 0x9a8e80, 0x868278]);
export const DRY_GRASS = Object.freeze([0xa8a068, 0x96905a, 0xb4a872, 0x8a8a52]);

/** The dressing's places: the gorge floor only, never in the stream, never against or under the trail's rock. Same every time. */
export function trailDressingPlacements() {
  const F = footprints();
  const walls = (/** @type {number} */ x, /** @type {number} */ z) => -inside(F, x, z) - 0.2;
  return dressingPlacements({
    box: { minX: -44, maxX: 44, minZ: -38, maxZ: 38 },
    seed: 97, tufts: 40, stones: 48, pebbles: 110,
    walls, water, heightAt: () => P.PIT,
    avoid: (x, z, r) => walls(x, z) < r + 0.4 || water(x, z) < r + 0.3,
  });
}

/** Adds the painted surfaces' tier and the dressing to the place's life; the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withTrailGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const surfaces = painted.get(ctx.scene) ?? [];
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  for (const s of surfaces) s.setTier(tier);
  const dress = makeGroundDressing({ placements: trailDressingPlacements(), colours: RIVER_STONES, tuftColours: DRY_GRASS, seed: 97, tier, reducedMotion: !!ctx.reducedMotion, heightAt: () => P.PIT });
  dress.object.name = 'himalayantrail:dressing';
  ctx.scene.add(dress.object);
  const S = P.STREAM;
  const spots = riffles(S).flatMap((z, i) => [-0.6, -0.15, 0.3, 0.7].map((f, j) => { const zz = z + 0.35 * Math.cos(i * 5 + j * 2), e = streamEdges(S, zz); return { x: e.c + ((e.x1 - e.x0) / 2) * (f + 0.08 * Math.sin(i * 3 + j)), z: zz, yaw: i + j }; })); // on the winding bed
  const stones = makeStones({ spots, y: P.PIT + 0.05, seed: 41, tier, reducedMotion: !!ctx.reducedMotion, colors: [...RIVER_STONES] }); // stones breaking the riffles
  stones.object.name = 'himalayantrail:streamstones';
  ctx.scene.add(stones.object);
  const done = life.dispose;
  life.dispose = () => { stones.dispose(); dress.dispose(); for (const s of surfaces) s.dispose(); painted.delete(ctx.scene); done?.call(life); };
  return life;
}
