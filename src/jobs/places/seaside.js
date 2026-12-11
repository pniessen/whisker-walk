// =============================================================================
// PLACE JOBS, THE SEASIDE: THE STOLEN FLAG (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   (batch B added seaside-lunch and seaside-ball below)
//   seaside-flag  A gull stole the flag off a sand castle   listen (the boy runs up the beach and points at the pier), sneak (past the gull on its post), hunt (it hops down and runs; pounce, it lets go), carry (back to the castle)
// Where things are: seasidedata.js. What the gull, the crates and the finish look like and do: seasideacts.js. Every step is found from where the last one ended by SIGHT, and each is shown by a CHARACTER:
// the boy (who stands in for the beach's kneeling boy, who sits this walk out) runs a few steps up the sand and points at the pier while a gull cries out there; the gull sits on the first post, turning
// its head, with the red flag in its beak (the pale cone on the deck shows where it looks, and a stack of fish crates stands on the deck to hide behind); when she is close it hops down and bolts
// along the deck; when she pounces it lets go and flies off, unhurt; the boy waves from his mound. No light pillar anywhere. The pier's own first-post gull and the gull-heist moment sit out on a job
// walk (world: seasidelife.js, seaside.js), so there is never a second thief.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerSeasideActs } from './seasideacts.js';
import {
  KID_START, KID_RUN, KID_WAVE, KID_KNEEL, CASTLE, DELIVER, POST, DECK_Y, PIER_FOOT, SNEAK_RETRY, SNEAK_TO, STACK_HIDE, WATCH_YAWS, HUNT, HUNT_RETRY,
  FISHER, FISHER_LISTEN, LUNCH_BAG, LUNCH_WADE, LUNCH_DELIVER, LUNCH_ID, GLIDERS,
  TOSS_ADULT, TOSS_CHILD, BALL_LISTEN, BALL_SNAGS, BALL_RETRY, BALL_START, BALL_REST, BALL_REACH, BALL_REACH_RETRY, BALL_SPEED,
} from './seasidedata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */

registerJobText({
  'seaside.job.flag.premise': () => phrase('seaside.job.flag.premise'),
  'seaside.job.flag.finish': () => phrase('seaside.job.flag.finish'),
  'seaside.job.lunch.premise': () => phrase('seaside.job.lunch.premise'),
  'seaside.job.lunch.finish': () => phrase('seaside.job.lunch.finish'),
  'seaside.job.ball.premise': () => phrase('seaside.job.ball.premise'),
  'seaside.job.ball.finish': () => phrase('seaside.job.ball.finish'),
});
registerSeasideActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the person and critter models face -z
const GULL_AT = { x: POST.x, y: POST.y, z: POST.z };
const BAG_LIGHT = Object.freeze([Object.freeze({ x: LUNCH_BAG.x, y: 0, z: LUNCH_BAG.z, h: 6 })]); // a column of light on the water where the lunch bobs
const FLAG_AT = { x: POST.x, y: POST.y + 0.9, z: POST.z }; // the red flag in its beak, for a sparkle
// the boy the beach's kneeling boy is (same swimsuit and sunhat): the job's own stands in for him
const boy = () => ({
  type: 'person', who: 'kid', kind: 'child', scale: 1.5, at: at2(KID_START), yaw: yawFacing(KID_START, PIER_FOOT),
  dress: { sex: 'm', skin: 0xefcfb4, top: { kind: 'tshirt', color: 0x4a9ad0 }, bottom: { kind: 'shorts', color: 0xe2433a }, shoes: 0xefcfb4, hat: { kind: 'sunhat', color: 0xe8b83a }, glasses: false },
});
const gull = () => ({ type: 'seaside-gull', who: 'gull', flag: true, at: GULL_AT, yaw: yawFacing(POST, PIER_FOOT) });

const FLAG = Object.freeze({
  id: 'seaside-flag', place: 'seaside', noticeStill: 0.6, icon: 'flag', premise: 'seaside.job.flag.premise', finish: 'seaside.job.flag.finish', ending: 'seaside-plant',
  cast: [boy(), gull()], // the boy and the thief are there from the glimpse to the ending
  // the gull on its post with the flag, then the boy and his mound, where it ends
  glimpse: [
    { x: 17, y: 3.2, z: -3, lookX: POST.x, lookY: 1.6, lookZ: POST.z },
    { x: 15, y: 2.6, z: 24, lookX: 8.5, lookY: 0.7, lookZ: 13.5 },
  ],
  steps: [
    { // 1. the boy runs a few steps up the sand and points at the pier, calling; a gull cries out there, a red flag glinting on its post
      kind: 'listen', where: { x: PIER_FOOT.x, z: PIER_FOOT.z, r: PIER_FOOT.r },
      handoff: { sight: 'A boy on the beach points up toward the pier and calls, pale rings spreading from him', at: at2(KID_START), sound: 'call', actor: { who: 'kid', act: 'show', to: at2(PIER_FOOT) } },
      beacon: { sight: 'the boy runs a few steps up the sand toward the pier, and far off on the pier a gull cries, a red flag glinting in its beak', at: FLAG_AT, sound: 'gull', actor: { who: 'kid', act: 'walkTo', to: at2(KID_RUN) } },
      notice: { x: KID_START.x, y: 1, z: KID_START.z }, state: 'she is at the foot of the pier, and the gull is on its post up ahead', stamp: '🏖️',
      kidSays: 'A boy is pointing at the pier, and a gull is crying out there with a red flag in its beak! I go to the pier.',
      fx: ['callring', 'seaside-crates'],
    },
    { // 2. the gull sits on its post and turns its head, slowly: down the deck at her, then out to sea. Fish crates on the deck to hide behind.
      kind: 'sneak', where: { x: SNEAK_TO.x, z: SNEAK_TO.z, r: SNEAK_TO.r }, retry: at2(SNEAK_RETRY),
      watcher: { at: at2(POST), yaws: WATCH_YAWS.slice(), hold: [3, 5], depth: 7, half: 0.7, hides: [{ x: STACK_HIDE.x, z: STACK_HIDE.z, r: STACK_HIDE.r }], actor: { type: 'seaside-ward', who: 'eyes', of: 'gull' } },
      handoff: { sight: 'The gull on the post has the flag in its beak and slowly turns its head; a pale cone on the deck shows where it looks', at: GULL_AT, sound: 'gull', actor: { who: 'eyes', act: 'call' } },
      beacon: { sight: 'a glint on the red flag in the gull\'s beak, and a stack of fish crates on the deck to creep behind', at: FLAG_AT },
      notice: { x: POST.x, y: POST.y + 0.4, z: POST.z }, state: 'she is right under the gull and it never saw her', stamp: '🤫',
      kidSays: 'The gull is watching the pier. I creep behind the crates when it looks away, then sneak up close!',
      fx: ['seaside-crates'],
    },
    { // 3. it hops down from the post and bolts along the deck with the flag; stalk and pounce, and it lets go (never hurt)
      kind: 'hunt', where: { x: HUNT[0].x, z: HUNT[0].z, r: 5 }, retry: at2(HUNT_RETRY),
      mover: { type: 'flee', spots: HUNT.map(at2), spook: 3, actor: { who: 'gull' } },
      handoff: { sight: 'The gull flaps down from the post onto the deck with the flag in its beak and squawks at her', at: { x: HUNT[0].x, y: DECK_Y, z: HUNT[0].z }, sound: 'gull', actor: { who: 'gull', act: 'call' } },
      beacon: { sight: 'a sparkle on the gull with the flag, which bolts along the deck whenever she comes near; far off on the beach the boy runs up toward the pier', at: { x: HUNT[0].x, y: DECK_Y + 0.7, z: HUNT[0].z } },
      notice: { x: HUNT[0].x, y: DECK_Y + 0.3, z: HUNT[0].z }, state: 'she has caught the gull; it lets go of the flag and flies off', stamp: '🐾',
      kidSays: 'The gull ran along the pier with the flag! I sneak up and pounce, and it lets go and flies away.',
      fx: ['seaside-crates', 'seaside-chase', 'seaside-boy'],
    },
    { // 4. the flag in her mouth, back along the pier and up the beach to the mound; the boy jumps and waves
      kind: 'carry', item: 'seaside-flag', itemKind: 'flag', itemAt: at2(HUNT[0]), autoDrop: true, where: { x: DELIVER.x, z: DELIVER.z, r: DELIVER.r },
      handoff: { sight: 'The gull drops the flag on the deck and flaps away over the sea; the boy at the pier\'s landward end jumps up and down and waves', at: at2(KID_WAVE), sound: 'call', actor: { who: 'kid', act: 'call' } },
      beacon: { sight: 'a sparkle on the flag lying on the deck, and the boy waving to her, pale rings spreading from him; once she has the flag he trots back up the beach to his sand mound, waiting when she falls back', at: { x: HUNT[0].x, y: DECK_Y + 0.3, z: HUNT[0].z }, sound: 'call', soundAt: at2(KID_WAVE), actor: { who: 'kid', act: 'call' } }, // (his call sounds from where he stands, the pier's landward end, not from the flag)
      notice: { x: CASTLE.x, y: 0.6, z: CASTLE.z }, state: 'the flag is back at the sand castle', stamp: '🚩',
      kidSays: 'The flag is on the pier, and the boy is waving! I pick it up and follow him back to his sand castle.',
      fx: ['seaside-crates', 'seaside-drop', 'callring'],
    },
  ],
});

// ---- seaside-lunch: the fisherman's lunch fell in the sea ---------------------------------------------------------------------------------------------
//   listen (the fisherman at the pier's far end points at the water; gulls wheel over one patch), wade (out into the shallows to the floating bag), carry (grab the bag), carry (back along the pier to him)
// The bag floats in the walkable shallows (the first 1.5 m of the sea), so it needs no Sea Legs. The gulls only circle: they never dive. The world's pier villager sits out on a job walk (seasidelife.js), so he is the only man there.
const fisher = () => ({
  type: 'person', who: 'fisher', kind: 'adult', scale: 1.15, at: { x: FISHER.x, y: DECK_Y, z: FISHER.z }, yaw: yawFacing(FISHER, LUNCH_BAG),
  dress: { sex: 'm', skin: 0xe0b898, top: { kind: 'jumper', color: 0x3e5a7a }, bottom: { kind: 'trousers', color: 0x4a4a52 }, shoes: 0x3a2e24, hat: { kind: 'cap', color: 0x2e2e36 }, glasses: false },
});
const gliders = () => GLIDERS.map((g, i) => ({ type: 'seaside-glider', who: `g${i}`, ...g }));
const BAG_SPARK = { x: LUNCH_BAG.x, y: 0.7, z: LUNCH_BAG.z };
const FISHER_AT = { x: FISHER.x, y: DECK_Y + 1.2, z: FISHER.z };

const LUNCH = Object.freeze({
  id: 'seaside-lunch', place: 'seaside', icon: 'oldsalty', premise: 'seaside.job.lunch.premise', finish: 'seaside.job.lunch.finish', ending: 'seaside-cheer',
  cast: [fisher(), ...gliders()],
  glimpse: [
    { x: 19, y: 3, z: -2, lookX: FISHER.x, lookY: 1.3, lookZ: FISHER.z },
    { x: 20, y: 2.4, z: 2.5, lookX: LUNCH_BAG.x, lookY: 1.2, lookZ: LUNCH_BAG.z },
  ],
  steps: [
    { // 1. the fisherman leans toward the rail and points at the water; gulls turn over one spot, a bag glinting under them
      kind: 'listen', where: { ...FISHER_LISTEN },
      handoff: { sight: 'The fisherman at the pier\'s far end points out at the water, and gulls turn in the air over one spot', at: FISHER_AT, sound: 'gull', actor: { who: 'fisher', act: 'show', to: at2(LUNCH_BAG) } },
      beacon: { sight: 'gulls wheeling over a small bag on the waves, a glint on it, and the fisherman still pointing', at: BAG_SPARK, spot: BAG_LIGHT, sound: 'gull', actor: { who: 'fisher', act: 'call' } },
      notice: { x: FISHER.x, y: DECK_Y + 1.2, z: FISHER.z }, state: 'she is on the pier by the fisherman, and he is pointing at the water', stamp: '🎣',
      kidSays: 'The fisherman is pointing at the sea, and the gulls are all circling one spot! I look where he points.',
      fx: ['seaside-bag', 'spot'],
    },
    { // 2. out into the shallows (paws wet) to the floating bag
      kind: 'wade', where: { ...LUNCH_WADE },
      handoff: { sight: 'A small bag bobs on the waves in the shallows, bright, and the gulls wheel over it', at: BAG_SPARK, sound: 'gull', actor: { who: 'fisher', act: 'call' } },
      beacon: { sight: 'a glint on the bobbing bag, the gulls circling, and the shallows leading out to it', at: BAG_SPARK, spot: BAG_LIGHT, actor: { who: 'fisher', act: 'call' } },
      notice: { x: LUNCH_BAG.x, y: 0.5, z: LUNCH_BAG.z }, state: 'she is wading in the shallows by the bag', stamp: '💦',
      kidSays: 'The bag is bobbing in the shallow water, with the gulls over it. I wade in after it, paws wet!',
      fx: ['seaside-bag', 'spot'],
    },
    { // 3. take the bag
      kind: 'carry', item: LUNCH_ID, itemKind: 'sandwich', itemAt: at2(LUNCH_BAG), grab: true, where: { x: LUNCH_BAG.x, z: LUNCH_BAG.z, r: 1.4 },
      handoff: { sight: 'The lunch bag bobs right in front of her, a bright glint on it', at: BAG_SPARK, sound: 'gull', actor: { who: 'fisher', act: 'call' } },
      beacon: { sight: 'a sparkle on the bag, bobbing on the waves under the circling gulls', at: BAG_SPARK, spot: BAG_LIGHT, actor: { who: 'fisher', act: 'call' } },
      notice: { x: LUNCH_BAG.x, y: 0.4, z: LUNCH_BAG.z }, state: 'the lunch bag is in her mouth', stamp: '🥪',
      kidSays: 'There is the lunch bag! I pick it up in my mouth.',
      fx: ['seaside-bag', 'spot'],
    },
    { // 4. back to the beach, up the boardwalk and along the pier to the fisherman, hands out
      kind: 'carry', item: LUNCH_ID, itemKind: 'sandwich', itemAt: at2(LUNCH_BAG), autoDrop: true, where: { ...LUNCH_DELIVER },
      handoff: { sight: 'The fisherman waves both arms at the rail, and the planks of the pier run straight out to him from the sand', at: FISHER_AT, sound: 'call', actor: { who: 'fisher', act: 'call' } },
      beacon: { sight: 'the fisherman at the rail with his hands out, waving her on, and a sparkle on him', at: FISHER_AT, sound: 'call', actor: { who: 'fisher', act: 'call' } },
      notice: { x: FISHER.x, y: DECK_Y + 1.2, z: FISHER.z }, state: 'the lunch is back with the fisherman', stamp: '👏',
      kidSays: 'I have the lunch! I carry it up the pier to the fisherman, who is waving.',
    },
  ],
});

// ---- seaside-ball: the wind took the kids' beach ball ---------------------------------------------------------------------------------------------------------
//   listen (the two kids who were tossing wave and point south as the ball bounces off), hunt (it skips from snag to snag: the finished castle, the rock, the towels; stalk it and pounce, and it sits still), reach (a gust takes it
//   to the towels, the kids run down the sand, and she follows it). The ball is the job's own, and so is the pair; the beach's tossing pair and its ball sit out (found in the scene by seasidefolk.js's names).
// No ball item: the job ends on a reach, not a carry.
const kidDress = (/** @type {string} */ sex, /** @type {number} */ skin, /** @type {number} */ top, /** @type {number} */ bottom) => ({ sex, skin, top: { kind: 'tshirt', color: top }, bottom: { kind: 'shorts', color: bottom }, shoes: skin, glasses: false });
// (two CHILDREN, as the premise says; 'adult' is only the first one's cast name)
const tossAdult = () => ({ type: 'seaside-kid', who: 'adult', kind: 'child', scale: 1.1, at: at2(TOSS_ADULT), yaw: yawFacing(TOSS_ADULT, TOSS_CHILD), dress: kidDress('m', 0xefcfb4, 0xf4efe4, 0x2f7fb8) });
const tossKid = () => ({ type: 'seaside-kid', who: 'kid', kind: 'child', scale: 1.1, at: at2(TOSS_CHILD), yaw: yawFacing(TOSS_CHILD, TOSS_ADULT), dress: kidDress('f', 0xc99a6e, 0xf06a4a, 0xf7c93b) });
const ballCast = () => ({ type: 'seaside-ball', who: 'ball', at: at2(BALL_START) });
const KIDS_AT = { x: (TOSS_ADULT.x + TOSS_CHILD.x) / 2, y: 1.2, z: (TOSS_ADULT.z + TOSS_CHILD.z) / 2 };
const ballSpot = (/** @type {JobPoint} */ p) => ({ x: p.x, y: 0.6, z: p.z });

const BALL = Object.freeze({
  id: 'seaside-ball', place: 'seaside', icon: 'flag', premise: 'seaside.job.ball.premise', finish: 'seaside.job.ball.finish', ending: 'seaside-toss',
  cast: [tossAdult(), tossKid(), ballCast()],
  glimpse: [
    { x: 17, y: 2.8, z: 1, lookX: KIDS_AT.x, lookY: 1.2, lookZ: KIDS_AT.z },
    { x: 1, y: 2.2, z: 14, lookX: BALL_REST.x, lookY: 0.5, lookZ: BALL_REST.z },
  ],
  steps: [
    { // 1. the kids wave and point south; the ball hops away on a gust
      kind: 'listen', where: { ...BALL_LISTEN },
      handoff: { sight: 'Two kids who were tossing a ball wave and point down the beach, and the ball bounces away from them', at: KIDS_AT, sound: 'call', actor: { who: 'adult', act: 'show', to: at2(BALL_SNAGS[0]) } },
      beacon: { sight: 'the kids\' arms pointing after a big striped ball that bounces off down the sand, with a little spray of sand', at: ballSpot(BALL_START), sound: 'rattle', actor: { who: 'ball', act: 'walkTo', to: at2(BALL_SNAGS[0]) } },
      notice: { x: KIDS_AT.x, y: 1.2, z: KIDS_AT.z }, state: 'she is by the two kids, and the ball is bouncing away', stamp: '👀',
      kidSays: 'The kids are pointing, and their big ball is bouncing away down the beach! I run after it.',
      fx: ['callring'],
    },
    { // 2. the ball skips to the next snag whenever she rushes; stalked, it wobbles and sits still, and a pounce stops it
      kind: 'hunt', where: { x: BALL_SNAGS[0].x, z: BALL_SNAGS[0].z, r: 5 }, retry: at2(BALL_RETRY),
      mover: { type: 'flee', spots: BALL_SNAGS.map(at2), spook: 3, speed: BALL_SPEED, actor: { who: 'ball' } },
      handoff: { sight: 'The ball sits against the sand castle, wobbling', at: ballSpot(BALL_SNAGS[0]), sound: 'rattle', actor: { who: 'ball', act: 'call' } },
      beacon: { sight: 'a sparkle on the ball, which skips away down the beach whenever she runs at it, and sits and wobbles when she creeps', at: ballSpot(BALL_SNAGS[0]), actor: { who: 'ball', act: 'call' } },
      notice: { x: BALL_SNAGS[0].x, y: 0.6, z: BALL_SNAGS[0].z }, state: 'she has pounced on the ball and it sits still', stamp: '🐾',
      kidSays: 'The ball skips away when I run at it! I creep up on it, low, and pounce, and it sits still.',
      fx: ['seaside-ballfx'],
    },
    { // 3. a gust takes it on to the towels; the kids run down the sand; she follows to the towels, where it stays
      kind: 'reach', where: { ...BALL_REACH }, retry: at2(BALL_REACH_RETRY),
      handoff: { sight: 'A gust skips the ball on down the beach to the towels, and the kids start running after it', at: ballSpot(BALL_REST), sound: 'rattle', actor: { who: 'adult', act: 'call' } },
      beacon: { sight: 'the ball resting against the towels and the kids running down the sand toward it, waving', at: ballSpot(BALL_REST), sound: 'call', soundAt: at2(BALL_REST), actor: { who: 'kid', act: 'call' } },
      notice: { x: BALL_REST.x, y: 0.6, z: BALL_REST.z }, state: 'she is at the towels, and the kids are running to the ball', stamp: '🏐',
      kidSays: 'A gust blew the ball to the towels, and the kids are running to it! I go there too.',
      fx: ['seaside-gust'],
    },
  ],
});

export const RECIPES = Object.freeze([FLAG, LUNCH, BALL]);
