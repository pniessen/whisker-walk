// =============================================================================
// PLACE JOBS, THE PINES: THE EGG IN THE LAKE (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   pines-egg  A duck egg rolled into the lake   listen, listen (a mother duck leads the way along the truce path), wade (the shallows), carry (pick the egg up), carry (over the bridge, to the nest)
//   pines-owl  A sleepy owl dropped a feather    listen (a hoot from the east pines), sneak (under the owl's tree, trunks as cover, a chin lift before each turn), carry (to the standing stones)
//   pines-frog A frog has hopped from the bog    listen (a croak at the bog's rim), hunt (creep and pounce), reach (it leaps to the Frog Stones; hop up beside it)
// Where things are: pinesdata.js. What they look like: pinesacts.js. Every step is found from where the last one ended by a CHARACTER: the mother duck quacks ahead of the spawn, runs up the path and
// waits, looking back; two more ducks fuss about the egg bobbing in the shallows; once the egg is in the cat's mouth the mother swims over to the island and sits by the nest, calling. No light pillar:
// the island and the bridge are in sight from the shore. The premise and the finish say no clan word, so they read the same in every word set. No new static geometry; the camp is never near.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerPinesActs, EGG_ID, FEATHER_ID } from './pinesacts.js';
import { MUM_AT, STOP_A, SHORE, MUM_SHORE, DUCK2_AT, DUCK3_AT, EGG, EGG_R, NEST, NEST_R, NEST_MUM, BRIDGE_FOOT,
  OWL_TROUBLE, OWL_AT, OWL_LISTEN, OWL_RETRY, OWL_HIDES, OWL_YAWS, BRANCH_H, FEATHER, FEATHER_R, STONES_SPOT, STONES_R,
  FROG_SPOTS, FROG_LISTEN, FROG_HUNT, FROG_RETRY, STONE_PERCH, STONE_TOP, STONE_RETRY } from './pinesdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */

registerJobText({
  'pines.job.egg.premise': () => phrase('pines.job.egg.premise'),
  'pines.job.egg.finish': () => phrase('pines.job.egg.finish'),
  'pines.job.owl.premise': () => phrase('pines.job.owl.premise'),
  'pines.job.owl.finish': () => phrase('pines.job.owl.finish'),
  'pines.job.frog.premise': () => phrase('pines.job.frog.premise'),
  'pines.job.frog.finish': () => phrase('pines.job.frog.finish'),
});
registerPinesActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the critter models face -z
const duck = (/** @type {string} */ who, /** @type {JobPoint} */ at, /** @type {JobPoint} */ to, /** @type {number} */ scale, extra = {}) => ({ type: 'pines-duck', who, at: at2(at), yaw: yawFacing(at, to), scale, duck: who === 'mum' ? 'hen' : 'drake', ...extra });
const FX = ['callring', 'pines-hush', 'clearzone'];
const FOLLOW_FX = [...FX, 'duck-follow']; // the two steps where she follows the mother: "Follow the duck!" is on screen

const EGG_JOB = Object.freeze({
  id: 'pines-egg', place: 'pines', noticeR: 3, noticeStill: 0.6, icon: 'egg', premise: 'pines.job.egg.premise', finish: 'pines.job.egg.finish', ending: 'pines-nest',
  // the mother duck on the path ahead, the bank where the egg bobs between two fussing ducks, and the island's nest across the bay, where it ends
  cast: [
    duck('mum', MUM_AT, STOP_A, 2.7),
    duck('duck2', DUCK2_AT, EGG, 2.1, { fuss: at2(DUCK2_AT) }),
    duck('duck3', DUCK3_AT, EGG, 2.1, { fuss: at2(DUCK3_AT) }),
    { type: 'pines-nest-twigs', who: 'nest', at: at2(NEST) },
    { type: 'pines-egg', who: 'egg', at: at2(EGG) },
  ],
  glimpse: [
    { x: -23.5, y: 3.4, z: 48, lookX: MUM_AT.x, lookY: 0.7, lookZ: MUM_AT.z },
    { x: -1, y: 2.8, z: 11, lookX: EGG.x, lookY: 0.3, lookZ: EGG.z },
    { x: 7.5, y: 3.6, z: 8, lookX: NEST.x - 1, lookY: 0.6, lookZ: NEST.z - 1 },
  ],
  steps: [
    { // 1. a mother duck on the path ahead quacks at her, then waddles up the path to its first bend and waits there, looking back
      kind: 'listen', where: { x: STOP_A.x, z: STOP_A.z, r: 3.2 },
      handoff: { sight: 'A big duck on the path just ahead stands up and quacks at her, rings spreading from her', at: at2(MUM_AT), sound: 'quack', actor: { who: 'mum', act: 'call' } },
      beacon: { sight: 'the duck waddles away up the path and waits at the bend, looking back at her, rings spreading from her as she quacks', at: at2(STOP_A), sound: 'quack', actor: { who: 'mum', act: 'flee', to: at2(STOP_A) } },
      notice: { x: MUM_AT.x, y: 0.5, z: MUM_AT.z }, state: 'she is beside the duck at the bend of the path', stamp: '👂',
      kidSays: 'A big duck is quacking at me and waddling up the path, and she keeps looking back. I follow her!',
      fx: FOLLOW_FX,
    },
    { // 2. she waddles on to the bank of the bay, and waits there, quacking, by the egg
      kind: 'listen', where: { x: SHORE.x, z: SHORE.z, r: 3 },
      handoff: { sight: 'The duck quacks again and waddles on across the grass to the water, past a pale egg floating in the shallows', at: at2(STOP_A), sound: 'quack', actor: { who: 'mum', act: 'flee', to: at2(MUM_SHORE) } },
      beacon: { sight: 'a twinkle on a pale egg bobbing in the shallows of the bay, two ducks paddling round it and the big duck quacking on the bank', at: at2(EGG), sound: 'bubble', actor: { who: 'mum', act: 'call' } },
      notice: { x: STOP_A.x, y: 0.5, z: STOP_A.z }, state: 'she is on the bank, by the duck and the egg', stamp: '👂',
      kidSays: 'The duck runs down to the water, and there is an egg floating there with two ducks fussing round it!',
      fx: FOLLOW_FX,
    },
    { // 3. the egg bobs in the shallow band, a paw-deep wade from the bank
      kind: 'wade', where: { x: EGG.x, z: EGG.z, r: EGG_R },
      handoff: { sight: 'The big duck stands at the water and quacks at the egg, turning her head toward it', at: at2(MUM_SHORE), sound: 'quack', actor: { who: 'mum', act: 'show', to: at2(EGG) } },
      beacon: { sight: 'a twinkle on the egg bobbing in the shallows, ripples round it and two ducks paddling', at: at2(EGG), sound: 'bubble' },
      notice: { x: MUM_SHORE.x, y: 0.5, z: MUM_SHORE.z }, state: 'she is splashing in the shallows beside the egg', stamp: '💧',
      kidSays: 'The egg is out in the shallow water. I paddle in, just a little, to get it!',
      fx: FX,
    },
    { // 4. the egg in her mouth, gently
      kind: 'carry', item: EGG_ID, itemKind: 'egg', itemAt: at2(EGG), grab: true, where: { x: EGG.x, z: EGG.z, r: 1.4 },
      handoff: { sight: 'The big duck quacks and hops beside the egg bobbing at her paws', at: at2(EGG), sound: 'chime', actor: { who: 'mum', act: 'call' } },
      beacon: { sight: 'a twinkle on the egg in the water by her paws', at: at2(EGG), sound: 'bubble' },
      notice: { x: EGG.x, y: 0.3, z: EGG.z }, state: 'the egg is in her mouth', stamp: '🥚',
      kidSays: 'The egg is right there, bobbing by my paws. I pick it up gently in my mouth!',
      fx: FX,
    },
    { // 5. across the bridge to the island: the mother swims over, sits at the nest and calls; the egg goes down in front of her
      kind: 'carry', item: EGG_ID, itemKind: 'egg', itemAt: at2(EGG), autoDrop: true, where: { x: NEST.x, z: NEST.z, r: NEST_R },
      handoff: { sight: 'The big duck swims away across the bay to the island, past the long plank bridge, and sits down by a bare patch of grass, quacking', at: at2(MUM_SHORE), sound: 'quack', actor: { who: 'mum', act: 'flee', to: at2(NEST_MUM) } },
      beacon: { sight: 'a twinkle on the grass by the big duck sitting on the island, rings spreading from her as she quacks, the plank bridge running to it from the bank', at: at2(NEST), sound: 'quack', actor: { who: 'mum', act: 'call' } },
      notice: { x: BRIDGE_FOOT.x, y: 0.5, z: BRIDGE_FOOT.z }, state: 'the egg lies on the grass at the duck\'s feet', stamp: '🪺',
      kidSays: 'The mother duck swam over to the island and is waiting there. I carry the egg over the bridge to her!',
      fx: FX,
    },
  ],
});

// ---- pines-owl: a solitary dim-wood sneak --------------------------------------------------------------------------------------------------------------
const OWL_WAY = Object.freeze([at2(OWL_TROUBLE), { x: -3, z: 7 }, at2(OWL_LISTEN), at2(FEATHER)]); // the open way in between the pines: motes stream along it
const OWL_PERCH = Object.freeze({ x: OWL_AT.x, y: BRANCH_H + 0.4, z: OWL_AT.z });
const owlWatcher = () => ({ at: at2(OWL_AT), yaws: OWL_YAWS.slice(), hold: [3.5, 5.5], tell: 1.1, turn: 1.2, depth: 7, half: 0.7, hides: OWL_HIDES.map((h) => ({ ...h })), actor: { type: 'pines-owl-ref', who: 'owl' } });
const OWL_FX = ['pines-hush', 'clearzone'];
const OWL_JOB = Object.freeze({
  id: 'pines-owl', place: 'pines', noticeStill: 0.6, icon: 'chick', premise: 'pines.job.owl.premise', finish: 'pines.job.owl.finish', ending: 'pines-owl-thanks',
  cast: [
    { type: 'pines-owl', who: 'owl', at: at2(OWL_AT), yaw: Math.atan2(OWL_TROUBLE.x - OWL_AT.x, OWL_TROUBLE.z - OWL_AT.z) + Math.PI },
    { type: 'pines-feather', who: 'feather', at: at2(FEATHER) },
  ],
  glimpse: [
    { x: 5, y: 2.6, z: -5, lookX: OWL_AT.x, lookY: BRANCH_H, lookZ: OWL_AT.z },
    { x: 10.6, y: 3, z: -4, lookX: STONES_SPOT.x, lookY: 0.5, lookZ: STONES_SPOT.z },
  ],
  steps: [
    { // 1. a soft hoot from the east pines; a pale round shape on a branch turns its head
      kind: 'listen', where: { x: OWL_LISTEN.x, z: OWL_LISTEN.z, r: 3 },
      handoff: { sight: 'A soft hoot comes from the east pines, where a pale round bird on a low branch turns its head toward her', at: at2(OWL_TROUBLE), sound: 'call', actor: { who: 'owl', act: 'call' } },
      beacon: { sight: 'a column of light on a pale round owl on a branch under a big pine, rings spreading below each hoot', at: OWL_PERCH, path: OWL_WAY, spot: [{ x: OWL_AT.x, z: OWL_AT.z, h: 7 }], sound: 'call', actor: { who: 'owl', act: 'look' } },
      notice: { x: OWL_AT.x, y: BRANCH_H, z: OWL_AT.z }, state: 'she is under the pines, in sight of the owl', stamp: '🦉',
      kidSays: 'Something is saying hoo-hoo in the pines, and a pale round bird on a branch is looking at me. I go closer!',
      fx: [...OWL_FX, 'callring', 'spot', 'wisp'],
    },
    { // 2. the owl's slow head swings, with a chin lift first; the trunks are cover
      kind: 'sneak', where: { x: FEATHER.x, z: FEATHER.z, r: FEATHER_R }, retry: at2(OWL_RETRY), watcher: owlWatcher(),
      handoff: { sight: 'The owl blinks slowly, lifts its chin and turns its head the other way; a pale cone on the needles shows where it looks', at: at2(OWL_AT), sound: 'call', actor: { who: 'owl', act: 'call' } },
      beacon: { sight: 'a twinkle on a pale feather lying on the dark needles under the owl\'s branch', at: at2(FEATHER), path: OWL_WAY, spot: [{ ...at2(FEATHER), h: 3.5 }] },
      notice: { x: OWL_AT.x, y: BRANCH_H, z: OWL_AT.z }, state: 'she is beside the feather and the owl never saw her', stamp: '🤫',
      kidSays: 'The owl turns its head one way and then the other. When it looks away I creep from tree to tree to the feather.',
      fx: [...OWL_FX, 'spot', 'wisp'],
    },
    { // 3. the feather in her mouth, to the standing stones
      kind: 'carry', item: FEATHER_ID, itemKind: 'pin', itemAt: at2(FEATHER), autoDrop: true, where: { x: STONES_SPOT.x, z: STONES_SPOT.z, r: STONES_R },
      handoff: { sight: 'The owl hoots gently down at the feather by her paws, then turns its head toward the two standing stones', at: at2(OWL_AT), sound: 'call', actor: { who: 'owl', act: 'show', to: at2(STONES_SPOT) } },
      beacon: { sight: 'a bright pool of light and twinkles between the two tall standing stones by the water', at: at2(STONES_SPOT), spot: [{ ...at2(STONES_SPOT), h: 6 }], sound: 'chime' },
      notice: { x: FEATHER.x, y: 0.3, z: FEATHER.z }, state: 'the feather lies between the standing stones', stamp: '🪶',
      kidSays: 'I pick up the feather and carry it to the two big stones where the light is.',
      fx: [...OWL_FX, 'lightpool', 'spot'],
    },
  ],
});

// ---- pines-frog: a chase through the bogs ending on a hop -----------------------------------------------------------------------------------------------
const STONE_HIGH = Object.freeze({ x: STONE_PERCH.x, y: STONE_TOP, z: STONE_PERCH.z });
const FROG_FX = ['pines-hush', 'pines-frog-quiet', 'callring', 'clearzone'];
const FROG_JOB = Object.freeze({
  id: 'pines-frog', place: 'pines', noticeStill: 0.6, icon: 'frog', premise: 'pines.job.frog.premise', finish: 'pines.job.frog.finish', ending: 'pines-choir',
  cast: [{ type: 'pines-frog', who: 'frog', at: at2(FROG_SPOTS[0]), yaw: -Math.PI / 2 }],
  glimpse: [
    { x: -29, y: 2.6, z: 20, lookX: FROG_SPOTS[0].x, lookY: 0.3, lookZ: FROG_SPOTS[0].z },
    { x: -32, y: 4, z: -9, lookX: STONE_PERCH.x, lookY: 0.8, lookZ: STONE_PERCH.z },
  ],
  steps: [
    { // 1. a croak and a plop from the first bog's east rim
      kind: 'listen', where: { x: FROG_LISTEN.x, z: FROG_LISTEN.z, r: 3.2 },
      handoff: { sight: 'A big green frog on a dry tussock by the bog croaks, rings spreading from it, and hops up and down', at: at2(FROG_SPOTS[0]), sound: 'bubble', actor: { who: 'frog', act: 'call' } },
      beacon: { sight: 'twinkles on the green frog squatting by the bog, rings spreading from it', at: at2(FROG_SPOTS[0]), sound: 'bubble', actor: { who: 'frog', act: 'look' } },
      notice: { x: FROG_SPOTS[0].x, y: 0.3, z: FROG_SPOTS[0].z }, state: 'she is by the bog, watching the frog', stamp: '👂',
      kidSays: 'A big frog is croaking by the muddy pool. I go over to see it!',
      fx: [...FROG_FX, 'spot'],
    },
    { // 2. it hops between dry spots: creeping gets close, rushing sends it off, a pounce pins it gently
      kind: 'hunt', where: { x: FROG_HUNT.x, z: FROG_HUNT.z, r: 5 }, retry: at2(FROG_RETRY),
      mover: { type: 'flee', spots: FROG_SPOTS.map(at2), spook: 3, speed: 3, actor: { type: 'pines-frog', who: 'frog' } },
      handoff: { sight: 'The frog squats, watches her and gives a little hop, ready to leap away', at: at2(FROG_SPOTS[0]), sound: 'bubble', actor: { who: 'frog', act: 'peek' } },
      beacon: { sight: 'rings spreading from the frog on its dry tussock by the bog', at: at2(FROG_HUNT), sound: 'bubble' },
      notice: { x: FROG_SPOTS[0].x, y: 0.3, z: FROG_SPOTS[0].z }, state: 'the frog is under her paws, wriggling', stamp: '🐸',
      kidSays: 'The frog hops away if I run at it. I creep up slowly and then I pounce!',
      fx: [...FROG_FX, 'spot'],
    },
    { // 3. it wriggles free and leaps for the Frog Stones; she hops up beside it
      kind: 'reach', where: { x: STONE_PERCH.x, y: STONE_TOP, z: STONE_PERCH.z, r: 1.2 }, retry: at2(STONE_RETRY),
      handoff: { sight: 'The frog wriggles free with a croak and leaps away along the bog toward the mossy stones, looking back', at: STONE_HIGH, sound: 'bubble', actor: { who: 'frog', act: 'call' } },
      beacon: { sight: 'a twinkle on the low mossy stone, other frogs answering from the reeds beyond it', at: STONE_HIGH, sound: 'squeak' },
      notice: { x: STONE_PERCH.x, y: 1, z: STONE_PERCH.z }, state: 'she is up on the low stone beside the frog', stamp: '🪨',
      kidSays: 'The frog is hopping off to the big stones and waiting for me. I follow it and jump up next to it!',
      fx: [...FROG_FX, 'pines-frog-leap', 'spot'],
    },
  ],
});

export const RECIPES = Object.freeze([EGG_JOB, OWL_JOB, FROG_JOB]);
