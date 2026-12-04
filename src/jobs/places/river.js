// =============================================================================
// PLACE JOBS, THE RIVER: THE DUCKLING (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish. The River is a canon territory: the lines say "the ducks" and
// "the reeds" and read the same in the everyday words and the clan words (the lines still go through the word set at call time, like the Woods').
//   river-kingfisher  A kingfisher flashes between the willows   listen (a blue bird by the path), follow (willow to willow, north), wade (the shallows where it plunged)
//   river-dragonfly   Dragonflies dance over the stepping stones  listen, repeat (hop the stones in their order), reach (the warm rock they fly to)
//   river-duckling  A duckling drifted into the reeds   listen (the mother duck quacks, waddles up the pond path to the cat and leads her back), wade (out into the shallows to her),
//                                                       search (three clumps of reeds sway, the duckling peeps from one), lead (it paddles after her back to its mother)
// Where things are: riverdata.js. What they look like: riveracts.js. The mother is the pond's own duck (adopted) and the duckling a small fluffy one; the pond's duck-parade moment sits
// out on a job walk (world/river.js life). Every step is found by SIGHT and sound: the mother is the cue, no light pillar anywhere.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerRiverActs } from './riveracts.js';
import {
  MOTHER_START, MEET, BANK_END, BANK_GAZE, ROUTES, BANK, SWIM_TO, WADE, SPOTS, REED_MID, MOTHER_AT, HOME, duckAt,
  FISHER_AT, FISHER_LISTEN, FISHER_PATH, FISHER_HIDES, FISHER_RETRY, FISHER_WADE, DIVE, FLY_AT, FLY_LISTEN, FLY_MID, FLY_STONES, FLY_ORDER, WARM_ROCK, WARM_RETRY,
} from './riverdata.js';

registerJobText({
  'river.job.duckling.premise': () => phrase('river.job.duckling.premise'),
  'river.job.duckling.finish': () => phrase('river.job.duckling.finish'),
  'river.job.kingfisher.premise': () => phrase('river.job.kingfisher.premise'),
  'river.job.kingfisher.finish': () => phrase('river.job.kingfisher.finish'),
  'river.job.dragonfly.premise': () => phrase('river.job.dragonfly.premise'),
  'river.job.dragonfly.finish': () => phrase('river.job.dragonfly.finish'),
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

const look = (to) => ({ type: 'river-look', who: 'look', at: at2(to) });
const FISH_FX = ['callring', 'river-hush', 'clearzone'];
const flightEnd = FISHER_PATH[FISHER_PATH.length - 1];

const KINGFISHER_JOB = Object.freeze({
  id: 'river-kingfisher', place: 'river', stats: ['senses', 'stealth'], icon: 'chick', premise: 'river.job.kingfisher.premise', finish: 'river.job.kingfisher.finish', ending: 'river-fisher',
  cast: [look(FISHER_AT), { type: 'river-kingfisher', who: 'fisher', at: at2(FISHER_AT), yaw: yawFacing(FISHER_AT, FISHER_LISTEN) }],
  glimpse: [
    { x: -4, y: 3.2, z: 18, lookX: FISHER_AT.x, lookY: 1.2, lookZ: FISHER_AT.z },
    { x: -7, y: 3.4, z: -22, lookX: DIVE.x, lookY: 0.2, lookZ: DIVE.z },
  ],
  steps: [
    { // 1. a thin whistle and a blue shape in the willow by the path
      kind: 'listen', where: { x: FISHER_LISTEN.x, z: FISHER_LISTEN.z, r: 2 },
      handoff: { sight: 'A bright blue and orange bird sits low in a willow beside the path, bobbing and whistling', at: at2(FISHER_AT), sound: 'chime', actor: { who: 'fisher', act: 'call' } },
      beacon: { sight: 'twinkles under the willow where the blue bird sits, rings spreading from it as it whistles', at: at2(FISHER_AT), sound: 'chime', actor: { who: 'fisher', act: 'look' } },
      notice: { x: FISHER_AT.x, y: 1.3, z: FISHER_AT.z }, state: 'she is beside the willow with the blue bird in it', stamp: '👂',
      kidSays: 'A bright blue bird is whistling in the tree! I go closer to look.',
      fx: FISH_FX,
    },
    { // 2. it flits north from tree to tree, waits if she falls behind, flies to cover if she rushes it
      kind: 'follow', where: { x: flightEnd.x, z: flightEnd.z, r: 3 }, retry: at2(FISHER_RETRY),
      mover: { type: 'follow', path: FISHER_PATH.map(at2), hides: FISHER_HIDES.map(at2), wake: 6, lag: 11, speed: 2.2, actor: { who: 'fisher' } },
      handoff: { sight: 'The blue bird flashes off along the bank in a blue streak, stops, and looks back at her', at: at2(FISHER_PATH[1]), sound: 'chime' },
      beacon: { sight: 'twinkles under the old willow far up the bank, where the blue streak is heading', at: at2(flightEnd), actor: { who: 'fisher', act: 'look' } },
      notice: { x: FISHER_PATH[1].x, y: 1.3, z: FISHER_PATH[1].z }, state: 'she is at the river by the old willow with the blue bird', stamp: '🐦',
      kidSays: 'The blue bird flies on and waits for me. I walk after it, not too fast.',
      fx: ['river-hush', 'clearzone'],
    },
    { // 3. it plunges: rings spread on the shallows and something silver glints; she wades in paw-deep
      kind: 'wade', where: { x: FISHER_WADE.x, z: FISHER_WADE.z, r: 1.1 },
      handoff: { sight: 'The blue bird dives into the river with a splash; rings spread on the water and a silver glint shines there', at: at2(DIVE), sound: 'bubble', actor: { who: 'fisher', act: 'walkTo', to: { x: DIVE.x, z: DIVE.z, lift: 0.1 } } },
      beacon: { sight: 'twinkles in the shallows beside the spreading rings and the silver glint', at: at2(FISHER_WADE), sound: 'bubble' },
      notice: { x: DIVE.x, y: 0.3, z: DIVE.z }, state: 'she is paddling in the shallows beside the splash', stamp: '💦',
      kidSays: 'It dived in the water! I paddle in where the rings are to see.',
      fx: ['river-splash', 'river-hush', 'clearzone'],
    },
  ],
});

const cloudAt = (to) => ({ who: 'cloud', act: 'walkTo', to });
const DRAGONFLY_JOB = Object.freeze({
  id: 'river-dragonfly', place: 'river', stats: ['agility', 'senses'], icon: 'chick', premise: 'river.job.dragonfly.premise', finish: 'river.job.dragonfly.finish', ending: 'river-spiral',
  cast: [look(FLY_MID), { type: 'river-flies', who: 'cloud', at: at2(FLY_MID) }],
  glimpse: [
    { x: 31, y: 3.4, z: -3, lookX: FLY_MID.x, lookY: 0.8, lookZ: FLY_MID.z },
    { x: 29, y: 3.2, z: -19, lookX: WARM_ROCK.x, lookY: 0.9, lookZ: WARM_ROCK.z },
  ],
  steps: [
    { // 1. a shimmering cloud over the stepping stones
      kind: 'listen', where: { x: FLY_LISTEN.x, z: FLY_LISTEN.z, r: 1.4 },
      handoff: { sight: 'A cloud of big bright dragonflies swirls and shimmers over the stepping stones', at: at2(FLY_AT), sound: 'chime', actor: { who: 'cloud', act: 'call' } },
      beacon: { sight: 'twinkles at the near end of the stepping stones under the swirling dragonflies', at: at2(FLY_AT), sound: 'chime' },
      notice: { x: FLY_MID.x, y: 1, z: FLY_MID.z }, state: 'she is at the end of the stepping stones', stamp: '👂',
      kidSays: 'Shiny dragonflies are dancing over the stones! I go to see.',
      fx: ['river-hush', 'clearzone'],
    },
    { // 2. they land on three stones one by one, each in a ring of light; she hops onto the same stones in that order (a wrong one and they show it again)
      kind: 'repeat', where: { x: FLY_LISTEN.x, z: FLY_LISTEN.z, r: 5 }, order: FLY_ORDER.slice(), points: FLY_STONES.map(at2),
      handoff: { sight: 'One dragonfly lands on a stone inside a ring of light, then another on the next, then the third', at: at2(FLY_MID), sound: 'chime' },
      beacon: { sight: 'twinkles over the stones while the dragonflies show their order with rings of light', at: at2(FLY_MID) },
      notice: { x: FLY_MID.x, y: 0.5, z: FLY_MID.z }, state: 'she has hopped the three stones in order', stamp: '🪨',
      kidSays: 'They land on the stones one by one. I hop onto the same stones in the same order!',
      fx: ['river-dance', 'river-hush', 'clearzone'],
    },
    { // 3. the cloud streams to the low warm rock and hangs over it: she hops up
      kind: 'reach', where: { x: WARM_ROCK.x, z: WARM_ROCK.z, y: WARM_ROCK.y, r: 1.1 }, retry: at2(WARM_RETRY),
      handoff: { sight: 'The dragonflies stream off the stones to a low warm rock and hang in the air over it', at: at2(WARM_ROCK), sound: 'chime', actor: cloudAt({ x: WARM_ROCK.x, z: WARM_ROCK.z, lift: 0.7 }) },
      beacon: { sight: 'twinkles on top of the low rock under the hovering dragonflies', at: { x: WARM_ROCK.x, y: WARM_ROCK.y, z: WARM_ROCK.z }, stairs: [{ x: WARM_ROCK.x, y: WARM_ROCK.y, z: WARM_ROCK.z }] },
      notice: { x: WARM_ROCK.x, y: 1.5, z: WARM_ROCK.z }, state: 'she is on the warm rock with the dragonflies', stamp: '✨',
      kidSays: 'The dragonflies went to the rock. I hop up to them!',
      fx: ['stairglow', 'river-hush', 'clearzone'],
    },
  ],
});

export const RECIPES = Object.freeze([DUCKLING_JOB, KINGFISHER_JOB, DRAGONFLY_JOB]);
