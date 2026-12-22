// =============================================================================
// HARVEST HOLLOW (beauty pass: birds and insects). What really lives in a New England-style autumn orchard and harvest field, built from the shared nature kit (naturebirds.js, natureinsects.js):
// an American robin working the orchard grass (robins gather on windfall fruit and grass in autumn), a crow by the scarecrow on the pumpkin patch's edge (crows come to every harvest field), a red admiral
// butterfly and a honeybee at the windfall apples (both feed on fermenting fallen fruit when the flowers are over). Two kit groups = two draws, about 2,450 triangles; LOW draws half, LITE none; under reduced
// motion each holds its first frame. Where each one may stand is a seeded search, clear of paths and colliders. Part of the lazy stage (hollowlife.js); nothing here runs at start-up. No Math.random, no clock.
// =============================================================================

import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects, BUTTERFLY_COLOURS } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import * as P from './hollowplan.js';

/** The robin: grey-brown back, brick-orange breast, darker head, yellow beak (the kit's songbird). */
export const ROBIN = Object.freeze({ size: 2.8, colours: [0x6f665a, 0xd0622a, 0x4a463f, 0x4f483f], beakColour: 0xe2b43c, legColour: 0x6b5238 });
/** The crow: the kit's crow, glossy blue-black. */
export const CROW = Object.freeze({ size: 1.8, colours: [0x1d1e27, 0x2a2b35, 0x1d1e27, 0x121319], beakColour: 0x2a2a30, legColour: 0x2a2a30 });
/** Where each one is looked for first (the robin in the orchard between the west path's trees; the crow in the open ground beside the scarecrow). */
export const HOMES = Object.freeze({ robin: Object.freeze({ x: -11.4, z: 1.9 }), crow: Object.freeze({ x: 15, z: -1.5 }) });

const ROUND = (/** @type {number} */ v) => Math.round(v * 100) / 100;
/** Spots a bird must stay off: every collider's circle (grown by `margin`) and the paths; and everything must stay inside the bounds. */
export function faunaOk(/** @type {number} */ x, /** @type {number} */ z, margin = 0.5) {
  const B = P.HOLLOW_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (P.pathGap(x, z) < 0.4) return false;
  return !colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + margin);
}
const colliders = P.hollowColliders();

/** The nearest open spot to `home` (a seeded spiral search), so a change to the plan never leaves a bird in a trunk. */
export function openNear(/** @type {{ x: number, z: number }} */ home, /** @type {number} */ salt) {
  for (let k = 0; k < 60; k++) {
    const a = hash01(k, salt, 71) * Math.PI * 2, r = k * 0.12;
    const x = ROUND(home.x + Math.cos(a) * r), z = ROUND(home.z + Math.sin(a) * r);
    if (faunaOk(x, z, 0.8)) return { x, z };
  }
  return { x: home.x, z: home.z };
}

/** The windfall apples (the same three under each tree as hollowstageb.js draws), as flower-like sites [x, y, z] for the insects. */
export function windfalls() {
  /** @type {number[][]} */ const out = [];
  for (const t of P.orchardTrees()) {
    for (let a = 0; a < 3; a++) {
      const ang = hash01(t.x, t.z, 100 + a) * Math.PI * 2, rr = 0.9 + hash01(t.x, t.z, 110 + a) * 1.1;
      out.push([ROUND(t.x + Math.cos(ang) * rr), 0.28, ROUND(t.z + Math.sin(ang) * rr)]);
    }
  }
  return out;
}

/** The whole plan, as data (a test reads it): the birds' and insects' places. */
export function faunaPlan() {
  const robin = openNear(HOMES.robin, 1), crow = openNear(HOMES.crow, 2);
  const sites = windfalls();
  const near = (/** @type {number} */ tx, /** @type {number} */ tz) => sites.filter((s) => Math.hypot(s[0] - tx, s[2] - tz) < 4);
  const butterflySites = near(-12, 3), beeSites = near(-18, 3);
  return Object.freeze({
    birds: [{ kind: 'songbird', ...robin, yaw: 1.2, look: ROBIN }, { kind: 'crow', ...crow, yaw: -2.0, look: CROW }],
    insects: [
      { kind: /** @type {'butterfly'} */ ('butterfly'), x: butterflySites[0][0], z: butterflySites[0][2], y: 0.3, scale: 2.6, colours: [...BUTTERFLY_COLOURS[4]] },
      { kind: /** @type {'bee'} */ ('bee'), x: beeSites[0][0], z: beeSites[0][2], y: 0.3, scale: 2.2 },
    ],
    sites: [...butterflySites, ...beeSites],
  });
}

/** The kit's two groups for the hollow. `quality`: 'high' | 'low' | 'lite'. */
export function createHollowFauna(/** @type {{ reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const still = !!ctx.reducedMotion;
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0);
  const plan = faunaPlan();
  const birds = makeBirds({ birds: plan.birds, seed: 31, quality, reducedMotion: still, ok: (x, z) => faunaOk(x, z, 0.5), name: 'hollow:birds' });
  const insects = makeInsects({ insects: plan.insects, sites: plan.sites, seed: 7, quality, reducedMotion: still, name: 'hollow:insects' });
  return {
    objects: [birds.object, insects.object],
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { birds.update(t, cat ?? null); insects.update(t, cat ?? null); },
    birds, insects,
    info: () => ({ triangles: birds.info.triangles + insects.info.triangles, drawCalls: birds.info.drawCalls + insects.info.drawCalls }),
    dispose() { birds.dispose(); insects.dispose(); },
  };
}
