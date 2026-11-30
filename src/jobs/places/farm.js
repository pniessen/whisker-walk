// =============================================================================
// PLACE JOBS, THE FARM: THE LOST KITTEN (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   farm-kitten  The barn cat's kitten   listen (the barn cat calls from the hay door), search (the sway in the wheat), carry (pick it up), carry (up the bale stair to the loft)
// Where things are: farmdata.js. What they look and sound like: farmacts.js. Every step is found from where the last one ended by SIGHT: the barn cat in the hay door
// calls and stares across at the wheat, three tufts of wheat sway (one harder, a small kitten mews and sits up in it), it sits mewing to be picked up, and the barn cat
// calls from the hay door under a column of light while twinkles climb the bale stair to her. A sound is only an extra.
// The farm's own jobs sit out on a job walk, and so do the hayloft's own barn cat and orange kitten (world/farm.js life: the job's two stand in for them).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerFarmActs } from './farmacts.js';
import { MUM, MUM_COAT, TRACK_MOUTH, YARD, SPOTS, CLIMB, HAYLOFT, LOFT_Y } from './farmdata.js';

registerJobText({
  'farm.job.kitten.premise': () => phrase('farm.job.kitten.premise'),
  'farm.job.kitten.finish': () => phrase('farm.job.kitten.finish'),
});
registerFarmActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const yawFacing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat models face -z
const mum = () => ({ type: 'cat', who: 'mum', name: 'Barn cat', breed: 'tabby', coat: MUM_COAT, scale: 1.15, at: { x: MUM.x, y: MUM.y, z: MUM.z }, yaw: yawFacing(MUM, { x: MUM.x, z: MUM.z + 10 }) });
const kitten = (spot) => ({ type: 'farm-kitten', who: 'kitten', at: at2(spot), yaw: yawFacing(spot, YARD) });

// the steps for the spot the kitten is in
function stepsFor(spot) {
  return [
    { // 1. the barn cat in the hay door calls, turns and stares across at the wheat
      kind: 'listen', where: { ...YARD },
      handoff: { sight: 'A grey barn cat sits in the hay door of the big red barn, calling out and staring away across the farm toward the wheat field', at: { x: MUM.x, y: MUM.y, z: MUM.z }, sound: 'mew', actor: { who: 'mum', act: 'show', to: at2(TRACK_MOUTH) } },
      beacon: { sight: 'twinkles on the barn cat in the hay door and pale rings spreading from her as she keeps calling', at: { x: MUM.x, y: MUM.y, z: MUM.z }, sound: 'mew', actor: { who: 'mum', act: 'call' } },
      notice: { x: MUM.x, y: MUM.y + 0.4, z: MUM.z }, state: 'she is in the yard under the hay door', stamp: '👂',
      kidSays: 'A cat is calling from the high barn door, and she keeps staring over at the wheat!',
      fx: ['callring', 'farm-hush', 'clearzone'],
    },
    { // 2. three tufts of wheat sway, one harder; a thin mew from it, and a small kitten sits up in it
      kind: 'search', where: { x: spot.x, z: spot.z, r: 4 }, items: [at2(spot)],
      handoff: { sight: 'Three tufts of wheat sway in the field, one much harder, and a thin mew comes from it as a little kitten sits up in it', at: at2(spot), sound: 'mew', actor: { who: 'kitten', act: 'call' } },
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
    { // 4. up the bale stair to the hayloft (bale, bale, hay door, loft); the barn cat calls from the hay door under a column of light
      kind: 'carry', item: 'farm-kitten', itemKind: 'kitten', itemAt: at2(spot), autoDrop: true, where: { x: HAYLOFT.x, y: LOFT_Y, z: HAYLOFT.z, r: 1.6 },
      handoff: { sight: 'The barn cat in the hay door calls to her, pale rings spreading from her, and stares down at the kitten', at: { x: MUM.x, y: MUM.y, z: MUM.z }, sound: 'mew', actor: { who: 'mum', act: 'call' } },
      beacon: { sight: 'a column of light over the hay door; twinkles climb the hay bales up to the barn cat calling in it', at: at2(CLIMB[0]), shaft: { x: MUM.x, z: MUM.z, scale: 1.4 }, stairs: CLIMB.map((p) => ({ ...p })), sound: 'mew', actor: { who: 'mum', act: 'look' } },
      notice: { x: MUM.x, y: MUM.y + 0.4, z: MUM.z }, state: 'the kitten is in the hayloft with its mother', stamp: '🏠',
      kidSays: 'The mama cat is calling from the high barn door! I carry the kitten up the hay bales to her.',
      fx: ['callring', 'shaft', 'stairglow', 'farm-hush', 'clearzone'],
    },
  ];
}

const KITTEN_JOB = Object.freeze({
  id: 'farm-kitten', place: 'farm', icon: 'kitten', premise: 'farm.job.kitten.premise', finish: 'farm.job.kitten.finish', ending: 'farm-nuzzle', cast: [mum()], // the barn cat is in the hay door from the glimpse to the ending
  // the wheat field behind the barn, then the barn cat in the hay door, where it ends
  glimpse: [
    { x: 16, y: 3.2, z: -18.5, lookX: 5, lookY: 0.9, lookZ: -31 },
    { x: 9.5, y: 4.4, z: -3.2, lookX: MUM.x, lookY: 3.2, lookZ: MUM.z },
  ],
  steps: stepsFor(SPOTS[0]),
  // the kitten is in one of the three tufts, by the job seed (one spot a walk, the same on every device in a room)
  resolve(seed) { return { ...KITTEN_JOB, resolve: undefined, steps: stepsFor(SPOTS[(seed >>> 0) % SPOTS.length]) }; },
});

export const RECIPES = Object.freeze([KITTEN_JOB]);
