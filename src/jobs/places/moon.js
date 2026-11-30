// =============================================================================
// PLACE JOBS, THE MOON: THE LOST MOONLING (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   moon-moonling  A little moonling bounced away   listen (Pip turns his lantern head toward Echo crater and rolls ahead; a big moonling in the bowl beeps and blinks), search (the little one hides at
//   one of three rocks round the crater, its glowing tips showing past the stone), lead (it bounces after her, over anything, and waits when she falls behind, home to its mum in the bowl)
// Where things are: moondata.js. What they look and sound like: moonacts.js. No new static geometry and no light pillar: every step is found by a CHARACTER (the world's own Pip, driven through
// areaData.jobFlags.pip; the mum, who blinks and beeps; the little one, whose glow shows) and a sound. On a job walk Pip's postcard of the day, the written guide, its ring and arrow sit out
// (src/jobs/places/moonacts.js 'moon-quiet', from outside: the world's Moon files are untouched but for the hand-over in world/moon.js); a job that does not start touches none of it. The job is dealt only once the Moon's story is told (jobflag.js STORY_DONE_STEP.moon).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerMoonActs } from './moonacts.js';
import { CRATER, MUM_AT, MUM_SCALE, BABY_SCALE, LISTEN_WHERE, HOME_WHERE, HOME_AT, HIDES, ROCKS, LEAD, GLIMPSE } from './moondata.js';

registerJobText({
  'moon.job.moonling.premise': () => phrase('moon.job.moonling.premise'),
  'moon.job.moonling.finish': () => phrase('moon.job.moonling.finish'),
});
registerMoonActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const yawFacing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the moonling model faces -z

// the whole recipe for one hiding rock (0 to 2): the rest of it is the same on every walk
function recipeFor(n) {
  const hide = HIDES[n], rock = ROCKS[n];
  return Object.freeze({
    id: 'moon-moonling', place: 'moon', icon: 'star', premise: 'moon.job.moonling.premise', finish: 'moon.job.moonling.finish', ending: 'moon-moonling-home',
    cast: [
      { type: 'moon-quiet', who: 'quiet' }, // the Moon's own guides and lines sit out (and Pip's postcard of the day), nothing to see
      { type: 'moon-pip', who: 'pip' }, // the world's own Pip, driven
      { type: 'moon-moonling', who: 'mum', mum: true, scale: MUM_SCALE, at: at2(MUM_AT), yaw: yawFacing(MUM_AT, { x: 0, z: 45 }) }, // in the crater's bowl, blinking
      { type: 'moon-moonling', who: 'baby', hidden: true, scale: BABY_SCALE, at: at2(hide), yaw: yawFacing(hide, CRATER) }, // beside its rock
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
      { // 2. the big one looks out over the plain, and a little glow answers from beside one of three rocks, peeping and flashing; Pip turns to it
        kind: 'search', where: { x: hide.x, z: hide.z, r: 3 }, items: [at2(hide)],
        handoff: { sight: 'The big moonling in the crater turns to look across the plain, and beside one rock a little moonling\'s glowing antennae peep out past the stone, flashing and squeaking', at: at2(hide), sound: 'squeak', actor: { who: 'baby', act: 'call' } },
        beacon: { sight: 'the little moonling\'s glowing tips beside the rock, pale rings spreading from it as it squeaks; Pip faces it from the crater rim', at: at2(hide), sound: 'squeak', actor: { who: 'baby', act: 'call' } },
        notice: { x: hide.x, y: 0.8, z: hide.z }, state: `she is beside the rock at ${rock.x}, ${rock.z}, with the little moonling`, stamp: '🔍',
        kidSays: 'The little glowy one is hiding next to a rock! I can see its lights peeking out.',
        fx: ['callring', 'moon-moves'],
      },
      { // 3. the little one bounces after her over the dust, waiting and squeaking when she falls behind, home to the big one in the bowl
        kind: 'lead', where: { ...HOME_WHERE },
        mover: { type: 'lead', start: at2(hide), home: at2(HOME_AT), near: LEAD.near, far: LEAD.far, call: LEAD.call, speed: LEAD.speed, trail: true, actor: { who: 'baby' } },
        handoff: { sight: 'Back across the plain the big moonling in the crater blinks and beeps for its little one to come home, and the little moonling beside her bounces and glows', at: at2(MUM_AT), sound: 'call', actor: { who: 'mum', act: 'call' } },
        beacon: { sight: 'the big moonling blinking in the bowl, pale rings spreading from it as it beeps; the little moonling bounces after the cat and waits whenever she falls behind', at: at2(MUM_AT), sound: 'call', actor: { who: 'mum', act: 'call' } },
        notice: { x: MUM_AT.x, y: 1.0, z: MUM_AT.z }, state: 'the little moonling is beside its mum in the crater', stamp: '🏠',
        kidSays: 'The little glowy one bounces after me! The big one is blinking in the crater, so I walk it home slowly.',
        fx: ['callring', 'moon-moves'],
      },
    ],
  });
}

const ALL = ROCKS.map((_, n) => recipeFor(n));
// the rock it hides at changes from walk to walk (the seed is the same on every device in a room)
export const RECIPES = Object.freeze([Object.freeze({ ...ALL[0], resolve: (seed) => ALL[(Number(seed) >>> 0) % ALL.length] })]);
