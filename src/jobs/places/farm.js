// =============================================================================
// PLACE JOBS, THE FARM: THE LOST KITTEN (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   farm-kitten  The barn cat's kitten   listen (the barn cat calls on the lane, then leads her to the wheat), search (the sway in the wheat), carry (pick it up), carry (up the bale stair to the loft)
// Where things are: farmdata.js. What they look and sound like: farmacts.js. Every step is found from where the last one ended by SIGHT: the barn cat waits on the lane in view
// of the spawn, calls, and trots off to the wheat's edge as the child comes (she is the cue; no light pillar anywhere), three tufts of wheat sway beside them (a small kitten mews in
// one), it sits mewing to be picked up, and the barn cat trots to the foot of the bale stair and calls there while twinkles climb the bales. A sound is only an extra.
// The farm's own jobs sit out on a job walk, and so do the hayloft's own barn cat and orange kitten (world/farm.js life: the job's two stand in for them).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerFarmActs } from './farmacts.js';
import { MUM_START, MUM_LOFT, FIELD_EDGE, GAZE, STAIR_FOOT, ROUTES, SPAWN, SPOTS, CLIMB, HAYLOFT, LOFT_Y } from './farmdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'farm.job.kitten.premise': () => phrase('farm.job.kitten.premise'),
  'farm.job.kitten.finish': () => phrase('farm.job.kitten.finish'),
});
registerFarmActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat models face -z
const mum = () => ({ type: 'farm-mum', who: 'mum', at: at2(MUM_START), yaw: yawFacing(MUM_START, SPAWN), routes: ROUTES, gaze: at2(GAZE) });
const kitten = (/** @type {import('../../types/jobs.js').XZ} */ spot) => ({ type: 'farm-kitten', who: 'kitten', at: at2(spot), yaw: yawFacing(spot, FIELD_EDGE) });
const loftAt = { x: MUM_LOFT.x, y: MUM_LOFT.y, z: MUM_LOFT.z };

// the steps for the spot the kitten is in
function stepsFor(/** @type {import('../../types/jobs.js').XZ} */ spot) {
  return [
    { // 1. the barn cat waits on the lane in view of the gate and calls; as the child comes she trots off round the barn toward the wheat, waiting for her, and stops at the field's edge calling into it
      kind: 'listen', where: { x: FIELD_EDGE.x, z: FIELD_EDGE.z, r: FIELD_EDGE.r },
      handoff: { sight: 'A grey barn cat sits on the lane ahead of her, calling, pale rings spreading from her as she looks straight at her', at: at2(MUM_START), sound: 'mew', actor: { who: 'mum', act: 'call' } },
      beacon: { sight: 'the barn cat trots off down the lane and the yard toward the wheat field, stopping to look back whenever she falls behind', at: at2(FIELD_EDGE), sound: 'mew', actor: { who: 'mum', act: 'walkTo', to: { ...at2(FIELD_EDGE), route: 'edge' } } },
      notice: { x: MUM_START.x, y: 0.7, z: MUM_START.z }, state: 'she is beside the barn cat at the edge of the wheat', stamp: '👂',
      kidSays: 'A cat is calling me! She runs off toward the wheat field and waits for me to catch up.',
      fx: ['callring', 'farm-hush', 'clearzone'],
    },
    { // 2. three tufts of wheat sway out in the field, one harder; a thin mew from it, and a small kitten sits up in it
      kind: 'search', where: { x: spot.x, z: spot.z, r: 4 }, items: [at2(spot)],
      handoff: { sight: 'Three tufts of wheat sway out in the field, one much harder, and a thin mew comes from it as a little kitten sits up in it; the barn cat beside her stares at them', at: at2(spot), sound: 'mew', actor: { who: 'kitten', act: 'call' } },
      beacon: { sight: 'twinkles on the hard-swaying tuft, with pale rings spreading from the little kitten mewing in it', at: at2(spot), sound: 'mew', actor: { who: 'kitten', act: 'call' } },
      notice: { x: spot.x, y: 0.5, z: spot.z }, state: 'she is beside the kitten in the wheat', stamp: '🌾',
      kidSays: 'The wheat is swaying and something is mewing in it! A tiny kitten got lost in the field.',
      actors: [kitten(spot)], fx: ['farm-wheat', 'callring', 'farm-hush', 'clearzone'],
    },
    { // 3. the kitten sits mewing in the wheat; pick it up gently in her mouth
      kind: 'carry', item: 'farm-kitten', itemKind: 'kitten', itemAt: at2(spot), grab: true, where: { x: spot.x, z: spot.z, r: 1.4 },
      handoff: { sight: 'The little kitten sits at her paws in the wheat, mewing up at her', at: at2(spot), sound: 'mew' },
      beacon: { sight: 'twinkles on the little kitten at her paws', at: at2(spot) },
      notice: { x: spot.x, y: 0.3, z: spot.z }, state: 'the kitten is in her mouth', stamp: '🐈',
      kidSays: 'There is the little kitten! I pick it up gently in my mouth.',
      fx: ['farm-hush', 'clearzone'],
    },
    { // 4. the barn cat trots back round the barn to the foot of the hay bales and calls there; twinkles climb the bales (bale, bale, hay door, loft)
      kind: 'carry', item: 'farm-kitten', itemKind: 'kitten', itemAt: at2(spot), autoDrop: true, where: { x: HAYLOFT.x, y: LOFT_Y, z: HAYLOFT.z, r: 1.6 },
      handoff: { sight: 'The barn cat trots away round the corner of the barn to the foot of the hay bales, looking back at her, and sits there calling', at: at2(STAIR_FOOT), sound: 'mew', actor: { who: 'mum', act: 'walkTo', to: { ...at2(STAIR_FOOT), route: 'foot' } } },
      beacon: { sight: 'twinkles climb the hay bales from where the barn cat sits calling, bale, bale, hay door, loft', at: at2(CLIMB[0]), stairs: CLIMB.map((p) => ({ ...p })), sound: 'mew', actor: { who: 'mum', act: 'look' } },
      notice: { x: STAIR_FOOT.x, y: 0.6, z: STAIR_FOOT.z }, state: 'the kitten is in the hayloft with its mother', stamp: '🏠',
      kidSays: 'The mama cat hurried to the hay bales by the barn! I carry the kitten up the bales to the loft.',
      fx: ['callring', 'stairglow', 'farm-hush', 'clearzone'],
    },
  ];
}

const KITTEN_JOB = Object.freeze({
  id: 'farm-kitten', place: 'farm', noticeStill: 0.6, icon: 'kitten', premise: 'farm.job.kitten.premise', finish: 'farm.job.kitten.finish', ending: 'farm-nuzzle', cast: [mum()], // the barn cat is on the lane from the glimpse until the ending
  // the barn cat on the lane by the gate, then the hay door of the barn, where it ends
  glimpse: [
    { x: -5, y: 3.4, z: 41, lookX: MUM_START.x, lookY: 0.7, lookZ: MUM_START.z },
    { x: 9.5, y: 4.4, z: -3.2, lookX: loftAt.x, lookY: 3.2, lookZ: loftAt.z },
  ],
  steps: stepsFor(SPOTS[0]),
  // the kitten is in one of the three tufts, by the job seed (one spot a walk, the same on every device in a room)
  /** @param {number} seed */
  resolve(seed) { return { ...KITTEN_JOB, resolve: undefined, steps: stepsFor(SPOTS[(seed >>> 0) % SPOTS.length]) }; },
});

export const RECIPES = Object.freeze([KITTEN_JOB]);
