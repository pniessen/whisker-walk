// Skyreach's WEATHER (beauty pass: water and weather). There is no water on a cloud island, so the weather is what a high ridge really has: wet cloud that spills in soft low wisps over the
// lip of the grass, and the winged seeds of the spruce that stand on the rim, turning down on the wind, lying a while in the grass and being blown along it (spruce cones shed winged seeds on a dry
// mountain wind). Made with the nature kit (docs/nature-kit/water.md: makeMist, makeDrift 'seed'): two draws, no light, no collider, no Points. Made with the place's life (skyreachlife.js, lazy
// with the world) and moved by its clock; reduced motion holds the kit's still frame; LOW keeps about half, LITE none (the kit's rule). Seeded only.
import * as P from './skyreachplan.js';
import { makeMist, makeDrift } from './naturewater.js';
import { skyreachTreeSpots } from './skyreachtrees.js';

const SEED = 59;
const RAD = Math.PI / 180;
export const WEATHER_CAPS = Object.freeze({ drawCalls: 2, triangles: 2500 });
export const WIND = Object.freeze({ x: 0.55, z: -0.22 }); // from the west-south-west, along the path: the way the cloud bank leans
const SEEDS = [0xc9a66b, 0xb88a55, 0xd8bb82]; // spruce wings, a warm tan against the green
const CARRIED = Object.freeze([{ x: -7, z: -7, r: 3.5, height: 4 }, { x: -5, z: 7, r: 3.5, height: 4 }, { x: 3, z: -8, r: 3, height: 4 }]); // seed carried in over the lip from spruces beyond: it comes down on the grass either side of the path

// [island, angle in degrees from east (x = cos, z = sin), how far in along the oval (1 = the rim's centre line)]: the wisps lie on the lip and spill both ways. The east lip, the path and the pads stay clear.
/** @type {readonly (readonly [typeof P.ISLAND_A | typeof P.ISLAND_B, number, number])[]} */
const WISPS = Object.freeze([
  [P.ISLAND_A, 100, 0.74], [P.ISLAND_A, 150, 0.76], [P.ISLAND_A, 232, 0.74], [P.ISLAND_A, 300, 0.74], [P.ISLAND_B, 110, 0.7], [P.ISLAND_B, 225, 0.7],
]);

/** Where the mist lies: seeded by the plan only, the same every walk. @returns {{ x: number, z: number, r: number }[]} */
export function weatherPatches() {
  return WISPS.map(([isl, deg, k], i) => ({ x: isl.x + Math.cos(deg * RAD) * isl.rx * k, z: isl.z + Math.sin(deg * RAD) * isl.rz * k, r: 4 + (i % 3) * 0.5 }));
}

/** The crowns the seeds come off: every spruce of the stand. @returns {{ x: number, z: number, r: number, height: number }[]} */
export function weatherSources() {
  return [...skyreachTreeSpots().filter((s) => s.kind === 'spruce').map((s) => ({ x: s.x, z: s.z, r: 4.5, height: 2.2 * s.scale })), ...CARRIED];
}

/** Make the weather, add it to the scene, and ride the life's own update and dispose. @param {{ scene: import('three').Scene, tier?: import('./natureplantbase.js').PlantOptions['tier'], reducedMotion?: boolean }} ctx @param {{ update(dt: number, t: number, cat: { x: number, z: number }, ...rest: unknown[]): unknown, dispose(): void }} life */
export function addSkyreachWeather(ctx, life) {
  const common = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const mist = makeMist({ ...common, patches: weatherPatches(), y: 0.1, height: 1.3, alpha: 0.5, color: 0xdfeaf7 });
  const seeds = makeDrift({ ...common, kind: 'seed', sources: weatherSources(), count: 64, colors: SEEDS, size: 1.7, wind: WIND, ground: 0.07 });
  ctx.scene.add(mist.object, seeds.object);
  const update = life.update;
  const dispose = life.dispose;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number }} */ cat, /** @type {unknown[]} */ ...rest) => {
    const r = update.call(life, dt, t, cat, ...rest);
    mist.update(t, cat);
    seeds.update(t, cat);
    return r;
  };
  life.dispose = () => {
    ctx.scene.remove(mist.object, seeds.object);
    mist.dispose();
    seeds.dispose();
    dispose.call(life);
  };
  return Object.assign(life, { weather: { mist, seeds } });
}
