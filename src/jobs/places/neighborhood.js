// =============================================================================
// PLACE JOBS, THE NEIGHBOURHOOD: THE SEED JOB. Lazy jobs chunk only. Plain recipe data, no words but the premise and the finish.
//   neighborhood-seed   The seed bag   listen, follow, reach (the billboard crates), carry (back to the feeder)
// Where things are: neighborhooddata.js. What they look and sound like: neighborhoodacts.js. Every step is found from where the last one ended by SIGHT: the feeder and the squirrel
// holding the bag are both in view from the spawn; the squirrel stops and looks back at every bend; it climbs the crates ahead of her and scolds from the top; the bag lands by the crates.
// The job id is "neighborhood-seed" (the id must start with the place id and a dash).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerNeighborhoodActs } from './neighborhoodacts.js';
import { FEEDER, FEEDER_STAND, SQUIRREL_START, LISTEN, RUN, RUN_HIDES, FOOT, RETRY_FOLLOW, LOOKOUT, CLIMB, STAIRS, SQUIRREL_TOP, RETRY_REACH, BAG_AT, SQUIRREL_AWAY } from './neighborhooddata.js';

registerJobText({
  'neighborhood.job.seed.premise': () => phrase('neighborhood.job.seed.premise'),
  'neighborhood.job.seed.finish': () => phrase('neighborhood.job.seed.finish'),
});
registerNeighborhoodActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const yawFacing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the critter models face -z
const feeder = () => ({ type: 'hood-feeder', who: 'feeder', at: at2(FEEDER) });
const squirrel = () => ({ type: 'hood-squirrel', who: 'squirrel', at: at2(SQUIRREL_START), yaw: yawFacing(SQUIRREL_START, { x: 0, z: 45 }) });
const SQUIRREL_RUN_UP = { ...SQUIRREL_TOP, via: CLIMB.slice(0, 3).map((p) => ({ ...p })) }; // from the crate foot, up the crates, to the top of the board
const SQUIRREL_RUN_OFF = { ...SQUIRREL_AWAY.at(-1), via: SQUIRREL_AWAY.slice(0, -1).map((p) => ({ ...p })), vanish: true };

const SEED = Object.freeze({
  id: 'neighborhood-seed', place: 'neighborhood', icon: 'seedbag', premise: 'neighborhood.job.seed.premise', finish: 'neighborhood.job.seed.finish', ending: 'hood-seed',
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
      kidSays: 'The little birds are pecking an empty feeder, and that squirrel is holding their seed bag! I walk up to it.',
      fx: ['callring', 'clearzone'],
    },
    { // 2. the squirrel bolts down the street, stopping at every bend to look back until she catches up; it runs to the crates by the billboard
      kind: 'follow', where: { x: FOOT.x, z: FOOT.z, r: 1.8 }, retry: at2(RETRY_FOLLOW),
      mover: { type: 'follow', path: RUN.map((p) => (p.stop ? { x: p.x, z: p.z, stop: p.stop } : at2(p))), hides: RUN_HIDES.map(at2), wake: 4.5, lag: 9, speed: 2.4, actor: { type: 'hood-squirrel', who: 'squirrel' } },
      handoff: { sight: 'The squirrel bolts away down the street with the bag, stops and looks back at her', at: at2(SQUIRREL_START), sound: 'squeak', actor: { who: 'squirrel', act: 'call' } },
      beacon: { sight: 'twinkles on the squirrel wherever it runs, and it waits and looks back at her every time she falls behind', at: at2(SQUIRREL_START), actor: { who: 'squirrel', act: 'look' } },
      notice: { x: SQUIRREL_START.x, y: 0.4, z: SQUIRREL_START.z }, state: 'the squirrel has led her down the street to the billboard crates', stamp: '🏃',
      kidSays: 'The squirrel runs with the bag, and waits for me at every corner. I follow it, but I do not rush it.',
      fx: ['clearzone'],
    },
    { // 3. it scampers up the crates and the back of the billboard and sits on top, scolding her; she climbs the same crates to the lookout
      kind: 'reach', where: { x: LOOKOUT.x, z: LOOKOUT.z, y: LOOKOUT.y, r: LOOKOUT.r }, retry: at2(RETRY_REACH),
      handoff: { sight: 'The squirrel scampers up the crates and the billboard and sits on the end of it, up high, chattering', at: { x: SQUIRREL_TOP.x, y: SQUIRREL_TOP.y, z: SQUIRREL_TOP.z }, sound: 'squeak', actor: { who: 'squirrel', act: 'walkTo', to: SQUIRREL_RUN_UP } },
      beacon: { sight: 'the squirrel up on the billboard scolding her, pale rings spreading from it, and glowing steps up the stack of crates to the lookout beside it', at: { x: SQUIRREL_TOP.x, y: SQUIRREL_TOP.y + 0.1, z: SQUIRREL_TOP.z }, sound: 'squeak', stairs: STAIRS.map((p) => ({ ...p })), actor: { who: 'squirrel', act: 'call' } },
      notice: { x: SQUIRREL_TOP.x, y: SQUIRREL_TOP.y + 0.3, z: SQUIRREL_TOP.z }, state: 'she is up on the billboard lookout beside the squirrel', stamp: '🧗',
      kidSays: 'The squirrel ran up the crates and is sitting on the billboard! I hop up the crates to get to it.',
      fx: ['callring', 'stairglow', 'clearzone'],
    },
    { // 4. it throws the bag down in fright and runs off; she picks it up and carries it all the way back up the street to the feeder
      kind: 'carry', item: 'hood-seedbag', itemKind: 'seedbag', itemAt: at2(BAG_AT), autoDrop: true, where: { x: FEEDER_STAND.x, z: FEEDER_STAND.z, r: 1.7 },
      handoff: { sight: 'The squirrel flings the bag down to the ground below and runs off over the crates, away across the grass', at: { x: SQUIRREL_TOP.x, y: SQUIRREL_TOP.y, z: SQUIRREL_TOP.z }, sound: 'rattle', actor: { who: 'squirrel', act: 'flee', to: SQUIRREL_RUN_OFF } },
      beacon: { sight: 'twinkles on the seed bag lying on the grass by the crates; far up the street a faint column of light stands over the bird feeder, where the birds are cheeping', at: at2(BAG_AT), shaft: { x: FEEDER.x, z: FEEDER.z, scale: 0.8 } },
      notice: { x: FEEDER.x, y: 1.5, z: FEEDER.z }, state: 'the seed bag is at the foot of the feeder', stamp: '🌻',
      kidSays: 'The squirrel dropped the seed bag! I pick it up and carry it back up the street to the hungry birds.',
      fx: ['hood-toss', 'shaft', 'clearzone'],
    },
  ],
});

export const RECIPES = Object.freeze([SEED]);
