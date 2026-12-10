// =============================================================================
// Appletree Farm's animals: the pure half (design:
// docs/superpowers/specs/2026-11-18-farm-design.md, step 2).
//
// Cows, goats, hens and chicks, a sheepdog and ducklings, as plain numbers:
// where each one is, which way it faces and what it is doing. No THREE, no
// DOM, no sound: src/farmanimals.js draws them and src/farmmodels.js is what
// they look like. Everything here can be run in a test for an hour of game
// time in a blink.
//
// THE RULES (the design's anti-goals, and test/farmsim.test.js holds each):
//   * Nothing is ever caught, hurt or eaten. None of these animals is in
//     critters.js at all, so no chase prompt, stalk or pounce can aim at one.
//   * Nothing frightens or chases the cat. The goat and the sheepdog come up
//     to her slower than she walks, and give up the moment she leaves.
//   * Nothing is frightened for longer than a flutter: a hen is back to
//     pecking within HEN.FLUTTER_TIME of being run past, a chick within
//     CHICK.SCATTER_TIME.
//   * A cow never startles, never leaves the pasture on her own and never
//     steps closer to anything solid than COW.CLEAR, so a cat on her back is
//     never carried into a wall or out of bounds.
//
// PER DEVICE. Like every critter (critters.js), these animals are simulated
// on each device and nothing about them is sent to a co-walker. Their dice
// are their own seeded stream, never the walk's.
//
// Headings: `yaw` turns a model whose nose is at +z, so a step forward is
// (sin yaw, cos yaw).
// =============================================================================
import { mulberry32, seedFromCode } from './rng.js';
import { COW, createTrail, dist } from './farmsimcore.js';
import { createCows } from './farmcows.js';
import { createGoats } from './farmgoats.js';
import { createFlock } from './farmflock.js';
import { createDog } from './farmdog.js';
import { createDucklings } from './farmducklings.js';

// Everything that used to be defined here is still importable from here.
export * from './farmsimcore.js';

// =============================================================================
// THE SIMULATION
// =============================================================================
// createFarmSim(area, { seed }) → the animals of one walk.
//   area   src/world/farm.js's record: anchors, colliders, bounds, waters.
//
// step(dt, cat, env) moves everything one frame on.
//   cat   { x, z, speed, running, inWater, perched, jumping, riding, fx, fz }
//           running   zoomies or a pounce: faster than a trot
//           inWater   wading or swimming
//           perched   on any perch (a cow's back counts)
//           riding    the id of the cow she is on, or null
//           jumping   in the air this frame (a pounce or a hop up)
//           fx, fz    the way she faces
//   env   { ducks: [{ x, z }] }   the pond's ducks (critters.js's), for the ducklings
// After a step, `events` holds what happened in it (the caller plays sounds
// and shows toasts) and `nudge` the head-butt's small push, or null.
export function createFarmSim(area, /** @type {{ seed?: string }} */ { seed = 'farm-animals' } = {}) {
  const rng = mulberry32(seedFromCode(String(seed)));
  const A = area.anchors;
  const colliders = (area.colliders ?? []).filter((/** @type {{ rock?: boolean }} */ c) => !c.rock); // the goats hop about on the boulders: solid for cats only
  const bounds = area.bounds;
  const waters = area.waters ?? [];
  const events = [];
  const between = (a, b) => a + rng() * (b - a);
  const ctx = { A, rng, between, colliders, bounds, waters, events };

  // The order below is the order the dice are drawn in: cows, goats, hens and
  // chicks, then the dog and the ducklings. Do not reorder.
  const cowSim = createCows(ctx);
  const goatSim = createGoats({ ...ctx, setNudge: (n) => { sim.nudge = n; } });
  const { cows } = cowSim;
  const { goats } = goatSim;
  const catTrail = createTrail();
  const flock = createFlock({ ...ctx, catTrail });
  const { hens, chicks } = flock;
  const { dog, stepDog } = createDog(ctx);
  const duck = createDucklings({ ...ctx, catTrail });
  const { ducklings } = duck;

  const all = [...cows, ...goats, ...hens, ...chicks, dog, ...ducklings];
  const jobCow = cows[0];

  const sim = {
    cows, goats, hens, chicks, dog, ducklings, all, jobCow,
    events,
    nudge: /** @type {{ dx: number, dz: number } | null} */ (null),
    cowRoute: cowSim.cowRoute,
    get ducklingsWithCat() { return duck.withCat(); },

    step(dt, cat, env = {}) {
      events.length = 0;
      sim.nudge = null;
      if (!(dt > 0)) return;
      const step = Math.min(dt, 0.1); // a long frame is not a long stride
      catTrail.push(cat.x, cat.z);
      for (const cow of cows) {
        cow.ridden = cat.riding === cow.id;
        cowSim.stepCow(cow, step, cat);
        cow.perch.x = cow.x;
        cow.perch.z = cow.z;
      }
      goatSim.tickHello(step);
      for (const g of goats) goatSim.stepGoat(g, step, cat);
      for (const h of hens) flock.stepHen(h, step, cat);
      for (const c of chicks) flock.stepChick(c, step, cat);
      stepDog(step, cat);
      duck.stepDucklings(step, cat, env);
    },

    // A meow at `pos`: every cow in earshot lifts her head and looks, and the
    // nearest one moos. Returns that cow, or null.
    meow(pos) {
      let nearest = /** @type {(typeof cows)[number] | null} */ (null);
      let best = /** @type {number} */ (COW.MOO_RANGE);
      for (const cow of cows) {
        const d = dist(pos, cow);
        if (d >= COW.MOO_RANGE) continue;
        if (!cow.follow) { cow.mode = 'look'; cow.timer = COW.LOOK_TIME; cow.target = null; cow.lookAt = { x: pos.x, z: pos.z }; }
        if (d < best && cow.mooCool <= 0) { best = d; nearest = cow; }
      }
      if (nearest) { nearest.mooCool = 1.5; events.push({ type: 'moo', id: nearest.id }); }
      return nearest;
    },

    // ---- step 3's hooks (each species' own, in its module) ---------------------
    ...cowSim.hooks,
    ...flock.hooks,
    ...goatSim.hooks,
  };
  return sim;
}
