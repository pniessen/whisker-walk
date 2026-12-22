// Skyreach's UNDERGROWTH (beauty pass): a high alpine meadow on the banks beside the arrival and the path. Two drifts of the kit's meadow (broad grass with straw seed heads and small
// flowers in alpine colours: gentian blue, thrift pink, white, buttercup yellow, violet) fill the grass either side of the packed-earth path, and a drift of blue harebells stands among
// them. Mountain meadows really grow like this above the tree line: harebell, thrift, gentian and mountain buttercup in short grass among low stones.
// Nothing is on the path, a pad, a flower spot, Wisp, the spawn or a stone. Built with the nature kit (docs/nature-kit/plants.md): two instanced draws, no light, no collider.
// Seeded only; moved by the place's own clock through the life's update; reduced motion holds the kit's still frame; LOW keeps about half, LITE none.
import * as P from './skyreachplan.js';
import { STONES } from './skyreachrock.js';
import { tierName } from './natureplantbase.js';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { hash01 } from './hashmath.js';

const SEED = 53;
export const UNDERGROWTH_CAPS = Object.freeze({ triangles: 2500, drawCalls: 2 });
const BLOOM = [0x6f7fd8, 0xe27aa6, 0xf4f1ea, 0xf2cf3a, 0x8a6fc8]; // gentian blue, thrift pink, white, buttercup, violet
const GRASS = 0x6fae52;
const HAREBELL = [0x7b8fe0, 0x8f7fd0];

// The drifts: boxes on the banks, wide of the path (z = 0) and the spawn, clear of the pad, Wisp and the three sky-flowers.
const DRIFTS = Object.freeze([
  { minX: -6, maxX: 9, minZ: -4.5, maxZ: -2.1, count: 24 },
  { minX: -6, maxX: 9.5, minZ: 2.1, maxZ: 4.5, count: 24 },
]);

/** Open ground for a tuft or flower: on island A, off the path and spawn, clear of every keep-out and stone. @param {number} x @param {number} z */
export function undergrowthOk(x, z) {
  if (!P.insideIsland(P.ISLAND_A, x, z)) return false;
  if (Math.abs(z) < 1.9 && x < P.PAD_A.x + 2.5) return false; // the path and the strip beside it
  if (Math.hypot(x - P.SKYREACH_SPAWN.x, z - P.SKYREACH_SPAWN.z) < 3) return false;
  if (Math.hypot(x - P.PAD_A.x, z - P.PAD_A.z) < P.PAD_R + 1.4) return false;
  if (Math.hypot(x - P.WISP_SPOT.x, z - P.WISP_SPOT.z) < 1.9) return false;
  for (const f of P.FLOWER_SPOTS) if (Math.hypot(x - f.x, z - f.z) < 1.6) return false;
  for (const s of STONES) if (s[0] === 'A' && Math.hypot(x - /** @type {number} */ (s[1]), z - /** @type {number} */ (s[2])) < /** @type {number} */ (s[3]) * 1.3 + 0.3) return false;
  for (const c of P.SKYREACH_COLLIDERS) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.05) return false; // the bell posts and the corners' log and boulder
  return true;
}

const AREA = { minX: -6, maxX: 9.5, minZ: -4.5, maxZ: 4.5 };
const bank = (/** @type {number} */ x, /** @type {number} */ z) => undergrowthOk(x, z) && DRIFTS.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ);
const MEADOW = { area: AREA, ok: bank, count: DRIFTS.reduce((n, d) => n + d.count, 0), edge: 0.9, back: /** @type {[number, number]} */ ([0, 0]), colours: BLOOM, grass: GRASS, flowers: 0.8 };

/** Every tuft's place (the meadow's own seeded spots). */
export function undergrowthTufts() {
  return meadowPlacements({ ...MEADOW, seed: SEED });
}

/** Harebell places: a loose drift on the south bank, picked from the same open ground. @returns {{ x: number, z: number, scale: number }[]} */
export function harebellSpots() {
  /** @type {{ x: number, z: number, scale: number }[]} */ const out = [];
  for (let i = 0; i < 60 && out.length < 3; i++) {
    const a = hash01(i, 1, SEED + 5), b = hash01(i, 2, SEED + 5);
    const x = -3.2 + a * 6.4 + Math.sin(b * 6) * 0.8, z = 2.4 + b * 2.0;
    if (!bank(x, z) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.9)) continue;
    out.push({ x, z, scale: 1.05 + hash01(x, z, SEED + 9) * 0.35 });
  }
  return out;
}

/** Make the meadow, add it to the scene, and ride the life's own update and dispose. @param {{ scene: import('three').Scene, tier?: import('./natureplantbase.js').PlantOptions['tier'], reducedMotion?: boolean }} ctx @param {{ update(dt: number, t: number, cat: { x: number, z: number }, ...rest: unknown[]): unknown, dispose(): void }} life */
export function addSkyreachUndergrowth(ctx, life) {
  const common = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  /** @type {ReturnType<typeof makeMeadow>[]} */ const parts = [];
  if (tierName(ctx.tier) !== 'lite') { // the kit's meadow keeps a seventh on LITE; this pass is polish only, so LITE draws none
    parts.push(makeMeadow({ ...common, ...MEADOW }));
    parts.push(makeFlowers({ ...common, head: 'bell', placements: harebellSpots(), colours: HAREBELL }));
    ctx.scene.add(...parts.map((p) => p.object));
  }
  const update = life.update;
  const dispose = life.dispose;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number }} */ cat, /** @type {unknown[]} */ ...rest) => {
    const r = update.call(life, dt, t, cat, ...rest);
    for (const p of parts) p.update(t, cat);
    return r;
  };
  life.dispose = () => {
    for (const p of parts) { ctx.scene.remove(p.object); p.dispose(); }
    dispose.call(life);
  };
  return Object.assign(life, { undergrowth: parts.map((p) => p.stats) });
}
