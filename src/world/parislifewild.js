// THE ZINC QUAYS: THE WILD ANIMALS (a beauty pass). Two kinds that truly live in a river town's plane-tree squares and gravel gardens, drawn by the shared nature kit (natureanimals.js, docs/nature-kit/animals.md): red
// SQUIRRELS (plane trees are their park trees) at the first quay tree and in the carousel garden, and a brown HEDGEHOG (gardens, the edge of a square at golden hour) on the square's paving by the spawn path.
// Each stands 1 to 4 m off a path, in a colour that stands out from the pale stone and gravel, never in water, never against a wall, a tree or a job spot; they look up at the cat, move a little way off and go back to
// their round (the kit does the motion). Seeded by the kit only; same seed, same animals. HIGH draws all three (about 2,400 triangles), LOW the two squirrels, LITE none; reduced motion holds one frame. ONE merged
// mesh, one draw call, no light, no collider, nothing see-through. The kit comes from the lazy stage c (parisstagec.js, in ST.c); nothing here runs at start-up.
import * as THREE from 'three';
import * as P from './parisplan.js';
import * as L from './parislifeplan.js';
import { ST } from './parisstages.js';

/** The three places: kind, spot, and which way each faces (a side view to the path reads best). LOW keeps the first and the third. */
export const WILD = Object.freeze([
  Object.freeze({ kind: 'squirrel', x: -5, z: 11.9, yaw: 1.9, scale: 2.4 }), // the quay's paving, a few steps from the first plane tree and 1.4 m off the quay path
  Object.freeze({ kind: 'hedgehog', x: -2.7, z: 22.5, yaw: 1.2, scale: 2.4, look: Object.freeze({ coat: 0x6e5236, belly: 0xd6bf9a }) }), // on the square's paving, 1.2 m off the square path
  Object.freeze({ kind: 'squirrel', x: -12.2, z: -24.4, yaw: 1.4, scale: 2.4 }), // the garden, under its plane trees
]);

const B = P.PARIS_BOUNDS;
/** @type {{ x: number, z: number, r: number }[] | null} */ let solid = null;
/** Spots the story and the jobs use, kept clear (3 m). */
const SPOTS = () => [...P.PARIS_POIS, L.ZINC.spot, L.BAKER_CAT.spot, ...L.PIGEONS.map((p) => p.spot), ...L.SPARROWS.map((p) => p.spot), L.JOB_BOX.end, L.JOB_CART.start, L.JOB_CART.end, ...L.JOB_BOX.boxes];

/** Where a wild animal may stand or step: on the quay's paving (z 11.5 to 35) or in the garden (z -33 to -15), dry, 0.5 m off a path, clear of every collider, tree and bench, and 3 m from a story or job spot. */
export function wildFree(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < B.minX + 3 || x > B.maxX - 3) return false;
  const quay = z > 11.5 && z < B.maxZ - 2, garden = z < -15 && z > B.minZ + 3;
  if (!quay && !garden) return false;
  if (P.inWater(x, z) || P.pathGap(x, z) < 0.5) return false;
  solid ??= P.quaysColliders();
  if (solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7)) return false;
  if (Math.hypot(x - P.CAROUSEL.x, z - P.CAROUSEL.z) < P.CAROUSEL.r + 1) return false;
  return !SPOTS().some((s) => Math.hypot(x - s.x, z - s.z) < 3);
}

/** The kit's tier for the game's tier record: lite when bare, low on a low rung, else high. */
export function wildTier(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  const W = ST.c;
  if (!W || tier?.bare) return /** @type {const} */ ('lite');
  const t = W.animalTier(tier?.rung ?? 0);
  return tier?.name === 'low' && t === 'high' ? /** @type {const} */ ('low') : t;
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the wild animals to the place's life: one mesh into the scene, their clock into the life's update. Returns the same life, grown. @template {{ dispose: () => void }} T */
export function addWild(/** @type {T} */ given, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const life = /** @type {Life} */ (/** @type {unknown} */ (given));
  const scene = ctx?.scene, W = ST.c, still = !!ctx?.reducedMotion, quality = wildTier(ctx?.tier);
  const none = { object: new THREE.Group(), update() {}, dispose() {}, info: Object.freeze({ count: 0, triangles: 0, drawCalls: 0 }), animals: /** @type {import('./natureanimalmove.js').Animal[]} */ ([]) };
  const wild = W && scene ? W.makeAnimals({ animals: WILD.map((a) => ({ ...a })), seed: 17, quality, reducedMotion: still, ground: P.PARIS_GROUND.y, ok: wildFree, name: 'paris:wild' }) : none;
  if (scene) scene.add(wild.object);
  let T = 0;
  const base = life.update;
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    base(dt, t, cat);
    if (!still) T += Math.min(dt, 0.1);
    wild.update(T, cat ?? null);
  }
  const dispose = life.dispose;
  Object.assign(life, {
    update,
    wild,
    dispose() { scene?.remove(wild.object); wild.dispose(); dispose(); },
  });
  return /** @type {T & { wild: typeof wild }} */ (/** @type {unknown} */ (life));
}
