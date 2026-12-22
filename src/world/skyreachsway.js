// Skyreach's WIND AND MOTION (beauty pass): tussocks of long meadow grass that stand in the island grass and lean and ripple in slow gusts travelling across the place, one wave
// for the whole stand (the nature kit's wind, docs/nature-kit/plants.md), so the flat green islands are not still when nothing is happening. The spruce and alpenrose on the rim
// (skyreachtrees.js) already move with the same wind; the grass was the biggest thing that did not. Mountain-meadow grass that really grows beside spruce and alpenrose: a tall
// fescue-like tussock, green at the root and straw at the tip. One instanced draw, no light, no collider (the grass is soft: the cat parts it), made with the place's life and moved by its clock.
// Seeded placement only (hash01), clear of the path, the pads, the story spots and the stones. Reduced motion holds the kit's still frame; LOW keeps about half; LITE none.
import * as P from './skyreachplan.js';
import { hash01 } from './hashmath.js';
import { createMesher, rgb, lerp3, stream, byHeight, arc } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { STONES } from './skyreachrock.js';

const SEED = 77;
const TAU = Math.PI * 2;
export const SWAY_CAPS = Object.freeze({ triangles: 500, draws: 1 });
const BLADES = 8;
const SWAY_GREEN = 0x5c9a46;

// Where the grass grows: [island, x, z of a patch, tussocks in it]. Wide of the path (z = 0) and well away from the flowers, Wisp, the pads, the bell and the cushion.
const PATCHES = Object.freeze([
  ['A', -7.5, 3.8, 3], ['A', -1.5, 4.6, 2], ['A', 3.6, -4.6, 2], ['A', 7.6, 4.6, 1], ['A', 10.4, -3.8, 1], ['B', 41.6, -3.8, 1],
].map((p) => Object.freeze(p)));
const KEEP_OFF = Object.freeze([...P.PADS, ...P.HOP_OFFS, ...P.FLOWER_SPOTS, P.BELL_SPOT, P.WISP_SPOT, P.CUSHION_SPOT, P.SKYREACH_SPAWN, P.SKYREACH_ARRIVE_B]);

/** @param {number} x @param {number} z */
function clear(x, z) {
  const isl = P.islandAt(x, z);
  if (!isl || ((x - isl.x) / isl.rx) ** 2 + ((z - isl.z) / isl.rz) ** 2 > 0.62) return false; // well inside the rim, out of the cloud bank
  if (Math.abs(z) < 2.8 && x > P.SKYREACH_SPAWN.x - 2 && x < P.PAD_A.x + 3) return false; // the path to the pad
  if (KEEP_OFF.some((k) => Math.hypot(x - k.x, z - k.z) < 3)) return false;
  return !STONES.some((s) => Math.hypot(x - /** @type {number} */ (s[1]), z - /** @type {number} */ (s[2])) < /** @type {number} */ (s[3]) + 0.9);
}

/** Every tussock's place. Seeded by position only: the same every walk. @returns {{ x: number, z: number, scale: number, yaw: number }[]} */
export function skyreachSwaySpots() {
  /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */ const out = [];
  PATCHES.forEach((patch, pi) => {
    const [, cx, cz, n] = /** @type {[string, number, number, number]} */ (patch);
    for (let i = 0; i < n; i++) {
      for (let tryNo = 0; tryNo < 12; tryNo++) { // a seeded nudge until the spot is clear (the first usually is)
        const a = hash01(pi * 7 + i, tryNo, SEED) * TAU, d = i === 0 && tryNo === 0 ? 0 : 0.7 + hash01(pi, i * 5 + tryNo, SEED + 1) * 0.9;
        const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        if (!clear(x, z)) continue;
        out.push({ x, z, scale: 1.1 + hash01(x, z, SEED + 3) * 0.4, yaw: hash01(x, z, SEED + 7) * TAU });
        break;
      }
    }
  });
  return out;
}

/** One tussock: eight arching blades from a root, each a ribbon of three bends that tapers to a point, green at the root and straw at the tip. @param {boolean} hi */
export function swayGeometry(hi) {
  const rnd = stream(SEED * 3 + 1), m = createMesher();
  const blades = hi ? BLADES : BLADES - 2;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * TAU * 1.618 + rnd() * 0.5, h = 0.5 + rnd() * 0.35, lean = h * (0.35 + rnd() * 0.55), r = 0.03 + rnd() * 0.07;
    const dx = Math.cos(a), dz = Math.sin(a);
    const base = rgb(SWAY_GREEN, 0.6 + rnd() * 0.12), tip = lerp3(rgb(SWAY_GREEN, 1.2), rgb(0xe0cf86, 1), 0.35 + rnd() * 0.45);
    m.ribbon(arc(h, lean, dx, dz, 4, dx * r, dz * r), (t) => 0.11 * (1 - t * t * 0.99) + 0.001, [-dz, dx], base, tip, byHeight(h * 0.95), 0);
  }
  return m.build();
}

/** Make the grass, add it to the scene, and ride the life's own update and dispose. @param {{ scene: import('three').Scene, tier?: import('./natureplantbase.js').PlantOptions['tier'], reducedMotion?: boolean }} ctx @param {{ update(dt: number, t: number, cat: { x: number, z: number }, ...rest: unknown[]): unknown, dispose(): void }} life */
export function addSkyreachSway(ctx, life) {
  const grass = assemble({
    kind: 'sway', seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion, colours: [SWAY_GREEN],
    placements: skyreachSwaySpots(), geometry: swayGeometry(tierName(ctx.tier) === 'high'), amp: 0.4, push: 0.18, reach: 0.8,
  });
  grass.object.name = 'skyreach:wind-sway';
  ctx.scene.add(grass.object);
  const update = life.update;
  const dispose = life.dispose;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number }} */ cat, /** @type {unknown[]} */ ...rest) => {
    const r = update.call(life, dt, t, cat, ...rest);
    grass.update(t, cat);
    return r;
  };
  life.dispose = () => {
    ctx.scene.remove(grass.object);
    grass.dispose();
    dispose.call(life);
  };
  return Object.assign(life, { sway: grass.stats });
}
