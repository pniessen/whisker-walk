// Every place's hop course, PLAYED: a real walk, the game's own jump button (game/interactactions.js: bestPerch, the place's budget, the moves, the
// rides) and the walk's own hoop errand, for a cat with no jump skill and with every mix of the three that change where a jump lands. A child can stand on
// any ground their cat can walk to, step off any perch (a push of the stick) and press jump anywhere; a course is good when some such run takes all five
// hoops in order. (The jump takes the HIGHEST perch in reach, but for the glowing hoop's own: without that, a low rock close beside a tall one has no take-off.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { walkHarness, areas, anything } from './helpers/walkharness.js';
import { jobPage } from './helpers/jobpage.js';
import { flood } from './helpers/errandflood.js';
import { floodTraversal } from './helpers/traversalflood.js';
import { createInteractActions } from '../src/game/interactactions.js';
import { REARM_R, REST_S } from '../src/errands/markerrand.js';
import { ERRAND_SPOTS } from '../src/errands/spots.js';
import { JOB_PLACES, setJobsForced } from '../src/jobs/jobflag.js';
import { bestPerch, fenceRunning } from '../src/climbing.js';
import { placeBudget } from '../src/placephysics.js';
import { isWadeableAt } from '../src/player.js';
import { BASE_ABILITIES } from '../src/traversal.js';
import { FLAT_GROUND } from '../src/ground.js';
import { grid } from './helpers/grid.js';
import { describeRows } from './helpers/table.js';

const JUMP_SKILLS = ['spring-paws', 'sure-claws', 'fence-runner'];
const SKILL_SETS = Array.from({ length: 1 << JUMP_SKILLS.length }, (_, n) => JUMP_SKILLS.filter((_s, i) => n & (1 << i)));

beforeAll(() => { globalThis.location = { search: '' }; globalThis.document = jobPage(); setJobsForced(true); });
afterAll(() => { setJobsForced(null); delete globalThis.location; });

/** Where the cat can walk: from the spawn, and in a place with moves of its own, everywhere they lead without a skill. */
function standing(area, ground) {
  if (!area.traversal) return flood(area).cells();
  const moves = floodTraversal(area, { abilities: { ...BASE_ABILITIES, climb: 1.4 } });
  const there = moves.reachable(moves.regionAt(area.spawn.x, area.spawn.z));
  const out = [];
  for (let x = area.bounds.minX; x <= area.bounds.maxX; x += 0.5) {
    for (let z = area.bounds.minZ; z <= area.bounds.maxZ; z += 0.5) {
      if (isWadeableAt(area, x, z) && there.has(moves.regionAt(x, z, ground.y(x, z)))) out.push({ x, z });
    }
  }
  return out;
}

/** Plays one course. -> how many hoops were taken (5: finished). */
function play(place, session, cells, skills) {
  const spot = ERRAND_SPOTS[place].hop;
  const area = session.areaData;
  const ground = session.ground ?? FLAT_GROUND;
  const gy = (p) => (ground.flat ? 0 : ground.y(p.x, p.z));
  const cat = session.cat;
  const progression = { state: { skills }, recordFeat() {} };
  const player = {
    perchY: 0, inputActive: false, swimming: false, canFloat: place === 'reef', // (under the sea the button is the kick: no jump at all)
    halt() {}, pounce() {}, startClimb() {},
  };
  const { doPounceOrClimb } = createInteractActions({
    progression, hud: anything(), audio: anything(), log: anything({ awardOnce: () => 0 }), player,
    catVoice: () => {}, petNameFor: () => '', getSession: () => session,
  });
  const perches = area.perches ?? [];
  const budget = placeBudget(progression.state, place);
  const hop = session.errands.hop; // the walk's own: the jump reads its glowing hoop
  const aim = (from, y, on) => bestPerch(perches, from, y, on, budget, { fenceRun: fenceRunning(progression.state), state: progression.state, ground, aim: hop.aim() });

  const getDown = () => { session.perched = null; player.perchY = 0; };
  const standAt = (c) => { getDown(); cat.position.set(c.x, gy(c), c.z); };
  const press = () => { session.pounceCooldown = 0; session.pounceTime = 0; session.climbT = 0; doPounceOrClimb(); };

  /** Gets the cat onto `target`: straight from a spot on the ground, or up from perch to perch. -> true once there. */
  function climbTo(target) {
    const routes = new Map(); // the perches the cat can be on: a ground take-off, then presses
    for (const c of cells) {
      const p = aim({ x: c.x, y: gy(c), z: c.z }, 0, null);
      if (!p || (routes.has(p) && p !== target)) continue;
      standAt(c);
      if (session.traversal?.pressKind({ cat, player, session })) continue; // (the button is a move's here: press it somewhere else)
      press();
      if (session.perched !== p) continue; // (a ride or a story may have taken this press: try the next spot)
      if (p === target) return true;
      routes.set(p, { from: c, presses: 1 });
    }
    for (const [p, route] of routes) { // (grows as it goes)
      const q = aim({ x: p.x, y: gy(p) + p.y, z: p.z }, p.y, p);
      if (q && !routes.has(q)) routes.set(q, { from: route.from, presses: route.presses + 1 });
    }
    const route = routes.get(target);
    if (!route) return false;
    standAt(route.from);
    for (let i = 0; i < route.presses; i++) press();
    return session.perched === target;
  }

  // the last run put away, then away from the chalk mark and back onto it
  hop.abandon();
  hop.update(REST_S + 1);
  standAt({ x: spot.x + REARM_R + 1, z: spot.z });
  hop.update(0.1);
  standAt(spot);
  hop.update(0.1);
  expect(hop.state, 'the chalk mark starts it').toBe('running');
  let got = 0;
  for (const h of spot.course) {
    if (h.y > 0) {
      const perch = perches.find((p) => Math.hypot(p.x - h.x, p.z - h.z) < 0.1 && Math.abs(p.y - h.y) < 0.05);
      if (!climbTo(perch)) break;
    } else {
      standAt(h);
    }
    hop.update(0.1);
    if (hop.state !== 'done' && hop.at() !== got + 1) break;
    got += 1;
  }
  getDown();
  return got;
}

it('there is a hop course in every one of the 22 places', () => {
  expect(JOB_PLACES.length).toBe(22);
  expect(JOB_PLACES.filter((p) => !ERRAND_SPOTS[p].hop)).toEqual([]);
});

describeRows('every hop course, played on a walk', JOB_PLACES, ({ it, beforeAll, afterAll }, place) => {
  let h, session, cells;
  beforeAll(async () => {
    globalThis.document = jobPage();
    await areas.ensureAll([place]);
    h = walkHarness({
      save: (p) => { p.setTutorialFirst('done'); p.state.unlocked.areas.push(place); p.setArea(place); },
    });
    expect(await h.w.startWalkWhenReady({ areaOverride: place })).toBe('started');
    session = h.getSession();
    expect(session.areaId).toBe(place);
    cells = standing(session.areaData, session.ground ?? FLAT_GROUND);
  }, 240_000);
  afterAll(() => h?.w.endWalk());

  // PRs: none, each skill alone and all three, plus one seeded pair (more skills only ever make a course easier); WW_TEST_GRID=full runs all eight.
  const SKILL_ROWS = SKILL_SETS.map((s) => [s.join(' + ') || 'no jump skill', s]);
  for (const [name, skills] of grid(SKILL_ROWS, { keep: SKILL_ROWS.filter(([, s]) => s.length <= 1 || s.length === JUMP_SKILLS.length), sample: 1, seed: 'errandhopplay' })) {
    it(`can be finished with ${name}`, () => {
      expect(play(place, session, cells, skills)).toBe(ERRAND_SPOTS[place].hop.course.length);
    }, 120_000);
  }
});
