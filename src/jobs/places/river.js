// =============================================================================
// PLACE JOBS, THE RIVER: THE DUCKLING (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish. The River is a canon territory: the lines say "the ducks" and
// "the reeds" and read the same in the everyday words and the clan words (the lines still go through the word set at call time, like the Woods').
//   river-duckling  A duckling drifted into the reeds   listen (the mother duck quacks, waddles up the pond path to the cat and leads her back), wade (out into the shallows to her),
//                                                       search (three clumps of reeds sway, the duckling peeps from one), lead (it paddles after her back to its mother)
// Where things are: riverdata.js. What they look like: riveracts.js. The mother is the pond's own duck (adopted) and the duckling a small fluffy one; the pond's duck-parade moment sits
// out on a job walk (world/river.js life). Every step is found by SIGHT and sound: the mother is the cue, no light pillar anywhere.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerRiverActs } from './riveracts.js';
import { MOTHER_START, MEET, BANK_END, BANK_GAZE, ROUTES, BANK, SWIM_TO, WADE, SPOTS, REED_MID, MOTHER_AT, HOME, duckAt } from './riverdata.js';

registerJobText({
  'river.job.duckling.premise': () => phrase('river.job.duckling.premise'),
  'river.job.duckling.finish': () => phrase('river.job.duckling.finish'),
});
registerRiverActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const yawFacing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the duck models face -z
const mother = () => ({ type: 'river-duck', who: 'mother', at: at2(MOTHER_START), yaw: yawFacing(MOTHER_START, MEET), routes: ROUTES, gaze: at2(BANK_GAZE) });
const duckling = (spot) => ({ type: 'river-duckling', who: 'duckling', at: at2(duckAt(spot)), yaw: yawFacing(duckAt(spot), HOME), hidden: true });

// the steps for the clump the duckling is in
function stepsFor(spot) {
  const d = duckAt(spot);
  return [
    { // 1. the mother duck quacks out on the pond, waddles up the pond path toward the cat, turns and leads her back along it to the pond's bank
      kind: 'listen', where: { x: BANK.x, z: BANK.z, r: BANK.r },
      handoff: { sight: 'A big mother duck on the pond quacks and quacks, then waddles up the path toward her, stops, turns round and looks back at her', at: at2(MOTHER_START), sound: 'call', actor: { who: 'mother', act: 'walkTo', to: { ...at2(BANK_END), route: 'edge' } } },
      beacon: { sight: 'twinkles on the bank where the mother duck is leading her, rings spreading from the duck as she quacks', at: at2(BANK_END), actor: { who: 'mother', act: 'call' } },
      notice: { x: MOTHER_START.x, y: 0.4, z: MOTHER_START.z }, state: 'she is on the bank beside the mother duck', stamp: '👂',
      kidSays: 'A mama duck is quacking and quacking! She waddles up the path to me and then back to the pond, so I follow her.',
      fx: ['callring', 'river-hush', 'clearzone'],
    },
    { // 2. the mother swims out from the bank into the water and calls from it: out into the shallows to her
      kind: 'wade', where: { x: WADE.x, z: WADE.z, r: WADE.r },
      handoff: { sight: 'The mother duck slides into the pond and swims out from the bank, quacking, then bobs there and stares at the reeds', at: at2(BANK_END), sound: 'call', actor: { who: 'mother', act: 'walkTo', to: at2(SWIM_TO) } },
      beacon: { sight: 'twinkles on the mother duck out on the water, rings spreading from her; the shallows by the bank lead out to her', at: at2(SWIM_TO), actor: { who: 'mother', act: 'call' } },
      notice: { x: SWIM_TO.x, y: 0.3, z: SWIM_TO.z }, state: 'she is wading in the shallows beside the mother duck', stamp: '💦',
      kidSays: 'The mama duck swam out into the pond and she keeps looking at the reeds. I wade in after her, paws wet!',
      fx: ['callring', 'river-hush', 'clearzone'],
    },
    { // 3. three clumps of reeds sway by the bank, one harder; a thin peep comes from it, and a little duckling peeks out as she comes near
      kind: 'search', where: { x: spot.x, z: spot.z, r: 4 }, items: [at2(spot)],
      handoff: { sight: 'The mother duck climbs out of the pond beside three clumps of reeds and stares at them; they sway, one much harder, and a thin peep comes from it', at: at2(REED_MID), sound: 'squeak', actor: { who: 'mother', act: 'walkTo', to: at2(MOTHER_AT) } },
      beacon: { sight: 'twinkles on the mother duck as she stands quacking by the reeds, rings spreading from her, and on the clump that sways hardest as she comes near', at: at2(MOTHER_AT), actor: { who: 'mother', act: 'call' } },
      notice: { x: d.x, y: 0.3, z: d.z }, state: 'she is beside the duckling in the reeds', stamp: '🌾',
      kidSays: 'The reeds are swaying and something is peeping in them! A tiny yellow duckling is hiding in there.',
      fx: ['river-reeds', 'callring', 'river-hush', 'clearzone'],
    },
    { // 4. the duckling paddles after her along the bank, back to its mother, who waits at the pond's south edge calling
      kind: 'lead', where: { x: HOME.x, z: HOME.z, r: 3.5 },
      mover: { type: 'lead', start: at2(d), home: at2(HOME), near: 1.6, far: 7, call: 11, speed: 1.9, actor: { type: 'river-duckling', who: 'duckling' } },
      handoff: { sight: 'The little duckling hops out from the reeds and peeps; far off the mother duck swims to the pond\'s near edge and quacks', at: at2(d), sound: 'squeak', actor: { who: 'mother', act: 'walkTo', to: at2(HOME) } },
      beacon: { sight: 'twinkles on the mother duck waiting at the pond\'s edge, rings spreading from her as she quacks; the duckling paddles after the cat', at: at2(HOME), actor: { who: 'mother', act: 'call' } },
      notice: { x: HOME.x, y: 0.4, z: HOME.z }, state: 'the duckling is beside its mother at the pond', stamp: '🦆',
      kidSays: 'The duckling follows me! The mama duck is waiting at the pond, so I walk slowly and take it back.',
      fx: ['callring', 'river-hush', 'clearzone'],
    },
  ];
}

const DUCKLING_JOB = Object.freeze({
  id: 'river-duckling', place: 'river', icon: 'duckling', premise: 'river.job.duckling.premise', finish: 'river.job.duckling.finish', ending: 'river-paddle',
  // her first view looks at the pond; the mother is on it from the glimpse on, and the duckling is out of sight by its clump until she gets near
  cast: [{ type: 'river-look', who: 'look', at: at2(MOTHER_START) }, mother(), duckling(SPOTS[0])],
  // the mother duck on the pond, then the pond's near bank, where the two are together again
  glimpse: [
    { x: 49, y: 3.2, z: 8, lookX: MOTHER_START.x, lookY: 0.4, lookZ: MOTHER_START.z },
    { x: 41, y: 2.8, z: 9, lookX: HOME.x, lookY: 0.4, lookZ: HOME.z },
  ],
  steps: stepsFor(SPOTS[0]),
  // the duckling is in one of the three clumps, by the job seed (one spot a walk, the same on every device in a room)
  resolve(seed) {
    const spot = SPOTS[(seed >>> 0) % SPOTS.length];
    return { ...DUCKLING_JOB, resolve: undefined, cast: [{ type: 'river-look', who: 'look', at: at2(MOTHER_START) }, mother(), duckling(spot)], steps: stepsFor(spot) };
  },
});

export const RECIPES = Object.freeze([DUCKLING_JOB]);
