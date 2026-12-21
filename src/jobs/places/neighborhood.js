// =============================================================================
// PLACE JOBS, THE NEIGHBOURHOOD: THE SEED JOB. Lazy jobs chunk only. Plain recipe data, no words but the premise and the finish.
//   neighborhood-seed   The seed bag   listen, follow, reach (the billboard crates), carry (back to the feeder)
//   neighborhood-glasses (B2 batch A)  Grandpa's glasses in the dog's yard   listen, sneak (the dozing dog), reach (out over the fence top, glasses in her mouth), carry (to Grandpa)
//   neighborhood-gate    (B2 batch A)  the boy's key behind the gate         listen, reach (through the cat flap), carry (grab the key), carry (back out to the boy)
// Where things are: neighborhooddata.js. What they look and sound like: neighborhoodacts.js. Every step is found from where the last one ended by SIGHT: the feeder and the squirrel
// holding the bag are both in view from the spawn; the squirrel stops and looks back at every bend; it climbs the crates ahead of her and scolds from the top; the bag lands by the crates.
// The job id is "neighborhood-seed" (the id must start with the place id and a dash).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerNeighborhoodActs } from './neighborhoodacts.js';
import { FEEDER, FEEDER_STAND, SQUIRREL_START, LISTEN, RUN, RUN_HIDES, FOOT, RETRY_FOLLOW, LOOKOUT, CLIMB, STAIRS, SQUIRREL_TOP, RETRY_REACH, BAG_AT, SQUIRREL_AWAY } from './neighborhooddata.js';
import {
  DOG_AT, DOG_LOOKS, GRANDPA, GLASSES_AT, LISTEN_GLASSES, SNEAK_START, SNEAK_GLASSES, FENCE_TOP, FENCE_RETRY, FENCE_WHERE, GRANDPA_FEET, FLAP, BOY, KEY_AT, LISTEN_GATE, INSIDE, GATE_RETRY, BOY_HAND,
} from './neighborhooddata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */

registerJobText({
  'neighborhood.job.seed.premise': () => phrase('neighborhood.job.seed.premise'),
  'neighborhood.job.seed.finish': () => phrase('neighborhood.job.seed.finish'),
  'neighborhood.job.glasses.premise': () => phrase('neighborhood.job.glasses.premise'),
  'neighborhood.job.glasses.finish': () => phrase('neighborhood.job.glasses.finish'),
  'neighborhood.job.gate.premise': () => phrase('neighborhood.job.gate.premise'),
  'neighborhood.job.gate.finish': () => phrase('neighborhood.job.gate.finish'),
});
registerNeighborhoodActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the critter models face -z
const feeder = () => ({ type: 'hood-feeder', who: 'feeder', at: at2(FEEDER) });
const squirrel = () => ({ type: 'hood-squirrel', who: 'squirrel', at: at2(SQUIRREL_START), yaw: yawFacing(SQUIRREL_START, { x: 0, z: 45 }) });
const SQUIRREL_RUN_UP = { ...SQUIRREL_TOP, via: CLIMB.slice(0, 3).map((p) => ({ ...p })) }; // from the crate foot, up the crates, to the top of the board
const SQUIRREL_RUN_OFF = { ...SQUIRREL_AWAY.at(-1), via: SQUIRREL_AWAY.slice(0, -1).map((p) => ({ ...p })), vanish: true };

const SEED = Object.freeze({
  id: 'neighborhood-seed', place: 'neighborhood', noticeR: 2.5, noticeStill: 0.6, icon: 'seedbag', premise: 'neighborhood.job.seed.premise', finish: 'neighborhood.job.seed.finish', ending: 'hood-seed',
  cast: [feeder(), squirrel()], // the empty feeder with its hungry birds and the squirrel with the bag stand in the street from the glimpse on
  // the billboard and its crates at the end of the squirrel's run, then the feeder with the squirrel beside it, where the job begins and ends
  glimpse: [
    { x: -3, y: 3.2, z: -5.5, lookX: 8.2, lookY: 2.3, lookZ: -14 },
    { x: 1.0, y: 2.4, z: 43.5, lookX: -5.2, lookY: 1.0, lookZ: 37 },
  ],
  steps: [
    { // 1. up the street: birds hop and cheep on an empty feeder; beside the mailbox a squirrel sits holding a bag of seed and looks at her
      kind: 'listen', where: { x: LISTEN.x, z: LISTEN.z, r: LISTEN.r },
      handoff: { sight: 'A squirrel on the verge ahead holds a bag of seed in its arms and looks straight at her, chattering', at: at2(SQUIRREL_START), sound: 'squeak', actor: { who: 'squirrel', act: 'look' } },
      beacon: { sight: 'twinkles at the little bird feeder on its post, two hungry birds hopping and pecking the empty tray, pale rings spreading as they cheep', at: at2(FEEDER), sound: 'squeak', actor: { who: 'feeder', act: 'call' } },
      notice: { x: SQUIRREL_START.x, y: 0.5, z: SQUIRREL_START.z }, state: 'she is by the feeder, and the squirrel has the seed bag', stamp: '🐦',
      kidSays: 'Go to the squirrel with the seed bag.',
      fx: ['callring', 'clearzone'],
    },
    { // 2. the squirrel bolts down the street, stopping at every bend to look back until she catches up; it runs to the crates by the billboard
      kind: 'follow', where: { x: FOOT.x, z: FOOT.z, r: 1.8 }, retry: at2(RETRY_FOLLOW),
      mover: { type: 'follow', path: RUN.map((p) => (p.stop ? { x: p.x, z: p.z, stop: p.stop } : at2(p))), hides: RUN_HIDES.map(at2), wake: 4.5, lag: 9, speed: 2.4, actor: { type: 'hood-squirrel', who: 'squirrel' } },
      handoff: { sight: 'The squirrel bolts away down the street with the bag, stops and looks back at her', at: at2(SQUIRREL_START), sound: 'squeak', actor: { who: 'squirrel', act: 'call' } },
      beacon: { sight: 'twinkles on the squirrel wherever it runs, and it waits and looks back at her every time she falls behind', at: at2(SQUIRREL_START), actor: { who: 'squirrel', act: 'look' } },
      notice: { x: SQUIRREL_START.x, y: 0.4, z: SQUIRREL_START.z }, state: 'the squirrel has led her down the street to the billboard crates', stamp: '🏃',
      kidSays: 'Follow the squirrel. Walk, do not run.',
      fx: ['hood-mark', 'clearzone'], // (hood-mark: a column rides on the squirrel as it runs)
    },
    { // 3. it scampers up the crates and the back of the billboard and sits on top, scolding her; she climbs the same crates to the lookout
      kind: 'reach', where: { x: LOOKOUT.x, z: LOOKOUT.z, y: LOOKOUT.y, r: LOOKOUT.r }, retry: at2(RETRY_REACH),
      handoff: { sight: 'The squirrel scampers up the crates and the billboard and sits on the end of it, up high, chattering', at: { x: SQUIRREL_TOP.x, y: SQUIRREL_TOP.y, z: SQUIRREL_TOP.z }, sound: 'squeak', actor: { who: 'squirrel', act: 'walkTo', to: SQUIRREL_RUN_UP } },
      beacon: { sight: 'the squirrel up on the billboard scolding her, pale rings spreading from it, and glowing steps up the stack of crates to the lookout beside it', at: { x: SQUIRREL_TOP.x, y: SQUIRREL_TOP.y + 0.1, z: SQUIRREL_TOP.z }, sound: 'squeak', stairs: STAIRS.map((p) => ({ ...p })), spot: [{ ...at2(BAG_AT), h: 3 }], actor: { who: 'squirrel', act: 'call' } }, // (spot: the bag on the ground below, seen from the lookout)
      notice: { x: SQUIRREL_TOP.x, y: SQUIRREL_TOP.y + 0.3, z: SQUIRREL_TOP.z }, state: 'she is up on the billboard lookout beside the squirrel', stamp: '🧗',
      kidSays: 'It is on the billboard. {Act} to climb up.',
      fx: ['callring', 'stairglow', 'clearzone'],
    },
    { // 4. it throws the bag down in fright and runs off; she picks it up and carries it all the way back up the street to the feeder
      kind: 'carry', item: 'hood-seedbag', itemKind: 'seedbag', itemAt: at2(BAG_AT), autoDrop: true, where: { x: FEEDER_STAND.x, z: FEEDER_STAND.z, r: 1.7 },
      handoff: { sight: 'The squirrel flings the bag down to the ground below and runs off over the crates, away across the grass', at: { x: SQUIRREL_TOP.x, y: SQUIRREL_TOP.y, z: SQUIRREL_TOP.z }, sound: 'rattle', actor: { who: 'squirrel', act: 'flee', to: SQUIRREL_RUN_OFF } },
      beacon: { sight: 'twinkles on the seed bag lying on the grass by the crates; far up the street a faint column of light stands over the bird feeder, where the birds are cheeping', at: at2(BAG_AT), shaft: { x: FEEDER.x, z: FEEDER.z, scale: 0.8 } },
      notice: { x: FEEDER.x, y: 1.5, z: FEEDER.z }, state: 'the seed bag is at the foot of the feeder', stamp: '🌻',
      kidSays: '{Act} to pick up the bag. Take it to the birds.',
      fx: ['hood-toss', 'hood-eat', 'shaft', 'clearzone'], // (hood-eat: at the feeder, the birds peck at the seed)
    },
  ],
});

// ---- neighborhood-glasses: Grandpa's glasses fell into the dog's yard (listen, sneak past the dozing dog, reach out over the fence top with them, carry them to Grandpa's feet) ----
const rest = (/** @type {JobPoint} */ p) => ({ x: p.x, z: p.z });
const face = (/** @type {JobPoint} */ from, /** @type {JobPoint} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the person models face -z
const GRANDPA_DRESS = Object.freeze({ sex: 'm', top: { kind: 'coat', color: 0x5d7fb8 }, bottom: { kind: 'trousers', color: 0x7a6a50 }, shoes: 0x5a3a28, hat: null, glasses: false });
const grandpa = () => ({ type: 'person', who: 'grandpa', kind: 'older', at: rest(GRANDPA), yaw: face(GRANDPA, GLASSES_AT), dress: GRANDPA_DRESS }); // bare-faced, squinting at the yard
const dog = () => ({ type: 'hood-dog', who: 'dog', at: rest(DOG_AT) });
const GLASSES = Object.freeze({
  id: 'neighborhood-glasses', place: 'neighborhood', icon: 'glasses', premise: 'neighborhood.job.glasses.premise', finish: 'neighborhood.job.glasses.finish', ending: 'hood-glasses',
  stats: ['stealth', 'courage'],
  cast: [grandpa(), dog()], // Grandpa on the pavement and the yard's own dog, dozing, from the glimpse to the ending
  glimpse: [
    { x: 10.2, y: 2.6, z: -20, lookX: 18, lookY: 0.8, lookZ: -24.5 },
    { x: 14, y: 1.8, z: -19.5, lookX: GRANDPA.x, lookY: 1.1, lookZ: GRANDPA.z },
  ],
  steps: [
    { // 1. Grandpa on the pavement by the yard's west fence holds up his empty hands and points over it: the glasses glint on the grass, the dog snores
      kind: 'listen', where: { ...LISTEN_GLASSES },
      handoff: { sight: 'An old man on the pavement holds up his empty hands and points over the fence, to a glint on the lawn', at: rest(GRANDPA), sound: 'call', actor: { who: 'grandpa', act: 'show', to: { x: GLASSES_AT.x, y: 0.2, z: GLASSES_AT.z } } },
      beacon: { sight: 'Grandpa under a column of light, waving to her and calling', at: rest(GRANDPA), glint: false, actor: { who: 'grandpa', act: 'look' } },
      notice: { x: GRANDPA.x, y: 1.4, z: GRANDPA.z }, state: 'she is with Grandpa at the yard fence', stamp: '👓',
      kidSays: 'Go through to the glasses on the grass.',
      fx: ['beckon', 'hood-glasses', 'clearzone'],
    },
    { // 2. across the lawn to the glasses while he dozes; he lifts his chin before each look and turns his head, and a pale cone on the grass shows where he looks
      kind: 'sneak', where: { ...SNEAK_GLASSES }, retry: rest(SNEAK_START),
      watcher: { at: rest(DOG_AT), yaws: DOG_LOOKS.slice(), hold: [3, 5], depth: 7, half: 0.7, hides: [], actor: { type: 'hood-ward', who: 'ward', of: 'dog' } },
      handoff: { sight: 'The dog by his kennel snores, then lifts his chin, one ear up', at: rest(DOG_AT), sound: 'snore' },
      beacon: { sight: 'the glasses glinting on the lawn, and a pale cone on the grass where the dog looks, his Zs rising when he sleeps', at: rest(GLASSES_AT), sound: 'snore', soundAt: rest(DOG_AT) },
      notice: { x: GLASSES_AT.x, y: 0.4, z: GLASSES_AT.z }, state: 'she is by the glasses and the dog never saw her', stamp: '🤫',
      kidSays: 'Creep to the glasses while the dog looks away.',
      fx: ['hood-glasses', 'hood-glasses-mark', 'clearzone'],
    },
    { // 3. the glasses in her mouth; out over the fence top (a hop up to the white rail) instead of back across the lawn; Grandpa waves
      kind: 'reach', where: { ...FENCE_WHERE }, retry: rest(FENCE_RETRY), holding: 'hood-glasses', itemKind: 'glasses', itemAt: rest(GLASSES_AT),
      handoff: { sight: 'Grandpa waves at the fence top, a white rail running toward him', at: rest(GRANDPA), sound: 'call', actor: { who: 'grandpa', act: 'call' } },
      beacon: { sight: 'a sparkle on the glasses in the grass, and glowing steps up to the white fence rail, with Grandpa waving beyond it', at: rest(GLASSES_AT), stairs: [{ x: FENCE_TOP.x + 1.2, y: 0.3, z: FENCE_TOP.z }, { ...FENCE_TOP }], actor: { who: 'grandpa', act: 'look' } },
      notice: { x: FENCE_TOP.x, y: FENCE_TOP.y + 0.3, z: FENCE_TOP.z }, state: 'she is on the fence top with the glasses', stamp: '🧗',
      kidSays: 'Run along the white fence. {Act} to hop up.',
      fx: ['stairglow', 'hood-glasses-carry', 'clearzone'],
    },
    { // 4. down to the pavement and put them down at Grandpa's feet; he bends and puts them on
      kind: 'carry', item: 'hood-glasses', itemKind: 'glasses', itemAt: rest(GLASSES_AT), autoDrop: true, where: { ...GRANDPA_FEET },
      handoff: { sight: 'Grandpa holds out his hands and waves, pale rings spreading from him', at: rest(GRANDPA), sound: 'call', actor: { who: 'grandpa', act: 'call' } },
      beacon: { sight: 'Grandpa on the pavement with his hands out, looking at her', at: rest(GRANDPA), actor: { who: 'grandpa', act: 'look' } },
      notice: { x: GRANDPA.x, y: 1.4, z: GRANDPA.z }, state: 'the glasses are at Grandpa\'s feet', stamp: '🎉',
      kidSays: 'Carry the glasses down to Grandpa.',
      fx: ['beckon', 'clearzone'],
    },
  ],
});

// ---- neighborhood-gate: a boy's key is stuck behind the gate; only a cat fits through the flap (listen, reach through the flap, carry the key, carry it back out) ----
// dressed by hand: left to chance a child's long coat read as a dress
const BOY_DRESS = Object.freeze({ sex: 'm', top: { kind: 'tshirt', color: 0x4a9ad0 }, bottom: { kind: 'shorts', color: 0x3e4a66 }, shoes: 0x3a3330, hat: null, glasses: false });
const boy = () => ({ type: 'person', who: 'boy', kind: 'child', at: rest(BOY), yaw: face(BOY, FLAP), dress: BOY_DRESS });
const GATE = Object.freeze({
  id: 'neighborhood-gate', place: 'neighborhood', noticeStill: 0.6, icon: 'key', premise: 'neighborhood.job.gate.premise', finish: 'neighborhood.job.gate.finish', ending: 'hood-gate',
  stats: ['agility', 'senses'],
  cast: [boy()], // the boy at the gate, from the glimpse to the ending
  glimpse: [
    { x: -3.5, y: 1.9, z: 8.2, lookX: FLAP.x, lookY: 0.7, lookZ: FLAP.z },
    { x: -5.2, y: 1.5, z: 13.8, lookX: KEY_AT.x, lookY: 0.2, lookZ: KEY_AT.z },
  ],
  steps: [
    { // 1. the boy rattles the gate and points at its little flap
      kind: 'listen', where: { ...LISTEN_GATE },
      handoff: { sight: 'A boy rattles the garden gate and points at the little flap in it', at: rest(BOY), sound: 'rattle', actor: { who: 'boy', act: 'show', to: { x: FLAP.x, y: 0.4, z: FLAP.z } } },
      beacon: { sight: 'twinkles at the small bright flap in the gate, with the boy pointing at it', at: { x: FLAP.x, y: 0.5, z: FLAP.z }, actor: { who: 'boy', act: 'look' } },
      notice: { x: BOY.x, y: 1, z: BOY.z }, state: 'she is at the gate beside the boy', stamp: '🚪',
      kidSays: 'Go to the little flap in the gate.',
      fx: ['callring', 'clearzone'],
    },
    { // 2. squeeze through the flap into the yard; the flap glows softly and the yard shows through
      kind: 'reach', where: { ...INSIDE }, retry: rest(GATE_RETRY),
      handoff: { sight: 'The little flap glows softly, the yard showing through it', at: { x: FLAP.x, y: 0.5, z: FLAP.z }, sound: 'rattle', actor: { who: 'boy', act: 'show', to: { x: FLAP.x, y: 0.4, z: FLAP.z } } },
      beacon: { sight: 'a soft glow round the flap in the gate, and a glint in the grass beyond it', at: { x: FLAP.x, y: 0.5, z: FLAP.z }, spot: [{ ...rest(KEY_AT), h: 8 }], actor: { who: 'boy', act: 'look' } },
      notice: { x: INSIDE.x, y: 0.4, z: INSIDE.z }, state: 'she is through the flap, in the yard', stamp: '🐈',
      kidSays: 'Walk in through the glowing flap.',
      fx: ['hood-flap', 'hood-key', 'spot', 'clearzone'], // (the key lies bigger in the grass beyond, under a slim column: seen from the flap)
    },
    { // 3. the key glints in the grass by the yard's lean-to porch; pick it up
      kind: 'carry', item: 'hood-key', itemKind: 'key', itemAt: rest(KEY_AT), grab: true, where: { x: KEY_AT.x, z: KEY_AT.z, r: 1.2 },
      handoff: { sight: 'A key glints in the grass inside the yard, with a faint jingle', at: rest(KEY_AT), sound: 'rattle' },
      beacon: { sight: 'a big key bobbing under a column of light that stands over the fence', at: rest(KEY_AT), spot: [{ ...rest(KEY_AT), h: 5 }], sound: 'rattle' },
      notice: { x: KEY_AT.x, y: 0.3, z: KEY_AT.z }, state: 'the key is in her mouth', stamp: '🔑',
      kidSays: 'Go to the key and {act} to pick it up.',
      fx: ['hood-key', 'big', 'spot', 'clearzone'],
    },
    { // 4. back out through the flap to the boy, who waits with his hand out
      kind: 'carry', item: 'hood-key', itemKind: 'key', itemAt: rest(KEY_AT), autoDrop: true, where: { ...BOY_HAND },
      handoff: { sight: 'The boy by the gate holds out his hand and waves, pale rings spreading from him', at: rest(BOY), sound: 'call', actor: { who: 'boy', act: 'call' } },
      beacon: { sight: 'the boy at the gate with his hand out, looking at the flap', at: rest(BOY), actor: { who: 'boy', act: 'look' } },
      notice: { x: BOY.x, y: 1, z: BOY.z }, state: 'the key is at the boy\'s feet', stamp: '🎉',
      kidSays: 'Carry the key back through the flap to the boy.',
      fx: ['beckon', 'hood-hand', 'clearzone'], // (hood-hand: a column rides on her while the key is in her mouth, and a short look at the boy waving)
    },
  ],
});

export const RECIPES = Object.freeze([SEED, GLASSES, GATE]);
export { GRANDPA_DRESS, BOY_DRESS };
