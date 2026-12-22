// ALPINE VILLAGE, beauty pass "water and weather". There is no open water on this slope (the fountain's own water is drawn already), so the weather is the pass: thin pools of morning mist lying
// in the hollows of the lawn south of the village (the nature kit's makeMist, five patches), and the winged seeds of the west grove's spruces spiralling down and blown east along the grass (the kit's
// makeDrift, kind 'seed': spruce cones really do shed winged seeds in the wind). Two kit builders, two draws, about 700 triangles. Placed by seed only, clear of every path and collider.
// The kit's mist and drift each read ONE ground height, and this lawn climbs 12 cm a metre: so the mist lies in a narrow band of the slope (z about 31 to 34) and the seeds come off the spruces
// that stand within two metres of one contour (z about 30) and are blown along it (x only), so both stay on the grass. Reduced motion holds the kit's still frame; LOW draws half; LITE none.
// Part of the lazy stage (alpinestageb.js wraps the life); nothing here runs at start-up.
import { makeMist } from './naturedriftmist.js';
import { makeDrift } from './naturedrift.js';
import * as P from './alpineplan.js';
import { stoneRung } from './alpinestone.js';
import { hash01 } from './hashmath.js';
/** @import * as THREE from 'three' */

const SEED = 0x57a1;
const SOLID = P.ALPINE_COLLIDERS();
const MIST_AT = Object.freeze([[-12, 33, 3.4], [-22, 33.5, 3], [7, 33.5, 3.2], [10.5, 31, 2.8], [-31, 33, 3], [23, 33, 3]]); // the lawn's hollows beside the lane, on one contour
export const MIST_Z = 32.5; // the one height the mist lies at is the ground here
export const SEED_Z = 30.2; // the one height the seeds settle at is the ground here

/** The mist's patches: the table, nudged by a seeded hair and kept only where no path or solid thing is within the patch (so mist never veils a lane or a trunk). Same every time. */
export function alpineMistPatches() {
  return MIST_AT.map(([x, z, r], i) => ({ x: Math.round((x + (hash01(i, 3, 91) - 0.5)) * 100) / 100, z: Math.round((z + (hash01(i, 5, 91) - 0.5)) * 100) / 100, r }))
    .filter((p) => P.pathGap(p.x, p.z) > p.r * 0.3 && SOLID.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + 0.4));
}

/** The spruces the seeds come off: the plan's own spruces of the west grove that stand on the contour. */
export function alpineSeedSources() {
  return P.slopeTrees().filter((t) => t.x < -40 && Math.abs(t.z - SEED_Z) < 1.2).map((t) => ({ x: t.x, z: t.z, r: 1.6, height: Math.round(t.s * 330) / 100 }));
}

/** The weather's kit pieces: a mist and a seed drift (each one draw call; none at LITE). */
export function createAlpineWeather(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: Parameters<typeof stoneRung>[0] }} */ ctx) {
  const tier = /** @type {{ bare?: boolean } | null | undefined} */ (ctx.tier)?.bare ? 'lite' : stoneRung(ctx.tier), reducedMotion = !!ctx.reducedMotion, base = { seed: SEED, tier, reducedMotion };
  const mist = makeMist({ ...base, patches: alpineMistPatches(), y: P.slopeY(0, MIST_Z) - 0.05, height: 1.5, color: 0xe3ecf0, alpha: 0.6 });
  const seeds = makeDrift({ ...base, kind: 'seed', sources: alpineSeedSources(), count: 40, size: 1.6, colors: [0xcbb27e, 0xb89b66, 0xdac79a], wind: { x: 0.7, z: 0 }, ground: P.slopeY(0, SEED_Z) });
  const pieces = [mist, seeds];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; p.object.userData.noCast = true; p.object.castShadow = false; ctx.scene.add(p.object); }
  return { pieces, mist, seeds, update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); }, dispose() { for (const p of pieces) { p.object.parent?.remove(p.object); p.dispose(); } } };
}

/** Wraps the world's life: the weather is added and moves with the life's own clock (still under reduced motion), and goes with it. @template {{ dispose: () => void, update?: (dt: number, t: number, cat?: { x: number, z: number }) => void }} T */
export function withWeather(/** @type {T} */ life, /** @type {Parameters<typeof createAlpineWeather>[0]} */ ctx) {
  const weather = createAlpineWeather(ctx), done = life.dispose, step = life.update;
  let clock = 0;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, ...rest) => {
    step?.call(life, dt, t, cat);
    if (!ctx.reducedMotion) clock += Math.min(dt, 0.1);
    weather.update(clock, cat);
  };
  life.dispose = () => { weather.dispose(); done.call(life); };
  return life;
}
