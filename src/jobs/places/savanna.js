// =============================================================================
// PLACE JOBS, SUNSET SAVANNA: THE FOUR JOBS (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish (their lines are in savannajobs.js, with the job set rows).
//   savanna-count  Count the herd from the lookout   listen (a twinkle on the lookout rock), reach (hop up the three rocks), listen (sit and watch: a twinkle over each herd's leader)
//   savanna-calf   The calf that strayed             listen (it bleats alone on the east plain), lead (it follows a calm cat to the herd, never into the water), listen (the herd lows)
//   savanna-race       The gazelle race         listen (the gazelle at the start pole), lead (a sprint with a rubber band: nobody loses), listen (both at the ribbon)
//   savanna-butterfly  The butterfly in the tall grass  listen (it dances over the grass), hunt (creep up slowly: rushing sends it to the next stalk), listen (it is let go and flutters off)
// Where things are: savannadata.js. What they look and sound like: savannaacts.js. Every step is found from where the last one ended by SIGHT: the calf is the cue (it calls, rings of light
// spread from it), the lookout rock carries a column of light, and a sound is only an extra. The tall patch also has the stalk errand of the day (errands/spots.js), its prey the same butterfly.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerSavannaActs } from './savannaacts.js';
import { calfWet } from '../../world/savannaherd.js';
import {
  COUNT_FOOT, COUNT_FOOT_R, COUNT_TOP, COUNT_TOP_R, COUNT_HOLD, COUNT_SHOW, CALF_SPOTS, CALF_HOME, CALF_LISTEN_R, CALF_NEAR, CALF_FAR, CALF_CALL, CALF_SPEED, CALF_HOLD, HERD_BANK, BUTTERFLY_SPOTS, BF_LISTEN, BF_LISTEN_R, BF_PATCH, BF_HOLD, RACE_START, RACE_START_R, RACE_FINISH, RACE_FINISH_R, RACE_LANE, RACE_HOLD,
} from './savannadata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'savanna.job.count.premise': () => phrase('savanna.job.count.premise'),
  'savanna.job.count.finish': () => phrase('savanna.job.count.finish'),
  'savanna.job.calf.premise': () => phrase('savanna.job.calf.premise'),
  'savanna.job.calf.finish': () => phrase('savanna.job.calf.finish'),
  'savanna.job.butterfly.premise': () => phrase('savanna.job.butterfly.premise'),
  'savanna.job.butterfly.finish': () => phrase('savanna.job.butterfly.finish'),
  'savanna.job.race.premise': () => phrase('savanna.job.race.premise'),
  'savanna.job.race.finish': () => phrase('savanna.job.race.finish'),
});
registerSavannaActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI;

// =============================================================================================================
// SAVANNA-COUNT: Count the herd from the lookout
// =============================================================================================================
const COUNT_STEPS = [
  { // 1. a column of light stands on the lookout rock; the herds move across the plain below it
    kind: 'listen', where: { x: COUNT_FOOT.x, z: COUNT_FOOT.z, r: COUNT_FOOT_R },
    handoff: { sight: 'A column of light stands on the top of the tall rock, and the herds walk slowly across the plain below it', at: at2(COUNT_TOP), sound: 'call' },
    beacon: { sight: 'twinkles drift up the three rocks like steps to the column of light on the top', at: at2(COUNT_TOP), shaft: at2(COUNT_TOP) },
    notice: { x: COUNT_FOOT.x, y: 0.4, z: COUNT_FOOT.z }, state: 'she is at the foot of the lookout rock', stamp: '🪨',
    kidSays: 'Walk to the foot of the tall rock. The herds are out on the plain.',
  },
  { // 2. hop up the three rocks to the top
    kind: 'reach', where: { x: COUNT_TOP.x, z: COUNT_TOP.z, r: COUNT_TOP_R, y: COUNT_TOP.y }, retry: at2(COUNT_FOOT),
    handoff: { sight: 'Three rocks step up like stairs to the top, each one higher, and a column of light stands on the last', at: at2(COUNT_TOP) },
    beacon: { sight: 'a column of light and a soft glow ring the top of the tall rock', at: at2(COUNT_TOP), shaft: at2(COUNT_TOP), pools: [{ x: COUNT_TOP.x, z: COUNT_TOP.z, r: 1.4 }] },
    notice: { x: COUNT_TOP.x, y: COUNT_TOP.y, z: COUNT_TOP.z }, state: 'she is on top of the lookout rock', stamp: '⛰️',
    kidSays: '{Jump} up the rocks, one hop at a time, to the top.',
  },
  { // 3. sit up there and watch: a twinkle lights over the leader of each herd (wildebeest, zebra, gazelle)
    kind: 'listen', where: { x: COUNT_TOP.x, z: COUNT_TOP.z, r: COUNT_TOP_R }, hold: COUNT_HOLD,
    handoff: { sight: 'From up here the whole plain lies open, and the three herds walk across it', at: at2(COUNT_TOP), sound: 'chime' },
    beacon: { sight: 'a twinkle over the front animal of each herd, the dark wildebeest, the striped zebras and the small gazelles', at: at2(COUNT_SHOW) },
    notice: { x: COUNT_TOP.x, y: COUNT_TOP.y + 0.4, z: COUNT_TOP.z }, state: 'she has watched all three herds from the top', stamp: '👀',
    kidSays: 'Stay up here a moment and watch the three herds.',
    fx: ['savanna-count'],
  },
];

const COUNT = Object.freeze({
  id: 'savanna-count', place: 'savanna', noticeStill: 0.6, icon: 'herd', premise: 'savanna.job.count.premise', finish: 'savanna.job.count.finish', ending: 'savanna-count',
  glimpse: [
    { x: COUNT_FOOT.x + 9, y: 3.2, z: COUNT_FOOT.z + 8, lookX: COUNT_TOP.x, lookY: COUNT_TOP.y + 0.8, lookZ: COUNT_TOP.z },
    { x: COUNT_TOP.x + 6, y: 4.6, z: COUNT_TOP.z + 10, lookX: 0, lookY: 0.8, lookZ: 8 },
  ],
  steps: COUNT_STEPS,
});

// =============================================================================================================
// SAVANNA-CALF: The calf that strayed
// =============================================================================================================
function calfStepsFor(/** @type {XZ} */ spot) {
  return [
    { // 1. a calf stands alone on the east plain and bleats; rings of light spread from it
      kind: 'listen', where: { x: spot.x, z: spot.z, r: CALF_LISTEN_R },
      handoff: { sight: 'A young wildebeest stands all alone on the east plain, calling, pale rings spreading from it as it looks across to the herd', at: at2(spot), sound: 'call', actor: { who: 'calf', act: 'call' } },
      beacon: { sight: 'twinkles and spreading rings round the little calf, calling', at: at2(spot), sound: 'call', actor: { who: 'calf', act: 'call' } },
      notice: { x: spot.x, y: 0.7, z: spot.z }, state: 'she is beside the lost calf', stamp: '🐃',
      kidSays: 'Walk to the little calf. It is calling.',
    },
    { // 2. walk softly toward the herd at the hole; it follows her, and stops short of the water
      kind: 'lead', where: { x: CALF_HOME.x, z: CALF_HOME.z, r: CALF_HOME.r },
      mover: { type: 'lead', start: at2(spot), home: at2(CALF_HOME), near: CALF_NEAR, far: CALF_FAR, call: CALF_CALL, speed: CALF_SPEED, trail: true, wet: calfWet, actor: { who: 'calf' } },
      handoff: { sight: 'The calf trots after her, close behind, and stops to bleat whenever she gets too far ahead; the herd waits on the bank of the watering hole', at: at2(spot), sound: 'call', actor: { who: 'calf', act: 'call' } },
      beacon: { sight: 'twinkles on the bank of the watering hole, where the herd stands drinking', at: at2(HERD_BANK) },
      notice: { x: CALF_HOME.x, y: 0.5, z: CALF_HOME.z }, state: 'the calf is with the herd', stamp: '🐾',
      kidSays: 'Walk softly to the herd at the water. The calf follows if you do not run.',
    },
    { // 3. the calf reaches the herd, and the herd lows
      kind: 'listen', where: { x: CALF_HOME.x, z: CALF_HOME.z, r: CALF_HOME.r + 2 }, hold: CALF_HOLD,
      handoff: { sight: 'The calf trots in among the drinking herd, and they lift their heads toward it', at: at2(CALF_HOME), sound: 'call' },
      beacon: { sight: 'twinkles over the calf among the herd', at: at2(CALF_HOME) },
      notice: { x: CALF_HOME.x, y: 0.5, z: CALF_HOME.z }, state: 'the herd lows to its calf', stamp: '💛',
      kidSays: 'Stay a moment. The herd is glad to have the calf back.',
    },
  ];
}
function calfJob(/** @type {XZ} */ spot) {
  return {
    id: 'savanna-calf', place: 'savanna', noticeStill: 0.6, icon: 'calf', premise: 'savanna.job.calf.premise', finish: 'savanna.job.calf.finish', ending: 'savanna-calf',
    cast: [{ type: 'savanna-calf', who: 'calf', at: at2(spot), yaw: yawFacing(spot, CALF_HOME) }], // the calf stands out from the glimpse until the ending
    glimpse: [
      { x: spot.x - 7, y: 3, z: spot.z + 7, lookX: spot.x, lookY: 0.7, lookZ: spot.z },
      { x: HERD_BANK.x + 7, y: 4, z: HERD_BANK.z + 9, lookX: HERD_BANK.x, lookY: 0.7, lookZ: HERD_BANK.z },
    ],
    steps: calfStepsFor(spot),
  };
}
const CALF = Object.freeze({
  ...calfJob(CALF_SPOTS[0]),
  // the calf strayed to one of three places on the east plain, by the job seed (one a walk, the same on every device in a room)
  resolve(/** @type {number} */ seed) { return calfJob(CALF_SPOTS[(seed >>> 0) % CALF_SPOTS.length]); },
});

// =============================================================================================================
// SAVANNA-BUTTERFLY: The butterfly in the tall grass
// =============================================================================================================
const BUTTERFLY = Object.freeze({
  id: 'savanna-butterfly', place: 'savanna', noticeStill: 0.6, icon: 'butterfly', premise: 'savanna.job.butterfly.premise', finish: 'savanna.job.butterfly.finish', ending: 'savanna-butterfly',
  glimpse: [
    { x: BF_LISTEN.x - 8, y: 3, z: BF_LISTEN.z + 4, lookX: BUTTERFLY_SPOTS[0].x, lookY: 0.9, lookZ: BUTTERFLY_SPOTS[0].z },
    { x: BF_PATCH.x + 6, y: 3.4, z: BF_PATCH.z - 9, lookX: BF_PATCH.x, lookY: 0.9, lookZ: BF_PATCH.z },
  ],
  steps: [
    { // 1. a butterfly dances over the tall grass, with rings of light round it
      kind: 'listen', where: { x: BF_LISTEN.x, z: BF_LISTEN.z, r: BF_LISTEN_R },
      handoff: { sight: 'An orange butterfly dances over the tall golden grass, and settles on a seed head, pale rings spreading from it', at: at2(BUTTERFLY_SPOTS[0]), actor: { who: 'butterfly', act: 'show' } },
      beacon: { sight: 'twinkles over the butterfly in the tall grass', at: at2(BUTTERFLY_SPOTS[0]) },
      notice: { x: BF_LISTEN.x, y: 0.6, z: BF_LISTEN.z }, state: 'she is at the edge of the tall grass', stamp: '🦋',
      kidSays: 'Walk to the tall grass. A butterfly is dancing there.',
      actors: [{ who: 'butterfly', type: 'savanna-butterfly', at: at2(BUTTERFLY_SPOTS[0]), yaw: 0 }],
    },
    { // 2. creep up on it: walking softly lets her close, rushing sends it to the next stalk, a pounce pins it gently
      kind: 'hunt', where: { x: BF_PATCH.x, z: BF_PATCH.z, r: BF_PATCH.r }, retry: at2(BF_LISTEN),
      mover: { type: 'flee', spots: BUTTERFLY_SPOTS.map(at2), spook: 3, speed: 3, actor: { type: 'savanna-butterfly', who: 'butterfly' } },
      handoff: { sight: 'The butterfly sits very still on a stalk, wings half open, watching her; if she rushes it flits to the next stalk', at: at2(BUTTERFLY_SPOTS[0]), actor: { who: 'butterfly', act: 'peek' } },
      beacon: { sight: 'rings spreading from the butterfly on its stalk in the tall grass', at: at2(BF_PATCH) },
      notice: { x: BUTTERFLY_SPOTS[0].x, y: 0.9, z: BUTTERFLY_SPOTS[0].z }, state: 'the butterfly is under her paws, unhurt', stamp: '🐾',
      kidSays: 'Creep up slowly, then {act} to pounce on the butterfly.',
    },
    { // 3. it is let go: it rises out of the grass and flutters away
      kind: 'listen', where: { x: BF_PATCH.x, z: BF_PATCH.z, r: BF_PATCH.r }, hold: BF_HOLD,
      handoff: { sight: 'The butterfly lifts from the grass, shakes its wings and flutters away over the golden plain', at: at2(BF_PATCH) },
      beacon: { sight: 'twinkles drifting up where the butterfly rose', at: at2(BF_PATCH) },
      notice: { x: BF_PATCH.x, y: 0.5, z: BF_PATCH.z }, state: 'the butterfly flutters away', stamp: '✨',
      kidSays: 'Stay a moment and watch it go.',
    },
  ],
});

// =============================================================================================================
// SAVANNA-RACE: The gazelle race (a one-line sprint, a rubber band, no loss)
// =============================================================================================================
const RACE = Object.freeze({
  id: 'savanna-race', place: 'savanna', noticeStill: 0.6, icon: 'gazelle', premise: 'savanna.job.race.premise', finish: 'savanna.job.race.finish', ending: 'savanna-race',
  cast: [{ type: 'savanna-gazelle', who: 'gazelle', at: at2(RACE_LANE.from), yaw: yawFacing(RACE_LANE.from, RACE_LANE.to) }], // the gazelle waits at the start pole from the glimpse on
  glimpse: [
    { x: RACE_START.x - 6, y: 3, z: RACE_START.z + 6, lookX: RACE_START.x + 2, lookY: 0.8, lookZ: RACE_START.z },
    { x: RACE_FINISH.x + 6, y: 3.4, z: RACE_FINISH.z + 7, lookX: RACE_FINISH.x, lookY: 1.2, lookZ: RACE_FINISH.z },
  ],
  steps: [
    { // 1. a young gazelle paws the ground at the start pole, ready to go
      kind: 'listen', where: { x: RACE_START.x, z: RACE_START.z, r: RACE_START_R },
      handoff: { sight: 'A young gazelle stands at the first painted pole, pawing the ground, and a ribbon ripples at the far pole along the golden line', at: at2(RACE_LANE.from), actor: { who: 'gazelle', act: 'call' } },
      beacon: { sight: 'twinkles drift along the line from the start pole to the ribbon at the far pole', at: at2(RACE_START) },
      notice: { x: RACE_START.x, y: 0.7, z: RACE_START.z }, state: 'she is at the start pole beside the gazelle', stamp: '🏁',
      kidSays: 'Walk to the first pole. A young gazelle wants a race.',
    },
    { // 2. the sprint: the gazelle runs the line, keeps pace with her, and waits for her at the ribbon
      kind: 'lead', where: { x: RACE_FINISH.x, z: RACE_FINISH.z, r: RACE_FINISH_R },
      mover: { type: 'race', from: at2(RACE_LANE.from), to: at2(RACE_LANE.to), actor: { who: 'gazelle' } },
      handoff: { sight: 'The gazelle bounds off down the golden line, and slows to stay beside her whenever she falls behind', at: at2(RACE_LANE.from), actor: { who: 'gazelle', act: 'call' } },
      beacon: { sight: 'twinkles along the line to the ribbon on the far pole', at: at2(RACE_FINISH) },
      notice: { x: RACE_FINISH.x, y: 1.2, z: RACE_FINISH.z }, state: 'they have both reached the ribbon', stamp: '🎀',
      kidSays: 'Run along the line to the ribbon. The gazelle keeps pace, and nobody loses.',
    },
    { // 3. both at the ribbon: the gazelle bounces
      kind: 'listen', where: { x: RACE_FINISH.x, z: RACE_FINISH.z, r: RACE_FINISH_R + 2 }, hold: RACE_HOLD,
      handoff: { sight: 'The gazelle bounces on the spot beside the ribbon, glad of the race', at: at2(RACE_FINISH), sound: 'chime' },
      beacon: { sight: 'twinkles over the ribbon and the gazelle', at: at2(RACE_FINISH) },
      notice: { x: RACE_FINISH.x, y: 1.2, z: RACE_FINISH.z }, state: 'both won the race', stamp: '💛',
      kidSays: 'Stay a moment. You both won.',
    },
  ],
});

export const RECIPES = Object.freeze([COUNT, CALF, BUTTERFLY, RACE]);
