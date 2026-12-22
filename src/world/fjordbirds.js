// =============================================================================
// FJORD HARBOUR (beauty pass: birds and insects). Built from the nature kit (docs/nature-kit/birds.md), coloured and placed for this fjord, drawn in two groups (two draw calls, under 2,500 triangles):
//   birds   a drake common eider paddling on the water by the jetty (it dips and leaves a wake), and a white-tailed eagle circling high over the fjord, as the coast really has;
//   insects two butterflies and a bumblebee working the sea-pink (thrift) cushions on the west bank beside the shelf path (the ground pass's own cushions, fjordground.js).
// The kit's duck, soarer, butterfly and bee are used as they are; only the colours, sizes and places are this world's. Seeded; no random number, no clock of its own (T is the life's clock, still under
// reduced motion); nothing solid, no light, no shadow. LOW draws half of each group, LITE none. Part of the lazy stage (fjordstageb.js); createFjordLifeFull() wraps the life of fjordlife.js.
// =============================================================================
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects, BUTTERFLY_COLOURS } from './natureinsects.js';
import { Group } from 'three';
import { groundPlan } from './fjordground.js';
import { FJORDHARBOUR_GROUND, halfWidth, pathGap, fjordHarbourColliders } from './fjordharbourplan.js';

/** The drake common eider: white back and head, black belly, a pale green bill (the kit's duck). */
export const EIDER = Object.freeze({ size: 1.05, beak: { len: 0.07, depth: 0.02, curve: -0.04, wide: 1.2 }, colours: [0xf1efe6, 0x1d1f24, 0xe6eee2, 0x1d1f24], beakColour: 0xc4cc98, legColour: 0x7f8a70 });
/** The white-tailed eagle: dark brown, a pale head, a heavy yellow bill, wings held broad (the kit's soarer, larger). */
export const EAGLE = Object.freeze({ size: 0.8, span: 0.95, colours: [0x5b4a38, 0x6e5a44, 0xcdbfa6, 0x2e2a26], beakColour: 0xe3b93a, legColour: 0xe3b93a });
/** Where the eider paddles: the water in front of the jetty's left, inside the shallows' rocks. Where the eagle circles (home) and how high. */
export const WILD = Object.freeze({ eider: Object.freeze({ x: 3.6, z: 38.5, scale: 2.6 }), eagle: Object.freeze({ x: 0, z: 24, high: 13, scale: 2.2 }), water: 0.06, caps: Object.freeze({ birds: 2, insects: 3 }) });
/** Insect homes: two butterflies and a bee on the west bank's cushions, just off the shelf path (seeded by the ground pass's own plan). */
const BUTTERFLY_SPOTS = Object.freeze([[0, 0.9], [1, 0.9]]);

/** The cushions' flower heads [x, y, z]: the ones on the west bank (x < -17) first, so the bee's one flower is beside the path. */
export function flowerSites() {
  const c = groundPlan().cushions.map((p) => /** @type {number[]} */ ([p.x, 0.26 * p.s, p.z])), bank = c.filter((p) => p[0] < -17), rest = c.filter((p) => p[0] >= -17);
  return [...bank, ...rest];
}

/** May a bird stand or paddle at (x, z)? The eider: open water in front of the jetty only, 2.5 m inside the shore rocks. */
export function eiderOk(/** @type {number} */ x, /** @type {number} */ z) {
  return z > 28 && z < 40 && Math.abs(x) < halfWidth(z) - 2.5 && x > 1.8;
}

/** @typedef {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} Ctx */
export function createFjordWild(/** @type {Ctx} */ ctx) {
  const still = !!ctx.reducedMotion, quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0);
  const g = FJORDHARBOUR_GROUND, e = WILD.eider, a = WILD.eagle;
  const birds = makeBirds({
    birds: [{ kind: 'duck', x: e.x, z: e.z, y: 0, yaw: 2.6, scale: e.scale, look: EIDER }, { kind: 'soarer', x: a.x, z: a.z, y: a.high, yaw: 0, scale: a.scale, look: EAGLE }],
    seed: 41, quality, reducedMotion: still, ground: (x, z) => g.y(x, z), water: WILD.water, ok: eiderOk, name: 'fjord:birds',
  });
  const sites = flowerSites(), s0 = sites[0];
  const insects = makeInsects({
    insects: [...BUTTERFLY_SPOTS.map(([i, y], k) => ({ kind: /** @type {const} */ ('butterfly'), x: sites[i][0], z: sites[i][2], y, scale: 3, colours: [...BUTTERFLY_COLOURS[k ? 3 : 0]] })), { kind: /** @type {const} */ ('bee'), x: s0[0], z: s0[2], y: s0[1], scale: 3 }],
    sites, seed: 7, quality, reducedMotion: still, near: 30, name: 'fjord:insects',
  });
  const group = new Group(); group.name = 'fjord:wild'; group.add(birds.object, insects.object); ctx.scene.add(group);
  let T = 0, disposed = false;
  return {
    birds, insects,
    info: () => ({ triangles: birds.info.triangles + insects.info.triangles, drawCalls: birds.info.drawCalls + insects.info.drawCalls }),
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (disposed) return;
      if (!still) T += Math.min(dt, 0.1);
      birds.update(T, cat ?? null);
      insects.update(T, cat ?? null);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      ctx.scene.remove(group);
      birds.dispose(); insects.dispose();
    },
  };
}

/** The fjord's life with the birds and insects added: the one the lazy stage hands to the walk. */
export function createFjordLifeFull(/** @type {Ctx} */ ctx, /** @type {(c: Ctx) => ReturnType<typeof import('./fjordlife.js').createFjordLife>} */ makeLife) {
  const life = makeLife(ctx), wild = createFjordWild(ctx);
  return {
    ...life, wild,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); wild.update(dt, cat); },
    dispose() { life.dispose(); wild.dispose(); },
  };
}
// (kept for the contract: the colliders and paths the wild's places stay clear of)
export const wildClear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => pathGap(x, z) > r && !fjordHarbourColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r);
