// FLOATING MARKET: BIRDS AND INSECTS (the nature kit's builders, coloured and placed for this canal). The two egrets that stood on the near rail as plain tubes and balls become the kit's wader: a great egret,
// white, a long S-shaped neck, a yellow dagger bill, dark legs, stalking the short grass behind the near walkway (where egrets really feed in a warm wet place), looking round, flushing a little way further
// into the grass when the cat comes close and coming back when she is gone. (On the rail posts the kit would have to flush them over the water, which is no place to land, so they live on the grass.) Two
// dragonflies hover and dart over the open water between the roofs of the boats (a canal in a warm wet place has them all day). The design names only egrets, the one kingfisher and the one duck family,
// so no other bird is added (and no gulls); the existing kingfisher and duck family are untouched. No flowers are drawn in this world, so no bee or butterfly is added. Look only: ONE merged mesh for the
// birds and ONE for the insects (two draw calls), no collider, no light, no shadow pass, nothing see-through; same seed, same flock (no Math.random, no clock read: the walk's own time comes in through
// update); reduced motion holds one still frame (the egret standing, a dragonfly hovering); LOW draws about half, LITE none. Part of the lazy stage (floatingmarketstageb.js wraps the life slot with
// addBirds); nothing here runs at start-up.
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import * as P from './floatingmarketplan.js';

/** The pass's own ceiling: the egrets and the dragonflies together stay under 2,500 triangles (high). */
export const BIRDS = Object.freeze({ maxTriangles: 2500, seed: 41 });

/** The great egret: all white, a long yellow dagger bill, dark legs and feet, a little taller than the kit's wader. */
const EGRET = Object.freeze({ size: 1.15, neck: 0.5, beak: { len: 0.17, depth: 0.0165, curve: 0.02, wide: 0.9 }, colours: [0xf4f4ee, 0xfbfbf6, 0xf6f6f0, 0xdfe0d8], beakColour: 0xe4b92f, legColour: 0x2a2a26 });
/** The dragonflies: a blue body with a dark band and green eyes, and a warm red one. */
const BLUE = Object.freeze([0x2e7fd4, 0x1c3b66, 0x3aa86a]), RED = Object.freeze([0xc9402e, 0x5a2218, 0x6a8a3a]);

/** Where each one lives: egrets on the grass behind the near walkway (5 m from the plank lane, clear of every palm), dragonflies over open water, above the boats' roofs (1.6 m). Pure data. */
export function birdsPlan() {
  return {
    egrets: [{ x: -17, z: 16, yaw: 1.2 }, { x: 2, z: 16.5, yaw: 4.6 }],
    dragonflies: [{ x: -13, z: 6.8, y: 2.0, colours: BLUE }, { x: 11, z: 6.6, y: 2.2, colours: RED }],
  };
}

const palms = P.palms();
/** Where an egret may stand: the grass behind the near walkway, well off the planks (at least 1.8 m past the lane's edge) and every palm trunk (never on a path, in the water or on a collider). */
export const egretOk = (/** @type {number} */ x, /** @type {number} */ z) => z >= 14.2 && z <= 21 && x > -33 && x < 33 && !palms.some((p) => Math.hypot(x - p.x, z - p.z) < 0.3 * p.s + 1.2);

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** 'lite' (bare, or the game's rung 6 and up): none; 'low' (rung 3 and up, a low tier, no shadows): about half; else 'high'. */
export function birdsLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare) return 'lite';
  const t = birdTier(tier.rung ?? 0);
  return t === 'high' && (tier.name === 'low' || tier.shadows === false) ? 'low' : t;
}

/** The flock and the insects for a level (not yet in any scene). */
export function makeMarketBirds(/** @type {'high' | 'low' | 'lite'} */ level, reducedMotion = false) {
  const plan = birdsPlan();
  const flock = makeBirds({ birds: plan.egrets.map((e) => ({ kind: 'wader', x: e.x, z: e.z, y: 0, yaw: e.yaw, scale: 1.35 })), look: EGRET, seed: BIRDS.seed, quality: level, reducedMotion, ok: egretOk, name: 'floatingmarket:egrets' });
  const bugs = makeInsects({ insects: plan.dragonflies.map((d) => ({ kind: 'dragonfly', x: d.x, z: d.z, y: d.y, scale: 3.2, colours: [...d.colours] })), seed: BIRDS.seed + 1, quality: level, reducedMotion, name: 'floatingmarket:dragonflies' });
  return { flock, bugs, triangles: flock.info.triangles + bugs.info.triangles, drawCalls: flock.info.drawCalls + bugs.info.drawCalls };
}

/** Wraps the life: the kit's egrets stand on the grass (the old rail egrets are hidden while a new one is drawn), and the dragonflies fly over the canal. */
export function addBirds(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} */ life, /** @type {{ tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = birdsLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  if (level === 'lite' || !life.group) return life;
  const set = makeMarketBirds(level, still);
  life.group.add(set.flock.object, set.bugs.object);
  const hidden = /** @type {import('three').Object3D[]} */ ([]);
  for (let i = 0; i < 2; i++) { const o = life.group.getObjectByName(`floatingmarket:egret:${i}`); if (o) { o.visible = false; hidden.push(o); } } // (both old egrets go; at LOW the one kit egret has the grass to itself)
  let T = 0, done = false;
  return {
    ...life,
    flock: set.flock,
    bugs: set.bugs,
    birdStats: Object.freeze({ triangles: set.triangles, drawCalls: set.drawCalls }),
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ at) {
      life.update(dt, t, at);
      if (done || still) return;
      T += Math.min(dt, 0.1);
      set.flock.update(T, at);
      set.bugs.update(T, at);
    },
    dispose() {
      if (done) return;
      done = true;
      for (const o of hidden) o.visible = true;
      set.flock.dispose();
      set.bugs.dispose();
      life.dispose();
    },
  };
}
