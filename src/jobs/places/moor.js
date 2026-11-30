// =============================================================================
// PLACE JOBS, THE MOOR: THE LOST APPRENTICE (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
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
} from './moordata.js';

registerJobText({
  'moor.job.lost.premise': () => phrase('moor.job.lost.premise'),
  'moor.job.lost.finish': () => phrase('moor.job.lost.finish'),
});
registerMoorActs();
const ID = `moor-${RANK_KEYS.apprentice}`; // the job id names the young cat's rank by its id (RANK_KEYS, as the rest of src does)

const at2 = (p) => ({ x: p.x, z: p.z });
const yawFacing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat models face -z
const warrior = () => ({ type: 'cat', who: 'guide', name: 'Guide', coat: COATS.guide, scale: 1.2, at: at2(WARRIOR_AT), yaw: yawFacing(WARRIOR_AT, STOP_A) });
const apprentice = () => ({ type: 'cat', who: 'young', name: 'Young cat', coat: COATS.young, scale: 1.15, at: at2(APPRENTICE_AT), yaw: yawFacing(APPRENTICE_AT, TOR) });
const FX = ['callring', 'moor-hush', 'clearzone'];
const AWAY = [...FX, 'moor-young-away']; // steps 1 to 3: the young cat is not seen (she is the far bank's, from the tor's top)

const APPRENTICE = Object.freeze({
  id: ID, place: 'moor', icon: 'kitten', premise: 'moor.job.lost.premise', finish: 'moor.job.lost.finish', ending: 'moor-home',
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

export const RECIPES = Object.freeze([APPRENTICE]);
