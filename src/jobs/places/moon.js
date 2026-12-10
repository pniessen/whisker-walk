// =============================================================================
// PLACE JOBS, THE MOON: THE LOST MOONLING (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   moon-moonling  A little moonling bounced away   listen (Pip turns his lantern head toward Echo crater and rolls ahead; a big moonling in the bowl beeps and blinks), reach (the little one springs away north and
//   bounces up Skip Ridge to glow on a pillar's top: she must climb, one or two hops, no skill), lead (it bounces after her down the pillars and waits when she falls behind, home to its mum in the bowl)
// Where things are: moondata.js. What they look and sound like: moonacts.js. No new static geometry and no light pillar: every step is found by a CHARACTER (the world's own Pip, driven through
// areaData.jobFlags.pip; the mum, who blinks and beeps; the little one, whose glow shows) and a sound. On a job walk Pip's postcard of the day, the written guide, its ring and arrow sit out
// (src/jobs/places/moonacts.js 'moon-quiet', from outside: the world's Moon files are untouched but for the hand-over in world/moon.js); a job that does not start touches none of it. The job is dealt only once the Moon's story is told (jobflag.js STORY_DONE_STEP.moon).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerMoonActs } from './moonacts.js';
import { MUM_AT, MUM_SCALE, BABY_SCALE, LISTEN_WHERE, HOME_WHERE, HOME_AT, PILLARS, BABY_START, RETRY, LEAD, GLIMPSE } from './moondata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'moon.job.moonling.premise': () => phrase('moon.job.moonling.premise'),
  'moon.job.moonling.finish': () => phrase('moon.job.moonling.finish'),
});
registerMoonActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the moonling model faces -z

// the whole recipe for one pillar (0 or 1): the rest of it is the same on every walk
function recipeFor(/** @type {number} */ n) {
  const top = PILLARS[n];
  return Object.freeze({
    id: 'moon-moonling', place: 'moon', icon: 'star', premise: 'moon.job.moonling.premise', finish: 'moon.job.moonling.finish', ending: 'moon-moonling-home',
    cast: [
      { type: 'moon-quiet', who: 'quiet' }, // the Moon's own guides sit out (and Pip's postcard of the day), nothing to see
      { type: 'moon-pip', who: 'pip' }, // the world's own Pip, driven
      { type: 'moon-moonling', who: 'mum', mum: true, scale: MUM_SCALE, at: at2(MUM_AT), yaw: yawFacing(MUM_AT, { x: 0, z: 45 }) }, // in the crater's bowl, blinking
      { type: 'moon-moonling', who: 'baby', hidden: true, scale: BABY_SCALE, at: at2(BABY_START), yaw: yawFacing(BABY_START, top)}, // hidden until step 2, when it springs away north
    ],
    glimpse: GLIMPSE.map((g) => ({ ...g })),
    steps: [
      { // 1. Pip turns toward the crater and rolls ahead of her; far off in the bowl a big moonling beeps and blinks
        kind: 'listen', where: { ...LISTEN_WHERE },
        handoff: { sight: 'Pip beside her turns his glowing lantern head toward the far crater, beeps and rolls off toward it, and in the crater a big glowing moonling blinks and beeps', at: at2(MUM_AT), sound: 'call', actor: { who: 'mum', act: 'call' } },
        beacon: { sight: 'the big moonling blinking in the bowl of the crater, pale rings spreading from it with every beep, while Pip waits ahead at the crater\'s near rim', at: at2(MUM_AT), sound: 'call', actor: { who: 'mum', act: 'call' } },
        notice: { x: MUM_AT.x, y: 1.0, z: MUM_AT.z }, state: 'she is at the rim of the crater, beside Pip', stamp: '👂',
        kidSays: 'Pip points his light at that crater, and something big and glowy in it is beeping and blinking at me!',
        fx: ['callring', 'moon-moves'],
      },
      { // 2. a little glowing moonling springs out over the crater's north rim and bounces away across the plain and up the rock pillars of Skip Ridge, where it glows and squeaks on top; Pip turns to watch it
        kind: 'reach', where: { x: top.x, z: top.z, r: top.r, y: top.y }, retry: at2(RETRY),
        handoff: { sight: 'A little glowing moonling springs over the crater\'s north rim in front of her and bounces away across the plain toward the tall rock pillars far ahead, squeaking, with the big one beeping behind', at: at2(BABY_START), sound: 'squeak', actor: { who: 'baby', act: 'call' } },
        beacon: { sight: 'the little moonling glowing and squeaking on top of a rock pillar of the ridge, pale rings spreading from it as it hops, while Pip faces it from the crater rim', at: { x: top.x, y: top.y, z: top.z }, sound: 'squeak', actor: { who: 'baby', act: 'call' } },
        notice: { x: top.x, y: top.y + 0.8, z: top.z }, state: 'she is up on the rock pillar, beside the little moonling', stamp: '🧗',
        kidSays: 'The little glowy one bounced all the way up those rock pillars! I have to hop up there to get it.',
        fx: ['callring', 'moon-moves'],
      },
      { // 3. the little one bounces after her down the pillars and over the plain, waiting and squeaking when she falls behind, home to the big one in the bowl
        kind: 'lead', where: { ...HOME_WHERE },
        mover: { type: 'lead', start: at2(top), home: at2(HOME_AT), near: LEAD.near, far: LEAD.far, call: LEAD.call, speed: LEAD.speed, trail: true, actor: { who: 'baby' } },
        handoff: { sight: 'The little moonling beside her bounces and glows and looks back south across the plain, where far away the big moonling blinks and beeps for it to come home', at: { x: top.x, z: top.z }, sound: 'squeak', actor: { who: 'baby', act: 'call' } },
        beacon: { sight: 'the big moonling blinking in the bowl, pale rings spreading from it as it beeps; the little moonling bounces down the pillars after the cat and waits whenever she falls behind', at: at2(MUM_AT), sound: 'call', actor: { who: 'mum', act: 'call' } },
        notice: { x: MUM_AT.x, y: 1.0, z: MUM_AT.z }, state: 'the little moonling is beside its mum in the crater', stamp: '🏠',
        kidSays: 'The little glowy one bounces after me! The big one is blinking in the crater, so I walk it home slowly.',
        fx: ['callring', 'moon-moves'],
      },
    ],
  });
}

const ALL = PILLARS.map((_, n) => recipeFor(n));
// the pillar it climbs to changes from walk to walk (the seed is the same on every device in a room)
export const RECIPES = Object.freeze([Object.freeze({ ...ALL[0], resolve: /** @type {(seed: number) => (typeof ALL)[number]} */ ((seed) => ALL[(Number(seed) >>> 0) % ALL.length]) })]);
