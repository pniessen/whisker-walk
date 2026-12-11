// =============================================================================
// PLACE JOBS, THE WOODS: THE THREE JOBS (task 22). Lazy jobs chunk only. Plain recipe data, no words but the premise and the finish.
//   W1 woods-kitten   The lost kitten    listen, listen, search, carry    (needs the south strip; the cat carries the kitten by the scruff to its mother at the log bridge; ending: she grooms it)
//   W2 woods-border   Border trouble     listen, listen (sniff), sneak, search (mark the posts)   (ending: the warrior touches noses)
//   W3 woods-elders   Hungry elders      listen, hunt, carry, carry       (the spring-pool fish, steps 4 and 5 of the design, are cut; ending: the elders eat)
// Where things are: woodsdata.js. What they look like: woodsacts.js. The camp's elders are the camp's own cats (adopted); the mother, kitten, warrior and the stranger are cat actors
// in the clans' own coats; no new static geometry. Every step is found from where the last one ended by SIGHT (a cat walks off and looks back, a column of light, rings, a puff of
// scent); a sound is only an extra. The lines name no clan word ("the old cats", "a stranger"), so they read the same in every word set.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerWoodsActs } from './woodsacts.js';
import {
  COATS, wetAt, MOTHER_START, MOTHER_TRAIL, MOTHER_WAIT, TRAILHEAD, GAP_N, KITTEN_AT, HOLLOW, CAMP_ROUTE, LOG_VIA, MEET, MEET_R, MEET_SHAFT, MEET_ROUTE,
  WARRIOR_AT, SNIFF_AT, SNIFF_R, SCENT_END, MOOR_CAT, MOOR_HIDES, MOOR_YAWS, SNEAK_TO, SNEAK_RETRY, POST_PATH, POST_RIVER, POST_ITEMS, MOOR_EXIT, MARKS_WHERE, WARRIOR_BACK, WARRIOR_BORDER,
  BRAMBLES, MOUSE_SPOTS, MOUSE_START, HUNT_WHERE, HUNT_RETRY, FOOD_PILE, PILE_STAND, MEET_PACE,
} from './woodsdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */

registerJobText({
  'woods.job.kitten.premise': () => phrase('woods.job.kitten.premise'),
  'woods.job.kitten.finish': () => phrase('woods.job.kitten.finish'),
  'woods.job.border.premise': () => phrase('woods.job.border.premise'),
  'woods.job.border.finish': () => phrase('woods.job.border.finish'),
  'woods.job.elders.premise': () => phrase('woods.job.elders.premise'),
  'woods.job.elders.finish': () => phrase('woods.job.elders.finish'),
});
registerWoodsActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat and critter models face -z
const look = (/** @type {JobPoint} */ at, turn = 0) => ({ type: 'woods-look', who: 'look', at: at2(at), turn }); // her first view looks at the first cue

// =============================================================================================================
// W1: the lost kitten
// =============================================================================================================
const mother = () => ({ type: 'woods-cat', who: 'mother', name: 'Mother cat', coat: COATS.mother, scale: 1.25, at: at2(MOTHER_START), yaw: yawFacing(MOTHER_START, MOTHER_TRAIL[1]), routes: { trail: MOTHER_TRAIL.map(at2), home: CAMP_ROUTE.map(at2), meet: MEET_ROUTE.map(at2) }, paces: { meet: MEET_PACE } });
const kitten = () => ({ type: 'woods-cat', who: 'kitten', name: 'Kitten', coat: COATS.kitten, scale: 0.7, at: at2(KITTEN_AT), yaw: yawFacing(KITTEN_AT, GAP_N), sit: true });
const MOTHER_GAZE = { x: -2, y: 0.3, z: 52 }; // down the faint trail

const KITTEN = Object.freeze({
  id: 'woods-kitten', place: 'woods', noticeR: 3.5, noticeStill: 0.6, icon: 'kitten', premise: 'woods.job.kitten.premise', finish: 'woods.job.kitten.finish', ending: 'woods-kitten-home', needs: ['grow'],
  cast: [look({ x: 8, z: 22 }), mother(), kitten()], // the mother is by the spawn from the glimpse on, the kitten sits in the hollow all the while; her first view looks west, between the mother and the column over the trailhead
  // the mother cat calling on the path by the spawn, then the sandy hollow with the kitten in it, where the lead begins
  glimpse: [
    { x: 42, y: 3.4, z: 3.5, lookX: 37, lookY: 0.9, lookZ: 8.8 },
    { x: -10.2, y: 3.0, z: 65.2, lookX: -14.4, lookY: 0.5, lookZ: 70.2 },
  ],
  steps: [
    { // 1. the mother cat calls, then trots off along the paths toward a column of light, and sits there staring down the faint trail
      kind: 'listen', where: { x: TRAILHEAD.x, z: TRAILHEAD.z, r: 3.2 },
      handoff: { sight: 'A mother cat on the path beside her calls out, then trots away along the path toward a column of light and stops there to look back at her', at: at2(MOTHER_START), sound: 'call', actor: { who: 'mother', act: 'flee', to: { ...at2(MOTHER_WAIT), route: 'trail', look: MOTHER_GAZE } } },
      beacon: { sight: 'a column of light over the bend in the long path where the mother cat waits, rings spreading from her as she stares down a faint trail', at: at2(TRAILHEAD), sound: 'mew', shaftScale: 2.2, shaftBoost: 2.2, actor: { who: 'mother', act: 'call' } },
      notice: { x: MOTHER_START.x, y: 0.7, z: MOTHER_START.z }, state: 'she is where the faint trail leaves the long path', stamp: '👂',
      kidSays: 'A mama cat is calling and running down the path, and there is a light over there where she stops!',
      fx: ['shaft', 'callring'],
    },
    { // 2. a thin mew answers from far down the trail, a column of light over the sandy hollow, and the kitten sits up and calls
      kind: 'listen', where: { x: GAP_N.x, z: GAP_N.z, r: 3 },
      handoff: { sight: 'The mother cat sits staring down the faint trail, and far down it a tiny kitten sits up and mews, a column of light standing over its sandy hollow', at: at2(KITTEN_AT), sound: 'mew', actor: { who: 'kitten', act: 'call' } },
      beacon: { sight: 'a column of light over the sandy hollow and twinkles at the trail end where the kitten mews, rings spreading from it', at: at2(GAP_N), shaft: at2(HOLLOW), shaftScale: 1.5, sound: 'mew', actor: { who: 'kitten', act: 'call' } },
      notice: { x: KITTEN_AT.x, y: 0.5, z: KITTEN_AT.z }, state: 'she is at the hollow\'s north gap', stamp: '🌿',
      kidSays: 'Down the little trail there is a light and a tiny mew! The kitten must be down there.',
      fx: ['shaft', 'callring'],
    },
    { // 3. the kitten is in the hollow, whose low bank it cannot climb; she goes in by the gap and finds it
      kind: 'search', where: { x: KITTEN_AT.x, z: KITTEN_AT.z, r: 4 }, items: [at2(KITTEN_AT)],
      handoff: { sight: 'A tiny kitten sits in the middle of the sandy hollow behind its low bank, mewing up at her', at: at2(KITTEN_AT), sound: 'mew', actor: { who: 'kitten', act: 'call' } },
      beacon: { sight: 'twinkles on the little kitten, rings spreading from it as it mews', at: at2(KITTEN_AT), sound: 'mew', actor: { who: 'kitten', act: 'call' } },
      notice: { x: KITTEN_AT.x, y: 0.4, z: KITTEN_AT.z }, state: 'she is beside the kitten in the hollow', stamp: '🐈',
      kidSays: 'There is the kitten! It is stuck in the sandy dip. I walk in through the gap and say hello.',
      fx: ['callring'],
    },
    { // 4. she picks the kitten up by the scruff (as a mother cat does) and carries it, over the log or swimming, to its mother, who runs to meet her at the log bridge's far end under a column of light
      kind: 'carry', item: 'woods-kitten', itemKind: 'kitten', itemAt: at2(KITTEN_AT), autoDrop: true, trotWet: wetAt, trotVia: LOG_VIA.map(at2), where: { x: MEET.x, z: MEET.z, r: MEET_R },
      handoff: { sight: 'The kitten sits up and reaches for her; far away over the river the mother cat runs to the far end of the log bridge and stands calling under a tall column of light', at: at2(KITTEN_AT), sound: 'mew', actor: { who: 'mother', act: 'flee', to: { ...at2(MEET), route: 'meet', look: { x: -6, y: 0.5, z: 30 } } } },
      beacon: { sight: 'a tall column of light over the far end of the log bridge where the mother cat sits calling, rings spreading from her; faint glowing paw prints lead the way when she wanders or stands still', at: at2(MEET), shaft: { ...MEET_SHAFT }, sound: 'call', actor: { who: 'mother', act: 'call' } },
      notice: { x: MEET.x, y: 1, z: MEET.z }, state: 'the kitten is with its mother at the log bridge', stamp: '🏠',
      kidSays: 'I pick the kitten up by its neck, like a mama cat does. The mama cat is waiting far away under a tall light by the log, so I carry the kitten to her. Little paw prints show me the way if I get lost.',
      glance: [{ x: -12.6, y: 3.6, z: 66.5, lookX: MEET.x, lookY: 14, lookZ: MEET.z }],
      fx: ['shaft', 'callring', 'woods-prints', 'woods-scruff'],
    },
  ],
});

// =============================================================================================================
// W2: border trouble
// =============================================================================================================
const warrior = () => ({ type: 'woods-cat', who: 'sniffer', coat: COATS.warrior, scale: 1.1, at: at2(WARRIOR_AT), yaw: yawFacing(WARRIOR_AT, SNIFF_AT), cycle: [['sniff', 3.2], ['arch', 1.5]], faceOnLook: true });
const stranger = (extra = {}) => ({ type: 'woods-cat', who: 'moor', name: 'Stranger', coat: COATS.moor, scale: 1.05, at: at2(MOOR_CAT), yaw: MOOR_YAWS[0] + Math.PI, pose: 'stalk', eyes: true, ...extra });

const BORDER = Object.freeze({
  id: 'woods-border', place: 'woods', icon: 'sniffer', premise: 'woods.job.border.premise', finish: 'woods.job.border.finish', ending: 'woods-border',
  cast: [look(WARRIOR_AT), warrior()], // she sniffs and bristles on the north path from the glimpse to the ending
  // the sniffing cat on the north path, then the border: the trees where the stranger lurks and the two posts
  glimpse: [
    { x: 47.8, y: 2.4, z: -12.5, lookX: 46.6, lookY: 0.8, lookZ: -19.8 },
    { x: 33, y: 6.5, z: -33, lookX: 40, lookY: 0.9, lookZ: -45.5 },
  ],
  steps: [
    { // 1. a cat stands far up the north path, sniffing the ground and bristling, a column of light over her
      kind: 'listen', where: { x: 45.3, z: -18.2, r: 2 },
      handoff: { sight: 'A cat stands far up the path ahead, sniffing the ground and bristling, with a column of light over her and rings spreading from her', at: at2(WARRIOR_AT), sound: 'call', actor: { who: 'sniffer', act: 'call' } },
      beacon: { sight: 'a column of light over the cat on the path, rings spreading from her as she sniffs the ground and bristles', at: at2(WARRIOR_AT), sound: 'call', shaftScale: 1.3, actor: { who: 'sniffer', act: 'call' } },
      notice: { x: WARRIOR_AT.x, y: 0.7, z: WARRIOR_AT.z }, state: 'she is beside the cat, who has found something on the ground', stamp: '👃',
      kidSays: 'A cat is sniffing the path with her fur all fluffed up, and there is a light over her. Something is wrong!',
      fx: ['shaft', 'callring'],
    },
    { // 2. the cat looks at her, and a pale violet puff lies at her paws; standing still there (or sniffing) lays violet paw prints to a column of light
      kind: 'listen', where: { x: SCENT_END.x, z: SCENT_END.z, r: 2.4 }, sniff: { at: at2(SNIFF_AT), r: SNIFF_R },
      handoff: { sight: 'The cat stops sniffing and looks straight at her, and a pale violet puff of strange scent hangs over the ground at her paws', at: at2(SNIFF_AT), actor: { who: 'sniffer', act: 'look' } },
      beacon: { sight: 'twinkles on the violet puff; when she stands still there, violet paw prints appear one by one and lead along the path to a column of light', at: at2(SNIFF_AT), shaft: at2(SCENT_END), shaftScale: 1.2, pools: [{ x: SNIFF_AT.x, z: SNIFF_AT.z, r: 1.7 }], actor: { who: 'sniffer', act: 'look' } },
      notice: { x: SNIFF_AT.x, y: 0.15, z: SNIFF_AT.z }, state: 'she has followed the violet paw prints to their end', stamp: '🐾',
      kidSays: 'A purple smoky smell lies on the ground. When I stand still and sniff it, purple pawprints show me the way!',
      fx: ['woods-scent', 'shaft', 'lightpool'],
    },
    { // 3. a pale stranger crouches among the trees inside the border, watching on a slow rhythm; creep close round the trunks while it looks away
      kind: 'sneak', where: { x: SNEAK_TO.x, z: SNEAK_TO.z, r: 1.7 }, retry: at2(SNEAK_RETRY),
      watcher: { at: at2(MOOR_CAT), yaws: MOOR_YAWS.slice(), hold: [3, 5], depth: 6.5, half: 0.55, hides: MOOR_HIDES.map((h) => ({ ...h })), actor: stranger() },
      handoff: { sight: 'A pale grey stranger crouches in the trees just ahead, watching, and a faint cone on the ground shows where it looks', at: at2(MOOR_CAT) },
      beacon: { sight: 'a slim column of light and twinkles at the foot of a tree close beside the stranger, with trunks to creep behind and two bright eyes glinting; the cat from the path follows a long way behind, staying out of it', at: at2(SNEAK_TO), shaft: { x: SNEAK_TO.x, z: SNEAK_TO.z, scale: 0.45 }, actor: { who: 'sniffer', act: 'walkTo', to: at2(WARRIOR_BACK) } },
      notice: { x: MOOR_CAT.x, y: 0.5, z: MOOR_CAT.z }, state: 'she is close to the stranger and it never saw her', stamp: '🤫', fx: ['shaft'],
      kidSays: 'There is a strange pale cat hiding in the trees, watching! I creep up behind the trunks when it looks away.',
    },
    { // 4. it bolts out past the post and over the border; a column of light over each of the two posts: she scratches her own mark at each
      kind: 'search', where: { x: MARKS_WHERE.x, z: MARKS_WHERE.z, r: 10 }, items: POST_ITEMS.map(at2),
      handoff: { sight: 'The stranger leaps up and bolts away past the border post and over the border, and is gone; a column of light stands over each of the two posts', at: at2(POST_PATH), actor: { who: 'moor', act: 'flee', to: { ...at2(MOOR_EXIT[0]), route: 'out', vanish: true } } },
      beacon: { sight: 'twinkles at the foot of each border post, and a column of light over each; the cat from the path trots over to the border behind her', at: at2(POST_ITEMS[0]), actor: { who: 'sniffer', act: 'flee', to: at2(WARRIOR_BORDER) } },
      notice: { x: POST_PATH.x, y: 0.8, z: POST_PATH.z }, state: 'both border posts have her own scratches at their feet', stamp: '🚩',
      kidSays: 'The stranger ran off over the border! There are lights over the two border posts, so I go and leave my mark on both.',
      actors: [stranger({ yaw: yawFacing(MOOR_CAT, POST_PATH), routes: { out: MOOR_EXIT.map(at2) } })], fx: ['woods-marks'],
    },
  ],
});

// =============================================================================================================
// W3: hungry elders
// =============================================================================================================
const elder = (/** @type {number} */ index) => ({ type: 'woods-old', who: `old${index}`, index });
const mouse = (extra = {}) => ({ type: 'woods-mouse', who: 'mouse', at: at2(MOUSE_START), yaw: yawFacing(MOUSE_START, { x: 0, z: 0 }), ...extra });

const ELDERS = Object.freeze({
  id: 'woods-elders', place: 'woods', noticeStill: 0.6, icon: 'mouse', premise: 'woods.job.elders.premise', finish: 'woods.job.elders.finish', ending: 'woods-elders',
  cast: [look(BRAMBLES), elder(0), elder(1)], // the camp's own old cats sit up and stare south from the glimpse to the ending
  // the brambles with the mouse, then the old cats at camp sitting up and staring south toward them, where the job ends
  glimpse: [
    { x: 1, y: 4.2, z: 19.5, lookX: -6.5, lookY: 0.4, lookZ: 27.5 },
    { x: 5.8, y: 3.4, z: -32.5, lookX: 0.4, lookY: 0.5, lookZ: -40 },
  ],
  steps: [
    { // 1. a mouse pops up and squeaks in the brambles, a column of light over it
      kind: 'listen', where: { x: BRAMBLES.x, z: BRAMBLES.z, r: 5.5 },
      handoff: { sight: 'A mouse pops up in the brambles far ahead, squeaks and ducks down again, under a tall column of light', at: at2(BRAMBLES), sound: 'squeak', actor: { who: 'mouse', act: 'peek' } },
      beacon: { sight: 'a column of light over the brambles, the mouse popping up and rings spreading from it as it squeaks', at: at2(BRAMBLES), sound: 'squeak', shaftScale: 1.6, shaftBoost: 2.2, actor: { who: 'mouse', act: 'call' } },
      notice: { x: BRAMBLES.x, y: 0.4, z: BRAMBLES.z }, state: 'she is at the brambles, where the mouse lives', stamp: '🐭',
      kidSays: 'A little mouse keeps popping up over there under a light! The old cats were staring this way, so I think they want it.',
      actors: [mouse({ peek: true })], fx: ['shaft', 'callring'],
    },
    { // 2. it bolts if she runs; stalk it slowly and pounce
      kind: 'hunt', where: { x: HUNT_WHERE.x, z: HUNT_WHERE.z, r: HUNT_WHERE.r }, retry: at2(HUNT_RETRY),
      mover: { type: 'flee', spots: MOUSE_SPOTS.map(at2), spook: 3, actor: mouse() },
      handoff: { sight: 'The mouse sits up in the open and watches her, whiskers twitching', at: at2(MOUSE_START), sound: 'squeak', actor: { who: 'mouse', act: 'call' } },
      beacon: { sight: 'twinkles on the mouse wherever it dashes', at: at2(MOUSE_START) },
      notice: { x: MOUSE_START.x, y: 0.2, z: MOUSE_START.z }, state: 'she has caught the mouse', stamp: '🐾',
      kidSays: 'The mouse runs off if I rush! I creep up slowly and pounce.',
      fx: ['woods-hunt'],
    },
    { // 3. the mouse lies where it was caught; she picks it up
      kind: 'carry', item: 'woods-mouse', itemKind: 'mouse', itemAt: at2(BRAMBLES), grab: true, where: { x: BRAMBLES.x, z: BRAMBLES.z, r: 1.4 },
      handoff: { sight: 'The mouse lies still on the ground where she caught it, a sparkle on it', at: at2(BRAMBLES), sound: 'chime' },
      beacon: { sight: 'twinkles on the mouse lying on the ground', at: at2(BRAMBLES) },
      notice: { x: BRAMBLES.x, y: 0.1, z: BRAMBLES.z }, state: 'the mouse is in her mouth', stamp: '🐭',
      kidSays: 'I caught it! I pick the mouse up in my mouth.',
      fx: ['woods-drop'],
    },
    { // 4. back to the camp by the log bridge (the river will not let her through), to the food pile where the old cats wait under a column of light
      kind: 'carry', item: 'woods-mouse', itemKind: 'mouse', itemAt: at2(BRAMBLES), autoDrop: true, trotWet: wetAt, trotVia: LOG_VIA.map(at2), where: { x: PILE_STAND.x, z: PILE_STAND.z, r: 1.7 },
      handoff: { sight: 'Far away over the river the old cats spring up and call to her, and a tall column of light stands over their food pile', at: at2(BRAMBLES), sound: 'chime', actor: { who: 'old0', act: 'call' } },
      beacon: { sight: 'a column of light over the food pile, rings spreading from the old cats as they call', at: at2(FOOD_PILE), shaftScale: 4.2, shaftBoost: 2.4, actor: { who: 'old0', act: 'call' } },
      notice: { x: FOOD_PILE.x, y: 1.5, z: FOOD_PILE.z }, state: 'the mouse is on the food pile', stamp: '🍖',
      kidSays: 'The old cats are waiting far away, and the light is over their food pile! I carry the mouse there over the log.',
      fx: ['shaft', 'callring'],
    },
  ],
});

// every step keeps wandering strays and camp cats out of the picture (fx.js 'clearzone')
const clear = (/** @type {{ steps: readonly { fx?: readonly string[] }[] }} */ job) => Object.freeze({ ...job, steps: job.steps.map((st) => ({ ...st, fx: [...(st.fx ?? []), 'clearzone'] })) });
export const RECIPES = Object.freeze([clear(KITTEN), clear(BORDER), clear(ELDERS)]);
