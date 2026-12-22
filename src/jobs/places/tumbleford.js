// =============================================================================
// PLACE JOBS, TUMBLEFORD: THE THREE JOBS (lazy jobs chunk only; the design's section 8). Plain recipe data, no words but the premise and the finish (their lines are in tumblefordjobs.js, with the job set rows).
//   tumbleford-roundup  Tumbleweed Round-up   follow (three tumbleweeds, one after another, to the pen), reach (the pen)        no clock, no count against her
//   tumbleford-calf     Calf on the Trail     listen (a calf moos by the cactus garden), lead (it walks home with her)
//   tumbleford-milk     Milk for the Bar      listen (the Store's porch), carry (pick the parcel up), carry (to the Milk Bar)
// The design's needs-two moments are for two cats in a room; this world is a solo walk behind its switch, so none is made. No timer, no way to fail, no danger.
// Where things are: tumblefordspots.js. What they look and sound like: tumblefordacts.js.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerTumblefordActs } from './tumblefordacts.js';
import {
  PEN_AT, PEN_R, WEED_PATHS, WEED_END_R, CALF_LISTEN, CALF_LISTEN_R, CALF_AT, CALF_HOME, CALF_HOME_R, CALF_REST_HOLD,
  MILK_LISTEN, MILK_LISTEN_R, MILK_AT, MILK_R, MILK_DROP, MILK_DROP_R,
} from './tumblefordspots.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'tumbleford.job.roundup.premise': () => phrase('tumbleford.job.roundup.premise'),
  'tumbleford.job.roundup.finish': () => phrase('tumbleford.job.roundup.finish'),
  'tumbleford.job.calf.premise': () => phrase('tumbleford.job.calf.premise'),
  'tumbleford.job.calf.finish': () => phrase('tumbleford.job.calf.finish'),
  'tumbleford.job.milk.premise': () => phrase('tumbleford.job.milk.premise'),
  'tumbleford.job.milk.finish': () => phrase('tumbleford.job.milk.finish'),
});
registerTumblefordActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });

/** One tumbleweed's step: it rolls on while she walks near it, and waits when she runs or falls behind. */
function weedStep(/** @type {number} */ i) {
  const path = WEED_PATHS[i], end = path[path.length - 1], who = `weed${i + 1}`;
  return {
    kind: 'follow', where: { x: end.x, z: end.z, r: WEED_END_R }, retry: at2(path[0]),
    mover: { type: 'follow', path: path.map(at2), wake: 3.5, lag: 7, speed: 2, actor: { who, act: 'show' } },
    handoff: { sight: 'A round tumbleweed rocks in the wind on the flats, ready to roll', at: at2(path[0]) },
    beacon: { sight: 'twinkles on the rocking tumbleweed', at: at2(path[0]) },
    notice: { x: end.x, y: 0.4, z: end.z }, state: `tumbleweed ${i + 1} is at the pen`, stamp: '🌾',
    kidSays: 'Walk along with the rolling tumbleweed to the little pen.',
  };
}

const ROUNDUP = Object.freeze({
  id: 'tumbleford-roundup', place: 'tumbleford', noticeStill: 0.6, icon: 'weed', premise: 'tumbleford.job.roundup.premise', finish: 'tumbleford.job.roundup.finish', ending: 'tumbleford-roundup',
  cast: [{ type: 'tumbleford-pen', who: 'pen', at: at2(PEN_AT), yaw: Math.PI }, ...WEED_PATHS.map((p, i) => ({ type: 'tumbleford-weed', who: `weed${i + 1}`, at: at2(p[0]), yaw: 0 }))], // the pen and the three weeds stand from the glimpse on
  glimpse: [
    { x: WEED_PATHS[0][0].x + 5, y: 3, z: WEED_PATHS[0][0].z + 6, lookX: WEED_PATHS[0][0].x, lookY: 0.5, lookZ: WEED_PATHS[0][0].z },
    { x: PEN_AT.x + 5, y: 3, z: PEN_AT.z - 6, lookX: PEN_AT.x, lookY: 0.3, lookZ: PEN_AT.z },
  ],
  steps: [
    weedStep(0),
    weedStep(1),
    weedStep(2),
    {
      kind: 'reach', where: { x: PEN_AT.x, z: PEN_AT.z, r: PEN_R }, retry: at2(PEN_AT),
      handoff: { sight: 'A column of light stands in the little rail pen, where the three tumbleweeds rest', at: at2(PEN_AT), shaft: at2(PEN_AT) },
      beacon: { sight: 'a column of light and a glow in the little pen', at: at2(PEN_AT), shaft: at2(PEN_AT) },
      notice: { x: PEN_AT.x, y: 0.5, z: PEN_AT.z }, state: 'she is at the pen', stamp: '✨',
      kidSays: 'Walk up to the little pen.',
    },
  ],
});

const CALF = Object.freeze({
  id: 'tumbleford-calf', place: 'tumbleford', noticeStill: 0.6, icon: 'calf', premise: 'tumbleford.job.calf.premise', finish: 'tumbleford.job.calf.finish', ending: 'tumbleford-calf',
  cast: [{ type: 'tumbleford-calf', who: 'calf', at: at2(CALF_AT), yaw: Math.PI / 2 }],
  glimpse: [
    { x: CALF_AT.x - 5, y: 3, z: CALF_AT.z + 6, lookX: CALF_AT.x, lookY: 0.6, lookZ: CALF_AT.z },
    { x: CALF_HOME.x + 5, y: 3, z: CALF_HOME.z - 6, lookX: CALF_HOME.x, lookY: 0.3, lookZ: CALF_HOME.z },
  ],
  steps: [
    {
      kind: 'listen', where: { x: CALF_LISTEN.x, z: CALF_LISTEN.z, r: CALF_LISTEN_R },
      handoff: { sight: 'A little calf stands by the cactus garden, mooing, and lifts its head to look at her', at: at2(CALF_AT), sound: 'call', actor: { who: 'calf', act: 'call' } },
      beacon: { sight: 'twinkles on the little calf, mooing', at: at2(CALF_AT), sound: 'call', actor: { who: 'calf', act: 'call' } },
      notice: { x: CALF_LISTEN.x, y: 0.8, z: CALF_LISTEN.z }, state: 'she is beside the little calf', stamp: '🐮',
      kidSays: 'Walk to the little calf. It is mooing.',
    },
    {
      kind: 'lead', where: { x: CALF_HOME.x, z: CALF_HOME.z, r: CALF_HOME_R }, retry: at2(CALF_LISTEN),
      mover: { type: 'lead', start: at2(CALF_AT), home: at2(CALF_HOME), near: 1.8, far: 7, call: 11, speed: 1.9, trail: true, actor: { who: 'calf' } },
      handoff: { sight: 'The calf trots up beside her, and far off a column of light stands by the corral', at: at2(CALF_HOME), shaft: at2(CALF_HOME) },
      beacon: { sight: 'a column of light by the corral, the calf walking after the cat', at: at2(CALF_HOME), shaft: at2(CALF_HOME) },
      notice: { x: CALF_HOME.x, y: 0.6, z: CALF_HOME.z }, state: 'the calf is home by the corral', stamp: '🏠',
      kidSays: 'Walk back to the corral. The calf follows you.',
    },
    { // 3. a quiet moment beside it
      kind: 'listen', where: { x: CALF_HOME.x, z: CALF_HOME.z, r: CALF_HOME_R + 0.6 }, hold: CALF_REST_HOLD,
      handoff: { sight: 'The calf stands still by the corral, nodding its head', at: at2(CALF_HOME), sound: 'call', actor: { who: 'calf', act: 'call' } },
      beacon: { sight: 'a glow on the calf by the corral', at: at2(CALF_HOME) },
      notice: { x: CALF_HOME.x, y: 0.8, z: CALF_HOME.z }, state: 'she is resting beside the calf', stamp: '💛',
      kidSays: 'Stay a moment beside the calf.',
    },
  ],
});

const MILK = Object.freeze({
  id: 'tumbleford-milk', place: 'tumbleford', noticeStill: 0.6, icon: 'parcel', premise: 'tumbleford.job.milk.premise', finish: 'tumbleford.job.milk.finish', ending: 'tumbleford-milk',
  glimpse: [
    { x: MILK_AT.x + 4, y: 2.6, z: MILK_AT.z + 6, lookX: MILK_AT.x, lookY: 0.3, lookZ: MILK_AT.z },
    { x: MILK_DROP.x + 4, y: 2.6, z: MILK_DROP.z + 6, lookX: MILK_DROP.x, lookY: 0.3, lookZ: MILK_DROP.z },
  ],
  steps: [
    {
      kind: 'listen', where: { x: MILK_LISTEN.x, z: MILK_LISTEN.z, r: MILK_LISTEN_R },
      handoff: { sight: 'A parcel of milk sits on the General Store porch, with a column of light on it', at: at2(MILK_AT), shaft: at2(MILK_AT) },
      beacon: { sight: 'a column of light and a twinkle on the parcel by the General Store', at: at2(MILK_AT), shaft: at2(MILK_AT) },
      notice: { x: MILK_LISTEN.x, y: 0.6, z: MILK_LISTEN.z }, state: 'she is at the General Store porch', stamp: '🏪',
      kidSays: 'Walk to the General Store porch. The milk is waiting.',
    },
    {
      kind: 'carry', item: 'tumbleford-milk', itemKind: 'parcel', itemAt: at2(MILK_AT), grab: true, where: { x: MILK_AT.x, z: MILK_AT.z, r: MILK_R },
      handoff: { sight: 'The parcel lies on the boards at her paws', at: at2(MILK_AT) },
      beacon: { sight: 'a twinkle on the parcel', at: at2(MILK_AT) },
      notice: { x: MILK_AT.x, y: 0.3, z: MILK_AT.z }, state: 'the parcel is in her mouth', stamp: '🥛',
      kidSays: '{Act} to pick up the milk parcel.',
    },
    {
      kind: 'carry', item: 'tumbleford-milk', itemKind: 'parcel', itemAt: at2(MILK_AT), autoDrop: true, where: { x: MILK_DROP.x, z: MILK_DROP.z, r: MILK_DROP_R },
      handoff: { sight: 'A column of light stands on the Milk Bar porch, where the milk can go', at: at2(MILK_DROP), shaft: at2(MILK_DROP) },
      beacon: { sight: 'a column of light and a glow on the Milk Bar porch', at: at2(MILK_DROP), shaft: at2(MILK_DROP) },
      notice: { x: MILK_DROP.x, y: 0.4, z: MILK_DROP.z }, state: 'the milk is at the Milk Bar', stamp: '✨',
      kidSays: '{Act} to leave the milk on the Milk Bar porch.',
    },
  ],
});

export const RECIPES = Object.freeze([ROUNDUP, CALF, MILK]);
