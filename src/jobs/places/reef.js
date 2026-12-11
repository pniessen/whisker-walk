// =============================================================================
// PLACE JOBS, THE REEF: THE THREE JOBS (task 21). Lazy jobs chunk only. Plain recipe data, no words but the premise and the finish. They are dealt only after Marlo's story (step 7)
// and replace the errand of the day (world/reefstorylife.js). The cat floats here (no swimming state): a floating cat is "high" (over 1 m) and unseen by a watcher.
//   R1 reef-hatchling  Sela's lost hatchling   listen, search, follow, lead          (ending: the hatchling tucks under Sela's flipper; they swim off)
//   R2 reef-camera     The divers' camera      listen, sneak, carry, carry, reach    (ending: the diver's flash)
//   R3 reef-lanterns   The dark lanterns       listen, reach, lead, repeat           (ending: the coral parade)
// Where things are: reefdata.js. What they look like: reefacts.js. Every step is found from where the last one ended by SIGHT (a creature acts, a column of light, a flash); a sound is an extra.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerReefActs } from './reefacts.js';
import {
  SELA_HOME, SELA_LOOP, SELA_TO, HATCH, HATCH_PATH, HATCH_HIDES, HATCH_END, HATCH_HOME, R1_RETRY,
  SPAWN, DEN, MOUTH, SIDE, R2_TO, R2_RETRY, GLASS, CAMERA_AT, DIVER_PIN, DIVER_WHERE,
  LANTERNS, LANTERN_MID, LURE_HATCH, CAVE_MOUTH, CAVE_BACK, CAVE_GLOW, SCHOOL_START, R3_RETRY, PERMS,
} from './reefdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */

registerJobText({
  'reef.job.hatchling.premise': () => phrase('reef.job.hatchling.premise'),
  'reef.job.hatchling.finish': () => phrase('reef.job.hatchling.finish'),
  'reef.job.camera.premise': () => phrase('reef.job.camera.premise'),
  'reef.job.camera.finish': () => phrase('reef.job.camera.finish'),
  'reef.job.lanterns.premise': () => phrase('reef.job.lanterns.premise'),
  'reef.job.lanterns.finish': () => phrase('reef.job.lanterns.finish'),
});
registerReefActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the adopted and critter-style models face -z (reefacts.js turns Sela's proxy)

// =============================================================================================================
// R1: Sela's lost hatchling
// =============================================================================================================
const sela = (extra = {}) => ({ type: 'reef-sela', who: 'sela', at: at2(SELA_LOOP[0]), loop: SELA_LOOP.map(at2), speed: 1.5, ...extra });
const hatchling = (/** @type {JobPoint} */ at, yaw = 0) => ({ type: 'reef-hatchling', who: 'hatch', at: at2(at), yaw });

const HATCHLING = Object.freeze({
  id: 'reef-hatchling', place: 'reef', noticeStill: 0.6, icon: 'sela', premise: 'reef.job.hatchling.premise', finish: 'reef.job.hatchling.finish', ending: 'reef-hatchling-home', cast: [sela(), { type: 'reef-look', who: 'look', at: { x: -4, z: 23 }, turn: -6 }], // Sela circles from the glimpse to the ending; her first view looks at her (a little to one side of the arch's pillars)
  // the Kelp Garden from the sand, then Sela circling at its edge, where the job ends
  glimpse: [
    { x: -3, y: 4.2, z: 32, lookX: -21, lookY: 1.4, lookZ: 16 },
    { x: -2, y: 3.0, z: 25, lookX: -12.5, lookY: 2.0, lookZ: 17 },
  ],
  steps: [
    { // 1. Sela, who always glides slowly over the Sandy Flats, swims fast circles at the edge of the kelp, a column of light over her
      kind: 'listen', where: { x: SELA_TO.x, z: SELA_TO.z, r: 4 },
      handoff: { sight: 'Sela the turtle circles fast at the edge of the Kelp Garden and keeps turning toward the kelp, a pale column of light standing over her', at: at2(SELA_HOME), sound: 'bubble', actor: { who: 'sela', act: 'call' } },
      beacon: { sight: 'a column of light and twinkles over Sela as she circles, rings spreading from her', at: at2(SELA_HOME), shaftScale: 2.2, shaftBoost: 2, sound: 'bubble', actor: { who: 'sela', act: 'call' } },
      notice: { x: SELA_HOME.x, y: 2, z: SELA_HOME.z }, state: 'she is beside Sela at the kelp', stamp: '🐢',
      kidSays: 'The turtle is swimming round and round, fast, and looking at the seaweed! A little fish swims that way too.',
      actors: [{ type: 'reef-lure', who: 'lure', at: at2(LURE_HATCH[0]), route: LURE_HATCH.map(at2), color: 0xc5dd7a, aura: 0xd9f09a }], fx: ['shaft', 'callring'],
    },
    { // 2. Sela stops and stares into the kelp; three clumps rustle with twinkles; the little one peeks out of the last
      kind: 'search', where: { x: -22, z: 16, r: 7 }, items: HATCH.map(at2),
      handoff: { sight: 'Sela swims to the kelp\'s edge, stops and stares at the kelp; a column of light stands over the clump where something small is peeking out', at: at2(HATCH[2]), sound: 'bubble', actor: { who: 'sela', act: 'walkTo', to: at2(SELA_HOME) } },
      beacon: { sight: 'twinkles in the kelp, a small turtle peeking out of the last clump, Sela watching her go', at: at2(HATCH[0]), sound: 'rattle', actor: { who: 'sela', act: 'look' } },
      notice: { x: HATCH[2].x, y: 1, z: HATCH[2].z }, state: 'she has looked in all three clumps of kelp', stamp: '🌿',
      kidSays: 'Something small is peeking out of the seaweed! I look in every clump.',
      actors: [hatchling(HATCH[2])], fx: ['shaft', 'callring'],
    },
    { // 3. the little turtle darts away through the kelp and hides if she rushes; it stops and turns round when she is slow and gentle
      kind: 'follow', where: { x: /** @type {{ x: number, z: number }} */ (HATCH_END).x, z: /** @type {{ x: number, z: number }} */ (HATCH_END).z, r: 1.6 }, retry: at2(R1_RETRY.follow),
      mover: { type: 'follow', path: HATCH_PATH.map(at2), hides: HATCH_HIDES.map(at2), wake: 4.5, lag: 9, speed: 1.4, actor: hatchling(HATCH_PATH[0]) },
      handoff: { sight: 'The little turtle darts out of the kelp and swims away through it, then stops and looks back at her', at: at2(HATCH_PATH[0]), sound: 'bubble', actor: { who: 'hatch', act: 'call' } },
      beacon: { sight: 'twinkles follow the little turtle, a thin column of light over the clearing where it is heading', at: at2(/** @type {import('../../types/jobs.js').XZ} */ (HATCH_PATH[0])), shaft: at2(/** @type {import('../../types/jobs.js').XZ} */ (HATCH_END)), shaftScale: 0.6 },
      notice: { x: HATCH_PATH[0].x, y: 1, z: HATCH_PATH[0].z }, state: 'the little turtle has calmed in the clearing', stamp: '🐾',
      kidSays: 'The little turtle swims away when I rush! I go slowly and it waits for me.',
      fx: ['shaft', 'callring'],
    },
    { // 4. it follows her slowly back to Sela, who waits under a column of light
      kind: 'lead', where: { x: SELA_HOME.x, z: SELA_HOME.z, r: 2.5 },
      mover: { type: 'lead', start: at2(/** @type {import('../../types/jobs.js').XZ} */ (HATCH_END)), home: at2(HATCH_HOME), near: 1.6, far: 6, call: 10, speed: 1.5, actor: hatchling(/** @type {import('../../types/jobs.js').XZ} */ (HATCH_END)) },
      handoff: { sight: 'The little turtle turns to her and waits, and far off Sela stands still under a column of light, calling', at: at2(SELA_HOME), sound: 'bubble', actor: { who: 'sela', act: 'call' } },
      beacon: { sight: 'a column of light over Sela with rings spreading from her; the little turtle swims after the cat', at: at2(SELA_HOME), shaftScale: 1.4, shaftBoost: 2, actor: { who: 'sela', act: 'look' } },
      notice: { x: SELA_HOME.x, y: 2, z: SELA_HOME.z }, state: 'the little turtle is beside Sela', stamp: '💛',
      kidSays: 'Sela is waiting over there! The little turtle swims after me, so I lead it to her.',
      fx: ['shaft', 'callring'],
    },
  ],
});

// =============================================================================================================
// R2: the divers' camera
// =============================================================================================================
const octo = (extra = {}) => ({ type: 'reef-octo', who: 'octo', ...extra });
const MOUTH_AT = at2(MOUTH);

const CAMERA = Object.freeze({
  id: 'reef-camera', place: 'reef', icon: 'camera', premise: 'reef.job.camera.premise', finish: 'reef.job.camera.finish', ending: 'reef-photo', cast: [{ type: 'reef-divers', who: 'divers' }, { type: 'reef-look', who: 'look', at: at2(MOUTH), turn: -18 }], // the divers hover over the sand from the glimpse; her first view looks at the den
  // the octopus's den with a white flash coming from it, then the divers hovering over the sand, where it ends
  glimpse: [
    { x: 18, y: 3.6, z: 8, lookX: 11, lookY: 0.9, lookZ: -6.3 },
    { x: 10, y: 3.4, z: 36, lookX: 5, lookY: 3.0, lookZ: 29 },
  ],
  steps: [
    { // 1. a white flash pulses from the octopus's den; a column of light stands over it
      kind: 'listen', where: { x: R2_TO.x, z: R2_TO.z, r: 3.5 },
      handoff: { sight: 'A white flash pulses from the octopus\'s den, over and over, under a tall column of light', at: at2(MOUTH), sound: 'chime', actor: { who: 'octo', act: 'call' } },
      beacon: { sight: 'a column of light and twinkles over the den, the white flash pulsing from the octopus', at: at2(MOUTH), shaftScale: 2.6, shaftBoost: 2, sound: 'chime', actor: { who: 'octo', act: 'call' } },
      notice: { x: MOUTH.x, y: 1, z: MOUTH.z }, state: 'she is near the octopus\'s den', stamp: '📸',
      kidSays: 'Something is flashing over there, by the rocks!',
      actors: [octo({ camera: true, tower: true })], fx: ['shaft', 'callring', 'reef-trail'], // (the divers hover above the spawn court, look down and swim on toward the den; a trail of bubbles drifts that way)
    },
    { // 2. the octopus watches, holding the camera; a pale fan on the sand shows where it looks; creep up when it looks away, or float over it
      kind: 'sneak', where: { x: SIDE.x, z: SIDE.z, r: 1.3 }, retry: at2(R2_RETRY),
      watcher: { at: at2(DEN), yaws: [DEN.yaw - 0.45, DEN.yaw + 0.45], hold: [3.5, 5.5], depth: 5.5, half: 0.6, hides: [], actor: octo({ camera: true, tower: true }) }, // (the fan starts at the den's middle, 0.9 m behind its mouth: a cat at the mouth is outside the two looks)
      handoff: { sight: 'The octopus holds the camera and looks left, then right, a pale fan on the sand showing where it looks', at: at2(MOUTH), sound: 'bubble', actor: { who: 'octo', act: 'call' } },
      beacon: { sight: 'twinkles at the den\'s mouth, the camera flashing in the octopus\'s arms', at: at2(MOUTH) },
      notice: { x: MOUTH.x, y: 0.9, z: MOUTH.z }, state: 'she is beside the den and the octopus never jetted away', stamp: '🤫',
      kidSays: 'The octopus is holding the camera and watching in front of its den! I creep round to its side, low and slow, or I float over it.',
      fx: ['callring'],
    },
    { // 3. it will not give the camera up; it eyes a glint far off: a piece of sea-glass lies by the sand there (the collectible beside it stays collectible)
      kind: 'carry', item: 'reef-glass', itemKind: 'sea-glass', itemAt: at2(GLASS), autoDrop: true, where: { x: MOUTH.x, z: MOUTH.z, r: 1.9 },
      handoff: { sight: 'The octopus turns its eyes away from her toward a lilac glint far off over the sand, and a column of light stands over it', at: at2(GLASS), shaftScale: 2, shaftBoost: 2, sound: 'chime', actor: { who: 'octo', act: 'show', to: at2(GLASS) } },
      beacon: { sight: 'a column of light and twinkles on the lilac sea-glass; the octopus waits, the camera still flashing', at: at2(GLASS), shaftScale: 2, shaftBoost: 2, actor: { who: 'octo', act: 'show', to: at2(GLASS) } },
      notice: { x: GLASS.x, y: 0.4, z: GLASS.z }, state: 'the sea-glass is at the octopus\'s den', stamp: '🔷',
      kidSays: 'The octopus keeps looking at that shiny lilac glass! I pick it up and take it to the octopus.',
      actors: [octo({ camera: true, reachTo: GLASS })], fx: ['callring', 'lightpool', 'reef-glassbeam'],
    },
    { // 4. the swap: the octopus holds the glass now, and the camera lies on the sand in front of the den
      kind: 'carry', item: 'reef-camera', itemKind: 'camera', itemAt: at2(CAMERA_AT), grab: true, where: { x: CAMERA_AT.x, z: CAMERA_AT.z, r: 1.4 },
      handoff: { sight: 'The octopus takes the sea-glass, holds it up gleaming, and the camera lies flashing on the sand in front of the den', at: at2(CAMERA_AT), sound: 'chime', actor: { who: 'octo', act: 'call' } },
      beacon: { sight: 'twinkles on the camera on the sand, the octopus admiring the glass beside it', at: at2(CAMERA_AT), actor: { who: 'octo', act: 'call' } },
      notice: { x: CAMERA_AT.x, y: 0.3, z: CAMERA_AT.z }, state: 'the camera is in her mouth', stamp: '📷',
      kidSays: 'The octopus swapped! The camera is on the sand, so I pick it up in my mouth.',
      actors: [octo({ glass: true })], fx: ['callring', 'reef-camflash'],
    },
    { // 5. the divers, hovering higher than the sand, wave her up; float up (hold the kick) to them with the camera
      kind: 'reach', holding: 'reef-camera', itemKind: 'camera', itemAt: at2(CAMERA_AT), where: { x: DIVER_WHERE.x, z: DIVER_WHERE.z, y: DIVER_WHERE.y, r: DIVER_WHERE.r }, retry: at2({ x: DIVER_WHERE.x - 6, z: DIVER_WHERE.z - 2 }),
      handoff: { sight: 'Two divers hover high over the sand and wave their arms at her, under a tall column of light', at: { x: DIVER_PIN.x, z: DIVER_PIN.z }, sound: 'bubble' },
      beacon: { sight: 'a column of light over the divers and twinkles high up where they hover, waiting for her to float up', at: { x: DIVER_PIN.x, z: DIVER_PIN.z, y: DIVER_WHERE.y }, shaft: { x: DIVER_PIN.x, z: DIVER_PIN.z }, shaftScale: 1.6, shaftBoost: 2 },
      notice: { x: DIVER_PIN.x, y: 3.4, z: DIVER_PIN.z }, state: 'she has floated up to the divers with the camera', stamp: '🤿',
      kidSays: 'The divers are waving at me from up high! I float up to them with the camera.',
      fx: ['shaft', 'callring', 'reef-column'],
    },
  ],
});

// =============================================================================================================
// R3: the dark lanterns
// =============================================================================================================
const school = (/** @type {JobPoint} */ at, extra = {}) => ({ type: 'reef-school', who: 'school', at: at2(at), yaw: 0, ...extra });
const dark = { type: 'reef-dark', who: 'dark' };

// The order the lanterns light in, a different one each walk (seeded: the room's seed in a room, the place's walk count alone): four touches, no lantern twice in a row.
const R3_STEPS = [
  { // 1. a glow pulses in the Glow Cave's cleft; the three lantern corals are dark
    kind: 'listen', where: { x: CAVE_MOUTH.x, z: CAVE_MOUTH.z, r: 3 },
    handoff: { sight: 'A soft glow pulses from the Glow Cave\'s cleft, under a tall column of light; the lantern corals are dark', at: at2(CAVE_GLOW), sound: 'bubble' },
    beacon: { sight: 'a column of light and twinkles at the cave\'s mouth, the glow pulsing inside', at: at2(CAVE_MOUTH), shaft: at2(CAVE_GLOW), shaftScale: 3, shaftBoost: 2, sound: 'bubble' },
    notice: { x: CAVE_GLOW.x, y: 1, z: CAVE_GLOW.z }, state: 'she is at the mouth of the Glow Cave', stamp: '✨',
    kidSays: 'The lantern lights went out! But there is a glow far over there in the cave.',
    actors: [school(SCHOOL_START, { sleeping: true }), { type: 'reef-lure', who: 'lure', at: at2(SPAWN) }], fx: ['shaft'], // (a glowing fish swims out beside the arch and leads the eye toward the cave)
  },
  { // 2. a sleeping school of glowing fish lies in the cleft; they wake as she comes in
    kind: 'reach', where: { x: CAVE_BACK.x, z: CAVE_BACK.z, r: 1.6 }, retry: at2(R3_RETRY.reach),
    handoff: { sight: 'A dim school of fish lies curled up in the cave, glowing faintly under a column of light', at: at2(SCHOOL_START), sound: 'bubble' },
    beacon: { sight: 'twinkles by the sleeping fish at the back of the cave', at: at2(CAVE_GLOW) },
    notice: { x: SCHOOL_START.x, y: 1.4, z: SCHOOL_START.z }, state: 'she is in the cave and the school is awake', stamp: '🐟',
    kidSays: 'Little glowing fish are asleep in here! They brighten when I come close.',
    actors: [school(SCHOOL_START, { sleeping: true })], fx: ['shaft'],
  },
  { // 3. awake, the school follows her out of the Deep, along the sand, to the dark lanterns
    kind: 'lead', where: { x: LANTERN_MID.x, z: LANTERN_MID.z, r: 2 },
    mover: { type: 'lead', start: at2(SCHOOL_START), home: at2(LANTERN_MID), near: 2.5, far: 6, call: 10, speed: 1.8, actor: school(SCHOOL_START) },
    handoff: { sight: 'The glowing fish wake up in a bright swirl and swim to her', at: at2(SCHOOL_START), sound: 'bubble', actor: { who: 'school', act: 'call' } },
    beacon: { sight: 'the bright school swims after the cat; far away a column of light stands over the dark lanterns', at: at2(SCHOOL_START), shaft: at2(LANTERN_MID), shaftScale: 3, shaftBoost: 2 },
    notice: { x: SCHOOL_START.x, y: 1.4, z: SCHOOL_START.z }, state: 'the school is at the lanterns', stamp: '💛',
    kidSays: 'The glowing fish woke up and swim after me! I lead them to the dark lanterns.',
    fx: ['shaft'],
  },
  { // 4. the school circles the three lantern corals, lighting one after another in an order; she touches them in the same order
    kind: 'repeat', where: { x: LANTERN_MID.x, z: LANTERN_MID.z, r: 6 }, order: [0, 1, 2, 0], points: LANTERNS.map(at2),
    handoff: { sight: 'The glowing school swims from lantern to lantern and each one lights up in its own colour for a moment', at: at2(LANTERN_MID), actor: { who: 'school', act: 'call' } },
    beacon: { sight: 'twinkles on a lantern coral; the glowing fish circle between the three corals', at: at2(LANTERN_MID) },
    notice: { x: LANTERN_MID.x, y: 2, z: LANTERN_MID.z }, state: 'all three lanterns are lit', stamp: '🪸',
    kidSays: 'The fish light the lanterns one by one! I touch them in the same order. If I get it wrong, they go dark and show me again.',
    actors: [school(LANTERN_MID)], fx: ['reef-lanterns'],
  },
];
// the order from the job seed: one of the six arrangements of the three lanterns, then its first again (a fourth touch that is never the same lantern twice running)
const orderFor = (/** @type {number} */ seed) => { const p = PERMS[(seed >>> 0) % PERMS.length]; return [...p, p[0]]; };

const LANTERNS_JOB = Object.freeze({
  id: 'reef-lanterns', place: 'reef', icon: 'lantern', premise: 'reef.job.lanterns.premise', finish: 'reef.job.lanterns.finish', ending: 'reef-parade', cast: [dark, { type: 'reef-look', who: 'look', at: at2(CAVE_GLOW), turn: -10 }], // the corals stay dark from the glimpse until the ending; her first view looks at the cave
  // the glow in the cave first, then the dark lantern corals, where it ends
  glimpse: [
    { x: -31, y: 3.2, z: -27, lookX: -41.5, lookY: 1, lookZ: -37 },
    { x: 8, y: 4.5, z: -6, lookX: 16.8, lookY: 2.6, lookZ: -17.2 },
  ],
  steps: R3_STEPS,
  /** @param {number} seed */
  resolve(seed) { return { ...LANTERNS_JOB, resolve: undefined, steps: R3_STEPS.map((s) => (s.kind === 'repeat' ? { ...s, order: orderFor(seed) } : s)) }; },
});

export const RECIPES = Object.freeze([HATCHLING, CAMERA, LANTERNS_JOB]);
