// =============================================================================
// PLACE JOBS, THE MOOR: THE LOST APPRENTICE (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   moor-skylark     A skylark sings over the heath    listen, follow (to the stepping stones), follow (over them and along the lake), reach (the boulder it sings from)
//   moor-warren      Little rabbits play by the warren  listen, sneak (past the lookout, behind the gorse), reach (the open spot where they tumble)
//   moor-apprentice  A young cat is lost on the heath   listen, listen (a GaleClan warrior leads the long way round the rivers), reach (High Tor), wade (the far bank), lead (home over the log bridge)
// Where things are: moordata.js. What they look like: mooracts.js. Every step is found from where the last one ended by a CHARACTER: the warrior calls, trots off and waits, looking back; from the
// top of the tor the lost young cat is seen calling across the river; the warrior stands calling at home. The cat is led over the log, never through the water. A sound is only an extra.
// The premise names the young cat's rank through the word set in use (jobwords.js), the finish says "home": both read the same in every word set. No new static geometry; the clan's own cats are
// left alone; the job ends just outside the camp disc, where the border patrol never turns a cat out.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerMoorActs } from './mooracts.js';
import { RANK_KEYS } from '../../wordids.js';
import {
  COATS, wetAt, WARRIOR_AT, STOP_A, STOP_B, TOR_FOOT, TOR, TOR_ROCK, TOR_RETRY, APPRENTICE_AT, SHALLOWS, SHALLOWS_R, LOG_VIA, HOME, HOME_R, WARRIOR_HOME, LEAD_WAY,
  LARK_AT, LARK_LISTEN, LARK_FORD, LARK_SPOT, LARK_BANK, LARK_ROAD, BOULDER, LARK_RETRY,
  LOOKOUT, LOOKOUT_2, DRUM_AT, WARREN_LISTEN, WARREN_EDGE, WARREN_COVER, WARREN_RETRY, WARREN_YAWS, WATCH_SPOT, WARREN_MID,
} from './moordata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'moor.job.lost.premise': () => phrase('moor.job.lost.premise'),
  'moor.job.lost.finish': () => phrase('moor.job.lost.finish'),
  'moor.job.skylark.premise': () => phrase('moor.job.skylark.premise'),
  'moor.job.skylark.finish': () => phrase('moor.job.skylark.finish'),
  'moor.job.warren.premise': () => phrase('moor.job.warren.premise'),
  'moor.job.warren.finish': () => phrase('moor.job.warren.finish'),
});
registerMoorActs();
const ID = `moor-${RANK_KEYS.apprentice}`; // the job id names the young cat's rank by its id (RANK_KEYS, as the rest of src does)

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat models face -z
const warrior = () => ({ type: 'cat', who: 'guide', name: 'Guide', coat: COATS.guide, scale: 1.2, at: at2(WARRIOR_AT), yaw: yawFacing(WARRIOR_AT, STOP_A) });
const apprentice = () => ({ type: 'cat', who: 'young', name: 'Young cat', coat: COATS.young, scale: 1.15, at: at2(APPRENTICE_AT), yaw: yawFacing(APPRENTICE_AT, TOR) });
const FX = ['callring', 'moor-hush', 'clearzone'];
const AWAY = [...FX, 'moor-young-away']; // steps 1 to 3: the young cat is not seen (she is the far bank's, from the tor's top)

const APPRENTICE = Object.freeze({
  id: ID, place: 'moor', noticeStill: 0.6, icon: 'kitten', premise: 'moor.job.lost.premise', finish: 'moor.job.lost.finish', ending: 'moor-home',
  cast: [warrior(), apprentice()], // the warrior ahead of the spawn from the glimpse on; the young cat on the far bank, waiting
  // the warrior on the heath ahead, the young cat across the river from the tor's side, and home, just outside the camp, where it ends
  glimpse: [
    { x: 47.5, y: 3.2, z: 39, lookX: 41, lookY: 0.9, lookZ: 30 },
    { x: -9, y: 3.6, z: -9, lookX: APPRENTICE_AT.x, lookY: 0.7, lookZ: APPRENTICE_AT.z },
    { x: 8, y: 3.4, z: -27.5, lookX: HOME.x, lookY: 0.7, lookZ: HOME.z - 2 },
  ],
  steps: [
    { // 1. a warrior ahead of her on the heath calls out, then trots up the heath and waits there, looking back
      kind: 'listen', where: { x: STOP_A.x, z: STOP_A.z, r: 3.2 },
      handoff: { sight: 'A pale cat on the heath just ahead stands up and calls out to her, rings spreading from her', at: at2(WARRIOR_AT), sound: 'call', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'the pale cat trots away up the heath and waits there, looking back at her, rings spreading from her as she calls', at: at2(STOP_A), sound: 'call', actor: { who: 'guide', act: 'flee', to: at2(STOP_A) } },
      notice: { x: WARRIOR_AT.x, y: 0.7, z: WARRIOR_AT.z }, state: 'she is beside the pale cat, who has stopped to wait', stamp: '👂',
      kidSays: 'A grown-up cat is calling and running up the heath, and she keeps looking back at me. I follow her!',
      fx: [...AWAY, 'moor-clearway'],
    },
    { // 2. she trots on, round the end of the river, and waits again north of it
      kind: 'listen', where: { x: STOP_B.x, z: STOP_B.z, r: 3.2 },
      handoff: { sight: 'The pale cat calls again and trots on, round the end of the river, and waits there looking back at her', at: at2(STOP_B), sound: 'call', actor: { who: 'guide', act: 'flee', to: at2(STOP_B) } },
      beacon: { sight: 'the pale cat waits on the far side of the river corner, her back turned, rings spreading from her as she calls', at: at2(STOP_B), sound: 'call', actor: { who: 'guide', act: 'stand' } }, // (she waits with her back to the cat, the way she ran: the river is not where she is looking)
      notice: { x: STOP_A.x, y: 0.7, z: STOP_A.z }, state: 'she is beside the pale cat again, north of the river', stamp: '👂',
      kidSays: 'She runs on past the end of the river and waits for me again. I keep following her.',
      fx: [...AWAY, 'moor-clearway'],
    },
    { // 3. she trots to the foot of the tall grey rock and stares up at its top; a hop onto the low rock, then up to the top
      kind: 'reach', where: { x: TOR.x, z: TOR.z, y: TOR.y, r: 1.5 }, retry: at2(TOR_RETRY),
      handoff: { sight: 'The pale cat trots off across the heath to the foot of a tall grey rock and stands calling, her head tipped up toward its top', at: at2(TOR_FOOT), sound: 'call', actor: { who: 'guide', act: 'flee', to: at2(TOR_FOOT) } },
      beacon: { sight: 'twinkles climb from the low grey rock to the top of the tall one above the pale cat, who keeps looking at her, rings spreading from her as she calls', at: { x: TOR.x, y: TOR.y, z: TOR.z }, stairs: [TOR_ROCK, TOR].map((p) => ({ x: p.x, y: p.y, z: p.z })), sound: 'call', actor: { who: 'guide', act: 'look' } },
      notice: { x: TOR_FOOT.x, y: 0.7, z: TOR_FOOT.z }, state: 'she is on top of the tall grey rock', stamp: '🧗',
      kidSays: 'The cat is staring up at the tall rock. I hop onto the little rock and then up to the top to see what she sees.',
      fx: [...AWAY, 'stairglow'],
    },
    { // 4. from the top: a small young cat across the river, calling and waving; she wades in the shallows by the far bank to reach her (the river's middle is deep, so she crosses by the log)
      kind: 'wade', where: { x: SHALLOWS.x, z: SHALLOWS.z, r: SHALLOWS_R },
      handoff: { sight: 'From the top of the rock, a small young cat stands on the far bank of the river, calling up at her, while the pale cat below turns to look that way', at: at2(APPRENTICE_AT), sound: 'mew', actor: { who: 'guide', act: 'show', to: at2(APPRENTICE_AT) } },
      beacon: { sight: 'twinkles in the shallows at the far bank where the young cat stands calling, rings spreading from her', at: at2(SHALLOWS), shaft: at2(APPRENTICE_AT), shaftScale: 0.8, sound: 'mew', actor: { who: 'young', act: 'call' } },
      notice: { x: APPRENTICE_AT.x, y: 0.7, z: APPRENTICE_AT.z }, state: 'she is paddling in the shallows beside the young cat', stamp: '💧',
      kidSays: 'There is a little cat across the river, calling for help! I go over the log bridge and splash into the shallows to reach her.',
      fx: [...FX, 'shaft'], // the one shaft: the young cat is a speck from the tor's top, so a faint column stands over her
    },
    { // 5. the young cat trots after her, over the bank and the log (never into the water), and home to where the pale cat waits, calling
      kind: 'lead', where: { x: HOME.x, z: HOME.z, r: HOME_R }, trotWet: wetAt, trotVia: LOG_VIA.map(at2),
      mover: { type: 'lead', start: at2(APPRENTICE_AT), home: at2(HOME), near: 1.6, far: 7, call: 11, speed: 1.9, trail: true, wet: wetAt, way: LEAD_WAY.map(at2), actor: { type: 'cat', who: 'young' } }, // (`way` is not read by the mover: it is the way the no-text driver walks the lead)
      handoff: { sight: 'The young cat stands up and trots to her; far over the river the pale cat has run home and stands calling on the heath beside it', at: at2(WARRIOR_HOME), sound: 'call', actor: { who: 'guide', act: 'flee', to: at2(WARRIOR_HOME) } },
      beacon: { sight: 'the pale cat sits on the heath near home, calling, rings spreading from her; the young cat trots after her', at: at2(WARRIOR_HOME), sound: 'call', actor: { who: 'guide', act: 'call' } },
      notice: { x: WARRIOR_HOME.x, y: 0.7, z: WARRIOR_HOME.z }, state: 'the young cat is beside the pale cat at home', stamp: '🏠',
      kidSays: 'The little cat follows me! The big cat is waiting at home, so I walk slowly and take her back over the log.',
      fx: FX,
    },
  ],
});

const lark = { who: 'lark' };
const LARK_FX = ['callring', 'moor-hush', 'clearzone'];
const flight = (/** @type {readonly import('../../types/jobs.js').XZ[]} */ path) => ({ type: 'follow', path: path.map(at2), wake: 5, lag: 4.5, speed: 5, actor: lark }); // faster than any cat; the short lag means it waits for her and never gets to the end while she stands still

const SKYLARK = Object.freeze({
  id: 'moor-skylark', place: 'moor', noticeStill: 0.6, stats: ['speed', 'senses'], icon: 'chick', premise: 'moor.job.skylark.premise', finish: 'moor.job.skylark.finish', ending: 'moor-lark-sky',
  cast: [{ type: 'moor-lark', who: 'lark', at: at2(LARK_AT), yaw: yawFacing(LARK_AT, LARK_LISTEN) }],
  glimpse: [
    { x: 34, y: 3.2, z: 19, lookX: LARK_AT.x, lookY: 1.2, lookZ: LARK_AT.z },
    { x: 3, y: 3.8, z: 27, lookX: BOULDER.x, lookY: 0.9, lookZ: BOULDER.z },
  ],
  steps: [
    { // 1. a trill, and a small bird spirals up out of the heather
      kind: 'listen', where: { x: LARK_LISTEN.x, z: LARK_LISTEN.z, r: 2 },
      handoff: { sight: 'A small sandy bird with a crest shoots up out of the heather, spiralling and trilling', at: at2(LARK_AT), sound: 'chime', actor: { who: 'lark', act: 'call' } },
      beacon: { sight: 'twinkles in the heather under the singing bird, rings spreading from it', at: at2(LARK_AT), sound: 'chime' },
      notice: { x: LARK_AT.x, y: 1, z: LARK_AT.z }, state: 'she is by the singing bird', stamp: '👂',
      kidSays: 'A little bird is singing and flying up out of the grass! I run over.',
      fx: LARK_FX,
    },
    { // 2. it dashes low along the east bank to the stepping stones, and hangs there singing until she is near
      kind: 'follow', where: { x: LARK_FORD.x, z: LARK_FORD.z, r: 3 }, retry: at2(LARK_RETRY.bank),
      mover: flight(LARK_BANK),
      handoff: { sight: 'The sandy bird dashes off low over the heather toward the river, then hangs there singing, waiting for her', at: at2(LARK_BANK[1]), sound: 'chime' },
      beacon: { sight: 'twinkles at the end of the stepping stones where the bird is heading', at: at2(LARK_FORD) },
      notice: { x: LARK_BANK[1].x, y: 1, z: LARK_BANK[1].z }, state: 'she is at the stepping stones with the bird', stamp: '🐦',
      kidSays: 'The bird flies ahead and waits. I chase after it!',
      fx: ['spot', 'moor-hush', 'clearzone'],
    },
    { // 3. over the stones and the water, then west along the lake heath
      kind: 'follow', where: { x: LARK_SPOT.x, z: LARK_SPOT.z, r: 3 }, retry: at2(LARK_RETRY.road),
      mover: flight(LARK_ROAD),
      handoff: { sight: 'The bird skims out over the stepping stones and across the water, singing as it goes', at: at2(LARK_ROAD[1]), sound: 'chime' },
      beacon: { sight: 'twinkles far along the lake heath where the bird is flying', at: at2(LARK_SPOT) },
      notice: { x: LARK_ROAD[1].x, y: 1, z: LARK_ROAD[1].z }, state: 'she is beside the lake with the bird', stamp: '🪨',
      kidSays: 'It flies over the river! I run across the stones and follow it to the lake.',
      fx: ['spot', 'moor-hush', 'clearzone'],
    },
    { // 4. it drops onto the boulder at the old hawthorn's foot and sings: one hop up
      kind: 'reach', where: { x: BOULDER.x, z: BOULDER.z, y: BOULDER.y, r: 1.1 }, retry: at2(LARK_RETRY.boulder),
      handoff: { sight: 'The bird drops onto the grey boulder under the old tree and sings from the top of it', at: at2(BOULDER), sound: 'chime', actor: { who: 'lark', act: 'walkTo', to: { x: BOULDER.x - 0.3, z: BOULDER.z + 0.3, lift: BOULDER.y } } },
      beacon: { sight: 'twinkles on top of the boulder beside the singing bird, rings spreading from it', at: { x: BOULDER.x, y: BOULDER.y, z: BOULDER.z }, stairs: [{ x: BOULDER.x, y: BOULDER.y, z: BOULDER.z }], spot: [{ x: BOULDER.x, y: BOULDER.y, z: BOULDER.z, h: 7 }], sound: 'chime', actor: { who: 'lark', act: 'look' } },
      notice: { x: BOULDER.x, y: 1.4, z: BOULDER.z }, state: 'she is on the boulder with the bird', stamp: '🎵',
      kidSays: 'It landed on the big rock and it is singing. I hop up beside it!',
      fx: ['stairglow', 'spot', ...LARK_FX],
    },
  ],
});

const WARREN_CAST = [
  { type: 'moor-hold', who: 'hold' }, // (the world's rabbits and the rabbit-bolt moment sit out)
  { type: 'moor-lookout', who: 'lookout', at: at2(LOOKOUT), yaw: yawFacing(LOOKOUT, WARREN_LISTEN) },
  { type: 'moor-lookout', who: 'lookout2', at: at2(LOOKOUT_2), yaw: yawFacing(LOOKOUT_2, WARREN_LISTEN) },
  { type: 'moor-little', who: 'little', at: at2(WARREN_MID) },
];
const HIDES = [{ x: WARREN_COVER.x, z: WARREN_COVER.z, r: 0.7 }, { x: WARREN_EDGE.x, z: WARREN_EDGE.z, r: 0.8 }];

const WARREN = Object.freeze({
  id: 'moor-warren', place: 'moor', noticeStill: 0.6, stats: ['stealth', 'heart'], icon: 'rabbit', premise: 'moor.job.warren.premise', finish: 'moor.job.warren.finish', ending: 'moor-nose',
  cast: WARREN_CAST,
  glimpse: [
    { x: 24, y: 3.4, z: -19, lookX: LOOKOUT.x, lookY: 0.6, lookZ: LOOKOUT.z },
    { x: 28, y: 3.6, z: -26, lookX: WARREN_MID.x, lookY: 0.3, lookZ: WARREN_MID.z },
  ],
  steps: [
    { // 1. a soft drumming; a lookout rears up on its mound
      kind: 'listen', where: { x: WARREN_LISTEN.x, z: WARREN_LISTEN.z, r: 2 },
      handoff: { sight: 'A rabbit on a little mound stands up tall on its hind legs and thumps', at: at2(DRUM_AT), sound: 'thump', actor: { who: 'lookout', act: 'call' } },
      beacon: { sight: 'twinkles on the heath before the warren, rings spreading from the rabbit as it thumps', at: at2(DRUM_AT), sound: 'thump', actor: { who: 'lookout', act: 'call' } },
      notice: { x: LOOKOUT.x, y: 0.8, z: LOOKOUT.z }, state: 'she is on the heath by the warren', stamp: '👂',
      kidSays: 'Thump, thump! A rabbit is standing up to look around.',
      fx: ['callring', 'moor-hush', 'clearzone'],
    },
    { // 2. the lookout turns one way and the other (it rears up just before it turns); a cone shows where it looks; gorse to creep behind
      kind: 'sneak', where: { x: WARREN_EDGE.x, z: WARREN_EDGE.z, r: 1.2 }, retry: at2(WARREN_RETRY), cover: at2(WARREN_COVER),
      watcher: { at: at2(LOOKOUT), yaws: WARREN_YAWS.slice(), hold: [3, 5], depth: 7, half: 0.7, hides: HIDES.map((h) => ({ ...h })), actor: { type: 'moor-ward', who: 'watch', of: 'lookout' } },
      handoff: { sight: 'The rabbit slowly looks one way and then the other; a pale cone on the heath shows where it is looking, and little rabbits tumble behind it', at: at2(LOOKOUT), sound: 'thump' },
      beacon: { sight: 'bright pools of light behind the two gorse clumps, the safe places to creep to', at: at2(WARREN_EDGE), pools: [{ x: WARREN_COVER.x, z: WARREN_COVER.z, r: 1 }, { x: WARREN_EDGE.x, z: WARREN_EDGE.z, r: 1.1 }] },
      notice: { x: LOOKOUT.x, y: 0.8, z: LOOKOUT.z }, state: 'she is at the edge of the warren and the rabbits are not scared', stamp: '🤫',
      kidSays: 'The rabbit is watching. I creep behind the bushes when it looks away.',
      fx: ['moor-cover', 'lightpool', 'moor-hush', 'clearzone'],
    },
    { // 3. the lookout settles; the little ones tumble in the open
      kind: 'reach', where: { x: WATCH_SPOT.x, z: WATCH_SPOT.z, r: 1.2 }, retry: at2(WARREN_EDGE),
      handoff: { sight: 'The watching rabbit sits down and the little rabbits roll and tumble in the open', at: at2(WARREN_MID), sound: 'squeak', actor: { who: 'lookout', act: 'stand' } },
      beacon: { sight: 'twinkles and a pool of light on the grass beside the tumbling little rabbits', at: at2(WATCH_SPOT), pools: [{ x: WATCH_SPOT.x, z: WATCH_SPOT.z, r: 1.1 }] },
      notice: { x: WARREN_MID.x, y: 0.4, z: WARREN_MID.z }, state: 'she is sitting close and the little rabbits are playing', stamp: '🐇',
      kidSays: 'The baby rabbits are playing! I go and sit close, very gently.',
      fx: ['sitspot', 'lightpool', 'moor-hush', 'clearzone'],
    },
  ],
});

export const RECIPES = Object.freeze([APPRENTICE, SKYLARK, WARREN]);
