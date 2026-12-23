// =============================================================================
// PLACE JOBS, ANDEAN TERRACES: THE THREE JOBS (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish (their lines are in terracesjobs.js, with the job set rows).
//   terraces-lead   Llamas to the pool   listen (the mother calls in the pen), lead (the young llama and the family follow down the stairs and the bridge), listen (they drink)
//   terraces-maize  Maize for the pen    listen (a light by the store), carry (the bundle), carry (up two flights and over the bridge, to the pen's trough)
//   terraces-sun    The sun-stone        listen (at the standing stone), listen (watch its shadow swing into the groove: the sun is the walk's own, so it is noon whenever she plays)
//   terraces-door   The stone door       listen (at the little door), listen (it slides down: two cats on the sun marks with ?needstwo=1 and a friend, else by itself), listen (look in)
// Where things are: terracesdata.js. What they look and sound like: terracesacts.js. Every step is found from where the last one ended by SIGHT (the mother's call and a lifted head, a column of light, a glowing
// groove), a sound is only an extra. No timer, no way to fail: the family waits and calls, the maize waits where it lies, and the sun step is done whether she stays at the stone or wanders off.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerTerracesActs } from './terracesacts.js';
import {
  PEN_LISTEN, PEN_LISTEN_R, LEAD_START, HERD_HOME, HERD_HOME_R, LEAD_NEAR, LEAD_FAR, LEAD_CALL, LEAD_SPEED, DRINK_HOLD, POOL_AT,
  STORE_LISTEN, STORE_LISTEN_R, MAIZE_AT, MAIZE_R, TROUGH_AT, TROUGH_R, STONE_AT, STONE_SPOT, STONE_R, WATCH_R, SUN_WAIT, GLOW_HOLD, GROOVE_END,
  DOOR_AT, DOOR_LISTEN, DOOR_LISTEN_R, DOOR_LOOK_HOLD,
} from './terracesdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'terraces.job.lead.premise': () => phrase('terraces.job.lead.premise'),
  'terraces.job.lead.finish': () => phrase('terraces.job.lead.finish'),
  'terraces.job.maize.premise': () => phrase('terraces.job.maize.premise'),
  'terraces.job.maize.finish': () => phrase('terraces.job.maize.finish'),
  'terraces.job.sun.premise': () => phrase('terraces.job.sun.premise'),
  'terraces.job.sun.finish': () => phrase('terraces.job.sun.finish'),
  'terraces.job.door.premise': () => phrase('terraces.job.door.premise'),
  'terraces.job.door.finish': () => phrase('terraces.job.door.finish'),
});
registerTerracesActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });

// =============================================================================================================
// TERRACES-LEAD: Llamas to the pool
// =============================================================================================================
const LEAD = Object.freeze({
  id: 'terraces-lead', place: 'terraces', noticeStill: 0.6, icon: 'herd', premise: 'terraces.job.lead.premise', finish: 'terraces.job.lead.finish', ending: 'terraces-lead',
  cast: [{ type: 'terraces-herd', who: 'herd', at: at2(LEAD_START), yaw: 0 }], // the family stands in its pen from the glimpse on
  glimpse: [
    { x: PEN_LISTEN.x + 6, y: 6.6, z: PEN_LISTEN.z + 7, lookX: LEAD_START.x, lookY: 4.2, lookZ: LEAD_START.z },
    { x: HERD_HOME.x + 6, y: 2.8, z: HERD_HOME.z - 6, lookX: POOL_AT.x, lookY: 0.4, lookZ: POOL_AT.z },
  ],
  steps: [
    { // 1. the mother llama calls from the pen; the young one looks down the stairs toward the water
      kind: 'listen', where: { x: PEN_LISTEN.x, z: PEN_LISTEN.z, r: PEN_LISTEN_R },
      handoff: { sight: 'The mother llama stands in the pen on the fourth terrace, calling, her head high, and the young llama beside her looks down the stairs toward the pool', at: at2(LEAD_START), sound: 'call', actor: { who: 'herd', act: 'call' } },
      beacon: { sight: 'twinkles on the llamas in the pen, and the mother calling', at: at2(LEAD_START), sound: 'call', actor: { who: 'herd', act: 'call' } },
      notice: { x: PEN_LISTEN.x, y: 3.9, z: PEN_LISTEN.z }, state: 'she is at the llama pen, where the mother called', stamp: '🦙',
      kidSays: 'Climb the stairs to the llama pen on the fourth terrace. The mother llama is calling.',
    },
    { // 2. walk down the stairs and over the bridge to the pool; the young llama follows her, and the family follows it
      kind: 'lead', where: { x: HERD_HOME.x, z: HERD_HOME.z, r: HERD_HOME_R },
      mover: { type: 'lead', start: at2(LEAD_START), home: at2(HERD_HOME), near: LEAD_NEAR, far: LEAD_FAR, call: LEAD_CALL, speed: LEAD_SPEED, trail: true, actor: { who: 'herd' } },
      handoff: { sight: 'The young llama trots after her, close behind, and the other four follow it in a line; they stop to call whenever she gets too far ahead', at: at2(LEAD_START), sound: 'call', actor: { who: 'herd', act: 'call' } },
      beacon: { sight: 'twinkles on the pool at the bottom of the terraces, where the family will drink', at: at2(POOL_AT) },
      notice: { x: HERD_HOME.x, y: 0.5, z: HERD_HOME.z }, state: 'the llamas are at the pool', stamp: '🐾',
      kidSays: 'Walk down the stairs to the pool. The llamas follow you.',
    },
    { // 3. the family drinks
      kind: 'listen', where: { x: HERD_HOME.x, z: HERD_HOME.z, r: HERD_HOME_R + 2 }, hold: DRINK_HOLD,
      handoff: { sight: 'The llamas gather at the water and lower their long necks to drink', at: at2(POOL_AT), sound: 'call' },
      beacon: { sight: 'twinkles over the llamas at the pool', at: at2(POOL_AT) },
      notice: { x: HERD_HOME.x, y: 0.5, z: HERD_HOME.z }, state: 'the family drinks at the pool', stamp: '💧',
      kidSays: 'Stay a moment. The family is drinking.',
    },
  ],
});

// =============================================================================================================
// TERRACES-MAIZE: Maize for the pen
// =============================================================================================================
const MAIZE = Object.freeze({
  id: 'terraces-maize', place: 'terraces', noticeStill: 0.6, icon: 'hay', premise: 'terraces.job.maize.premise', finish: 'terraces.job.maize.finish', ending: 'terraces-maize',
  glimpse: [
    { x: MAIZE_AT.x - 5, y: 3.4, z: MAIZE_AT.z + 7, lookX: MAIZE_AT.x, lookY: 1.4, lookZ: MAIZE_AT.z },
    { x: TROUGH_AT.x + 5, y: 6.4, z: TROUGH_AT.z + 8, lookX: TROUGH_AT.x, lookY: 4, lookZ: TROUGH_AT.z },
  ],
  steps: [
    { // 1. a column of light stands by the store hut, on the bundle
      kind: 'listen', where: { x: STORE_LISTEN.x, z: STORE_LISTEN.z, r: STORE_LISTEN_R },
      handoff: { sight: 'A bundle of maize lies by the store hut on the second terrace, with a column of light standing on it', at: at2(MAIZE_AT), shaft: at2(MAIZE_AT) },
      beacon: { sight: 'a column of light and a twinkle on the bundle of maize by the store', at: at2(MAIZE_AT), shaft: at2(MAIZE_AT) },
      notice: { x: STORE_LISTEN.x, y: 1.6, z: STORE_LISTEN.z }, state: 'she is at the store, by the maize', stamp: '🌽',
      kidSays: 'Walk to the store hut on the second terrace. There is a bundle of maize.',
    },
    { // 2. pick the bundle up
      kind: 'carry', item: 'terraces-maize', itemKind: 'seedbag', itemAt: at2(MAIZE_AT), grab: true, where: { x: MAIZE_AT.x, z: MAIZE_AT.z, r: MAIZE_R },
      handoff: { sight: 'The bundle of maize lies in the grass at her paws', at: at2(MAIZE_AT) },
      beacon: { sight: 'a twinkle on the bundle of maize', at: at2(MAIZE_AT) },
      notice: { x: MAIZE_AT.x, y: 1.5, z: MAIZE_AT.z }, state: 'the maize is in her mouth', stamp: '🌽',
      kidSays: '{Act} to pick up the maize.',
    },
    { // 3. up the stairs, over the bridge, up again, to the trough in the pen
      kind: 'carry', item: 'terraces-maize', itemKind: 'seedbag', itemAt: at2(MAIZE_AT), autoDrop: true, where: { x: TROUGH_AT.x, z: TROUGH_AT.z, r: TROUGH_R, y: TROUGH_AT.y },
      handoff: { sight: 'The wooden trough stands in the llama pen on the fourth terrace, with a column of light over it, and the hungry llamas look at it', at: at2(TROUGH_AT), shaft: at2(TROUGH_AT) },
      beacon: { sight: 'a column of light and a glow at the trough in the pen, high up the terraces', at: at2(TROUGH_AT), shaft: at2(TROUGH_AT) },
      notice: { x: TROUGH_AT.x, y: TROUGH_AT.y + 0.5, z: TROUGH_AT.z }, state: 'the maize is in the trough', stamp: '🧺',
      kidSays: '{Act} to put the maize in the llamas\' trough, up in the pen.',
    },
  ],
});

// =============================================================================================================
// TERRACES-SUN: The sun-stone
// =============================================================================================================
const SUN = Object.freeze({
  id: 'terraces-sun', place: 'terraces', noticeStill: 0.6, icon: 'sun', premise: 'terraces.job.sun.premise', finish: 'terraces.job.sun.finish', ending: 'terraces-sun',
  glimpse: [
    { x: STONE_SPOT.x + 5, y: 4.4, z: STONE_SPOT.z + 6, lookX: STONE_AT.x, lookY: 3.4, lookZ: STONE_AT.z },
    { x: GROOVE_END.x + 4, y: 4.6, z: GROOVE_END.z + 5, lookX: GROOVE_END.x, lookY: 2.5, lookZ: GROOVE_END.z },
  ],
  steps: [
    { // 1. the standing stone, its groove, its long shadow
      kind: 'listen', where: { x: STONE_SPOT.x, z: STONE_SPOT.z, r: STONE_R },
      handoff: { sight: 'A tall standing stone on the third terrace has a long groove running from its foot, and its shadow lies off to the side, long and thin', at: at2(STONE_AT) },
      beacon: { sight: 'a twinkle at the far end of the groove cut in the ground by the standing stone', at: at2(GROOVE_END) },
      notice: { x: STONE_SPOT.x, y: 2.9, z: STONE_SPOT.z }, state: 'she is at the standing stone', stamp: '🪨',
      kidSays: 'Walk to the tall standing stone on the third terrace.',
    },
    { // 2. watch: the sun climbs and the shadow swings round into the groove (she may also wander off: it is done by itself)
      kind: 'listen', where: { x: STONE_SPOT.x, z: STONE_SPOT.z, r: WATCH_R }, hold: SUN_WAIT, fx: ['terraces-sun'],
      handoff: { sight: 'The sun climbs, and the stone\'s shadow swings slowly round toward the groove, getting shorter', at: at2(STONE_AT) },
      beacon: { sight: 'the groove\'s far end, where a glow will light when the shadow lies along it', at: at2(GROOVE_END) },
      notice: { x: STONE_SPOT.x, y: 2.9, z: STONE_SPOT.z }, state: 'the shadow lies along the groove', stamp: '☀️',
      kidSays: 'Wait by the stone and watch its shadow swing into the groove.',
    },
    { // 3. the shadow lies along the groove: its far end glows and the stone rings (seen from wherever she is)
      kind: 'listen', where: { x: STONE_SPOT.x, z: STONE_SPOT.z, r: WATCH_R }, hold: GLOW_HOLD, fx: ['terraces-glow'],
      handoff: { sight: 'The shadow lies along the groove, and the groove\'s far end lights up with a soft chime', at: at2(GROOVE_END), sound: 'chime' },
      beacon: { sight: 'a glow and twinkles at the far end of the groove', at: at2(GROOVE_END) },
      notice: { x: GROOVE_END.x, y: 2.9, z: GROOVE_END.z }, state: 'the groove glows', stamp: '✨',
      kidSays: 'Look at the groove. The stone is ringing.',
    },
  ],
});

// =============================================================================================================
// TERRACES-DOOR: The stone door (the needs-two job: with a friend walking too, step 2 waits until each stands on a sun mark; alone it goes straight on, and a friend who leaves, or 90 seconds, lets it go on)
// =============================================================================================================
const DOOR = Object.freeze({
  id: 'terraces-door', place: 'terraces', noticeStill: 0.6, icon: 'door', premise: 'terraces.job.door.premise', finish: 'terraces.job.door.finish', ending: 'terraces-door',
  glimpse: [
    { x: DOOR_LISTEN.x + 4, y: 5.6, z: DOOR_LISTEN.z + 5, lookX: DOOR_AT.x, lookY: 4.2, lookZ: DOOR_AT.z },
    { x: DOOR_AT.x - 3, y: 5.2, z: DOOR_AT.z + 4, lookX: DOOR_AT.x, lookY: 4.0, lookZ: DOOR_AT.z },
  ],
  steps: [
    { // 1. a little stone door in the fourth terrace's wall, with a sun mark on the ground at each side
      kind: 'listen', where: { x: DOOR_LISTEN.x, z: DOOR_LISTEN.z, r: DOOR_LISTEN_R },
      handoff: { sight: 'A little stone door with a carved sun stands in the wall of the fourth terrace, and a bright sun mark lies on the ground at each side of it', at: at2(DOOR_AT) },
      beacon: { sight: 'a twinkle on the little stone door in the wall of the fourth terrace', at: at2(DOOR_AT) },
      notice: { x: DOOR_LISTEN.x, y: 3.9, z: DOOR_LISTEN.z }, state: 'she is at the little stone door', stamp: '🚪',
      kidSays: 'Walk to the little stone door in the back wall of the fourth terrace, west of the llama pen.',
    },
    { // 2. the door slides down into the ground once two cats stand on the sun marks (alone, or when the friend goes, it opens by itself)
      kind: 'listen', where: { x: DOOR_LISTEN.x, z: DOOR_LISTEN.z, r: DOOR_LISTEN_R + 2 }, hold: 1.2,
      handoff: { sight: 'The little stone door slides down into the ground, and a warm light shines on the maize cobs in the room behind it', at: at2(DOOR_AT), sound: 'chime' },
      beacon: { sight: 'the two bright sun marks on the ground in front of the little stone door', at: at2(DOOR_AT) },
      notice: { x: DOOR_AT.x, y: 4.1, z: DOOR_AT.z }, state: 'the door is open', stamp: '☀️',
      kidSays: 'Stand on the sun marks, one cat each, and the door slides open.',
    },
    { // 3. look into the little room
      kind: 'listen', where: { x: DOOR_LISTEN.x, z: DOOR_LISTEN.z, r: DOOR_LISTEN_R + 2 }, hold: DOOR_LOOK_HOLD,
      handoff: { sight: 'Three golden maize cobs sit in a small warm room in the wall', at: at2(DOOR_AT) },
      beacon: { sight: 'a glow in the little room behind the door', at: at2(DOOR_AT) },
      notice: { x: DOOR_AT.x, y: 4.1, z: DOOR_AT.z }, state: 'she has looked into the little room', stamp: '🌽',
      kidSays: 'Look into the little room. There is maize inside.',
    },
  ],
});

export const RECIPES = Object.freeze([LEAD, MAIZE, SUN, DOOR]);
