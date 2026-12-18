// =============================================================================
// PLACE JOBS, SUNSET SAVANNA: THE TWO JOBS (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   savanna-count  Count the herd from the lookout   listen (a twinkle on the lookout rock), reach (hop up the three rocks), listen (sit and watch: a twinkle over each herd's leader)
//   savanna-calf   The calf that strayed             listen (it bleats alone on the east plain), lead (it follows a calm cat to the herd, never into the water), listen (the herd lows)
// Where things are: savannadata.js. What they look and sound like: savannaacts.js. Every step is found from where the last one ended by SIGHT: the calf is the cue (it calls, rings of light
// spread from it), the lookout rock carries a column of light, and a sound is only an extra. The third job of the slice, the butterfly in the tall grass, is the stalk errand (errands/spots.js).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { sayPhrase } from '../tools.js';
import { registerSavannaActs } from './savannaacts.js';
import { calfWet } from '../../world/savannaherd.js';
import {
  COUNT_FOOT, COUNT_FOOT_R, COUNT_TOP, COUNT_TOP_R, COUNT_HOLD, COUNT_SHOW, CALF_SPOTS, CALF_HOME, CALF_LISTEN_R, CALF_NEAR, CALF_FAR, CALF_CALL, CALF_SPEED, CALF_HOLD, HERD_BANK,
} from './savannadata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

// The words live in this lazy chunk (sayPhrase puts a line in the phrase table), not in jobwords.js, so the jobs core does not grow (its download has a ceiling). No clan or series word.
const WORDS = {
  'savanna.job.count.premise': 'Three herds are out on the plain. Climb the tall rock and watch them from the top.',
  'savanna.job.count.finish': 'You saw them all: the wildebeest, the zebras and the gazelles!',
  'savanna.job.calf.premise': 'A young wildebeest has strayed from its herd, and it is calling.',
  'savanna.job.calf.finish': 'The calf is home, and the whole herd lows for joy.',
  'job.name.savanna.count': 'the herds from the tall rock',
  'job.name.savanna.calf': 'the calf that strayed',
};
const say = (/** @type {keyof typeof WORDS} */ id) => () => sayPhrase(id, WORDS[id]);
for (const id of /** @type {(keyof typeof WORDS)[]} */ (Object.keys(WORDS))) sayPhrase(id, WORDS[id]); // in the phrase table as the chunk loads (the job set's names are read by the welcome card)
registerJobText({
  'savanna.job.count.premise': say('savanna.job.count.premise'),
  'savanna.job.count.finish': say('savanna.job.count.finish'),
  'savanna.job.calf.premise': say('savanna.job.calf.premise'),
  'savanna.job.calf.finish': say('savanna.job.calf.finish'),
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

export const RECIPES = Object.freeze([COUNT, CALF]);
