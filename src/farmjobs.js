// =============================================================================
// Appletree Farm's jobs and discoveries: the pure half (design:
// docs/superpowers/specs/2026-11-18-farm-design.md, step 3).
//
// Four jobs and six things to find, as plain numbers on top of the animals'
// simulation (src/farmsim.js). No THREE, no DOM, no sound, no save:
// src/farmanimals.js draws what is here, src/farmrewards.js pays for it and
// game/walk.js says the lines (src/farmwords.js).
//
// THE RULES (the design's anti-goals; test/farmjobs.test.js holds each):
//   * A job is a row of states, 'offer' -> 'active' -> ... -> 'done'. Nothing
//     ever leads back from a later state to an earlier one, and NO state has
//     a clock: a job waits for the cat for as long as she likes. JOB_STATES
//     below is the whole table.
//   * Nothing is caught, hurt or eaten. The grain-store mice are not in
//     critters.js at all (no stalk, no pounce can aim at one): a cat that
//     comes near sends one home through its hole, however she arrives.
//   * Nothing chases or frightens the cat, and no animal is frightened: the
//     goat with the hat is playing. It skips ahead while the cat is near,
//     waits whenever she is not, is a little slower on every leg, and at the
//     last stop it simply lets itself be caught.
//   * The goat with the hat only ever stands on its route, which is checked
//     to be inside the bounds, clear of everything solid and out of the water.
//
// PER DEVICE, like the animals: nothing here is sent to a co-walker.
// =============================================================================
import { mulberry32, seedFromCode } from './rng.js';
import { polyline } from './farmsim.js';
import { dist, pt } from './farmjobutil.js';
import { createFarmGoat, goatRoute } from './farmgoat.js';
import { createFarmFinds } from './farmfinds.js';

import { FARM_JOB_IDS, FARM_FIND_IDS, jobJournalId, findJournalId, FARM_JOURNAL_TYPES, JOB_STATES, FARM_HAT_ID, FARM_HAT_KIND, JOB } from './farmjobids.js';

import { jobGate } from './jobgate.js';

export { goatRoute };
export { FARM_JOB_IDS, FARM_FIND_IDS, jobJournalId, findJournalId, FARM_JOURNAL_TYPES, JOB_STATES, FARM_HAT_ID, FARM_HAT_KIND, JOB } from './farmjobids.js';


const OF_EVENT = /** @type {Record<string, string>} */ ({ chick: 'chicks', cow: 'cow', goat: 'goat', mouse: 'mice' }); // an event's first word: the job it is progress of
// One job at a time (jobgate.js): each farm job's handle on the walk's gate. keep(): an event of a job under way is progress, so its claim stays fresh.
function farmGates() {
  const of = Object.fromEntries(FARM_JOB_IDS.map((id) => [id, jobGate(`farm-${id}`)]));
  return {
    of,
    see(/** @type {unknown} */ session) { for (const id of FARM_JOB_IDS) of[id].see(session); },
    keep(/** @type {{ type: string }[]} */ events, /** @type {Record<string, string>} */ state) {
      for (const e of events) { const id = OF_EVENT[e.type.split('-')[0]]; if (id && state[id] !== 'offer' && state[id] !== 'done') of[id].take(); }
    },
  };
}

// Where the four lost chicks wait: three sets, each four spots round the
// yard, on open ground a calm cat can walk to. A walk's seed picks one.
export const CHICK_SPOT_SETS = Object.freeze([
  Object.freeze([pt(-4.6, 8.9), pt(7.6, -8.4), pt(11.8, -6.2), pt(-13.4, 4.4)]),   // the well, the bales, the tractor shed, the bench
  Object.freeze([pt(-2.8, -8.2), pt(3.4, 7.6), pt(11.6, 14.6), pt(-12.4, 16.2)]),  // the barn doors, the puddle, the milking shed, the beans
  Object.freeze([pt(1.4, 16), pt(-8.6, 12.6), pt(-8.4, -11.6), pt(9.4, 3)]),       // the lane, the box, the barn's west wall, the yard
]);

// Where each grain-store mouse sits, and the way it runs home: along the
// store's front (or out of the alley beside it) to the hole in the wall.
export function mouseRuns(/** @type {Pick<import('./types/nia15d').FarmJobAnchors, 'grainStoreHole' | 'grainStoreHoleFront'>} */ A) {
  const hole = A.grainStoreHole;
  const front = A.grainStoreHoleFront;
  const laneX = front.x + 0.15;
  const south = hole.z + 1.5; // the alley between the grain store and the milking shed
  const home = [pt(front.x + 0.3, hole.z), pt(hole.x, hole.z)];
  return Object.freeze([
    [pt(laneX - 0.35, hole.z - 5.0), pt(laneX, hole.z - 3), ...home],          // by the sacks' far end
    [pt(hole.x - 0.45, hole.z - 3.35), pt(laneX, hole.z - 2.2), ...home],      // tucked in beside a sack
    [pt(hole.x - 0.4, hole.z - 0.95), ...home],                                // by the door
    [pt(hole.x + 2.1, south), pt(laneX, south), ...home],                      // in the alley
    [pt(hole.x + 4.9, south - 0.1), pt(laneX, south), ...home],                // deeper in the alley
  ].map((run) => Object.freeze(run)));
}

// =============================================================================
// createFarmJobs(area, sim, { seed }) → the jobs and finds of one walk.
//   area   world/farm.js's record
//   sim    farmsim.js's createFarmSim(area): the job cow, the chicks, the goat
//
// step(dt, cat) moves everything one frame on; AFTER sim.step.
//   cat   farmsim's cat, and
//           y     how high she stands (a perch's height, else 0)
//           hat   true while the farmer's hat is in her mouth
// `takeEvents()` hands over what has happened since it was last asked (in a
// step, or when E did something), oldest first:
//   { type: 'job-start' | 'job-done', job }
//   { type: 'chick-found' } { type: 'chick-home', n }
//   { type: 'cow-milk' }               the cow is at the shed and the saucer is out
//   { type: 'goat-skip', leg } { type: 'goat-drop', x, z }
//   { type: 'mouse-run', id } { type: 'mouse-out', n }
//   { type: 'find', id }               the cat is at a discovery (every visit; the caller pays once)
//   { type: 'owl-peek' } { type: 'apple-drop', n } { type: 'apple-thud' } { type: 'apple-bat' }
//   { type: 'hat-on' } { type: 'hat-off' }
// =============================================================================
export function createFarmJobs(/** @type {{ anchors: object, colliders?: object[], bounds?: object, waters?: object[], jobFlags?: object }} */ area, /** @type {ReturnType<typeof import('./farmsim.js').createFarmSim>} */ sim, /** @type {{ seed?: string }} */ { seed = 'farm-jobs' } = {}) {
  const rng = mulberry32(seedFromCode(String(seed)));
  const A = /** @type {import('./types/nia15d').FarmJobAnchors} */ (area.anchors);
  const colliders = area.colliders ?? [];
  const bounds = area.bounds;
  const waters = area.waters ?? [];
  const events = /** @type {import('./types/nia15d').FarmJobEvent[]} */ ([]), gate = farmGates(), gates = gate.of;
  const state = { chicks: 'offer', cow: 'offer', goat: 'offer', mice: 'offer' };
  const order = /** @type {import('./types/nia15d').FarmJobId[]} */ ([]); // the jobs under way, the newest last (for the HUD's one line)
  const advance = (/** @type {import('./types/nia15d').FarmJobId} */ id, /** @type {string} */ to) => {
    const row = JOB_STATES[id];
    if (row.indexOf(to) <= row.indexOf(state[id])) return false; // only ever to the right
    state[id] = to;
    if (to === 'active') { order.push(id); events.push({ type: 'job-start', job: id }); }
    if (to === 'done') {
      const i = order.indexOf(id);
      if (i >= 0) order.splice(i, 1);
      events.push({ type: 'job-done', job: id }); gates[id].drop();
    }
    return true;
  };

  // ---- 1. round up the chicks ------------------------------------------------
  const chickSpots = CHICK_SPOT_SETS[Math.floor(rng() * CHICK_SPOT_SETS.length)];
  const chicks = { home: 0, found: false, in: new Set() };
  function stepChicks() {
    if (state.chicks !== 'active') return;
    for (const c of sim.chicks) {
      if (chicks.in.has(c.id)) continue;
      if (c.following) {
        // found: from now on it waits wherever the cat leaves it, never back where it hid
        if (c.placed) { c.placed.x = c.x; c.placed.z = c.z; }
        if (!chicks.found) { chicks.found = true; events.push({ type: 'chick-found' }); }
        if (sim.chickAtCoop(c.id) && sim.coopChick(c.id)) {
          chicks.in.add(c.id);
          chicks.home = chicks.in.size;
          events.push({ type: 'chick-home', n: chicks.home });
        }
      }
    }
    // all four inside (the last hop finished): out they come, to their mother
    if (chicks.in.size >= JOB.CHICKS && sim.chicks.every((c) => c.hidden)) {
      for (const c of sim.chicks) sim.homeChick(c.id);
      advance('chicks', 'done');
    }
  }

  // ---- 2. bring the cow in ---------------------------------------------------
  const saucer = Object.freeze({ x: A.milkingShedDoor.x - 0.7, z: A.milkingShedDoor.z + 0.6 }); // on the grass before the shed door, clear of the churns
  function stepCow() {
    if (state.cow === 'active' && sim.jobCow.follow?.arrived && advance('cow', 'milk')) events.push({ type: 'cow-milk' });
  }

  // ---- 3. catch the goat ------------------------------------------------------
  const { goat, hat, hatGoat, route, routePoints, stops, stepGoatCall } = createFarmGoat({ A, area, sim, state, events, advance });

  // ---- 4. barn mouser --------------------------------------------------------
  const mice = mouseRuns(A).map((run, i) => {
    const line = polyline(run);
    return { id: `barn-mouse-${i + 1}`, type: 'barnmouse', line, s: 0, x: run[0].x, z: run[0].z, yaw: rng() * Math.PI * 2, mode: 'hidden', moving: false, walked: 0 };
  });
  let miceOut = 0;
  function stepMice(/** @type {number} */ dt, /** @type {import('./types/nia15d').FarmJobCat} */ cat) {
    if (state.mice !== 'active') return;
    for (const m of mice) {
      m.moving = false;
      if (m.mode === 'idle' && dist(cat, m) < JOB.MOUSE_FLEE) {
        m.mode = 'run';
        events.push({ type: 'mouse-run', id: m.id });
      }
      if (m.mode !== 'run') continue;
      m.s = Math.min(m.line.length, m.s + JOB.MOUSE_SPEED * dt);
      const p = m.line.at(m.s);
      m.walked += Math.hypot(p.x - m.x, p.z - m.z);
      m.x = p.x; m.z = p.z; m.yaw = p.yaw; m.moving = true;
      if (m.s >= m.line.length) {
        m.mode = 'gone';
        miceOut += 1;
        events.push({ type: 'mouse-out', n: miceOut });
      }
    }
    if (miceOut >= mice.length) advance('mice', 'done');
  }

  // ---- the finds ---------------------------------------------------------------
  const finds = createFarmFinds({ A, area, sim, rng, events });
  const { loftY, at2, owl, loft, scarecrow, apples, find, stepFinds } = finds;

  const onGround = (/** @type {import('./types/nia15d').FarmJobCat} */ cat) => !cat.perched && !cat.inWater;
  const jobs = {
    state, events, chicks, chickSpots, saucer, goat, hat, hatGoat, route, routePoints, stops, mice, owl, loft, scarecrow, apples,
    get miceOut() { return miceOut; },

    takeEvents() { gate.keep(events, state); return events.splice(0, events.length); }, see: gate.see,

    step(/** @type {number} */ dt, /** @type {import('./types/nia15d').FarmJobCat} */ cat) {
      if (!(dt > 0)) return;
      const step = Math.min(dt, 0.1);
      // the hat follows the mouth: picked up, or put down wherever she likes
      if (state.goat === 'hat') {
        if (cat.hat) hat.at = 'cat';
        else if (hat.at === 'cat') { hat.at = 'ground'; hat.x = cat.x; hat.z = cat.z; }
      }
      stepChicks();
      stepCow();
      stepGoatCall();
      stepMice(step, cat);
      stepFinds(step, cat);
    },

    // Couch play's cat two (src/coop/finds.js): the ground half of what a walker does here. It scares a mouse out and
    // reaches the eggs, by its OWN edges (at2), so two cats on the same find are one find (the caller pays by key). The
    // jobs' animals, the loft, the owl and the trees stay cat one's: cat two does not climb.
    second(/** @type {number} */ dt, /** @type {import('./types/nia15d').FarmJobCat} */ cat) {
      if (!(dt > 0)) return;
      if (state.mice === 'active' && gates.mice.free()) {
        for (const m of mice) {
          if (m.mode === 'idle' && dist(cat, m) < JOB.MOUSE_FLEE) { m.mode = 'run'; events.push({ type: 'mouse-run', id: m.id }); }
        }
      }
      const eggs = !cat.perched && dist(cat, A.tractorNest) < JOB.EGGS_R;
      if (eggs && !at2.eggs) find('eggs');
      at2.eggs = eggs;
    },

    // What E would do here, or null: { kind: 'offer', job } | { kind: 'milk' } |
    // { kind: 'deliver' } | { kind: 'tryhat' } | { kind: 'hatback' }.
    actionFor(/** @type {import('./types/nia15d').FarmJobCat} */ cat) {
      if (!onGround(cat)) return null;
      if (state.goat === 'hat' && gates.goat.free() && cat.hat && dist(cat, A.farmhouseDoor) < JOB.DOOR_R) return { kind: 'deliver' };
      if (state.cow === 'milk' && gates.cow.free() && dist(cat, saucer) < JOB.MILK_R) return { kind: 'milk' };
      const open = !/** @type {{ quiet?: unknown } | undefined} */ (area.jobFlags)?.quiet; // (a place-job walk: the farm's jobs sit out, see world/farm.js)
      if (open && gates.chicks.free() && state.chicks === 'offer' && (dist(cat, A.coopDoor) < JOB.OFFER_R || dist(cat, sim.hens[0]) < JOB.OFFER_R)) return { kind: 'offer', job: 'chicks' };
      if (open && gates.cow.free() && state.cow === 'offer' && !cat.riding
        && (dist(cat, A.pastureGate) < JOB.OFFER_R || dist(cat, A.trough) < JOB.OFFER_R || dist(cat, sim.jobCow) < JOB.OFFER_R)) return { kind: 'offer', job: 'cow' };
      if (open && gates.goat.free() && state.goat === 'offer' && (dist(cat, hatGoat) < JOB.GOAT_OFFER_R || dist(cat, A.farmhouseDoor) < JOB.OFFER_R)) return { kind: 'offer', job: 'goat' };
      if (open && gates.mice.free() && state.mice === 'offer' && dist(cat, A.grainStoreDoor) < JOB.OFFER_R) return { kind: 'offer', job: 'mice' };
      if (dist(cat, A.scarecrow) < JOB.SCARECROW_R) return { kind: scarecrow.worn ? 'hatback' : 'tryhat' };
      return null;
    },

    // Does what actionFor offered. Returns whether anything happened.
    act(/** @type {{ kind: string, job?: string } | null | undefined} */ action, /** @type {import('./types/nia15d').FarmJobCat} */ cat) {
      const now = jobs.actionFor(cat);
      if (!action || !now || now.kind !== action.kind || now.job !== action.job) return false;
      if (now.kind === 'offer') return jobs.accept(/** @type {string} */ (now.job));
      if (now.kind === 'milk') { sim.stopCowFollow(); return advance('cow', 'done'); }
      if (now.kind === 'deliver') { hat.at = 'door'; hat.x = A.farmhouseDoor.x; hat.z = A.farmhouseDoor.z; return advance('goat', 'done'); }
      if (now.kind === 'tryhat') { scarecrow.worn = true; events.push({ type: 'hat-on' }); find('scarecrow'); return true; }
      if (now.kind === 'hatback') { scarecrow.worn = false; events.push({ type: 'hat-off' }); return true; }
      return false;
    },

    accept(/** @type {string} */ id) {
      if (state[/** @type {import('./types/nia15d').FarmJobId} */ (id)] !== 'offer' || !gates[id].take()) return false;
      if (id === 'chicks') {
        sim.chicks.forEach((c, i) => sim.placeChick(c.id, chickSpots[i].x, chickSpots[i].z));
      } else if (id === 'cow') {
        sim.startCowFollow(sim.jobCow, sim.cowRoute, { see: JOB.COW_SEE });
      } else if (id === 'goat') {
        goat.mode = 'call';
      } else if (id === 'mice') {
        for (const m of mice) m.mode = 'idle';
      }
      return advance(/** @type {import('./types/nia15d').FarmJobId} */ (id), 'active');
    },

    // A walk picked up again (walkresume.js) that had already finished this
    // job: it is done, and nothing of it is left lying about.
    markDone(/** @type {string} */ id) {
      if (!FARM_JOB_IDS.includes(id) || state[/** @type {import('./types/nia15d').FarmJobId} */ (id)] === 'done') return;
      if (id === 'goat') {
        hatGoat.carry = null; hatGoat.script = null; goat.mode = 'free';
        hat.at = 'door'; hat.x = A.farmhouseDoor.x; hat.z = A.farmhouseDoor.z;
      }
      state[/** @type {import('./types/nia15d').FarmJobId} */ (id)] = 'done';
      const i = order.indexOf(/** @type {import('./types/nia15d').FarmJobId} */ (id));
      if (i >= 0) order.splice(i, 1);
    },

    // The one line the HUD shows: the newest job under way.
    //   { job, step, n, total, target: { x, z } | null }
    objective() {
      const id = order[order.length - 1];
      if (!id || !gates[id].free()) return null;
      // (the way to the coop only once a chick is behind her: until then they are still to be found)
      if (id === 'chicks') return { job: id, step: 'active', n: chicks.home, total: JOB.CHICKS, target: sim.chicks.some((c) => c.following) ? A.coopDoor : null };
      if (id === 'cow') return { job: id, step: state.cow, n: 0, total: 0, target: state.cow === 'milk' ? saucer : A.milkingShedDoor };
      if (id === 'goat') {
        const held = hat.at === 'cat';
        return { job: id, step: state.goat === 'hat' ? (held ? 'carry' : 'pickup') : 'active', n: 0, total: 0,
          target: state.goat !== 'hat' ? hatGoat : held ? A.farmhouseDoor : hat };
      }
      return { job: id, step: 'active', n: miceOut, total: mice.length, target: null }; // they are all round the store: no one spot
    },

    // A meow: an owl that hears it opens one eye, and sleeps on.
    meow(/** @type {import('./types/nia15d').Spot} */ pos, y = 0) {
      if (y < loftY || dist(pos, A.rafters) > JOB.OWL_HEAR) return false;
      owl.peek = JOB.OWL_PEEK;
      events.push({ type: 'owl-peek' });
      find('owl'); // an owl that answers has been found
      return true;
    },
  };
  return jobs;
}
