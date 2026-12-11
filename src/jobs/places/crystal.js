// =============================================================================
// PLACE JOBS, THE CRYSTAL CAVE: THE LOST BABY BAT (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   crystal-bat  A baby bat is lost in the dark   listen (Lumi drifts ahead to the dark west hall's mouth and waits there glowing, a faint pup squeak from inside; the mother hangs quiet under the arch), follow (ten of the cave's own glow-bugs drift west along the hall,
//   waiting when she falls behind), reach (the pup clings to the forge's stone shelf: one hop up), lead (the pup flutters after her, back across the hall to its mother)
// Where things are: crystaldata.js. What the bats, the drift, Lumi and the finish look like and do: crystalacts.js. Every step is found from where the last one ended by a CHARACTER and a sound: the mother's squeak from under the arch,
// Lumi's turn and glow, the drift, the pup's peep. No light pillar. NO new static geometry: the bats are the job's own (hung, perched, fluttering), the drift is the cave's own glow-bugs, Lumi is the cave's own.
// The story gate is in jobflag.js (not dealt until the whole of Lumi's story is told, step 7); Lumi's errand of the day and the written guide sit out on a job walk (world/crystal.js). No step needs a skill: the shelf is a hop of 0.6 m.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerCrystalActs } from './crystalacts.js';
import {
  MOTHER_AT, PUP_AT, PUP_HOME, BUG_PATH, BUG_START, BUG_SPEED, HALL_LOOK, HALL_MOUTH, LISTEN_WHERE, FOLLOW_WHERE, FOLLOW_RETRY, REACH_WHERE, REACH_RETRY, LEAD_WHERE, LEAD, GLIMPSE,
} from './crystaldata.js';

registerJobText({
  'crystal.job.bat.premise': () => phrase('crystal.job.bat.premise'),
  'crystal.job.bat.finish': () => phrase('crystal.job.bat.finish'),
});
registerCrystalActs();

const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
const at3 = (/** @type {{ x: number, y: number, z: number }} */ p) => ({ x: p.x, y: p.y, z: p.z });

const JOB = Object.freeze({
  id: 'crystal-bat', place: 'crystal', noticeR: 5.5, icon: 'batpup', premise: 'crystal.job.bat.premise', finish: 'crystal.job.bat.finish', ending: 'crystal-reunion',
  cast: [
    { type: 'crystal-lumi', who: 'lumi' }, // the cave's own Lumi, turned and made to glow
    { type: 'crystal-bugs', who: 'bugs', at: at2(BUG_START) }, // ten of the cave's own glow-bugs
    { type: 'crystal-bat', who: 'pup', role: 'pup', mode: 'perch', at: at3(PUP_AT), yaw: 1.2 }, // clinging to the forge shelf
    { type: 'crystal-bat', who: 'mother', role: 'mother', mode: 'hang', at: at3(MOTHER_AT), yaw: 0 }, // hanging under the arch, facing the court
  ],
  glimpse: GLIMPSE.map((g) => ({ ...g })),
  steps: [
    { // 1. Lumi drifts ahead of her toward the dark hall on the west and waits at its mouth, glowing, turned to it; a faint squeak comes from inside; the mother hangs quiet under the arch
      kind: 'listen', where: { ...LISTEN_WHERE },
      handoff: { sight: 'Lumi the glow-worm drifts ahead of her toward the dark hall on the west, her tail glowing bright with pale rings, and waits at its mouth; from inside the hall comes a faint squeak', at: at2(HALL_MOUTH), sound: 'squeak', actor: { who: 'lumi', act: 'show', to: at2(HALL_LOOK) } },
      beacon: { sight: 'Lumi glowing at the mouth of the dark west hall, turned to it; a faint squeak from inside; the mother bat hangs quiet under the arch', at: at2(HALL_MOUTH), sound: 'squeak', actor: { who: 'lumi', act: 'show', to: at2(HALL_LOOK) } },
      notice: { x: MOTHER_AT.x, y: MOTHER_AT.y, z: MOTHER_AT.z }, state: 'she is at the mouth of the west hall', stamp: '🦇',
      kidSays: 'Lumi glows and floats ahead to the dark hall, and something squeaks in there! I go that way.',
      fx: ['callring', 'crystal-moves'],
    },
    { // 2. a drift of glow-bugs lifts off by the hall's mouth and floats west along it, pausing, waiting whenever she falls behind
      kind: 'follow', where: { ...FOLLOW_WHERE }, retry: at2(FOLLOW_RETRY),
      mover: { type: 'follow', path: BUG_PATH.map((p) => (p.stop ? { x: p.x, z: p.z, stop: p.stop } : at2(p))), hides: [], wake: 4.5, lag: 9, speed: BUG_SPEED, actor: { who: 'bugs' } },
      handoff: { sight: 'A drift of glow-bugs lifts off the floor at the mouth of the hall and floats west, then stops and waits for her', at: at2(BUG_START), sound: 'chime', actor: { who: 'bugs', act: 'call' } },
      beacon: { sight: 'the glow-bugs drifting west along the hall, pausing for her; far ahead on the stone shelf by the forge pale rings and a faint squeak', at: at3(PUP_AT), ringAt: at3(PUP_AT), sound: 'squeak', actor: { who: 'bugs', act: 'call' } },
      notice: { x: BUG_START.x, y: 1.4, z: BUG_START.z }, state: 'the glow-bugs have settled in the hall by the forge', stamp: '✨',
      kidSays: 'The glow-bugs float away down the dark hall and wait for me every time I fall behind. I follow them to the forge.',
      fx: ['callring', 'crystal-moves'],
    },
    { // 3. the glow-bugs gather over a tiny bat clinging to the stone shelf; one hop up beside it
      kind: 'reach', where: { ...REACH_WHERE }, retry: at2(REACH_RETRY),
      handoff: { sight: 'The glow-bugs circle over the stone shelf, where a tiny bat clings and peeps', at: at3(PUP_AT), sound: 'squeak', actor: { who: 'pup', act: 'call' } },
      beacon: { sight: 'the tiny bat on the shelf, peeping, wings quivering, the glow-bugs floating over it, pale rings spreading', at: at3(PUP_AT), sound: 'squeak', actor: { who: 'pup', act: 'call' } },
      notice: { x: PUP_AT.x, y: PUP_AT.y + 0.4, z: PUP_AT.z }, state: 'she is up on the shelf beside the pup', stamp: '🧗',
      kidSays: 'There is the baby bat, hanging on the stone shelf! I hop up beside it.',
      fx: ['callring', 'crystal-moves'],
    },
    { // 4. the pup lets go and flutters after her; far across the hall its mother hangs under the arch, squeaking
      kind: 'lead', where: { ...LEAD_WHERE },
      mover: { type: 'lead', start: at2(PUP_AT), home: at2(PUP_HOME), near: LEAD.near, far: LEAD.far, call: LEAD.call, speed: LEAD.speed, trail: true, actor: { who: 'pup' } },
      handoff: { sight: 'The pup flutters off the shelf and after her; far away the mother bat spreads her wings under the arch and squeaks', at: at3(MOTHER_AT), sound: 'squeak', actor: { who: 'mother', act: 'call' } },
      beacon: { sight: 'the mother bat under the arch, squeaking with pale rings spreading, the pup and the glow-bugs fluttering after the cat', at: at3(MOTHER_AT), sound: 'squeak', actor: { who: 'mother', act: 'call' } },
      notice: { x: MOTHER_AT.x, y: MOTHER_AT.y, z: MOTHER_AT.z }, state: 'the pup is by its mother under the arch', stamp: '💜',
      kidSays: 'The baby bat flutters after me, and its mother is squeaking under the arch! I take it back across the hall.',
      fx: ['callring', 'crystal-moves'],
    },
  ],
});

export const RECIPES = Object.freeze([JOB]);
