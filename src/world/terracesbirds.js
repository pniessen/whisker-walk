// ANDEAN TERRACES: THE BIRDS AND INSECTS (a beauty pass), built from the shared nature kit (naturebirds.js, natureinsects.js; docs/nature-kit/birds.md). Lazy: it is part of the life stage, never of start-up.
//   * A mountain caracara (the kit's crow: dark, a white belly and tail end, bare yellow legs) walks the second terrace: in the real Andes it follows the llama herds and picks over the grazed ground.
//   * A rufous-collared sparrow (the kit's songbird: grey head, rufous collar) hops about the fourth terrace by the pen, the commonest small bird of the high Andes.
//   * A white-and-yellow butterfly (a pierid, as found at 3,000 m) and a bumblebee work the quinoa plumes on the high terrace, where the plants are in flower.
// Seeded placement only (hash01), each home on its own terrace, clear of every collider, the pool and the stairs. Two groups: two draws, 2,456 triangles at most. LOW draws half, the bare tier none, reduced motion holds one still frame.
// No collider, no light, no shadow; they only look up at the cat and flutter off when she comes near (nothing is chased or hurt). The sound is the world's own wind.
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import * as P from './terracesplan.js';
import { quinoaPlan } from './terracesquinoa.js';

const GROUND = P.createTerracesGround();
const COLS = P.terracesColliders();
/** The mountain caracara: dark back and head, pale belly, a white band at the tail's end, a pale beak, yellow legs. A little bigger than a crow. */
export const CARACARA = Object.freeze({ size: 1.15, beak: { len: 0.055, depth: 0.02, curve: 0.2, wide: 0.9 }, colours: [0x2b2724, 0xe4dfd2, 0x2b2724, 0xf0ede4], beakColour: 0xcdc8b2, legColour: 0xe3b23a });
/** The rufous-collared sparrow: a streaked brown back, a pale belly, a grey head, a dark brown wing and tail end. */
export const SPARROW = Object.freeze({ size: 1.25, colours: [0x8a6a4a, 0xd2cabb, 0x7f8187, 0x5e4630], beakColour: 0x9a8a66, legColour: 0xb89a7a });
/** Where each bird lives: a terrace and a spot on it (jittered by a hash, never twice the same). */
export const HOMES = Object.freeze([
  Object.freeze({ kind: 'crow', look: CARACARA, x: 9, z: 5.5, y: 1.2, scale: 2.6 }), // T2, east of the vizcacha's wall
  Object.freeze({ kind: 'songbird', look: SPARROW, x: 3.4, z: 21, y: 0, scale: 3.4 }), // T1, east of the start's path
]);
/** The birds are drawn over twice life size (as the kit's own butterflies are), so a child notices them from the path. */
export const INSECT_COUNT = Object.freeze({ butterflies: 2, bees: 1 });

/** The birds' places and the insects' places and flower sites (pure, same every time). */
export function terracesBirdPlan() {
  const birds = HOMES.map((h, i) => {
    const x = h.x + (hash01(i, 1, 301) - 0.5) * 1.2, z = h.z + (hash01(i, 2, 301) - 0.5) * 1.2;
    return { kind: h.kind, look: h.look, x, z, y: GROUND.y(x, z), yaw: hash01(i, 3, 301) * 6.28, scale: h.scale };
  });
  const plants = quinoaPlan(false);
  const sites = plants.map((p) => [p.x, P.TERRACE_LEVELS[4] + p.h, p.z]);
  const at = (/** @type {number} */ k) => plants[Math.floor(hash01(k, 4, 302) * plants.length)];
  const b = at(0), e = at(1);
  /** @type {import('./natureinsects.js').InsectOptions['insects']} */
  const insects = [
    { kind: 'butterfly', x: b.x, z: b.z, y: P.TERRACE_LEVELS[4] + b.h, colours: [0xf3efd8, 0x4a4635, 0xf0c338], scale: 2.6 },
    { kind: 'butterfly', x: at(2).x, z: at(2).z, y: P.TERRACE_LEVELS[4] + at(2).h, colours: [0xf1d54a, 0x5a4a22, 0xe9e2c8], scale: 2.6 },
    { kind: 'bee', x: e.x, z: e.z, y: P.TERRACE_LEVELS[4] + e.h, scale: 2.6 },
  ];
  return { birds, insects, sites };
}

/** Where a bird may land: on its own terrace's level, off every collider, off the pool and the stairs' ground (the level test keeps it to the flat). */
export function birdMayLand(/** @type {number} */ x, /** @type {number} */ z) {
  if (Math.hypot(x - P.POOL.x, z - P.POOL.z) < P.POOL.r + 0.8) return false;
  const y = GROUND.y(x, z);
  if (y === P.PIT) return false;
  if (!P.TERRACE_LEVELS.some((l) => Math.abs(l - y) < 0.01)) return false; // a stair or the bridge is a slope or a bridge
  if (P.SLABS.every((k) => x < k.x0 + 1 || x > k.x1 - 1 || z < k.z0 + 1 || z > k.z1 - 1 || Math.abs(k.y - y) > 0.01)) return false; // a metre in from every edge
  return !COLS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5);
}

/** @param {{ scene: import('three').Object3D, tier?: { bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} ctx */
export function createTerracesBirds({ scene, tier = null, reducedMotion = false }) {
  const quality = tier?.bare ? 'lite' : birdTier(tier?.rung ?? 0);
  const plan = terracesBirdPlan();
  const birds = makeBirds({ birds: plan.birds, seed: 31, quality, reducedMotion, ground: (x, z) => GROUND.y(x, z), ok: birdMayLand, name: 'terraces:birds' });
  const insects = makeInsects({ insects: plan.insects, sites: plan.sites, seed: 7, quality, reducedMotion, near: 30, name: 'terraces:insects' });
  scene.add(birds.object, insects.object);
  let T = 0;
  return {
    birds, insects,
    cost: () => ({ draws: birds.info.drawCalls + insects.info.drawCalls, triangles: birds.info.triangles + insects.info.triangles }),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (!reducedMotion) T += Math.min(dt, 0.1);
      const c = cat ? { x: cat.x, z: cat.z } : null;
      birds.update(T, c); insects.update(T, c);
    },
    dispose() { scene.remove(birds.object, insects.object); birds.dispose(); insects.dispose(); },
  };
}
