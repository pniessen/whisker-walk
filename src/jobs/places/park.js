// =============================================================================
// PLACE JOBS, THE PARK: THE PICNIC (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   park-picnic  A squirrel stole the sandwich   listen, reach (bench to the oak's limb), hunt (it lets go, unhurt), carry (back to the bench)
//   park-feathers   (B2 batch A)  the girl's feather crown   listen, search (two feathers), reach (the third on the fountain's rim), reach (back to her)
//   park-butterfly  (B2 batch A)  the old woman's straw hat  listen, follow (the blue butterfly along the path), carry (grab the hat), carry (back to her at the meadow bench)
// What things look like and do: parkacts.js. Every step is found from where the last one ended by SIGHT: the child by the bench points up and calls, the squirrel
// chatters on the limb, the squirrel bolts across the lawn with the sandwich in its mouth, the child waves from the bench; a sound is only an extra.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerParkActs } from './parkacts.js';
import {
  GIRL, LISTEN_GIRL, FEATHERS, FEATHER_A, SEARCH_WHERE, RIM, RIM_WHERE, RIM_RETRY, GIRL_FEET, WOMAN, LISTEN_WOMAN, BUTTERFLY_START, BUTTERFLY_PATH, BUTTERFLY_END, HAT_AT, BENCH_WOMAN, WOMAN_VIA, RETRY_FOLLOW, HAT_WHERE, WOMAN_WHERE,
} from './parkdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

// ---- where things are (copied from src/world/park.js; test/jobspark.test.js holds them equal) ----------------------------------
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const SPAWN = P(0, 45);
export const BENCH = Object.freeze({ x: 3, z: 26, y: 0.58 }); // the bench by the oak (a perch)
export const BRANCH = Object.freeze({ x: 4.5, z: 27.3, y: 2.1 }); // the oak's branch (a perch): 1.98 m from the bench and 1.52 m up
export const LIMB = Object.freeze({ x: 4.8, z: 27.56, y: 1.3 }); // the low limb under the canopy, where the squirrel sits (out of the way of gm-park-2 at (4.95, 27.69))
export const CHILD = P(1.5, 27.9); // the child stands beside the bench
export const HUNT = Object.freeze([P(9.5, 33.5), P(11.5, 21.5), P(-6.5, 28.5), P(-1, 34)]); // the squirrel's bolt-holes: out on the lawn east of the oak, by the east bush, by the west bush, by the lamp
export const HUNT_RETRY = P(5.2, 30.2);
export const CLIMB = Object.freeze([Object.freeze({ x: BENCH.x, y: BENCH.y, z: BENCH.z }), Object.freeze({ x: BRANCH.x, y: BRANCH.y, z: BRANCH.z })]);

registerJobText({
  'park.job.picnic.premise': () => phrase('park.job.picnic.premise'),
  'park.job.picnic.finish': () => phrase('park.job.picnic.finish'),
  'park.job.feathers.premise': () => phrase('park.job.feathers.premise'),
  'park.job.feathers.finish': () => phrase('park.job.feathers.finish'),
  'park.job.butterfly.premise': () => phrase('park.job.butterfly.premise'),
  'park.job.butterfly.finish': () => phrase('park.job.butterfly.finish'),
});
registerParkActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat, critter and person models face -z
const child = () => ({ type: 'person', who: 'child', kind: 'child', at: CHILD, yaw: yawFacing(CHILD, LIMB) });
const squirrel = (extra = {}) => ({ type: 'park-squirrel', who: 'squirrel', at: { x: LIMB.x, y: LIMB.y, z: LIMB.z }, yaw: yawFacing(LIMB, CHILD), sandwich: true, bite: 1.1, ...extra }); // (bite: the sandwich is big enough to see from the grass)

const PICNIC = Object.freeze({
  id: 'park-picnic', place: 'park', noticeStill: 0.6, icon: 'sandwich', premise: 'park.job.picnic.premise', finish: 'park.job.picnic.finish', ending: 'park-crust',
  cast: [child()], // the child by the bench, from the glimpse to the ending
  trouble: child(), also: squirrel(), noCritter: true, // the girl and the squirrel with her sandwich ARE the trouble: both in view before she notices them
  // the lawn and the oak with the bench beneath it, then the child by the bench, where it ends
  glimpse: [
    { x: -9, y: 5.5, z: 40, lookX: 4.5, lookY: 1.4, lookZ: 27.3 },
    { x: -2.5, y: 2.6, z: 33, lookX: CHILD.x, lookY: 1, lookZ: CHILD.z },
  ],
  steps: [
    { // 1. the child by the bench points up at the oak and calls; the squirrel chatters out on the low limb with the sandwich in its mouth
      kind: 'listen', where: { x: 1.7, z: 29.2, r: 1.7 }, // right in front of the child: she walks up to them (noticed from 6 m, so it is not done as the job starts)
      handoff: { sight: 'A child by the bench points up into the oak and calls, and a squirrel chatters out on the low limb with a sandwich in its mouth', at: at2(CHILD), sound: 'squeak', actor: { who: 'child', act: 'show', to: { x: LIMB.x, y: LIMB.y, z: LIMB.z } } },
      beacon: { sight: 'twinkles on the squirrel and its sandwich on the oak limb, rings spreading from the child as she calls up to it', at: { x: LIMB.x, y: LIMB.y + 0.3, z: LIMB.z }, sound: 'squeak', actor: { who: 'child', act: 'call' } },
      notice: { x: CHILD.x, y: 1, z: CHILD.z }, state: 'she is at the bench, below the oak', stamp: '👂',
      kidSays: 'A girl is pointing up at the tree, and a squirrel up there has her sandwich!',
      actors: [squirrel()], fx: ['callring', 'park-hush', 'clearzone'],
    },
    { // 2. onto the bench, then up to the oak's branch (1.98 m across, 1.52 m up): the squirrel looks down at her
      kind: 'reach', where: { x: BRANCH.x, y: BRANCH.y, z: BRANCH.z, r: 1.6 }, retry: at2(HUNT_RETRY),
      handoff: { sight: 'The squirrel on the limb looks down at her, tail flicking, and hops', at: { x: LIMB.x, y: LIMB.y, z: LIMB.z }, sound: 'squeak', actor: { who: 'squirrel', act: 'peek' } },
      beacon: { sight: 'twinkles climb from the bench to the oak branch above the squirrel, which keeps looking down at her', at: { x: BRANCH.x, y: BRANCH.y, z: BRANCH.z }, stairs: CLIMB.map((p) => ({ ...p })), actor: { who: 'squirrel', act: 'look' } },
      notice: { x: LIMB.x, y: LIMB.y + 0.3, z: LIMB.z }, state: 'she is on the oak branch, beside the squirrel', stamp: '🧗',
      kidSays: 'The squirrel is up in the tree! I hop on the bench and then up onto the branch.',
      actors: [squirrel()], fx: ['stairglow', 'park-hush', 'clearzone'],
    },
    { // 3. it jumps down and bolts across the lawn from bush to bush with the sandwich; stalk and pounce, and it lets go (never hurt)
      kind: 'hunt', where: { x: HUNT[0].x, z: HUNT[0].z, r: 5 }, retry: at2(HUNT_RETRY),
      mover: { type: 'flee', spots: HUNT.map(at2), spook: 3, actor: squirrel({ at: { x: HUNT[0].x, z: HUNT[0].z }, from: at2(LIMB), yaw: yawFacing(HUNT[0], BRANCH) }) },
      handoff: { sight: 'The squirrel jumps down from the limb and scampers across the grass with the sandwich in its mouth, and stops to look back at her', at: at2(HUNT[0]), sound: 'squeak', actor: { who: 'squirrel', act: 'call' } },
      beacon: { sight: 'a small bright pool of light on the squirrel with the sandwich, which bolts to the next bush whenever she comes near', at: at2(HUNT[0]), pools: [{ x: HUNT[0].x, z: HUNT[0].z, r: 1.2 }], actor: { who: 'squirrel', act: 'look' } },
      notice: { x: HUNT[0].x, y: 0.3, z: HUNT[0].z }, state: 'she has caught the squirrel; it lets go of the sandwich', stamp: '🐾',
      kidSays: 'The squirrel ran off with the sandwich! I sneak up quietly and pounce, and it drops it.',
      fx: ['park-chase', 'callring', 'lightpool', 'park-hush', 'clearzone'],
    },
    { // 4. the sandwich in her mouth, back to the bench; the child waves and calls
      kind: 'carry', item: 'park-sandwich', itemKind: 'sandwich', itemAt: at2(HUNT[0]), autoDrop: true, where: { x: CHILD.x + 0.8, z: CHILD.z + 0.6, r: 1.5 },
      handoff: { sight: 'The squirrel drops the sandwich on the grass and scampers off; the child by the bench jumps up and down and waves', at: at2(CHILD), sound: 'call', actor: { who: 'child', act: 'call' } },
      beacon: { sight: 'a sparkle on the sandwich in the grass, and the child by the bench waving to her', at: at2(HUNT[0]), actor: { who: 'child', act: 'look' } },
      notice: { x: CHILD.x, y: 1, z: CHILD.z }, state: 'the sandwich is back at the bench', stamp: '🥪',
      kidSays: 'The sandwich is on the grass! I pick it up and carry it back to the girl by the bench.',
      fx: ['park-drop', 'callring', 'park-hush', 'clearzone'],
    },
  ],
});

const RIM_HOP = Object.freeze([Object.freeze({ x: 3.9, y: 0, z: 21 }), Object.freeze({ x: RIM.x, y: RIM.y, z: RIM.z })]); // from the ground beside the basin up onto the rim
// ---- park-feathers: a girl making a feather crown (listen, search two feathers on the lawn and the pond shore, reach the third on the fountain's rim, reach back to her) ----
const girl = () => ({ type: 'park-girl', who: 'girl', at: at2(GIRL), yaw: yawFacing(GIRL, { x: GIRL.x, z: GIRL.z + 10 }), filled: 2 }); // she faces the path, the crown held up
const FEATHERS_JOB = Object.freeze({
  id: 'park-feathers', place: 'park', noticeStill: 0.6, icon: 'chick', premise: 'park.job.feathers.premise', finish: 'park.job.feathers.finish', ending: 'park-crown',
  stats: ['senses', 'heart'],
  cast: [girl()], // the girl at the fountain, from the glimpse to the ending
  glimpse: [
    { x: 9, y: 3.4, z: 33, lookX: GIRL.x, lookY: 1, lookZ: GIRL.z },
    { x: -2, y: 2.2, z: 12.5, lookX: FEATHER_A.x, lookY: 0.3, lookZ: FEATHER_A.z },
  ],
  steps: [
    { // 1. the girl at the fountain holds up a crown with three bare gaps; a feather drifts down past her
      kind: 'listen', where: { ...LISTEN_GIRL },
      handoff: { sight: 'A little girl by the fountain holds up a feather crown with bare gaps in it, and a feather drifts down past her', at: at2(GIRL), sound: 'call', actor: { who: 'girl', act: 'show', to: { x: FEATHER_A.x, y: 0.2, z: FEATHER_A.z } } },
      beacon: { sight: 'twinkles on the girl with her crown, and a puff of down rising from the lawn across the path', at: at2(FEATHER_A), actor: { who: 'girl', act: 'look' } },
      notice: { x: GIRL.x, y: 1, z: GIRL.z }, state: 'she is with the girl at the fountain', stamp: '🪶',
      kidSays: 'The girl is holding a crown with empty gaps, and a feather floats down! I look for more feathers.',
      fx: ['callring', 'clearzone'],
    },
    { // 2. two feathers: one on the western lawn, one on the pond shore; each puffs a little down, and glints and twitches when she is near
      kind: 'search', where: { ...SEARCH_WHERE }, items: FEATHERS.map(at2),
      handoff: { sight: 'The girl points across the path, a puff of down lifts from the lawn, and a feather twitches in the grass', at: at2(FEATHER_A), sound: 'rattle', actor: { who: 'girl', act: 'show', to: { x: FEATHER_A.x, y: 0.2, z: FEATHER_A.z } } },
      beacon: { sight: 'a great feather turning in the air over each of two spots, one on the lawn and one by the pond, little feathers drifting to them from the girl\'s crown', at: at2(FEATHERS[1]), plume: { from: at2(GIRL) } },
      notice: { x: FEATHER_A.x, y: 0.4, z: FEATHER_A.z }, state: 'she has found the two feathers', stamp: '🔍',
      kidSays: 'There is a puff of down on the lawn and another by the pond. I sniff around until I find a feather in each.',
      fx: ['park-feathers', 'park-plume', 'spot', 'clearzone'],
    },
    { // 3. the third feather flutters in the fountain's spray on the rim; the rim is the way up (a small hop)
      kind: 'reach', where: { ...RIM_WHERE }, retry: at2(RIM_RETRY),
      handoff: { sight: 'A feather flutters high in the fountain spray, on the rim of the basin', at: { x: RIM.x, y: RIM.y + 0.4, z: RIM.z }, sound: 'chime' },
      beacon: { sight: 'a great feather turning in the air over the fountain rim, little feathers drifting to it from where she stands, and twinkles stepping up onto the rim', at: { x: RIM.x, y: RIM.y + 0.4, z: RIM.z }, spot: [{ x: RIM.x, y: RIM.y, z: RIM.z, h: 5 }], sound: 'chime', stairs: RIM_HOP.map((p) => ({ ...p })) },
      notice: { x: RIM.x, y: RIM.y + 0.4, z: RIM.z }, state: 'she is on the fountain rim, by the feather', stamp: '⛲',
      kidSays: 'A feather is dancing in the spray up on the fountain edge! I hop up onto the rim.',
      fx: ['park-rimfeather', 'park-plume', 'stairglow', 'spot', 'clearzone'],
    },
    { // 4. back to the girl, who tucks the feathers in
      kind: 'reach', where: { ...GIRL_FEET }, retry: at2(RIM_RETRY),
      handoff: { sight: 'The girl by the fountain waves her crown, pale rings spreading from her', at: at2(GIRL), sound: 'call', actor: { who: 'girl', act: 'call' } },
      beacon: { sight: 'the girl at the fountain holding up her crown, looking at her', at: at2(GIRL), actor: { who: 'girl', act: 'look' } },
      notice: { x: GIRL.x, y: 1, z: GIRL.z }, state: 'she is back with the girl, who tucks in the feathers', stamp: '👑',
      kidSays: 'I have all three feathers! I go back to the girl with the crown.',
      fx: ['beckon', 'clearzone'],
    },
  ],
});

// ---- park-butterfly: an old woman's straw hat (listen, follow the blue butterfly along the path to the meadow, pick up the hat, carry it back to her) ----
const woman = () => ({ type: 'park-woman', who: 'woman', at: at2(WOMAN), yaw: yawFacing(WOMAN, BUTTERFLY_START) });
const butterfly = () => ({ type: 'park-butterfly', who: 'butterfly', at: at2(BUTTERFLY_START) });
const BUTTERFLY_JOB = Object.freeze({
  id: 'park-butterfly', place: 'park', noticeStill: 0.6, icon: 'chick', premise: 'park.job.butterfly.premise', finish: 'park.job.butterfly.finish', ending: 'park-hat',
  stats: ['stealth', 'heart'],
  cast: [woman(), butterfly()], // the woman by the bench and the blue butterfly, from the glimpse to the ending
  glimpse: [
    { x: 2, y: 2.4, z: 21, lookX: WOMAN.x, lookY: 1, lookZ: WOMAN.z },
    { x: 14, y: 2.6, z: -22, lookX: HAT_AT.x, lookY: 0.2, lookZ: HAT_AT.z },
  ],
  steps: [
    { // 1. the old woman pats her bare head on the bench and looks about; a blue butterfly lifts and looks back at her
      kind: 'listen', where: { ...LISTEN_WOMAN },
      handoff: { sight: 'An old woman by the bench pats her bare head and looks about, and a bright blue butterfly lifts and hovers close', at: at2(WOMAN), sound: 'call', actor: { who: 'woman', act: 'call' } },
      beacon: { sight: 'twinkles on the blue butterfly hovering by the old woman, then moving off down the path', at: { x: BUTTERFLY_START.x, y: 1, z: BUTTERFLY_START.z }, actor: { who: 'butterfly', act: 'look' } },
      notice: { x: WOMAN.x, y: 1, z: WOMAN.z }, state: 'she is by the old woman, with the butterfly', stamp: '🦋',
      kidSays: 'The old woman has lost something off her head, and a bright blue butterfly is looking right at me!',
      fx: ['callring', 'clearzone'],
    },
    { // 2. slowly along the path past the pond and into the north meadow; it waits at each bend and goes on only when she is near and not rushing (a rush makes it hover, never flee)
      kind: 'follow', where: { x: BUTTERFLY_END.x, z: BUTTERFLY_END.z, r: 1.5 }, retry: at2(RETRY_FOLLOW),
      mover: { type: 'follow', path: BUTTERFLY_PATH.map((p) => (p.stop ? { x: p.x, z: p.z, stop: p.stop } : at2(p))), hides: [], wake: 4.5, lag: 9, speed: 1.5, actor: { who: 'butterfly' } },
      handoff: { sight: 'The butterfly flutters off down the path, stops and looks back at her', at: { x: BUTTERFLY_START.x, y: 1, z: BUTTERFLY_START.z }, sound: 'chime', actor: { who: 'woman', act: 'walkTo', to: { ...at2(BENCH_WOMAN), via: WOMAN_VIA.map(at2) } } },
      beacon: { sight: 'a trail of twinkles behind the blue butterfly, which waits in the air whenever she falls behind', at: { x: BUTTERFLY_START.x, y: 1, z: BUTTERFLY_START.z } },
      notice: { x: BUTTERFLY_START.x, y: 1, z: BUTTERFLY_START.z }, state: 'the butterfly has led her to the meadow', stamp: '🌼',
      kidSays: 'The butterfly flutters down the path and waits for me at every bend. I follow it slowly, and it hovers if I hurry.',
      fx: ['park-trail', 'spot', 'clearzone'],
    },
    { // 3. the straw hat lies in the long grass, the butterfly circling it
      kind: 'carry', item: 'park-hat', itemKind: 'hat', itemAt: at2(HAT_AT), grab: true, where: { ...HAT_WHERE },
      handoff: { sight: 'The butterfly circles a straw hat lying in the long grass', at: at2(HAT_AT), sound: 'chime', actor: { who: 'butterfly', act: 'stand' } },
      beacon: { sight: 'a big straw hat bobbing under a column of light, the butterfly circling it', at: at2(HAT_AT), spot: [{ ...at2(HAT_AT), h: 5 }], actor: { who: 'butterfly', act: 'stand' } },
      notice: { x: HAT_AT.x, y: 0.3, z: HAT_AT.z }, state: 'the straw hat is in her mouth', stamp: '👒',
      kidSays: 'There is the straw hat, with the butterfly dancing round it! I pick it up.',
      fx: ['big', 'spot', 'clearzone'],
    },
    { // 4. back to the old woman, who has walked down to the meadow bench
      kind: 'carry', item: 'park-hat', itemKind: 'hat', itemAt: at2(HAT_AT), autoDrop: true, where: { ...WOMAN_WHERE },
      handoff: { sight: 'The old woman stands by the meadow bench and waves, pale rings spreading from her', at: at2(BENCH_WOMAN), sound: 'call', actor: { who: 'woman', act: 'call' } },
      beacon: { sight: 'the old woman by the meadow bench, looking at her', at: at2(BENCH_WOMAN), actor: { who: 'woman', act: 'look' } },
      notice: { x: BENCH_WOMAN.x, y: 1, z: BENCH_WOMAN.z }, state: 'the hat is at the old woman\'s feet', stamp: '🎉',
      kidSays: 'The old woman walked down to the bench! I carry her hat over to her.',
      fx: ['beckon', 'clearzone'],
    },
  ],
});

export const RECIPES = Object.freeze([PICNIC, FEATHERS_JOB, BUTTERFLY_JOB]);
