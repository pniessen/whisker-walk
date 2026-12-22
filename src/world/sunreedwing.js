// =============================================================================
// SUNREED, the wings (a beauty pass: birds and insects). What really lives where a desert meets a river valley: little egrets picking along the edge of the bean field (the Nile valley's everyday white
// bird, always where there is wet green ground) and sulphur, painted-lady and white butterflies working the bean rows' blossom. Built from the shared nature kit (naturebirds.js, natureinsects.js): ONE draw
// call for the birds, ONE for the insects, 2,480 triangles at most on HIGH (about half on LOW, nothing on LITE). Placement is seeded (hash01), off every path and collider; the kit moves them from the life's
// clock and keeps them still under reduced motion. Nothing is hunted or caught; an egret lifts away when the cat comes close and walks back. Part of the lazy stage (sunreedlife.js builds it); no clock, no Math.random.
// =============================================================================

import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import * as P from './pyramidsplan.js';

/** The little egret: the kit's wader, snow white, a black bill and black legs, plumper in the body than a heron so it reads from the path. */
const EGRET = Object.freeze({ size: 0.82, girth: 0.092, colours: [0xf6f3ec, 0xfdfbf6, 0xf6f3ec, 0xe4dfd3], beak: { len: 0.14, depth: 0.015, curve: 0.02, wide: 0.9 }, beakColour: 0x26221f, legColour: 0x2b2622 });
/** Butterflies: a sulphur yellow, a painted-lady orange, and a white (the kit's own colour sets). */
const BUTTERFLIES = Object.freeze([[0xf3d84a, 0x6b5a1e, 0xe8742a], [0xe8742a, 0x2a1810, 0xf4efe0], [0xf5f3ea, 0x23201c, 0x23201c]]);

/** The bean field the egrets feed at: the south one, a little wider than its rows, so a bird can step off the mounds. */
const FEED = Object.freeze({ minX: P.BEAN_FIELDS[0].minX - 1, maxX: P.BEAN_FIELDS[0].maxX + 2, minZ: P.BEAN_FIELDS[0].minZ - 1.5, maxZ: P.BEAN_FIELDS[0].maxZ - 1 });
const SOLIDS = P.pyramidsColliders();

/** True on one of the bean rows' mounds (sunreedstageb.js draws them every 1.1 m from the field's minZ + 0.8, 0.3 m wide): an egret stands between them, never in one. */
const onRow = (/** @type {number} */ x, /** @type {number} */ z) => {
  const f = P.BEAN_FIELDS[0], k = (z - (f.minZ + 0.8)) / 1.1;
  return x > f.minX + 0.4 && x < f.maxX - 0.4 && z > f.minZ && Math.abs(k - Math.round(k)) * 1.1 < 0.3;
};

/** True where a bird may stand: in its feeding ground, clear of every path, every solid circle (with a body's room), the bean mounds and the water. */
export function feedOk(/** @type {number} */ x, /** @type {number} */ z) {
  return !onRow(x, z) && x > FEED.minX && x < FEED.maxX && z > FEED.minZ && z < FEED.maxZ && P.pathGap(x, z) > 0.9 && !P.inWater(x, z) && !SOLIDS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7);
}

/** The bean rows' tops: the blossom the butterflies visit ([x, y, z], seeded along each row's length). Both fields, nearest rows first. */
export function beanSites(seed = 1) {
  /** @type {number[][]} */ const out = [];
  for (const f of P.BEAN_FIELDS) {
    for (let z = f.minZ + 0.8; z < f.maxZ - 0.4; z += 1.1) {
      const half = (f.maxX - f.minX - 1) / 2 - 0.4, cx = (f.minX + f.maxX) / 2;
      out.push([cx + (hash01(z, seed, 61) * 2 - 1) * half, 0.34, z]);
    }
  }
  return out;
}

/** The first seeded spot (inside the box) that is clear and at least `apart` metres from every spot already taken. */
function pick(/** @type {number} */ seed, /** @type {number} */ salt, /** @type {number[]} */ box, /** @type {{ x: number, z: number }[]} */ taken, apart = 3) {
  for (let i = 0; i < 120; i++) {
    const x = box[0] + hash01(i, seed, salt) * (box[1] - box[0]), z = box[2] + hash01(i, seed, salt + 1) * (box[3] - box[2]);
    if (feedOk(x, z) && Math.hypot(x - P.PYRAMIDS_SPAWN.x, z - P.PYRAMIDS_SPAWN.z) > 4.5 && taken.every((t) => Math.hypot(x - t.x, z - t.z) > apart)) return { x, z, yaw: hash01(i, seed, salt + 2) * 6.28 };
  }
  return { x: FEED.minX + 3, z: FEED.maxZ - 2, yaw: 0 };
}

/** Where everything starts (pure: same seed, same plan): the two egrets (the first at the field's near edge, by the path), the butterflies' homes and the blossom they work. */
export function wingPlan(seed = 1) {
  const first = pick(seed, 51, [13.5, 17, 26.8, 28.6], []);
  const second = pick(seed, 71, [12.5, 17.5, 30, 34], [first], 3.2);
  const sites = beanSites(seed);
  const near = sites.filter((s) => s[2] > 0); // the south field, the one by the spawn: the butterflies live where the walk passes
  const homes = [0, 2, 4].map((i) => { const s = near[i % near.length]; return { x: s[0], z: s[2], y: s[1] }; });
  return { egrets: [first, second], homes, sites };
}

/** The birds and the insects, in the scene. `tier.rung`: the game's quality rung (LOW halves, LITE draws none); under reduced motion each holds one still frame. */
export function createSunreedWing(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0), reducedMotion = !!ctx.reducedMotion;
  const plan = wingPlan(1);
  const birds = makeBirds({
    birds: plan.egrets.map((e, i) => ({ kind: 'wader', x: e.x, z: e.z, y: 0, yaw: e.yaw, scale: i ? 1.5 : 1.7, look: EGRET })),
    seed: 17, quality, reducedMotion, ground: () => 0, ok: feedOk, name: 'sunreed:birds',
  });
  const insects = makeInsects({ insects: plan.homes.map((h, i) => ({ kind: 'butterfly', x: h.x, z: h.z, y: h.y, scale: 3, colours: [...BUTTERFLIES[i]] })), sites: plan.sites, seed: 9, quality, reducedMotion, near: 26, name: 'sunreed:butterflies' });
  ctx.scene.add(birds.object, insects.object);
  return {
    birds, insects, plan,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { birds.update(t, cat); insects.update(t, cat); },
    /** Triangles and draw calls of everything this pass added. */
    info: () => ({ triangles: birds.info.triangles + insects.info.triangles, drawCalls: birds.info.drawCalls + insects.info.drawCalls }),
    dispose() { birds.dispose(); insects.dispose(); },
  };
}
