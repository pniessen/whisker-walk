// =============================================================================
// VENICE S2 JOBS: THE THREE JOBS (task S2). Lazy jobs chunk only. Plain recipe data, no words but premise and finish.
//   venice-lamp      The lost lamp      listen, follow, carry (pick up), carry (hang it)
//   venice-parcel    Parcel by boat     listen, carry (pick up), carry (deliver)
//   venice-pigeons   Follow the pigeons listen, follow, reach (sit and watch)
// Where things are: venicedata.js. What they look and sound like: veniceacts.js.
// Every step is found from where the last one ended by SIGHT (a character moves, a thing moves, a sparkle, a pillar of light);
// a sound is only an extra.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerVeniceActs } from './veniceacts.js';
import { WELL as PLAN_WELL } from '../../world/veniceplan.js';
import {
  LAMP_LISTEN, LAMP_LISTEN_R, DUCK_PATH, LAMP_STEPS, LAMP_HOOK, LAMP_SPOTS,
  PARCEL_LISTEN, PARCEL_LISTEN_R, PARCEL_PICKUP, PARCEL_DOORS, PARCEL_BRIDGE_CROSS,
  PIGEON_LISTEN, PIGEON_LISTEN_R, PIGEON_START_LAND, PIGEON_LANDS, PIGEON_WELL,
} from './venicedata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */

registerJobText({
  'venice.job.lamp.premise': () => phrase('venice.job.lamp.premise'),
  'venice.job.lamp.finish': () => phrase('venice.job.lamp.finish'),
  'venice.job.parcel.premise': () => phrase('venice.job.parcel.premise'),
  'venice.job.parcel.finish': () => phrase('venice.job.parcel.finish'),
  'venice.job.pigeons.premise': () => phrase('venice.job.pigeons.premise'),
  'venice.job.pigeons.finish': () => phrase('venice.job.pigeons.finish'),
});
registerVeniceActs();

const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI;
const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });

// =============================================================================================================
// VENICE-LAMP: The lost lamp
// =============================================================================================================
function lampStepsFor(/** @type {XZ} */ lampSpot) {
  return [
    { // 1. ducks paddle off along the grand canal, a pillar of light at their turn
      kind: 'listen', where: { x: LAMP_LISTEN.x, z: LAMP_LISTEN.z, r: LAMP_LISTEN_R },
      handoff: { sight: 'Ducks paddle off along the grand canal toward a pillar of light, leaving ripples', at: at2(DUCK_PATH[0]), sound: 'splash', actor: { who: 'ducks', act: 'show' } },
      beacon: { sight: 'a tall column of light and twinkles by the ducks\' turn up the canal', at: at2(DUCK_PATH[DUCK_PATH.length - 1]), shaftScale: 1.5, actor: { who: 'ducks', act: 'walkTo', to: DUCK_PATH[DUCK_PATH.length - 1] } },
      notice: { x: LAMP_LISTEN.x, y: 0.1, z: LAMP_LISTEN.z }, state: 'she is at the south quay where the ducks paddled', stamp: '🦆',
      kidSays: 'Ducks just paddled away along the canal, and there\'s a light marking where they went!',
      actors: [{ who: 'ducks', type: 'venice-duck', at: at2(DUCK_PATH[0]), yaw: yawFacing(DUCK_PATH[0], DUCK_PATH[1]) }], fx: ['splash', 'shaft', 'clearzone'],
    },
    { // 2. follow the ducks east along the quay
      kind: 'follow', where: { x: DUCK_PATH[DUCK_PATH.length - 1].x, z: DUCK_PATH[DUCK_PATH.length - 1].z, r: 1.2 }, retry: at2(LAMP_LISTEN),
      mover: { type: 'follow', path: DUCK_PATH.map(at2), wake: 3, lag: 6, speed: 1.4, actor: { who: 'ducks', act: 'show' } },
      handoff: { sight: 'The ducks waddle along the quay, waiting for her and calling softly', at: at2(DUCK_PATH[0]), sound: 'quack', actor: { who: 'ducks', act: 'call' } },
      beacon: { sight: 'twinkles follow the ducks as they lead along the quay', at: at2(DUCK_PATH[1]) },
      notice: { x: DUCK_PATH[DUCK_PATH.length - 1].x, y: 0.1, z: DUCK_PATH[DUCK_PATH.length - 1].z }, state: 'she followed the ducks to their turn', stamp: '🚶',
      kidSays: 'The ducks waddle along, stopping to look back at me. I follow them, not too fast.',
      fx: ['quack', 'clearzone'],
    },
    { // 3. a drifting lamp is caught on the steps
      kind: 'carry', item: 'venice-lamp', itemKind: 'lamp', itemAt: at2(lampSpot), grab: true, where: { x: lampSpot.x, z: lampSpot.z, r: 1.4 },
      handoff: { sight: 'The ducks settle and bob on the water. A glowing lamp floats by on the steps, caught on the stone', at: at2(lampSpot), sound: 'tinkle' },
      beacon: { sight: 'a sparkle on the drifting lamp at the water\'s edge', at: at2(lampSpot), actor: { who: 'ducks', act: 'sit' } },
      notice: { x: lampSpot.x, y: 0.1, z: lampSpot.z }, state: 'the lamp is in her mouth', stamp: '🏮',
      kidSays: '{Act} to pick up the lamp.',
      fx: ['tinkle', 'clearzone'],
    },
    { // 4. carry the lamp to the hook at the square landing
      kind: 'carry', item: 'venice-lamp', itemKind: 'lamp', itemAt: at2(lampSpot), autoDrop: true, where: { x: LAMP_HOOK.x, z: LAMP_HOOK.z, r: 1.4 },
      handoff: { sight: 'The lamp hook waits at the square\'s landing, empty and ready', at: at2(LAMP_HOOK) },
      beacon: { sight: 'a column of light and a glowing hook at the square landing', at: at2(LAMP_HOOK), shaft: { x: LAMP_HOOK.x, z: LAMP_HOOK.z } },
      notice: { x: LAMP_HOOK.x, y: 0.5, z: LAMP_HOOK.z }, state: 'the lamp hangs lit at the square', stamp: '✨',
      kidSays: '{Act} to hang the lamp on the hook.',
      fx: ['chime', 'shaft', 'clearzone'],
    },
  ];
}

const LAMP = Object.freeze({
  id: 'venice-lamp', place: 'venice', noticeStill: 0.6, icon: 'lamp', premise: 'venice.job.lamp.premise', finish: 'venice.job.lamp.finish', ending: 'venice-lamp',
  glimpse: [
    { x: 5, y: 2, z: 5, lookX: 10, lookY: 0.5, lookZ: 0 },
    { x: 15, y: 3, z: -15, lookX: 16.9, lookY: 0.8, lookZ: -17 },
  ],
  steps: lampStepsFor(LAMP_SPOTS[0]),
  resolve(/** @type {number} */ seed) {
    return { ...LAMP, resolve: undefined, steps: lampStepsFor(LAMP_SPOTS[(seed >>> 0) % LAMP_SPOTS.length]) };
  },
});

// =============================================================================================================
// VENICE-PARCEL: Parcel by boat
// =============================================================================================================
function parcelStepsFor(/** @type {XZ} */ doorSpot) {
  return [
    { // 1. the baker waves a parcel from the west lane, a sparkle on the crate
      kind: 'listen', where: { x: PARCEL_LISTEN.x, z: PARCEL_LISTEN.z, r: PARCEL_LISTEN_R },
      handoff: { sight: 'A baker waves from the west lane, holding a parcel over their head; a sparkle marks it', at: at2(PARCEL_LISTEN), sound: 'call', actor: { who: 'baker', act: 'show' } },
      beacon: { sight: 'a sparkle on the parcel the baker holds in the lane', at: at2(PARCEL_PICKUP), actor: { who: 'baker', act: 'call' } },
      notice: { x: PARCEL_LISTEN.x, y: 1.2, z: PARCEL_LISTEN.z }, state: 'she is in the west lane with the baker', stamp: '📦',
      kidSays: 'A baker is waving a parcel! They want me to deliver it.',
      actors: [{ who: 'baker', type: 'venice-baker', at: at2(PARCEL_LISTEN), yaw: 0 }], fx: ['call', 'clearzone'],
    },
    { // 2. carry the parcel: pick it up
      kind: 'carry', item: 'venice-parcel', itemKind: 'parcel', itemAt: at2(PARCEL_PICKUP), grab: true, where: { x: PARCEL_PICKUP.x, z: PARCEL_PICKUP.z, r: 1.4 },
      handoff: { sight: 'The baker holds out the parcel right at her paws', at: at2(PARCEL_PICKUP), sound: 'rustle', actor: { who: 'baker', act: 'show' } },
      beacon: { sight: 'a sparkle on the parcel', at: at2(PARCEL_PICKUP) },
      notice: { x: PARCEL_PICKUP.x, y: 0.3, z: PARCEL_PICKUP.z }, state: 'the parcel is in her mouth', stamp: '📫',
      kidSays: '{Act} to pick up the parcel.',
      fx: ['rustle', 'clearzone'],
    },
    { // 3. carry the parcel to the destination door (varies by day)
      kind: 'carry', item: 'venice-parcel', itemKind: 'parcel', itemAt: at2(PARCEL_PICKUP), autoDrop: true, where: { x: doorSpot.x, z: doorSpot.z, r: 1.4 },
      handoff: { sight: 'The parcel must cross the bridges to the other side of Venice', at: at2(PARCEL_BRIDGE_CROSS) },
      beacon: { sight: 'a column of light at the delivery door', at: at2(doorSpot), shaft: { x: doorSpot.x, z: doorSpot.z } },
      notice: { x: doorSpot.x, y: 0.6, z: doorSpot.z }, state: 'the parcel is delivered', stamp: '✓',
      kidSays: '{Act} to hand it over.',
      fx: ['chime', 'shaft', 'clearzone'],
    },
  ];
}

const PARCEL = Object.freeze({
  id: 'venice-parcel', place: 'venice', noticeStill: 0.6, icon: 'parcel', premise: 'venice.job.parcel.premise', finish: 'venice.job.parcel.finish', ending: 'venice-parcel',
  glimpse: [
    { x: -18, y: 2, z: 16, lookX: -20, lookY: 1.2, lookZ: 18 },
    { x: 25, y: 3, z: -12, lookX: 27.6, lookY: 1, lookZ: -13.4 },
  ],
  steps: parcelStepsFor(PARCEL_DOORS[0]),
  resolve(/** @type {number} */ seed) {
    return { ...PARCEL, resolve: undefined, steps: parcelStepsFor(PARCEL_DOORS[(seed >>> 0) % PARCEL_DOORS.length]) };
  },
});

// =============================================================================================================
// VENICE-PIGEONS: Follow the pigeons
// =============================================================================================================
function pigeonStepsFor(/** @type {readonly XZ[]} */ landingOrder) {
  return [
    { // 1. the flock bursts up by the winged-cat column and lands in a far huddle
      kind: 'listen', where: { x: PIGEON_LISTEN.x, z: PIGEON_LISTEN.z, r: PIGEON_LISTEN_R },
      handoff: { sight: 'The pigeon flock bursts up from by the column and scatters across the square, landing in a huddle afar', at: at2(PIGEON_START_LAND), sound: 'coo', actor: { who: 'pigeons', act: 'show' } },
      beacon: { sight: 'a column of light and twinkles over the huddle of pigeons', at: at2(landingOrder[0]), shaft: { x: landingOrder[0].x, z: landingOrder[0].z }, actor: { who: 'pigeons', act: 'sit' } },
      notice: { x: PIGEON_LISTEN.x, y: 0.3, z: PIGEON_LISTEN.z }, state: 'she is at the column, where the pigeons took off', stamp: '🕊️',
      kidSays: 'The pigeons burst into the air and land far across the square!',
      actors: [{ who: 'pigeons', type: 'venice-pigeons', at: at2(PIGEON_START_LAND) }], fx: ['coo', 'shaft', 'clearzone'],
    },
    { // 2. follow the pigeons across the square as they land at the next spots
      kind: 'follow', where: { x: landingOrder[landingOrder.length - 1].x, z: landingOrder[landingOrder.length - 1].z, r: 1.2 }, retry: at2(PIGEON_LISTEN),
      mover: { type: 'follow', path: landingOrder.map(at2), wake: 2.4, lag: 5, speed: 1.2, actor: { who: 'pigeons', act: 'show' } },
      handoff: { sight: 'The pigeons waddle and bob, moving slowly across the square, stopping to peck now and then', at: at2(landingOrder[0]), sound: 'coo', actor: { who: 'pigeons', act: 'sit' } },
      beacon: { sight: 'twinkles follow the pigeons as they hop across the square', at: at2(landingOrder[1]) },
      notice: { x: landingOrder[landingOrder.length - 1].x, y: 0.3, z: landingOrder[landingOrder.length - 1].z }, state: 'the pigeons are gathered', stamp: '🚶',
      kidSays: 'The pigeons hop across the square. I follow them, moving slowly so they do not fly away.',
      fx: ['coo', 'clearzone'],
    },
    { // 3. reach the well and sit
      kind: 'reach', where: { x: PIGEON_WELL.x, z: PIGEON_WELL.z, r: 1.4 }, retry: at2(PIGEON_LISTEN),
      handoff: { sight: 'The well stands in the square, old stone and cool shadow', at: at2(PLAN_WELL) },
      beacon: { sight: 'a soft glow rings the sitting spot by the well, with a pale cat sitting in it, and the pigeons settle all around it', at: at2(PIGEON_WELL), pools: [{ x: PIGEON_WELL.x, z: PIGEON_WELL.z, r: 1.2 }] },
      notice: { x: PIGEON_WELL.x, y: 0.5, z: PIGEON_WELL.z }, state: 'she sits and watches them', stamp: '🪑',
      kidSays: 'Walk into the glowing ring by the well, and sit with the pigeons.',
      fx: ['sitspot', 'lightpool', 'chime', 'clearzone'],
    },
  ];
}

const PIGEONS = Object.freeze({
  id: 'venice-pigeons', place: 'venice', noticeStill: 0.6, icon: 'pigeons', premise: 'venice.job.pigeons.premise', finish: 'venice.job.pigeons.finish', ending: 'venice-pigeons',
  glimpse: [
    { x: 6, y: 2, z: -2, lookX: 8.5, lookY: 0.5, lookZ: -3.6 },
    { x: -5, y: 2, z: -16, lookX: 0, lookY: 0.5, lookZ: -17 },
  ],
  steps: pigeonStepsFor(PIGEON_LANDS),
  resolve(/** @type {number} */ seed) {
    // rotate the landing order daily
    const rot = (seed >>> 0) % PIGEON_LANDS.length;
    const order = [...PIGEON_LANDS.slice(rot), ...PIGEON_LANDS.slice(0, rot)];
    return { ...PIGEONS, resolve: undefined, steps: pigeonStepsFor(order) };
  },
});

export const RECIPES = Object.freeze([LAMP, PARCEL, PIGEONS]);
