// =============================================================================
// PLACE JOBS, THE JUNGLE LODGE: THE BABY PARROT (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   jungle-chick  A baby parrot fell from its nest   listen (a parrot dives to the cat, circles her and flies to the fruit grove, where a chick peeps), follow (the chick hops east past the lodge
//   to the log bridge, waiting when she falls behind), carry (grab: the chick), carry (over the bridge and up the hill to the nest on the canopy walk's tree, its low branch: the parrot leads, the parent calls)
// Where things are: jungledata.js. What the parrots, the chick, the nest and the finish look like and do: jungleacts.js. Every step is found from where the last one ended by a CHARACTER and a sound: the
// world's own macaws (driven, never a second copy) and the baby parrot. No light pillar. The story gate is in jobflag.js (not dealt until Mossy's story is told, step 7); Mossy's errand of the day sits out
// on a job walk (world/jungle.js). No step needs a skill: the nest is the walk's tree's low branch (one hop of 1 m); the canopy walk's planks at 6.2 m cannot be climbed (junglewingplan.js).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerJungleActs } from './jungleacts.js';
import {
  CHICK_START, CHICK_PATH, CHICK_END, CHICK_SPEED, LISTEN_WHERE, FOLLOW_WHERE, FOLLOW_RETRY, GRAB_WHERE, NEST_ROUTE, NEST_AT, NEST_WHERE, SIBLING_AT, GUIDE_FROM, MUM_HIGH, GLIMPSE, BRANCH_Y,
} from './jungledata.js';

registerJobText({
  'jungle.job.chick.premise': () => phrase('jungle.job.chick.premise'),
  'jungle.job.chick.finish': () => phrase('jungle.job.chick.finish'),
});
registerJungleActs();

const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
const at3 = (/** @type {{ x: number, y: number, z: number }} */ p) => ({ x: p.x, y: p.y, z: p.z });
const NEST_HIGH = { x: NEST_AT.x, y: BRANCH_Y + 0.8, z: NEST_AT.z };

const JOB = Object.freeze({
  id: 'jungle-chick', place: 'jungle', noticeStill: 0.6, icon: 'parrot', premise: 'jungle.job.chick.premise', finish: 'jungle.job.chick.finish', ending: 'jungle-nest',
  cast: [
    { type: 'jungle-nest', who: 'nest', at: at3(NEST_AT) },
    { type: 'jungle-macaw', who: 'mum', slot: 1, at: { x: MUM_HIGH.x + MUM_HIGH.r, y: MUM_HIGH.y, z: MUM_HIGH.z } }, // the parent, over the canopy walk's tree
    { type: 'jungle-macaw', who: 'guide', slot: 0, at: at3(GUIDE_FROM), yaw: 3.6 }, // the guide, in the air north-east of the spawn
    { type: 'jungle-chick', who: 'chick', at: at2(CHICK_START) }, // the baby parrot, peeping in the grove
    { type: 'jungle-chick', who: 'sibling', at: at2(SIBLING_AT), name: 'jungle-sibling' }, // a chick of the nest's own, peeping from it (seen and heard only in the last step)
  ],
  glimpse: GLIMPSE.map((g) => ({ ...g })),
  steps: [
    { // 1. a parrot dives low to the cat from the north-east, circles her calling, and flies off round the lodge to the grove; a chick peeps there, and the parent calls over the canopy walk's tree
      kind: 'listen', where: { ...LISTEN_WHERE },
      handoff: { sight: 'A parrot swoops down at her from the north-east, circling her head and calling, pale rings spreading from it', at: at3(GUIDE_FROM), sound: 'call', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'the parrot flies west round the lodge to the fruit grove, waiting for her; in the grove a baby parrot peeps; far off the parent calls over the tall tree', at: at2(CHICK_START), sound: 'squeak', actor: { who: 'guide', act: 'call' } },
      notice: { x: CHICK_START.x, y: 0.4, z: CHICK_START.z }, state: 'she is in the grove with the parrot circling over a little green chick', stamp: '👂',
      kidSays: 'A parrot swoops at me and flies off, looking back! In the fruit grove a tiny green chick is peeping.',
      fx: ['callring', 'jungle-moves'],
    },
    { // 2. the chick hops away east along the lodge's north side to the log bridge, pausing, waiting whenever she falls behind; the parrot circles over it
      kind: 'follow', where: { ...FOLLOW_WHERE }, retry: at2(FOLLOW_RETRY),
      mover: { type: 'follow', path: CHICK_PATH.map((p) => (p.stop ? { x: p.x, z: p.z, stop: p.stop } : at2(p))), hides: [], wake: 4.5, lag: 9, speed: CHICK_SPEED, actor: { who: 'chick' } },
      handoff: { sight: 'The chick hops a few hops, peeps and looks back at her; the parrot circles above it', at: at2(CHICK_START), sound: 'squeak', actor: { who: 'chick', act: 'call' } },
      beacon: { sight: 'the chick hopping east along the lodge\'s north side, stopping to peep and look back, a parrot circling over it', at: at2(CHICK_PATH[1]), sound: 'squeak', actor: { who: 'chick', act: 'call' } },
      notice: { x: CHICK_END.x, y: 0.4, z: CHICK_END.z }, state: 'the chick has stopped at the log bridge and is peeping', stamp: '🐥',
      kidSays: 'The chick hops away and waits for me every time I fall behind. I follow it all the way to the log bridge!',
      fx: ['callring', 'jungle-moves'],
    },
    { // 3. the chick sits at the bridge's end, peeping; pick it up
      kind: 'carry', item: 'jungle-chick', itemKind: 'parrotchick', itemAt: at2(CHICK_END), grab: true, where: { ...GRAB_WHERE },
      handoff: { sight: 'The chick sits peeping at the log bridge\'s end, twinkling, the parrot circling over it', at: at2(CHICK_END), sound: 'squeak', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'a sparkle on the chick; the parrot above calls and looks north across the bridge', at: at2(CHICK_END), sound: 'squeak', actor: { who: 'guide', act: 'call' } },
      notice: { x: CHICK_END.x, y: 0.5, z: CHICK_END.z }, state: 'the chick is in her mouth', stamp: '🦜',
      kidSays: 'There is the little chick! I pick it up gently in my mouth.',
      fx: ['callring', 'jungle-moves'],
    },
    { // 4. over the log bridge and up the hill, the parrot flying ahead and waiting; the parent circles above the tall tree, then comes down to the nest on its low branch; one hop up onto the branch
      kind: 'carry', item: 'jungle-chick', itemKind: 'parrotchick', itemAt: at2(CHICK_END), autoDrop: true, where: { ...NEST_WHERE },
      handoff: { sight: 'The parrot over the bridge flies off up the hill to the tall tree and lands on its low branch beside a nest, calling; from the nest a small chick peeps', at: NEST_HIGH, sound: 'squeak', actor: { who: 'sibling', act: 'call' } },
      beacon: { sight: 'the nest of twigs on the low branch of the tall tree on the hill, the parrot perched beside it calling and a small chick peeping from the twigs, the parent circling down', at: NEST_HIGH, sound: 'squeak', actor: { who: 'sibling', act: 'call' } },
      notice: { x: NEST_AT.x, y: NEST_AT.y + 0.3, z: NEST_AT.z }, state: 'the chick is in the nest on the low branch', stamp: '🪺',
      kidSays: 'The parrot flies ahead up the hill to a nest on the low branch, and a little chick is peeping in it! I hop up onto the low branch and put the chick in.',
      fx: ['callring', 'jungle-moves'],
    },
  ],
});

export const RECIPES = Object.freeze([JOB]);
