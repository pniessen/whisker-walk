// ANDEAN TERRACES: THE BIRDS AND INSECTS (a beauty pass), built from the shared nature kit (naturebirds.js, natureinsects.js; docs/nature-kit/birds.md). Lazy: it is part of the life stage, never of start-up.
//   * Three rufous-collared sparrows (the kit's songbird: grey head, rufous collar) hop about the first terrace by the start's path, at their true size: the commonest small bird of the high Andes.
//   * ONE Andean condor (the kit's soarer, black, a bare grey head) rides a slow circle low over the steps, about 4 to 5 m up and 12 m from the path's start, so a child sees it from the first view; never a swoop (the design's rule for condors). Its white neck ruff and white wing bars are this world's own small shapes (terracescondormarks.js: the kit has no mark colour), riding the kit's own wing and neck vertices. The flat painted condors the life once drew are gone.
//   * A white-and-yellow butterfly (a pierid, as found at 3,000 m) and a bumblebee work the quinoa plumes on the high terrace, where the plants are in flower.
// Seeded placement only (hash01), each home on its own terrace, clear of every collider, the pool and the stairs. Four draws (the sparrows on the kit's lean body, since at 14 cm nobody sees the difference; the condor; its marks; the insects), about 3,100 triangles. The wall behind this pass: the contract test's cap, raised from 2,500 to 3,125 (1.25 times). LOW draws half, the bare tier none, reduced motion holds one still frame.
// No collider, no light, no shadow; they only look up at the cat and flutter off when she comes near (nothing is chased or hurt). The sound is the world's own wind.
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import * as P from './terracesplan.js';
import { makeCondorMarks } from './terracescondormarks.js';
import { quinoaPlan } from './terracesquinoa.js';

const GROUND = P.createTerracesGround();
const COLS = P.terracesColliders();
/** The rufous-collared sparrow: a streaked brown back, a pale belly, a grey head, a dark brown wing and tail end. True size (the kit's songbird is a 12 cm bird; this look is a little larger, as the real one is). */
export const SPARROW = Object.freeze({ size: 1.25, colours: [0x8a6a4a, 0xd2cabb, 0x7f8187, 0x5e4630], beakColour: 0x9a8a66, legColour: 0xb89a7a });
/** The Andean condor: the kit's soarer, black with a bare grey head and an ivory beak, big (about 3 m across) and slow. Its white marks are terracescondormarks.js's. */
export const CONDOR = Object.freeze({ size: 2.6, span: 0.92, roam: 2.8, speed: 2.0, colours: [0x1d1b1a, 0x2a2725, 0x8d8078, 0x161514], beakColour: 0xdcd5be, legColour: 0x6b625c });
/** Where the three sparrows feed together: one terrace (T1, east of the start's path), a spot each, a hand apart (jittered by a hash, never twice the same). */
export const HOMES = Object.freeze([
  Object.freeze({ kind: 'songbird', look: SPARROW, x: 3.1, z: 21.2, y: 0, scale: 1 }),
  Object.freeze({ kind: 'songbird', look: SPARROW, x: 3.9, z: 20.6, y: 0, scale: 1 }),
  Object.freeze({ kind: 'songbird', look: SPARROW, x: 3.5, z: 21.9, y: 0, scale: 1 }),
]);
/** The condor rides a slow circle high over the high terrace's back (y: how high it flies), far from the path: it never swoops and never comes near. */
export const CONDOR_HOME = Object.freeze({ kind: 'soarer', look: CONDOR, x: 0, z: 5, y: 4.6, scale: 1 });
/** The insects are drawn over twice life size (as the kit's own butterflies are), so a child notices them from the path. */
export const INSECT_COUNT = Object.freeze({ butterflies: 2, bees: 1 });

/** The birds' places, the condor's, the insects' places and flower sites (pure, same every time). */
export function terracesBirdPlan() {
  const birds = HOMES.map((h, i) => {
    const x = h.x + (hash01(i, 1, 301) - 0.5) * 0.3, z = h.z + (hash01(i, 2, 301) - 0.5) * 0.3;
    return { kind: h.kind, look: h.look, x, z, y: GROUND.y(x, z), yaw: hash01(i, 3, 301) * 6.28, scale: h.scale };
  });
  const condor = { ...CONDOR_HOME };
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
  return { birds, condor, insects, sites };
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
  const ground = (/** @type {number} */ x, /** @type {number} */ z) => GROUND.y(x, z);
  // The kit's 'low' body is the lean one and it keeps every other bird (indices 0, 2, 4...): so the three sparrows sit at 0, 2 and 4 with a spare between (dropped, never built), and on the lower tier only the first goes in.
  const spare = plan.birds[0], b = plan.birds;
  const sparrows = makeBirds({ birds: quality === 'high' ? [b[0], spare, b[1], spare, b[2]] : quality === 'low' ? [b[0]] : [], seed: 31, quality: quality === 'lite' ? 'lite' : 'low', reducedMotion, ground, ok: birdMayLand, name: 'terraces:birds' });
  const condor = makeBirds({ birds: [plan.condor], seed: 5, quality, reducedMotion, name: 'terraces:condor' }); // (no ground: its height is its own, over the steps)
  const marks = makeCondorMarks({ group: condor, look: CONDOR, low: quality === 'low' });
  const insects = makeInsects({ insects: plan.insects, sites: plan.sites, seed: 7, quality, reducedMotion, near: 30, name: 'terraces:insects' });
  scene.add(sparrows.object, condor.object, insects.object);
  if (marks.object) scene.add(marks.object);
  let T = 0;
  return {
    birds: sparrows, condor, insects, marks,
    cost: () => ({ draws: sparrows.info.drawCalls + condor.info.drawCalls + insects.info.drawCalls + marks.info.drawCalls, triangles: sparrows.info.triangles + condor.info.triangles + insects.info.triangles + marks.info.triangles }),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (!reducedMotion) T += Math.min(dt, 0.1);
      const c = cat ? { x: cat.x, z: cat.z } : null;
      sparrows.update(T, c); condor.update(T, c); marks.update(); insects.update(T, c);
    },
    dispose() { scene.remove(sparrows.object, condor.object, insects.object); marks.dispose(); sparrows.dispose(); condor.dispose(); insects.dispose(); },
  };
}
