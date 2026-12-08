// =============================================================================
// PLACE JOBS, LIGHTHOUSE POINT: THE KEEPER'S GLASSES (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   lighthouse-glasses  A crab is carrying off the keeper's glasses   listen (Biscuit runs out to meet her, mews and looks; a crab scuttles past with glasses in its claws), follow (the crab
//                       scuttles sideways to the rock pools), reach (it climbs the high pool ledge; she climbs after it), carry (it drops the glasses and slips into the pool; Biscuit leads her home)
// Where things are: lighthousedata.js. What the crab, Biscuit and the finish look like and do: lighthouseacts.js. Every step is found from where the last one ended by SIGHT, and each is shown by a
// CHARACTER: Biscuit (the keeper's own cat, adopted: never two Biscuits) comes out near the spawn and looks toward the pools, the crab with the glasses scuttles in plain view, waves its claws and
// waits when she falls back, and Biscuit trots ahead up the cliff path, looking back. No light pillar anywhere. On a job walk the lamp job and the kitten job rest, the pool's crab moment and the
// cove's little crabs sit out (world: lighthouselife.js, lighthousecats.js, lighthousecritters.js), so there is never a second thief; restoreErrand() brings it all back.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerLighthouseActs, KEEPER_DRESS } from './lighthouseacts.js';
import {
  BISC_FROM, BISC_MEET, CRAB_FROM, CRAB_PATH, CRAB_SPEED, CRAB_RETRY, LEDGE_TOP, LEDGE_WHERE, LEDGE_RETRY, DROP, DELIVER, KEEPER_AT, KEEPER_FACES, DOOR, PLATEAU_Y,
} from './lighthousedata.js';

registerJobText({
  'lighthouse.job.glasses.premise': () => phrase('lighthouse.job.glasses.premise'),
  'lighthouse.job.glasses.finish': () => phrase('lighthouse.job.glasses.finish'),
});
registerLighthouseActs();

export const NEEDS_PEOPLE = true; // the keeper is a person and the Lighthouse pack has no people kit: the jobs layer loads it for this place (places/registry.js)

const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the person, critter and cat models face -z
const CRAB_AT = CRAB_PATH[0];

const GLASSES = Object.freeze({
  id: 'lighthouse-glasses', place: 'lighthouse', noticeR: 1.5, noticeStill: 1, icon: 'glasses', premise: 'lighthouse.job.glasses.premise', finish: 'lighthouse.job.glasses.finish', ending: 'light-purr',
  cast: [
    { type: 'light-biscuit', who: 'biscuit', at: at2(BISC_FROM), yaw: yawFacing(BISC_FROM, BISC_MEET) }, // the keeper's own cat
    { type: 'light-crab', who: 'crab', at: at2(CRAB_FROM), yaw: yawFacing(CRAB_FROM, CRAB_AT), glasses: true },
    { type: 'person', who: 'keeper', kind: 'adult', at: at2(KEEPER_AT), yaw: yawFacing(KEEPER_AT, KEEPER_FACES), dress: { ...KEEPER_DRESS, glasses: false } }, // squinting at her door
  ],
  glimpse: [
    { x: 9, y: 2.4, z: 38, lookX: CRAB_AT.x, lookY: 0.5, lookZ: CRAB_AT.z },
    { x: -17, y: PLATEAU_Y + 2.4, z: 0.5, lookX: DOOR.x, lookY: PLATEAU_Y + 1, lookZ: DOOR.z - 1 },
  ],
  steps: [
    { // 1. Biscuit runs out from behind the boat, sits and mews at the pools; a crab with the glasses in its claws scuttles in from the right to its hole, claws up, rattling
      kind: 'listen', where: { x: CRAB_AT.x, z: CRAB_AT.z, r: 3.2 },
      handoff: { sight: 'The keeper\'s cat runs out to meet her, sits down, mews and looks toward the rock pools', at: at2(BISC_MEET), sound: 'mew', actor: { who: 'biscuit', act: 'walkTo', to: at2(BISC_MEET) } },
      beacon: { sight: 'a red crab scuttles sideways across the sand with a pair of glasses glinting in its claws, rattling, pale rings spreading from it', at: at2(CRAB_AT), sound: 'rattle', actor: { who: 'crab', act: 'call' } },
      notice: { x: CRAB_AT.x, y: 0.6, z: CRAB_AT.z }, state: 'she is beside the crab, which is holding a pair of glasses', stamp: '🦀',
      kidSays: 'The cat mews and looks at the pools, and a crab runs by with glasses in its claws! I go to the crab.',
      fx: ['callring', 'light-crab', 'light-biscuit'],
    },
    { // 2. it scuttles sideways toward the rock pools, stopping to wave its claws at her; it waits when she falls back
      kind: 'follow', where: { x: /** @type {{ x: number, z: number }} */ (CRAB_PATH.at(-1)).x, z: /** @type {{ x: number, z: number }} */ (CRAB_PATH.at(-1)).z, r: 1.6 }, retry: at2(CRAB_RETRY),
      mover: { type: 'follow', path: CRAB_PATH.map((p) => (p.stop ? { x: p.x, z: p.z, stop: p.stop } : at2(p))), hides: [], wake: 4.5, lag: 9, speed: CRAB_SPEED, actor: { who: 'crab' } },
      handoff: { sight: 'The crab scuttles off toward the rock pools, then stops and waves its claws with the glasses at her', at: at2(CRAB_AT), sound: 'rattle', actor: { who: 'crab', act: 'call' } },
      beacon: { sight: 'twinkles on the glasses in its claws wherever the crab runs; it waits and waves whenever she falls behind, and the keeper\'s cat trots along behind her', at: at2(CRAB_AT), actor: { who: 'crab', act: 'look' } },
      notice: { x: /** @type {{ x: number, z: number }} */ (CRAB_PATH.at(-1)).x, y: 0.5, z: /** @type {{ x: number, z: number }} */ (CRAB_PATH.at(-1)).z }, state: 'the crab has led her to the high ledge by the first rock pool', stamp: '🏃',
      kidSays: 'The crab runs sideways with the glasses and waits for me. I follow it, but I do not rush it.',
      fx: ['light-crab', 'light-biscuit'],
    },
    { // 3. it climbs the big flat rock beside the pool and holds the glasses up; she hops up after it
      kind: 'reach', where: { ...LEDGE_WHERE }, retry: at2(LEDGE_RETRY),
      handoff: { sight: 'The crab climbs up onto the big rock by the pool and holds the glasses up, waving its claws', at: { x: LEDGE_TOP.x, y: 0.8, z: LEDGE_TOP.z }, sound: 'rattle', actor: { who: 'crab', act: 'call' } },
      beacon: { sight: 'twinkles on the glasses held up high on the rock', at: { x: LEDGE_TOP.x, y: 1.1, z: LEDGE_TOP.z }, actor: { who: 'crab', act: 'look' } },
      notice: { x: LEDGE_TOP.x, y: 1, z: LEDGE_TOP.z }, state: 'she is up on the rock beside the crab', stamp: '🪨',
      kidSays: 'The crab is up on a rock with the glasses! I hop up after it.',
      fx: ['light-crab', 'light-biscuit'],
    },
    { // 4. it drops the glasses in the sand and slips into the pool; Biscuit runs ahead up the cliff path to the cottage, where the keeper waits at her door
      kind: 'carry', item: 'light-glasses', itemKind: 'glasses', itemAt: at2(DROP), autoDrop: true, where: { x: DELIVER.x, z: DELIVER.z, r: DELIVER.r },
      handoff: { sight: 'The crab drops the glasses in the sand and dives into the pool; the keeper\'s cat mews and looks along the cliff path', at: at2(DROP), sound: 'mew', actor: { who: 'biscuit', act: 'call' } },
      beacon: { sight: 'twinkles on the glasses lying in the sand; once she has them the keeper\'s cat trots ahead up the cliff path, waiting and looking back whenever she falls behind, and the keeper waves at her door', at: at2(DROP), actor: { who: 'biscuit', act: 'call' } },
      notice: { x: DOOR.x, y: PLATEAU_Y + 0.6, z: DOOR.z }, state: 'the glasses are at the keeper\'s door', stamp: '👓',
      kidSays: 'The glasses are in the sand! I pick them up and follow the cat home to the cottage.',
      fx: ['light-crab', 'light-biscuit'],
    },
  ],
});

export const RECIPES = Object.freeze([GLASSES]);
