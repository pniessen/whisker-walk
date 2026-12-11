// =============================================================================
// PLACE JOBS, THE DOCKS: THE THREE JOBS (task 20). Lazy jobs chunk only. Plain recipe data, no words but the premise and the finish.
//   D1 docks-sardine  Old Salty's sardine   listen, sneak, carry (pick up), carry (up the crane: chain C)
//   D2 docks-key      The rat with the key  listen, search, follow, hunt, carry (to the barge)
//   D3 docks-kitten   The kitten on the roof listen, reach (chain A), carry (pick up), carry (across the main bridge)
// Where things are: docksdata.js. What they look and sound like: docksprops.js and docksacts.js. Every step is found from where the last one ended by SIGHT
// (a character does something, a thing moves, a sparkle, a cone on the ground); a sound is only ever an extra.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerDocksActs } from './docksacts.js';
import {
  CAB, SALTY, SALTY_EDGE, SALTY_PACE, FIRST_CRATE, MARKET_GOAL, SHED, YARD, MONGER, MONGER_YAWS, SARDINE_CRATE, SARDINE_ITEM, STACK, BARROW, SAFE_SPOT, D1_PATH, D1_RETRY, SALTY_COAT, SALTY_SCARS,
  CAN, RUNNER_START, RUNNER_ROUTE, HOLES, RAT_PATH, RAT_HIDES, CORNER, RAT_SPOTS, BARGE_QUAY, D2_RETRY,
  STAIRS_A, MOTHER, MOTHER_MID, MOTHER_END, FOOT, KITTEN_ROOF, KITTEN_LAND, KITTEN_ROUTE, PARAPET, D3_RETRY,
} from './docksdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */

registerJobText({
  'docks.job.sardine.premise': () => phrase('docks.job.sardine.premise'),
  'docks.job.sardine.finish': () => phrase('docks.job.sardine.finish'),
  'docks.job.key.premise': () => phrase('docks.job.key.premise'),
  'docks.job.key.finish': () => phrase('docks.job.key.finish'),
  'docks.job.kitten.premise': () => phrase('docks.job.kitten.premise'),
  'docks.job.kitten.finish': () => phrase('docks.job.kitten.finish'),
});
registerDocksActs();

const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat and critter models face -z
const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });

// =============================================================================================================
// D1: Old Salty's sardine
// =============================================================================================================
const salty = (extra = {}) => ({ type: 'cat', who: 'salty', breed: 'mainecoon', coat: SALTY_COAT, scars: SALTY_SCARS, name: 'Old Salty', at: SALTY, yaw: yawFacing(SALTY, SHED), ...extra });

const SARDINE = Object.freeze({
  id: 'docks-sardine', place: 'docks', noticeStill: 0.6, icon: 'oldsalty', premise: 'docks.job.sardine.premise', finish: 'docks.job.sardine.finish', ending: 'docks-eats', cast: [salty()], // Old Salty is on the crane from the glimpse to the ending
  // the camera drifts over the fish market's yard, then to the crane, where it ends: on Old Salty
  glimpse: [
    { x: 14, y: 7, z: -38, lookX: 7.5, lookY: 0.6, lookZ: -28 },
    { x: -6, y: 9, z: -25, lookX: -16.5, lookY: 5.2, lookZ: -12.8 },
  ],
  steps: [
    { // 1. gulls wheel over the shed; Old Salty sits up on the crane and stares at it. Go to the market yard.
      kind: 'listen', where: { x: MARKET_GOAL.x, z: MARKET_GOAL.z, r: 2.2 },
      handoff: { sight: 'Old Salty sits up on the crane and stares at the fish market while three gulls wheel over the shed', at: at2(SHED), sound: 'gull', actor: { who: 'salty', act: 'show' } },
      beacon: { sight: 'a column of light and twinkles over the market yard; the gulls keep wheeling and Old Salty paces along the cab edge, staring at it', at: { x: MARKET_GOAL.x, z: MARKET_GOAL.z }, sound: 'gull', actor: { who: 'salty', act: 'pace', to: SALTY_PACE } },
      notice: { x: SHED.x, y: 2.4, z: SHED.z }, state: 'she is in the market yard, where the fishmonger works', stamp: '🐟',
      kidSays: 'The big cat up on the crane is staring at the fish market, and the gulls are circling it!',
      fx: ['docks-gulls', 'docks-yard', 'shaft', 'docks-hush', 'clearzone'],
    },
    { // 2. the fishmonger guards the sardine crate on a slow rhythm: lift of the chin, turn, look. Crates and a barrow to hide behind.
      kind: 'sneak', where: { x: SARDINE_CRATE.x, z: SARDINE_CRATE.z, r: 0.9 }, retry: at2(D1_RETRY),
      watcher: {
        at: at2(MONGER), yaws: MONGER_YAWS.slice(), hold: [3, 5], depth: 7, half: 0.7, hides: [{ x: STACK.x, z: STACK.z, r: STACK.r }, { x: BARROW.x, z: BARROW.z, r: BARROW.r }],
        actor: { type: 'person', who: 'monger', kind: 'adult', scale: 1.7, at: at2(MONGER), yaw: yawFacing(MONGER, SARDINE_CRATE) },
      },
      handoff: { sight: 'The fishmonger stands guard over the open crate of sardines and slowly turns his head; a pale cone on the ground shows where he looks', at: at2(MONGER), sound: 'call', actor: { who: 'monger', act: 'call' } },
      beacon: { sight: 'a bright pool of light under the sardine crate and another behind the crate stack, the safe hiding place', at: at2(SARDINE_CRATE), pools: [{ x: SARDINE_CRATE.x, z: SARDINE_CRATE.z, r: 1.1 }, { x: SAFE_SPOT.x, z: SAFE_SPOT.z, r: 0.9 }] },
      notice: { x: MONGER.x, y: 1.6, z: MONGER.z }, state: 'she is at the sardine crate and he never saw her', stamp: '🤫',
      kidSays: 'The fishmonger is watching the fish crate. I creep behind the crates and barrow when he looks away, then I sneak to the crate!',
      fx: ['docks-gulls', 'docks-yard', 'docks-tell', 'lightpool', 'docks-hush', 'clearzone'],
    },
    { // 3. the sardine in her mouth; Old Salty stands and calls from the crane
      kind: 'carry', item: 'docks-sardine', itemKind: 'sardine', itemAt: at2(SARDINE_ITEM), grab: true, where: { x: SARDINE_ITEM.x, z: SARDINE_ITEM.z, r: 1.4 },
      handoff: { sight: 'Old Salty stands up on the crane and calls to her', at: at2(SALTY), sound: 'call', actor: { who: 'salty', act: 'call' } },
      beacon: { sight: 'a sparkle on the sardine lying by the crate; Old Salty watches her from the crane', at: at2(SARDINE_ITEM), actor: { who: 'salty', act: 'look' } },
      notice: { x: SARDINE_ITEM.x, y: 0.2, z: SARDINE_ITEM.z }, state: 'the sardine is in her mouth', stamp: '🐟',
      kidSays: 'The sardine is right there by the crate, and the big cat is calling for it. I pick it up in my mouth!',
      actors: [{ type: 'person', who: 'monger', kind: 'adult', scale: 1.7, at: at2(MONGER), yaw: MONGER_YAWS[1] }], fx: ['docks-yard', 'callring', 'docks-hush', 'clearzone'],
    },
    { // 4. up the crane: crate, container, deck, cab (chain C); the sardine goes down at his paws
      kind: 'carry', item: 'docks-sardine', itemKind: 'sardine', itemAt: at2(SARDINE_ITEM), autoDrop: true, where: { x: CAB.x, y: CAB.y, z: CAB.z, r: 1.4 },
      handoff: { sight: 'Old Salty walks to the cab edge above the crates, stands there and calls, pale rings spreading from him', at: at2(SALTY), sound: 'call', actor: { who: 'salty', act: 'walkTo', to: SALTY_EDGE } },
      beacon: { sight: 'twinkles on the first crate of the climb, a column of light over the cab, Old Salty calling from its edge', at: at2(FIRST_CRATE), shaft: { x: CAB.x, y: 0, z: CAB.z }, stairs: D1_PATH.map((p) => ({ ...p })), actor: { who: 'salty', act: 'look' } },
      notice: { x: SALTY.x, y: SALTY.y + 0.5, z: SALTY.z }, state: 'the sardine lies at his paws', stamp: '🐱',
      kidSays: 'The cat wants the sardine up on the crane! I climb the crates and the container and the crane to him.',
      fx: ['docks-yard', 'callring', 'shaft', 'stairglow', 'docks-hush', 'clearzone'],
    },
  ],
});

// =============================================================================================================
// D2: the rat with the key
// =============================================================================================================
const ratAt = (/** @type {import('../../types/jobs.js').XZ & { out: import('../../types/jobs.js').XZ, yaw: number }} */ hole, /** @type {string} */ who, /** @type {number} */ phase, mode = 'shy', extra = {}) => ({
  type: 'dock-rat', who, mode, phase, at: { x: hole.x + hole.out.x * 0.32, z: hole.z + hole.out.z * 0.32 }, hole: { x: hole.x - hole.out.x * 0.15, z: hole.z - hole.out.z * 0.15 }, yaw: hole.yaw + Math.PI, ...extra,
});
const keyRat = (/** @type {string} */ who, /** @type {JobPoint} */ at, yaw = 0) => ({ type: 'dock-rat', who, key: true, mode: 'plain', at: at2(at), yaw });
const HOLE_KEY = HOLES[2];
const BARGE_DOOR_AT = { x: -15.95, z: -1.2 };

const KEY = Object.freeze({
  id: 'docks-key', place: 'docks', noticeStill: 0.6, icon: 'ratkey', premise: 'docks.job.key.premise', finish: 'docks.job.key.finish', ending: 'docks-barge',
  // the alley, then the container yard, then the barge where it ends
  glimpse: [
    { x: -9, y: 6, z: 9.5, lookX: -16.8, lookY: 0.5, lookZ: 15.5 },
    { x: -19, y: 5.5, z: -1.5, lookX: -27, lookY: 0.8, lookZ: -8.5 },
    { x: -17.5, y: 4.2, z: -10.5, lookX: -15.9, lookY: 1.2, lookZ: -0.8 },
  ],
  steps: [
    { // 1. a tin can rattles in the alley and puffs dust
      kind: 'listen', where: { x: CAN.x, z: CAN.z - 1.4, r: 2.8 },
      handoff: { sight: 'A rat with a glinting key dashes across the road beside her, leaving a trail of dust, over the bridge toward the alley, where a column of light shows', at: at2(RUNNER_START), sound: 'squeak', actor: { who: 'runner', act: 'walkTo' } },
      beacon: { sight: 'a tall column of light and twinkles by the rattling can in the alley', at: at2(CAN), shaftScale: 2, sound: 'rattle' },
      notice: { x: CAN.x, y: 0.2, z: CAN.z }, state: 'she is in the alley, and the three holes in its walls are all around her', stamp: '🔔',
      kidSays: 'A rat with a key ran across the road toward that light in the alley, and something is rattling there!',
      actors: [{ type: 'dock-rat', who: 'runner', key: true, mode: 'plain', at: at2(RUNNER_START), yaw: yawFacing(RUNNER_START, RUNNER_ROUTE[0]), route: RUNNER_ROUTE.map(at2), speed: 6, scale: 3 }], fx: ['docks-alley', 'shaft', 'docks-hush', 'clearzone'],
    },
    { // 2. three rat holes in the walls; the third rat has the key
      kind: 'search', where: { x: -16.8, z: 15.2, r: 5.5 }, items: HOLES.map((h) => at2(h.spot)),
      handoff: { sight: 'A rat pops its head out of a hole in the wall, squeaks and ducks back', at: at2(HOLES[0]), sound: 'squeak', actor: { who: 'rat0', act: 'peek' } },
      beacon: { sight: 'twinkles by a hole while rats peek out of the holes in the walls', at: at2(HOLES[1].spot), sound: 'squeak' },
      notice: { x: HOLES[0].x, y: 0.3, z: HOLES[0].z }, state: 'she has found all three rat holes', stamp: '🐀',
      kidSays: 'Little rats keep poking out of holes in the walls! I check every hole.',
      actors: [ratAt(HOLES[0], 'rat0', 0), ratAt(HOLES[1], 'rat1', 0.6), ratAt(HOLE_KEY, 'rat2', 1.2, 'peek', { key: true })], fx: ['docks-alley', 'shaft', 'docks-hush', 'clearzone'],
    },
    { // 3. the third rat bolts with the key and looks back; follow it, not too fast, over the plank bridge
      kind: 'follow', where: { x: CORNER.x, z: CORNER.z, r: 1.2 }, retry: at2(D2_RETRY.follow),
      mover: { type: 'follow', path: RAT_PATH.map((p) => (p.stop ? { x: p.x, z: p.z, stop: p.stop } : at2(p))), hides: RAT_HIDES.map(at2), wake: 4.5, lag: 9, speed: 1.6, actor: keyRat('keyrat', RAT_PATH[0], yawFacing(RAT_PATH[0], { x: -17.5, z: 12 })) },
      handoff: { sight: 'The third rat bolts out of its hole with a key glinting in its mouth, stops and looks back at her', at: at2(RAT_PATH[0]), sound: 'squeak', actor: { who: 'keyrat', act: 'call' } },
      beacon: { sight: 'twinkles follow the rat with the key, and a column of light stands over the container yard where it is heading', at: at2(RAT_PATH[0]), shaft: at2(CORNER) },
      notice: { x: RAT_PATH[0].x, y: 0.3, z: RAT_PATH[0].z }, state: 'the rat has led her over the plank bridge to the container yard', stamp: '🏃',
      kidSays: 'The rat has a key! It runs a bit and waits for me. I follow it, but I do not rush it.',
      fx: ['docks-rat-glint', 'docks-alley', 'shaft', 'docks-hush', 'clearzone'],
    },
    { // 4. cornered by the containers: stalk and pounce; it drops the key and scampers off, unharmed
      kind: 'hunt', where: { x: -27.2, z: -8.4, r: 4.5 }, retry: at2(D2_RETRY.hunt),
      mover: { type: 'flee', spots: RAT_SPOTS.map(at2), spook: 3, actor: keyRat('keyrat', CORNER, yawFacing(CORNER, { x: -24, z: -4 })) },
      handoff: { sight: 'The rat reaches the containers, turns round and sits with the key glinting in its mouth, watching her', at: at2(CORNER), sound: 'squeak', actor: { who: 'keyrat', act: 'call' } },
      beacon: { sight: 'a small bright pool of light on the cornered rat with its big gold key', at: at2(CORNER), pools: [{ x: CORNER.x, z: CORNER.z, r: 1.2 }] },
      notice: { x: CORNER.x, y: 0.3, z: CORNER.z }, state: 'she has caught the rat; it drops the key', stamp: '🐾',
      kidSays: 'The rat is cornered by the containers! I creep up quietly and pounce.',
      fx: ['docks-rat-glint', 'lightpool', 'docks-hush', 'clearzone'],
    },
    { // 5. the key to the moored barge; the ending opens its cabin door
      kind: 'carry', item: 'docks-key', itemKind: 'key', itemAt: at2(CORNER), autoDrop: true, where: { x: BARGE_QUAY.x, z: BARGE_QUAY.z, r: 1.4 },
      handoff: { sight: 'The rat drops the key, which glints on the ground, and scampers away', at: at2(CORNER), sound: 'chime' },
      beacon: { sight: 'twinkles on the key; a column of light over the barge, whose lantern and shut cabin door pulse', at: at2(CORNER), shaft: [{ x: CORNER.x, z: CORNER.z, scale: 0.3 }, BARGE_DOOR_AT] },
      notice: { x: BARGE_DOOR_AT.x, y: 1.1, z: BARGE_DOOR_AT.z }, state: 'the key is at the barge', stamp: '🔑',
      kidSays: 'The rat left the key! I pick it up and take it to the barge with the locked door.',
      fx: ['docks-key-drop', 'docks-barge-locked', 'shaft', 'docks-hush', 'clearzone'],
    },
  ],
});

// =============================================================================================================
// D3: the kitten on the roof
// =============================================================================================================
const mother = (extra = {}) => ({ type: 'cat', who: 'mother', breed: 'calico', scale: 1.3, name: 'Mother cat', at: at2(MOTHER), yaw: yawFacing(MOTHER, FOOT), ...extra });
const kitten = (extra = {}) => ({ type: 'dock-kitten', who: 'kitten', at: KITTEN_ROOF, yaw: yawFacing(KITTEN_ROOF, FOOT), ...extra });

const KITTEN = Object.freeze({
  id: 'docks-kitten', place: 'docks', noticeStill: 0.6, icon: 'kitten', premise: 'docks.job.kitten.premise', finish: 'docks.job.kitten.finish', ending: 'docks-nuzzle', cast: [mother(), { type: 'docks-villager', who: 'villager' }], // the mother cat is on the bridge road from the glimpse to the ending
  // the big north warehouse and its crates, then the mother on the quay, where it ends
  glimpse: [
    { x: 8, y: 6, z: 3, lookX: 17, lookY: 4.5, lookZ: 11.5 },
    { x: 8, y: 4, z: -26, lookX: 1.4, lookY: 0.6, lookZ: -18 },
  ],
  steps: [
    { // 1. a mother cat calls from the south quay, staring across at the north warehouse; a thin mew answers from its crates
      kind: 'listen', where: { x: FOOT.x, z: FOOT.z, r: 2.6 },
      handoff: { sight: 'A big mother cat on the road ahead calls, then walks toward the bridge and the north warehouse', at: at2(MOTHER), sound: 'call', actor: { who: 'mother', act: 'walkTo', to: MOTHER_MID } },
      beacon: { sight: 'a column of light and twinkles at the foot of the warehouse crates, with a thin mew from up there; the mother stops and looks back at her', at: { x: 16.5, z: 8.4 }, sound: 'mew', actor: { who: 'mother', act: 'look' } },
      notice: { x: 17.5, y: 4.0, z: 12.0 }, state: 'she is at the foot of the warehouse crates', stamp: '👂',
      kidSays: 'A big mama cat is calling and walking toward the bridge, and there is a light over by that warehouse where a kitten mews!',
      fx: ['shaft', 'docks-hush', 'clearzone'],
    },
    { // 2. the kitten peeks over the parapet; climb chain A (crate, crate top, fire-escape landing, parapet)
      kind: 'reach', where: { x: PARAPET.x, y: PARAPET.y, z: PARAPET.z, r: 1.6 }, retry: at2(D3_RETRY),
      handoff: { sight: 'A tiny kitten peeks over the warehouse roof edge and mews down at her', at: { x: KITTEN_ROOF.x, y: KITTEN_ROOF.y, z: KITTEN_ROOF.z }, sound: 'mew', actor: { who: 'kitten', act: 'peek' } },
      beacon: { sight: 'a column of light and twinkles on the roof edge where the kitten sits mewing, rings spreading from it, looking down at her', at: { x: KITTEN_ROOF.x, y: KITTEN_ROOF.y + 0.1, z: KITTEN_ROOF.z }, sound: 'mew', stairs: STAIRS_A.map((p) => ({ ...p })), actor: { who: 'kitten', act: 'look' } },
      notice: { x: KITTEN_ROOF.x, y: KITTEN_ROOF.y + 0.3, z: KITTEN_ROOF.z }, state: 'she is on the roof edge beside the kitten', stamp: '🧗',
      kidSays: 'There is the kitten up on the roof! I climb the crates and the fire escape to reach it.',
      actors: [kitten()], fx: ['callring', 'shaft', 'stairglow', 'docks-hush', 'clearzone'],
    },
    { // 3. the kitten scrambles down ahead of her to the foot of the crates; pick it up in her mouth
      kind: 'carry', item: 'docks-kitten', itemKind: 'kitten', itemAt: at2(KITTEN_LAND), grab: true, where: { x: KITTEN_LAND.x, z: KITTEN_LAND.z, r: 1.4 },
      handoff: { sight: 'The kitten scrambles down the fire escape and the crates and sits mewing at the bottom', at: { x: KITTEN_ROOF.x, y: KITTEN_ROOF.y, z: KITTEN_ROOF.z }, sound: 'mew', actor: { who: 'kitten', act: 'walkTo', to: { x: KITTEN_LAND.x, y: 0, z: KITTEN_LAND.z } } },
      beacon: { sight: 'a ring of sparkles steps down the roof edge, fire escape and crates to where the kitten sits under a short bright column with pulsing rings at the crate foot', at: at2(KITTEN_LAND), ringAt: { x: KITTEN_LAND.x, y: 0, z: KITTEN_LAND.z }, shaft: [{ x: KITTEN_LAND.x, z: KITTEN_LAND.z, height: 6, scale: 0.45 }], shaftBoost: 1.4, pools: [{ x: KITTEN_LAND.x, z: KITTEN_LAND.z, r: 1.1 }], stairs: [KITTEN_ROOF, ...KITTEN_ROUTE.map((p) => ({ x: p.x, y: p.y, z: p.z }))], sound: 'mew' },
      notice: { x: KITTEN_LAND.x, y: 0.2, z: KITTEN_LAND.z }, state: 'the kitten is in her mouth', stamp: '🐈',
      kidSays: 'The kitten ran down to the ground! I pick it up gently in my mouth.',
      actors: [kitten({ route: KITTEN_ROUTE.map((p) => ({ ...p })), itemId: 'docks-kitten' })], fx: ['shaft', 'callring', 'stairglow', 'lightpool', 'docks-hush', 'clearzone'],
    },
    { // 4. back across the main bridge to its mother on the south quay
      kind: 'carry', item: 'docks-kitten', itemKind: 'kitten', itemAt: at2(KITTEN_LAND), autoDrop: true, where: { x: MOTHER_END.x, z: MOTHER_END.z, r: 1.6 },
      handoff: { sight: 'The mother cat runs to the south end of the bridge and calls, pale rings spreading from her', at: at2(MOTHER_MID), sound: 'call', actor: { who: 'mother', act: 'flee', to: MOTHER_END } },
      beacon: { sight: 'a column of light over the mother cat at the bridge end, rings spreading from her as she watches her', at: at2(MOTHER_END), sound: 'call', shaftScale: 1.2, shaftBoost: 1.6, actor: { who: 'mother', act: 'look' } },
      notice: { x: MOTHER_END.x, y: 0.5, z: MOTHER_END.z }, state: 'the kitten is with its mother', stamp: '💛',
      kidSays: 'The mama cat ran to the end of the bridge under a light, and she is calling! I carry the kitten back to her.',
      fx: ['callring', 'shaft', 'docks-hush', 'clearzone'],
    },
  ],
});

export const RECIPES = Object.freeze([SARDINE, KEY, KITTEN]);
