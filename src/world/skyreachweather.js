// Skyreach's WEATHER (beauty pass: water and weather). There is no water on a cloud island, so the weather is what a high ridge really has: the winged seeds of the spruce that stand on the rim,
// turning down on the wind, lying a while in the grass and being blown along it (spruce cones shed winged seeds on a dry mountain wind). Made with the nature kit (docs/nature-kit/water.md:
// makeDrift 'seed'): one draw, no light, no collider, no Points. Made with the place's life (skyreachlife.js, lazy with the world) and moved by its clock; reduced motion holds the kit's still
// frame; LOW keeps about half, LITE none (the kit's rule). Seeded only.
import { makeDrift } from './naturedrift.js';
import { skyreachTreeSpots } from './skyreachtrees.js';

const SEED = 59;
export const WEATHER_CAPS = Object.freeze({ drawCalls: 1, triangles: 2500 });
export const WIND = Object.freeze({ x: 0.55, z: -0.22 }); // from the west-south-west, along the path: the way the cloud bank leans
const SEEDS = [0xc9a66b, 0xb88a55, 0xd8bb82]; // spruce wings, a warm tan against the green
const CARRIED = Object.freeze([{ x: -7, z: -7, r: 3.5, height: 4 }, { x: -5, z: 7, r: 3.5, height: 4 }, { x: 3, z: -8, r: 3, height: 4 }]); // seed carried in over the lip from spruces beyond: it comes down on the grass either side of the path

/** The crowns the seeds come off: every spruce of the stand. @returns {{ x: number, z: number, r: number, height: number }[]} */
export function weatherSources() {
  return [...skyreachTreeSpots().filter((s) => s.kind === 'spruce').map((s) => ({ x: s.x, z: s.z, r: 4.5, height: 2.2 * s.scale })), ...CARRIED];
}

/** Make the weather, add it to the scene, and ride the life's own update and dispose. @param {{ scene: import('three').Scene, tier?: import('./natureplantbase.js').PlantOptions['tier'], reducedMotion?: boolean }} ctx @param {{ update(dt: number, t: number, cat: { x: number, z: number }, ...rest: unknown[]): unknown, dispose(): void }} life */
export function addSkyreachWeather(ctx, life) {
  const common = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const seeds = makeDrift({ ...common, kind: 'seed', sources: weatherSources(), count: 64, colors: SEEDS, size: 1.7, wind: WIND, ground: 0.07 });
  ctx.scene.add(seeds.object);
  const update = life.update;
  const dispose = life.dispose;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number }} */ cat, /** @type {unknown[]} */ ...rest) => {
    const r = update.call(life, dt, t, cat, ...rest);
    seeds.update(t, cat);
    return r;
  };
  life.dispose = () => {
    ctx.scene.remove(seeds.object);
    seeds.dispose();
    dispose.call(life);
  };
  return Object.assign(life, { weather: { seeds } });
}
