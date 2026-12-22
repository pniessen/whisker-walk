// =============================================================================
// PLACE JOBS, RED ROCK DESERT (Long Shadow Flats): THE FOUR JOBS (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish (their lines are in redrockdesertjobs.js, with the job set rows).
//   redrockdesert-run     Follow the Roadrunner   listen (a young roadrunner peeps), follow (it runs past three cairns), listen (rest where it stops)           no clock, no winner
//   redrockdesert-wash    The Fallen Branch       listen (a column of light on a branch in the dry wash), carry (the branch), carry (out of the wash, onto the high bank)
//   redrockdesert-window  The Little Window       listen (a young wren sings at a slot), follow (it flits up the slot), search (three pale pebbles), reach (the little window)
//   redrockdesert-pools   After the Rain          listen (the east potholes shine), search (three full potholes), listen (sit and look into one)              no count, no quiz
// Where things are: redrockdesertdata.js. What they look and sound like: redrockdesertacts.js. Every step is found from where the last one ended by SIGHT (a bird that peeps and runs, a column of light, shining water),
// a sound is only an extra. No timer, no way to fail, no danger: the water is only ever in the east potholes (and they are never the story's own spot), nothing is hunted, scared or fed.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerRedrockdesertActs } from './redrockdesertacts.js';
import {
  RUN_LISTEN, RUN_LISTEN_R, RUN_PATH, RUN_END, RUN_END_R, CAIRNS, RUN_REST_HOLD,
  BRANCH_LISTEN, BRANCH_LISTEN_R, BRANCH_AT, BRANCH_R, BANK_DROP, BANK_DROP_R,
  WINDOW_LISTEN, WINDOW_LISTEN_R, WREN_PATH, PEBBLES, PEBBLE_RANGE, WINDOW_AT, WINDOW_SPOT, WINDOW_R, WINDOW_RETRY,
  POOLS_LISTEN, POOLS_LISTEN_R, POOL_DISHES, POOLS_WHERE, POOLS_R, POOLS_LOOK_HOLD,
} from './redrockdesertdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'redrockdesert.job.run.premise': () => phrase('redrockdesert.job.run.premise'),
  'redrockdesert.job.run.finish': () => phrase('redrockdesert.job.run.finish'),
  'redrockdesert.job.wash.premise': () => phrase('redrockdesert.job.wash.premise'),
  'redrockdesert.job.wash.finish': () => phrase('redrockdesert.job.wash.finish'),
  'redrockdesert.job.window.premise': () => phrase('redrockdesert.job.window.premise'),
  'redrockdesert.job.window.finish': () => phrase('redrockdesert.job.window.finish'),
  'redrockdesert.job.pools.premise': () => phrase('redrockdesert.job.pools.premise'),
  'redrockdesert.job.pools.finish': () => phrase('redrockdesert.job.pools.finish'),
});
registerRedrockdesertActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI;

// =============================================================================================================
// REDROCKDESERT-RUN: Follow the Roadrunner
// =============================================================================================================
const RUN = Object.freeze({
  id: 'redrockdesert-run', place: 'redrockdesert', noticeStill: 0.6, icon: 'bird', premise: 'redrockdesert.job.run.premise', finish: 'redrockdesert.job.run.finish', ending: 'redrockdesert-run',
  cast: CAIRNS.map((c, i) => ({ type: 'redrockdesert-cairn', who: `cairn${i + 1}`, at: at2(c), yaw: 0 })), // the three little cairns stand beside the dash from the glimpse on
  glimpse: [
    { x: RUN_LISTEN.x + 6, y: 2.6, z: RUN_LISTEN.z + 7, lookX: RUN_PATH[0].x, lookY: 0.6, lookZ: RUN_PATH[0].z },
    { x: RUN_END.x - 5, y: 2.6, z: RUN_END.z + 6, lookX: CAIRNS[1].x, lookY: 0.3, lookZ: CAIRNS[1].z },
  ],
  steps: [
    { // 1. a young roadrunner stands on the flats, peeping, its head turned up the way it will run
      kind: 'listen', where: { x: RUN_LISTEN.x, z: RUN_LISTEN.z, r: RUN_LISTEN_R },
      handoff: { sight: 'A young roadrunner stands on the open flat with its long tail wagging, peeping, and looks toward the three little cairns', at: at2(RUN_PATH[0]), sound: 'call', actor: { who: 'runner', act: 'call' } },
      beacon: { sight: 'twinkles on the young roadrunner, peeping', at: at2(RUN_PATH[0]), sound: 'call', actor: { who: 'runner', act: 'call' } },
      notice: { x: RUN_LISTEN.x, y: 0.7, z: RUN_LISTEN.z }, state: 'she is beside the young roadrunner', stamp: '🐦',
      kidSays: 'Walk to the little roadrunner. It is peeping.',
      actors: [{ who: 'runner', type: 'redrockdesert-runner', at: at2(RUN_PATH[0]), yaw: yawFacing(RUN_PATH[0], RUN_PATH[1]) }],
    },
    { // 2. it runs a little way, waits, runs again past the cairns
      kind: 'follow', where: { x: RUN_END.x, z: RUN_END.z, r: RUN_END_R }, retry: at2(RUN_LISTEN),
      mover: { type: 'follow', path: RUN_PATH.map(at2), wake: 3, lag: 6, speed: 1.9, actor: { who: 'runner', act: 'show' } },
      handoff: { sight: 'The young roadrunner dashes along the flat, past one little cairn, then stops and looks back at her', at: at2(RUN_PATH[0]), sound: 'call', actor: { who: 'runner', act: 'call' } },
      beacon: { sight: 'twinkles follow the roadrunner past the cairns', at: at2(RUN_PATH[1]) },
      notice: { x: RUN_END.x, y: 0.4, z: RUN_END.z }, state: 'she followed the roadrunner past the three cairns', stamp: '🐾',
      kidSays: 'Follow the little roadrunner past the three cairns.',
    },
    { // 3. it stops; she rests beside it for a moment
      kind: 'listen', where: { x: RUN_END.x, z: RUN_END.z, r: RUN_END_R + 1.4 }, hold: RUN_REST_HOLD,
      handoff: { sight: 'The roadrunner stops at the end of the flat, folds its long tail and looks out over the red desert', at: at2(RUN_END), sound: 'call' },
      beacon: { sight: 'a glow on the roadrunner at the end of the flat', at: at2(RUN_END) },
      notice: { x: RUN_END.x, y: 0.5, z: RUN_END.z }, state: 'she is resting beside the roadrunner', stamp: '🌵',
      kidSays: 'Rest beside the roadrunner for a moment.',
    },
  ],
});

// =============================================================================================================
// REDROCKDESERT-WASH: The Fallen Branch
// =============================================================================================================
const WASH = Object.freeze({
  id: 'redrockdesert-wash', place: 'redrockdesert', noticeStill: 0.6, icon: 'branch', premise: 'redrockdesert.job.wash.premise', finish: 'redrockdesert.job.wash.finish', ending: 'redrockdesert-wash',
  glimpse: [
    { x: BRANCH_LISTEN.x + 5, y: 2.6, z: BRANCH_LISTEN.z + 6, lookX: BRANCH_AT.x, lookY: 0.2, lookZ: BRANCH_AT.z },
    { x: BANK_DROP.x + 5, y: 2.4, z: BANK_DROP.z + 6, lookX: BANK_DROP.x, lookY: 0.3, lookZ: BANK_DROP.z },
  ],
  steps: [
    { // 1. a branch lies in the dry wash, with a column of light on it
      kind: 'listen', where: { x: BRANCH_LISTEN.x, z: BRANCH_LISTEN.z, r: BRANCH_LISTEN_R },
      handoff: { sight: 'A fallen branch with grey-green leaves lies in the middle of the dry wash, with a column of light standing on it', at: at2(BRANCH_AT), shaft: at2(BRANCH_AT) },
      beacon: { sight: 'a column of light and a twinkle on the branch lying in the dry wash', at: at2(BRANCH_AT), shaft: at2(BRANCH_AT) },
      notice: { x: BRANCH_LISTEN.x, y: 0.6, z: BRANCH_LISTEN.z }, state: 'she is on the high bank above the fallen branch', stamp: '🌿',
      kidSays: 'Walk to the high bank. A branch has fallen in the dry wash.',
    },
    { // 2. pick the branch up
      kind: 'carry', item: 'redrockdesert-branch', itemKind: 'flag', itemAt: at2(BRANCH_AT), grab: true, where: { x: BRANCH_AT.x, z: BRANCH_AT.z, r: BRANCH_R },
      handoff: { sight: 'The branch lies on the sand at her paws', at: at2(BRANCH_AT) },
      beacon: { sight: 'a twinkle on the branch', at: at2(BRANCH_AT) },
      notice: { x: BRANCH_AT.x, y: 0.3, z: BRANCH_AT.z }, state: 'the branch is in her mouth', stamp: '🌿',
      kidSays: '{Act} to pick up the branch.',
    },
    { // 3. out of the wash, up onto the high bank
      kind: 'carry', item: 'redrockdesert-branch', itemKind: 'flag', itemAt: at2(BRANCH_AT), autoDrop: true, where: { x: BANK_DROP.x, z: BANK_DROP.z, r: BANK_DROP_R },
      handoff: { sight: 'A column of light stands on the high bank, out of the wash, where the branch can lie', at: at2(BANK_DROP), shaft: at2(BANK_DROP) },
      beacon: { sight: 'a column of light and a glow on the high bank above the wash', at: at2(BANK_DROP), shaft: at2(BANK_DROP) },
      notice: { x: BANK_DROP.x, y: 0.4, z: BANK_DROP.z }, state: 'the branch is out of the wash', stamp: '✨',
      kidSays: '{Act} to leave the branch up on the high bank, out of the wash.',
    },
  ],
});

// =============================================================================================================
// REDROCKDESERT-WINDOW: The Little Window
// =============================================================================================================
const WINDOW = Object.freeze({
  id: 'redrockdesert-window', place: 'redrockdesert', noticeStill: 0.6, icon: 'window', premise: 'redrockdesert.job.window.premise', finish: 'redrockdesert.job.window.finish', ending: 'redrockdesert-window',
  cast: [{ type: 'redrockdesert-window', who: 'window', at: at2(WINDOW_AT), yaw: 0 }], // the little stone window stands at the slot's end from the glimpse on
  glimpse: [
    { x: WINDOW_LISTEN.x + 5, y: 3.2, z: WINDOW_LISTEN.z + 7, lookX: WREN_PATH[0].x, lookY: 0.4, lookZ: WREN_PATH[0].z },
    { x: WINDOW_SPOT.x + 4, y: 3, z: WINDOW_SPOT.z + 7, lookX: WINDOW_AT.x, lookY: 0.4, lookZ: WINDOW_AT.z },
  ],
  steps: [
    { // 1. a young wren sings at the mouth of a slot between two fins
      kind: 'listen', where: { x: WINDOW_LISTEN.x, z: WINDOW_LISTEN.z, r: WINDOW_LISTEN_R },
      handoff: { sight: 'A young wren sits at the mouth of a narrow slot between two tall stone fins, singing, and tilts its head at her', at: at2(WREN_PATH[0]), sound: 'peep', actor: { who: 'wren', act: 'call' } },
      beacon: { sight: 'twinkles on the little wren at the slot, singing', at: at2(WREN_PATH[0]), sound: 'peep', actor: { who: 'wren', act: 'call' } },
      notice: { x: WINDOW_LISTEN.x, y: 0.5, z: WINDOW_LISTEN.z }, state: 'she is at the slot, where the wren sang', stamp: '🎶',
      kidSays: 'Walk to the narrow slot between the stone fins. A wren is singing.',
      actors: [{ who: 'wren', type: 'redrockdesert-wren', at: at2(WREN_PATH[0]), yaw: yawFacing(WREN_PATH[0], WREN_PATH[1]) }],
    },
    { // 2. the wren flits up the slot, a little at a time
      kind: 'follow', where: { x: WREN_PATH[2].x, z: WREN_PATH[2].z, r: 1.5 }, retry: at2(WINDOW_RETRY),
      mover: { type: 'follow', path: WREN_PATH.map(at2), wake: 3, lag: 5, speed: 1.4, actor: { who: 'wren', act: 'show' } },
      handoff: { sight: 'The little wren flits up the narrow slot, stopping to look back at her', at: at2(WREN_PATH[0]), sound: 'peep', actor: { who: 'wren', act: 'call' } },
      beacon: { sight: 'twinkles follow the wren up the slot', at: at2(WREN_PATH[1]) },
      notice: { x: WREN_PATH[2].x, y: 0.4, z: WREN_PATH[2].z }, state: 'she followed the wren up the slot', stamp: '🐾',
      kidSays: 'Follow the little wren up the narrow slot.',
    },
    { // 3. three pale pebbles lie in the slot's sand: walk up to each
      kind: 'search', where: { x: PEBBLES[1].x, z: PEBBLES[1].z, r: PEBBLE_RANGE }, items: PEBBLES.map(at2),
      handoff: { sight: 'Three pale pebbles lie in the sand of the slot, each with a little glint', at: at2(PEBBLES[1]), sound: 'tinkle' },
      beacon: { sight: 'twinkles on each of the three pale pebbles in the slot', at: at2(PEBBLES[1]) },
      notice: { x: PEBBLES[1].x, y: 0.2, z: PEBBLES[1].z }, state: 'she has found all three pebbles', stamp: '🪨',
      kidSays: 'Walk up to each pale pebble in the sand.',
    },
    { // 4. the little stone window at the slot's end
      kind: 'reach', where: { x: WINDOW_SPOT.x, z: WINDOW_SPOT.z, r: WINDOW_R }, retry: at2(WINDOW_RETRY),
      handoff: { sight: 'A little stone window stands at the end of the slot, with a column of light in it, and the wren sits beside it', at: at2(WINDOW_AT), shaft: at2(WINDOW_AT) },
      beacon: { sight: 'a column of light and a glow in the little stone window', at: at2(WINDOW_AT), shaft: at2(WINDOW_AT) },
      notice: { x: WINDOW_AT.x, y: 0.5, z: WINDOW_AT.z }, state: 'she is at the little stone window', stamp: '🪟',
      kidSays: 'Walk up to the little stone window.',
    },
  ],
});

// =============================================================================================================
// REDROCKDESERT-POOLS: After the Rain
// =============================================================================================================
const POOLS = Object.freeze({
  id: 'redrockdesert-pools', place: 'redrockdesert', noticeStill: 0.6, icon: 'pool', premise: 'redrockdesert.job.pools.premise', finish: 'redrockdesert.job.pools.finish', ending: 'redrockdesert-pools',
  glimpse: [
    { x: POOLS_LISTEN.x + 5, y: 3, z: POOLS_LISTEN.z + 7, lookX: POOLS_WHERE.x, lookY: 0.2, lookZ: POOLS_WHERE.z },
    { x: POOLS_WHERE.x + 4, y: 2.4, z: POOLS_WHERE.z + 6, lookX: POOL_DISHES[2].x, lookY: 0.2, lookZ: POOL_DISHES[2].z },
  ],
  steps: [
    { // 1. rain fell far away, and the east potholes shine
      kind: 'listen', where: { x: POOLS_LISTEN.x, z: POOLS_LISTEN.z, r: POOLS_LISTEN_R }, fx: ['redrockdesert-pools'],
      handoff: { sight: 'The shallow dishes at the east of the pothole field are full of shining water, with pale rings in them', at: at2(POOLS_WHERE), sound: 'bubble' },
      beacon: { sight: 'twinkles on the shining water in the potholes', at: at2(POOLS_WHERE) },
      notice: { x: POOLS_LISTEN.x, y: 0.4, z: POOLS_LISTEN.z }, state: 'she is at the east edge of the potholes', stamp: '💧',
      kidSays: 'Walk to the east edge of the potholes. The rain has filled them.',
    },
    { // 2. walk up to three of the full dishes
      kind: 'search', where: { x: POOLS_WHERE.x, z: POOLS_WHERE.z, r: POOLS_R }, items: POOL_DISHES.map(at2), fx: ['redrockdesert-pools'],
      handoff: { sight: 'Three of the full dishes have tiny pale things swimming in them', at: at2(POOLS_WHERE), sound: 'bubble' },
      beacon: { sight: 'twinkles on each of the three full potholes', at: at2(POOLS_WHERE) },
      notice: { x: POOLS_WHERE.x, y: 0.2, z: POOLS_WHERE.z }, state: 'she has found three full potholes', stamp: '🔎',
      kidSays: 'Walk up to each of the three shining potholes.',
    },
    { // 3. sit still and look into one
      kind: 'listen', where: { x: POOLS_WHERE.x, z: POOLS_WHERE.z, r: POOLS_R }, hold: POOLS_LOOK_HOLD, fx: ['redrockdesert-pools'],
      handoff: { sight: 'Tiny bright things drift and turn in the nearest dish, in the quiet', at: at2(POOL_DISHES[0]), sound: 'bubble' },
      beacon: { sight: 'a glow over the tiny bright things in the dish', at: at2(POOL_DISHES[0]) },
      notice: { x: POOL_DISHES[0].x, y: 0.2, z: POOL_DISHES[0].z }, state: 'she is watching the tiny things in the pothole', stamp: '✨',
      kidSays: 'Stay a moment and watch the tiny things in the water.',
    },
  ],
});

export const RECIPES = Object.freeze([RUN, WASH, WINDOW, POOLS]);
