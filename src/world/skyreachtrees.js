// Skyreach's BIG PLANTS (beauty pass): a high-meadow stand of dark spruce and flowering alpenrose shrubs growing out of the cloud-bank lip of each island, so the flat green
// disc has a skyline of real trees round it instead of a bare rim against the sky. Mountain-top plants that really grow together: spruce and rhododendron (alpenrose) on a
// windy ridge. Made with the nature kit (docs/nature-kit/plants.md: makeTreeCrown 'conifer', makeShrub with blossom): two instanced draws, no light, no collider.
// They stand ON the rim (the ring of collider puffs the cat is pushed back from), never on the grass, so nothing needs a collider and no path, pad or story spot is touched.
// Made with the place's life (skyreachlife.js, lazy with the world) and moved by its clock; reduced motion holds the kit's still frame; LOW keeps about half, LITE none (the kit's rule).
import * as P from './skyreachplan.js';
import { makeShrub, makeTreeCrown } from './natureplantwoody.js';
import { hash01 } from './hashmath.js';
import { createSkyLight } from './skyreachlight.js';
import { addSkyreachUndergrowth } from './skyreachundergrowth.js';

const RAD = Math.PI / 180;
const SEED = 41;
export const TREE_SPREAD = Object.freeze({ min: 1.0, max: 1.07 }); // how far out along the oval's own scale (1 = the rim's centre line, where the collider puffs are)
export const TREE_LIFT = 0.3; // the rim puffs are a metre tall: the trunk's foot sits in them
const SPRUCE = [0x2f6b4c, 0x3b7d58, 0x2a5f46, 0x4a8c66]; // blue-greens, a shade lighter than the usual spruce so they hold against the bright grass and the haze
const ALPENROSE_LEAF = [0x4a8c52, 0x5a9e58, 0x3d7c48];
const ALPENROSE_BLOOM = [0xe58fb0, 0xd9608f, 0xf0b8cf, 0xc94f7e];

// Each group: an island, the oval angle (degrees from east, clockwise as drawn from above: x = cos, z = sin) it grows round, and what grows there: [angle offset, kind, scale].
// Gaps between the groups are on purpose: the east lip (the pad's side) and a wide stretch each side of it stay open so the view along the path ends on sky and sea.
const GROUPS = Object.freeze([
  { isl: P.ISLAND_A, at: -64, plants: [[-5, 'spruce', 1.9], [4, 'spruce', 1.4], [10, 'rose', 2.6]] },
  { isl: P.ISLAND_A, at: 52, plants: [[0, 'spruce', 2.05], [8, 'rose', 2.4]] },
  { isl: P.ISLAND_A, at: 196, plants: [[0, 'spruce', 1.75], [-8, 'rose', 2.3]] },
  { isl: P.ISLAND_B, at: -118, plants: [[0, 'spruce', 1.6]] },
]);

/** Every plant's place on the rim. Seeded by position only: the same every walk. @returns {{ kind: 'spruce' | 'rose', x: number, z: number, scale: number, yaw: number }[]} */
export function skyreachTreeSpots() {
  /** @type {{ kind: 'spruce' | 'rose', x: number, z: number, scale: number, yaw: number }[]} */ const out = [];
  GROUPS.forEach((g, gi) => g.plants.forEach((plant, i) => {
    const [da, kind, scale] = /** @type {[number, string, number]} */ (plant);
    const a = (g.at + da) * RAD;
    const out01 = hash01(gi, i, SEED);
    const k = TREE_SPREAD.min + (TREE_SPREAD.max - TREE_SPREAD.min) * out01;
    const x = g.isl.x + Math.cos(a) * g.isl.rx * k;
    const z = g.isl.z + Math.sin(a) * g.isl.rz * k;
    out.push({ kind: /** @type {'spruce' | 'rose'} */ (kind), x, z, scale: scale * (0.92 + hash01(x, z, SEED + 3) * 0.16), yaw: hash01(x, z, SEED + 7) * Math.PI * 2 });
  }));
  return out;
}

/** Make the stand, add it to the scene, and ride the life's own update and dispose. @param {{ scene: import('three').Scene, tier?: import('./natureplantbase.js').PlantOptions['tier'], reducedMotion?: boolean }} ctx @param {{ update(dt: number, t: number, cat: { x: number, z: number }, ...rest: unknown[]): unknown, dispose(): void }} life */
export function addSkyreachTrees(ctx, life) {
  const spots = skyreachTreeSpots();
  const place = (/** @type {'spruce' | 'rose'} */ kind) => spots.filter((s) => s.kind === kind).map((s) => ({ x: s.x, z: s.z, y: TREE_LIFT, yaw: s.yaw, scale: s.scale }));
  const common = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const spruce = makeTreeCrown({ ...common, kind: 'conifer', placements: place('spruce'), colours: SPRUCE, trunk: 0x56402f });
  const rose = makeShrub({ ...common, blossom: true, placements: place('rose').map((p, i) => ({ ...p, colour: ALPENROSE_BLOOM[i % ALPENROSE_BLOOM.length] })), colours: ALPENROSE_LEAF });
  ctx.scene.add(spruce.object, rose.object);
  const light = createSkyLight(ctx.scene, ctx.tier, spots); // the near world's light and shade, laid under the stand (skyreachlight.js)
  const update = life.update;
  const dispose = life.dispose;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number }} */ cat, /** @type {unknown[]} */ ...rest) => {
    const r = update.call(life, dt, t, cat, ...rest);
    spruce.update(t, cat);
    rose.update(t, cat);
    return r;
  };
  life.dispose = () => {
    ctx.scene.remove(spruce.object, rose.object);
    spruce.dispose();
    rose.dispose();
    light.dispose();
    dispose.call(life);
  };
  addSkyreachUndergrowth(ctx, life); // the alpine meadow on the banks by the path (skyreachundergrowth.js): rides the same update and dispose
  return Object.assign(life, { trees: { spruce: spruce.stats, rose: rose.stats } });
}
