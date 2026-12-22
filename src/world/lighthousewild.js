// =============================================================================
// LIGHTHOUSE POINT: THE WILD ANIMALS (beauty pass, 2026-12-22). Three real animals of a rocky, rock-pooled coast, made with the shared nature kit (natureanimals.js,
// docs/nature-kit/animals.md): two OTTERS on the cove's sand above the tideline, working the pools' edge for a meal (a coast otter really does), and a RABBIT on the headland's clifftop turf
// by the keeper's path (rabbits live on every sea-cliff lawn). One merged skin for all three: one draw call, about 2,350 triangles near, about half on LOW, none on LITE. They look about, nibble, groom,
// sit up, and step a little way off when she comes near; clock-driven from the walk's own time, seeded, no random number, no light, no collider. Reduced motion holds one still frame.
// Part of the story stage (lighthousestagestory.js), so the kit never loads at start-up. The cat's own drawing and the game's gulls and crabs are untouched.
// =============================================================================

import * as THREE from 'three';
import { makeAnimals, animalTier } from './natureanimals.js';
import { POOLS, PLATEAU_Y, BOAT, LIGHTHOUSE_BOUNDS as BOUNDS, LIGHTHOUSE_BOXES, LIGHTHOUSE_COLLECTIBLES, KITTEN_SPOTS } from './lighthouseplan.js';
import { PLATEAU_PATH_LINES } from './lighthouseparts.js';

export const WILD_SEED = 7;
/** Where each one lives: the cove's sand (otters, 3 to 4 m off the way up the beach) and the plateau's turf (the rabbit, 3 m off the path to the tower). Metres, `yaw` 0 faces +z. */
export const WILD_ANIMALS = Object.freeze([
  Object.freeze({ kind: 'otter', x: 15.5, z: 30.4, yaw: -2.5, scale: 1.6 }),
  Object.freeze({ kind: 'otter', x: 12.7, z: 34.2, yaw: 2.3, scale: 1.5 }),
  Object.freeze({ kind: 'rabbit', x: -21.9, z: -3.7, yaw: 1.2, scale: 1.5 }),
]);
/** The kit's coats here: a dark wet-brown otter with a pale throat on pale sand; a sandy-fawn rabbit with a pale belly on dark turf. */
const LOOKS = Object.freeze({ otter: Object.freeze({ colours: [0x4d3524, 0xcdb99a] }), rabbit: Object.freeze({ colours: [0xa8865e, 0xeadfcb] }) });

/** @param {number} x @param {number} z @param {number} pad @returns {boolean} true when (x, z) is within `pad` of a plateau path */
const nearPath = (x, z, pad) => PLATEAU_PATH_LINES.some(([pts, w]) => /** @type {number[][]} */ (pts).some((p, i, a) => {
  if (!i) return false;
  const [x0, z0] = a[i - 1], dx = p[0] - x0, dz = p[1] - z0, k = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (x0 + k * dx), z - (z0 + k * dz)) < /** @type {number} */ (w) / 2 + pad;
}));

/** Where an animal may step: inside the rim, out of every pool, the colliders, the boat and the cliff path, off the plateau's paths. */
export function wildFree(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number, r: number }[]} */ colliders = []) {
  if (x < BOUNDS.minX + 3 || x > 30 || z < BOUNDS.minZ + 3 || z > BOUNDS.maxZ - 3) return false;
  if (POOLS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 1.1)) return false;
  if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8)) return false;
  if (Math.hypot(x - BOAT.x, z - BOAT.z) < 3) return false;
  if (KITTEN_SPOTS.some((k) => Math.hypot(x - k.x, z - k.z) < 2.5) || LIGHTHOUSE_COLLECTIBLES.some((k) => Math.hypot(x - k.x, z - k.z) < 1.5) || LIGHTHOUSE_BOXES.some((k) => Math.hypot(x - k.x, z - k.z) < 1.5)) return false;
  return !(z > 12 && z < 20 && x < 0) && !nearPath(x, z, 0.7);
}

export function createLighthouseWild(/** @type {{ scene?: THREE.Scene, ground?: { y: (x: number, z: number) => number } | null, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null, colliders?: unknown }} */ ctx) {
  const { scene, ground = null, colliders = [] } = ctx;
  const rung = ctx.tier?.rung ?? 0, want = animalTier(rung);
  const quality = ctx.tier?.bare ? 'lite' : ctx.tier?.name === 'low' && want === 'high' ? 'low' : want;
  const circles = /** @type {{ x: number, z: number, r: number }[]} */ (Array.isArray(colliders) ? colliders : []).filter((c) => Number.isFinite(c?.r));
  const animals = WILD_ANIMALS.map((a) => ({ ...a, look: LOOKS[/** @type {'otter' | 'rabbit'} */ (a.kind)] }));
  const wild = makeAnimals({ animals, seed: WILD_SEED, quality, reducedMotion: !!ctx.reducedMotion, ground: ground ? (x, z) => ground.y(x, z) : (_x, z) => (z < 4 ? PLATEAU_Y : 0), ok: (x, z) => wildFree(x, z, circles), name: 'lighthouse:wild' });
  wild.object.userData.noMerge = true;
  wild.object.traverse((/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; });
  scene?.add(wild.object);
  return {
    object: wild.object, info: wild.info, animals: wild.animals,
    /** @param {number} t the walk's clock @param {{ x: number, z: number } | null} cat her spot, or null */
    update(t, cat = null) { wild.update(t, cat ? { x: cat.x, z: cat.z } : null); },
    dispose() { scene?.remove(wild.object); wild.dispose(); },
  };
}
