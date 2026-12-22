// =============================================================================
// PLACE JOBS, GRANITE VALLEY: THE THREE JOBS (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish (their lines are in granitejobs.js, with the job set rows).
//   granite-snack  Snack Safe   listen (a squeak in the locker), follow (Wick and the jar), carry (the jar), carry (back to the locker)
//   granite-fish   Fish Supper  listen (the pool), search (three ripples), carry (the basket), carry (to the campsite)
//   granite-hay    Hay Day      listen (Tuft at the hay box), sneak (past the napping bear), carry (the bundle), carry (to the hay box)
// Where things are: granitedata.js. What they look and sound like: graniteacts.js. Every step is found from where the last one ended by SIGHT (a pika that squeaks and hops, rings of light, a column on the
// next place), a sound is only an extra. The spread (the jar) and the trout (the basket) are never in one job; the cat never eats anything and nothing is fed to a wild animal (the locker's plate says so).
// The bear is asleep or calm, never scary: waking him earns one sigh and she starts again from the campsite.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerGraniteActs } from './graniteacts.js';
import {
  SNACK_LISTEN, SNACK_LISTEN_R, SNACK_PATH, JAR_SPOT, JAR_PUT, JAR_PUT_R,
  FISH_LISTEN, FISH_LISTEN_R, RIPPLE_SPOTS, RIPPLE_RANGE, BASKET_SPOT, SUPPER_SPOT, SUPPER_CALL, SUPPER_R,
  HAY_LISTEN, HAY_LISTEN_R, HAY_BOX, BEAR_NAP, NAP_HIDES, BEAR_YAWS, BUNDLE_AT, BUNDLE_R, SNEAK_RETRY, HAY_DROP_R,
} from './granitedata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'granite.job.snack.premise': () => phrase('granite.job.snack.premise'),
  'granite.job.snack.finish': () => phrase('granite.job.snack.finish'),
  'granite.job.fish.premise': () => phrase('granite.job.fish.premise'),
  'granite.job.fish.finish': () => phrase('granite.job.fish.finish'),
  'granite.job.hay.premise': () => phrase('granite.job.hay.premise'),
  'granite.job.hay.finish': () => phrase('granite.job.hay.finish'),
});
registerGraniteActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI;

// =============================================================================================================
// GRANITE-SNACK: Snack Safe
// =============================================================================================================
const SNACK = Object.freeze({
  id: 'granite-snack', place: 'granite', noticeStill: 0.6, icon: 'jar', premise: 'granite.job.snack.premise', finish: 'granite.job.snack.finish', ending: 'granite-snack',
  glimpse: [
    { x: SNACK_LISTEN.x + 6, y: 2.6, z: SNACK_LISTEN.z + 7, lookX: SNACK_LISTEN.x, lookY: 0.9, lookZ: SNACK_LISTEN.z - 1 },
    { x: JAR_SPOT.x + 5, y: 2.4, z: JAR_SPOT.z - 6, lookX: JAR_SPOT.x, lookY: 0.4, lookZ: JAR_SPOT.z },
  ],
  steps: [
    { // 1. a squeak from inside the locker; a small pika pops out and hops about, rings of light round it
      kind: 'listen', where: { x: SNACK_LISTEN.x, z: SNACK_LISTEN.z, r: SNACK_LISTEN_R },
      handoff: { sight: 'The locker\'s door gapes and a small pika with a red collar hops out with a jar in its arms, squeaking, pale rings spreading from it', at: at2(SNACK_PATH[0]), sound: 'call', actor: { who: 'wick', act: 'call' } },
      beacon: { sight: 'twinkles on the little pika at the locker\'s front, squeaking', at: at2(SNACK_PATH[0]), sound: 'call', actor: { who: 'wick', act: 'call' } },
      notice: { x: SNACK_LISTEN.x, y: 0.7, z: SNACK_LISTEN.z }, state: 'she is at the locker, where the pika came out', stamp: '🫙',
      kidSays: 'Walk to the locker. Something is squeaking inside.',
      actors: [{ who: 'wick', type: 'granite-wick', at: at2(SNACK_PATH[0]), yaw: yawFacing(SNACK_PATH[0], SNACK_PATH[1]) }],
    },
    { // 2. follow Wick across the campsite, with the jar
      kind: 'follow', where: { x: JAR_SPOT.x, z: JAR_SPOT.z, r: 1.4 }, retry: at2(SNACK_LISTEN),
      mover: { type: 'follow', path: SNACK_PATH.map(at2), wake: 3, lag: 6, speed: 1.3, actor: { who: 'wick', act: 'show' } },
      handoff: { sight: 'The little pika hops off across the campsite with the jar, stopping to look back at her', at: at2(SNACK_PATH[0]), sound: 'call', actor: { who: 'wick', act: 'call' } },
      beacon: { sight: 'twinkles follow the pika as it hops across the campsite', at: at2(SNACK_PATH[1]) },
      notice: { x: JAR_SPOT.x, y: 0.4, z: JAR_SPOT.z }, state: 'she followed the pika to the quiet corner', stamp: '🐾',
      kidSays: 'Follow the little pika, not too fast.',
    },
    { // 3. the pika sets the jar down and scampers off; pick it up
      kind: 'carry', item: 'granite-jar', itemKind: 'parcel', itemAt: at2(JAR_SPOT), grab: true, where: { x: JAR_SPOT.x, z: JAR_SPOT.z, r: 1.4 },
      handoff: { sight: 'The pika sets the jar down in the grass and hops off behind a boulder', at: at2(JAR_SPOT), sound: 'tinkle' },
      beacon: { sight: 'a twinkle on the jar lying in the grass', at: at2(JAR_SPOT) },
      notice: { x: JAR_SPOT.x, y: 0.3, z: JAR_SPOT.z }, state: 'the jar is in her mouth', stamp: '🫙',
      kidSays: '{Act} to pick up the jar.',
    },
    { // 4. the jar goes back to the locker; the lid shuts, with a small pika in again
      kind: 'carry', item: 'granite-jar', itemKind: 'parcel', itemAt: at2(JAR_SPOT), autoDrop: true, where: { x: JAR_PUT.x, z: JAR_PUT.z, r: JAR_PUT_R },
      handoff: { sight: 'The brown locker stands open in the middle of the campsite, with a column of light in front of it', at: at2(JAR_PUT) },
      beacon: { sight: 'a column of light and a soft glow at the locker\'s open door', at: at2(JAR_PUT), shaft: at2(JAR_PUT) },
      notice: { x: JAR_PUT.x, y: 0.6, z: JAR_PUT.z }, state: 'the jar is back in the locker', stamp: '✨',
      kidSays: '{Act} to put the jar back in the locker.',
    },
  ],
});

// =============================================================================================================
// GRANITE-FISH: Fish Supper
// =============================================================================================================
/** Three of the six ripple spots, by the job's seed; always in the order the cat is likely to meet them (nearest the bank first). */
function ripplesFor(/** @type {number} */ seed) {
  const start = (seed >>> 0) % RIPPLE_SPOTS.length;
  return [0, 1, 2].map((k) => RIPPLE_SPOTS[(start + k * 2) % RIPPLE_SPOTS.length]);
}
function fishSteps(/** @type {readonly XZ[]} */ ripples) {
  return [
    { // 1. rings spread on the falls pool
      kind: 'listen', where: { x: FISH_LISTEN.x, z: FISH_LISTEN.z, r: FISH_LISTEN_R },
      handoff: { sight: 'Pale rings spread on the pool under the falls, one after another, where something silver turns under the surface', at: at2(ripples[0]), sound: 'splash' },
      beacon: { sight: 'twinkles on the widening rings in the pool', at: at2(ripples[0]) },
      notice: { x: FISH_LISTEN.x, y: 0.2, z: FISH_LISTEN.z }, state: 'she is on the bank of the falls pool', stamp: '💧',
      kidSays: 'Walk to the pool. Something is rising in the water.',
    },
    { // 2. find all three ripples by walking up to them
      kind: 'search', where: { x: ripples[1].x, z: ripples[1].z, r: RIPPLE_RANGE }, items: ripples.map(at2),
      handoff: { sight: 'Three rings spread on the pool, one by one, each where a trout rose', at: at2(ripples[1]), sound: 'splash' },
      beacon: { sight: 'twinkles on each of the three widening rings in the pool', at: at2(ripples[1]) },
      notice: { x: ripples[1].x, y: 0.2, z: ripples[1].z }, state: 'she has found all three ripples', stamp: '🎣',
      kidSays: 'Walk up to each ring in the water.',
    },
    { // 3. Bramwell's basket, with a trout in it, on the bank
      kind: 'carry', item: 'granite-basket', itemKind: 'fish', itemAt: at2(BASKET_SPOT), grab: true, where: { x: BASKET_SPOT.x, z: BASKET_SPOT.z, r: 1.4 },
      handoff: { sight: 'A round basket with a silver trout in it sits on the bank, with a column of light on it', at: at2(BASKET_SPOT), shaft: at2(BASKET_SPOT) },
      beacon: { sight: 'a twinkle on the basket on the bank', at: at2(BASKET_SPOT) },
      notice: { x: BASKET_SPOT.x, y: 0.3, z: BASKET_SPOT.z }, state: 'the basket is in her mouth', stamp: '🧺',
      kidSays: '{Act} to pick up the basket.',
    },
    { // 4. the basket goes to the campsite, where supper is
      kind: 'carry', item: 'granite-basket', itemKind: 'fish', itemAt: at2(BASKET_SPOT), autoDrop: true, where: { x: SUPPER_SPOT.x, z: SUPPER_SPOT.z, r: SUPPER_R },
      handoff: { sight: 'A big bear\'s call comes down the river bend from the campsite far across the meadow, and a column of light stands at the supper place', at: at2(SUPPER_CALL), sound: 'call' },
      beacon: { sight: 'a column of light and a glow at the supper place in the middle of the campsite', at: at2(SUPPER_SPOT), shaft: at2(SUPPER_SPOT) },
      notice: { x: SUPPER_SPOT.x, y: 0.5, z: SUPPER_SPOT.z }, state: 'the basket is at the campsite', stamp: '🍽️',
      kidSays: '{Act} to put the basket down at the campsite.',
    },
  ];
}
const FISH = Object.freeze({
  id: 'granite-fish', place: 'granite', noticeStill: 0.6, icon: 'trout', premise: 'granite.job.fish.premise', finish: 'granite.job.fish.finish', ending: 'granite-fish',
  glimpse: [
    { x: FISH_LISTEN.x + 6, y: 2.8, z: FISH_LISTEN.z + 6, lookX: RIPPLE_SPOTS[2].x, lookY: 0.2, lookZ: RIPPLE_SPOTS[2].z },
    { x: SUPPER_SPOT.x + 6, y: 2.6, z: SUPPER_SPOT.z + 7, lookX: SUPPER_SPOT.x, lookY: 0.6, lookZ: SUPPER_SPOT.z },
  ],
  steps: fishSteps(ripplesFor(0)),
  // the trout rise in three of six places, by the job seed (one set a walk, the same on every device in a room)
  resolve(/** @type {number} */ seed) { return { ...FISH, resolve: undefined, steps: fishSteps(ripplesFor(seed)) }; },
});

// =============================================================================================================
// GRANITE-HAY: Hay Day
// =============================================================================================================
const HAY = Object.freeze({
  id: 'granite-hay', place: 'granite', noticeStill: 0.6, icon: 'hay', premise: 'granite.job.hay.premise', finish: 'granite.job.hay.finish', ending: 'granite-hay',
  cast: [{ type: 'granite-bear', who: 'bear', at: at2(BEAR_NAP), yaw: yawFacing(BEAR_NAP, HAY_LISTEN) }], // he sleeps against his rock until the ending
  glimpse: [
    { x: HAY_LISTEN.x + 5, y: 2.4, z: HAY_LISTEN.z + 6, lookX: HAY_BOX.x, lookY: 0.5, lookZ: HAY_BOX.z },
    { x: BEAR_NAP.x + 6, y: 2.8, z: BEAR_NAP.z + 8, lookX: BEAR_NAP.x, lookY: 0.7, lookZ: BEAR_NAP.z },
  ],
  steps: [
    { // 1. Tuft squeaks beside the pikas' hay box: the hay is all out on the nap rock
      kind: 'listen', where: { x: HAY_LISTEN.x, z: HAY_LISTEN.z, r: HAY_LISTEN_R },
      handoff: { sight: 'A little pika with straw whiskers stands by the hay box, squeaking, and points its nose across the campsite at the nap rock, where the big bear is asleep', at: at2(HAY_BOX), sound: 'call', actor: { who: 'tuft', act: 'call' } },
      beacon: { sight: 'twinkles on the little pika by the hay box, with pale rings spreading from it', at: at2(HAY_BOX), sound: 'call', actor: { who: 'tuft', act: 'call' } },
      notice: { x: HAY_LISTEN.x, y: 0.5, z: HAY_LISTEN.z }, state: 'she is at the pikas\' hay box', stamp: '🌾',
      kidSays: 'Walk to the hay box. Tuft is squeaking.',
      actors: [{ who: 'tuft', type: 'granite-tuft', at: { x: HAY_BOX.x + 0.9, z: HAY_BOX.z + 0.6 }, yaw: 0 }],
    },
    { // 2. creep past the sleeping bear to his hay: a woken bear only puts a paw over his eyes
      kind: 'sneak', where: { x: BUNDLE_AT.x, z: BUNDLE_AT.z, r: BUNDLE_R }, retry: at2(SNEAK_RETRY),
      watcher: { at: at2(BEAR_NAP), yaws: BEAR_YAWS.slice(), hold: [3, 5], depth: 6, half: 0.6, hides: NAP_HIDES.map((h) => ({ ...h })), actor: { type: 'granite-ward', who: 'ward', of: 'bear' } },
      handoff: { sight: 'The big bear sleeps against his rock with a paw over his eyes, and now and then turns his head a little; a pale cone on the ground shows where he looks', at: at2(BEAR_NAP), sound: 'call', actor: { who: 'ward', act: 'call' } },
      beacon: { sight: 'twinkles on the hay lying on the far side of the rock, away from where the bear looks', at: at2(BUNDLE_AT) },
      notice: { x: BEAR_NAP.x, y: 0.8, z: BEAR_NAP.z }, state: 'she is beside the hay and the bear never woke', stamp: '🤫',
      kidSays: 'Creep to the hay while the bear looks away.',
    },
    { // 3. a bundle of hay, tied with a red string: pick it up
      kind: 'carry', item: 'granite-hay', itemKind: 'seedbag', itemAt: at2(BUNDLE_AT), grab: true, where: { x: BUNDLE_AT.x, z: BUNDLE_AT.z, r: BUNDLE_R },
      handoff: { sight: 'A bundle of hay tied with a red string lies at her paws by the nap rock', at: at2(BUNDLE_AT) },
      beacon: { sight: 'a twinkle on the bundle of hay', at: at2(BUNDLE_AT) },
      notice: { x: BUNDLE_AT.x, y: 0.3, z: BUNDLE_AT.z }, state: 'the hay is in her mouth', stamp: '🌾',
      kidSays: '{Act} to pick up the hay.',
    },
    { // 4. the hay goes in the pikas' own box
      kind: 'carry', item: 'granite-hay', itemKind: 'seedbag', itemAt: at2(BUNDLE_AT), autoDrop: true, where: { x: HAY_BOX.x, z: HAY_BOX.z, r: HAY_DROP_R },
      handoff: { sight: 'The pikas\' hay box stands by the campsite\'s east side, with Tuft beside it and a column of light', at: at2(HAY_BOX), shaft: at2(HAY_BOX) },
      beacon: { sight: 'a column of light and a glow at the hay box', at: at2(HAY_BOX), shaft: at2(HAY_BOX) },
      notice: { x: HAY_BOX.x, y: 0.5, z: HAY_BOX.z }, state: 'the hay is in the pikas\' box', stamp: '📦',
      kidSays: '{Act} to put the hay in the pikas\' box.',
    },
  ],
});

export const RECIPES = Object.freeze([SNACK, FISH, HAY]);
