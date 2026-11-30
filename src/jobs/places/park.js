// =============================================================================
// PLACE JOBS, THE PARK: THE PICNIC (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   park-picnic  A squirrel stole the sandwich   listen, reach (bench to the oak's limb), hunt (it lets go, unhurt), carry (back to the bench)
// What things look like and do: parkacts.js. Every step is found from where the last one ended by SIGHT: the child by the bench points up and calls, the squirrel
// chatters on the limb, the squirrel bolts across the lawn with the sandwich in its mouth, the child waves from the bench; a sound is only an extra.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerParkActs } from './parkacts.js';

// ---- where things are (copied from src/world/park.js; test/jobspark.test.js holds them equal) ----------------------------------
const P = (x, z) => Object.freeze({ x, z });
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
});
registerParkActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const yawFacing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat, critter and person models face -z
const child = () => ({ type: 'person', who: 'child', kind: 'child', at: CHILD, yaw: yawFacing(CHILD, LIMB) });
const squirrel = (extra = {}) => ({ type: 'park-squirrel', who: 'squirrel', at: { x: LIMB.x, y: LIMB.y, z: LIMB.z }, yaw: yawFacing(LIMB, CHILD), sandwich: true, ...extra });

const PICNIC = Object.freeze({
  id: 'park-picnic', place: 'park', icon: 'sandwich', premise: 'park.job.picnic.premise', finish: 'park.job.picnic.finish', ending: 'park-crust',
  cast: [child()], // the child by the bench, from the glimpse to the ending
  // the lawn and the oak with the bench beneath it, then the child by the bench, where it ends
  glimpse: [
    { x: -9, y: 5.5, z: 40, lookX: 4.5, lookY: 1.4, lookZ: 27.3 },
    { x: -2.5, y: 2.6, z: 33, lookX: CHILD.x, lookY: 1, lookZ: CHILD.z },
  ],
  steps: [
    { // 1. the child by the bench points up at the oak and calls; the squirrel chatters out on the low limb with the sandwich in its mouth
      kind: 'listen', where: { x: 1.8, z: 30.6, r: 2.6 },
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

export const RECIPES = Object.freeze([PICNIC]);
