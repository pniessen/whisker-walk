// =============================================================================
// PLACE JOBS, THE FAIRGROUND: THE THREE JOBS (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   fair-juggler   The show starts soon   listen, search (two pins by the stalls and the teacups), reach (the helter-skelter's gallery, six hops), carry (the pin down the slide, to the field)
//   fair-fortune   The rolled-away ball   listen (the teller at her empty stand), hunt (the ball down the midway), carry (back to the stand)
//   fair-tune      The lost tune          listen, repeat (four colour posts round the merry-go-round), sneak (the shy music box)
// Where things are: fairdata.js. What they look like and do: fairacts.js. Every step is found from where the last one ended by SIGHT: the juggler is in the middle of the midway, in view from the spawn,
// juggling a pin, and turns and calls toward the first pin's glint; the pins glint in the grass; a gull cries on the helter-skelter's gallery beside the last pin while the juggler hurries off across the
// fair toward the field, looking up at the tower; the pin tumbles down the slide, and the juggler waves from the field. The job id is "fair-juggler" (the id must start with the place id and a dash).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerFairActs } from './fairacts.js';
import { registerFairProps } from './fairprops.js';
import { SPAWN, JUGGLER, LISTEN, PIN1, PIN2, SEARCH_AT, GALLERY, RAIL_PIN, GULL, STAIRS, RETRY_REACH, MAT, WAIT, STAGE, STAGE_STAND, WALK1, WALK2,
  STAND, TELLER, TENT_CUE, TENT_LISTEN, DROP, MIDWAY_LOOK, BALL_SPOTS, BALL_HUNT,
  MGR_SOUTH, BOX, BOX_STAND, BOX_RETRY, POSTS, TUNE_ORDER, TUNE_AREA, POST_COLOURS } from './fairdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'fair.job.juggler.premise': () => phrase('fair.job.juggler.premise'),
  'fair.job.juggler.finish': () => phrase('fair.job.juggler.finish'),
  'fair.job.fortune.premise': () => phrase('fair.job.fortune.premise'),
  'fair.job.fortune.finish': () => phrase('fair.job.fortune.finish'),
  'fair.job.tune.premise': () => phrase('fair.job.tune.premise'),
  'fair.job.tune.finish': () => phrase('fair.job.tune.finish'),
});
registerFairActs();
registerFairProps();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the person and critter models face -z
const juggler = () => ({ type: 'fair-juggler', who: 'juggler', at: at2(JUGGLER), yaw: yawFacing(JUGGLER, SPAWN), pins: 1 });
const gull = () => ({ type: 'fair-gull', who: 'gull', at: { x: GULL.x, y: GULL.y, z: GULL.z }, yaw: yawFacing(GULL, STAGE) });
const TOWER_TOP = { x: GALLERY.x, y: GALLERY.y + 0.8, z: GALLERY.z }; // where the juggler looks up to
const GO_WAIT = { ...at2(WAIT), via: WALK1.map(at2), then: { x: PIN2.x, y: 0.3, z: PIN2.z } }; // ahead of her, to stand by the second pin
const RUN = { ...at2(STAGE), via: WALK2.map(at2), then: TOWER_TOP, append: true }; // on, to the field

const JUGGLE = Object.freeze({
  id: 'fair-juggler', place: 'fair', noticeR: 5, noticeStill: 0.6, icon: 'pin', premise: 'fair.job.juggler.premise', finish: 'fair.job.juggler.finish', ending: 'fair-show',
  cast: [juggler()], // the juggler stands on the midway from the glimpse on, and he is the one who hurries off to the field
  // the gallery of the helter-skelter, where the last pin is, then the juggler on the midway, where the job begins
  glimpse: [
    { x: -17, y: 6, z: -21, lookX: GALLERY.x, lookY: 7, lookZ: GALLERY.z },
    { x: 0, y: 2.5, z: 46.4, lookX: JUGGLER.x, lookY: 1.4, lookZ: JUGGLER.z },
  ],
  steps: [
    { // 1. up the midway a juggler juggles one pin, looks at her, then stops, calls, and turns to look at a glint in the grass by the stalls
      kind: 'listen', where: { x: LISTEN.x, z: LISTEN.z, r: LISTEN.r },
      handoff: { sight: 'A juggler on the midway ahead juggles a single pin, and watches her come in under the gate', at: at2(JUGGLER), actor: { who: 'juggler', act: 'look' } },
      beacon: { sight: 'the juggler stops, waves and turns to look at a twinkling pin lying in the grass by the stalls, pale rings spreading from him as he calls', at: at2(PIN1), sound: 'chime', actor: { who: 'juggler', act: 'show', to: at2(PIN1) }, spot: [{ ...at2(JUGGLER), h: 9 }, { ...at2(PIN1), h: 4 }, { ...at2(PIN2), h: 4 }] }, // (spot: a tall column on him, seen from the gate, and one on each lost pin)
      notice: { x: JUGGLER.x, y: 1.4, z: JUGGLER.z }, state: 'she is beside the juggler', stamp: '🤹',
      kidSays: 'A juggler only has one pin left! He is looking at something shiny in the grass over there.',
      fx: ['fair-glints', 'callring', 'spot', 'clearzone'],
    },
    { // 2. two lost pins: one by the stalls, one by the teacups, each a glint in the grass
      kind: 'search', where: { x: SEARCH_AT.x, z: SEARCH_AT.z, r: SEARCH_AT.r }, items: [at2(PIN1), at2(PIN2)], give: { who: 'juggler', item: 'fair-pin', kind: 'pin', r: 2.2 }, // each pin goes into her mouth and is given to the juggler (he juggles one more)
     
      handoff: { sight: 'The juggler waves both arms at the twinkling pin on the path, then hurries off down the midway and round the plaza', at: at2(PIN1), sound: 'call', actor: { who: 'juggler', act: 'walkTo', to: GO_WAIT } },
      beacon: { sight: 'far off by the teacups the juggler stops and looks down at a second twinkling pin in the grass, with a small chime from it', at: at2(PIN2), sound: 'chime', path: [at2(JUGGLER), at2(PIN1)] },
      notice: { x: PIN1.x, y: 0.3, z: PIN1.z }, state: 'she has found both pins in the grass', stamp: '🔍',
      kidSays: 'Little pins are lying in the grass, glittering! I find both of them.',
      fx: ['fair-pins', 'callring', 'spot', 'wisp', 'clearzone'], // (spot: a column on each pin still lying; wisp: motes from the juggler toward the first pin)
    },
    { // 3. a gull cries on the helter-skelter's gallery beside the last pin; the juggler hurries off to the field, looking up at the tower; she climbs the stairs inside (six hops)
      kind: 'reach', where: { x: GALLERY.x, z: GALLERY.z, y: GALLERY.y, r: 1.6 }, retry: at2(RETRY_REACH),
      handoff: { sight: 'The juggler hurries off across the fair toward the field, and a gull cries from the very top of the striped tower', at: { x: RAIL_PIN.x, z: RAIL_PIN.z }, sound: 'gull', actor: { who: 'juggler', act: 'walkTo', to: RUN } },
      beacon: { sight: 'a gull on the tower top crying beside a twinkling pin, pale rings spreading from it, and glowing steps up the inside of the tower', at: { x: RAIL_PIN.x, y: RAIL_PIN.y + 0.2, z: RAIL_PIN.z }, sound: 'gull', stairs: STAIRS.map((p) => ({ ...p })), actor: { who: 'gull', act: 'call' } },
      notice: { x: RAIL_PIN.x, y: RAIL_PIN.y, z: RAIL_PIN.z }, state: 'she is at the very top of the helter-skelter, by the gull and the pin', stamp: '🧗',
      kidSays: 'A gull is shouting at the very top of the tower, right by the last pin! I climb the stairs inside.',
      actors: [gull()], fx: ['fair-rail', 'stairglow', 'callring', 'clearzone'],
    },
    { // 4. the pin tumbles down the slide to the mat; she picks it up and carries it across the fair to the juggler, who waves from the field
      kind: 'carry', item: 'fair-pin', itemKind: 'pin', itemAt: at2(MAT), autoDrop: true, where: { x: STAGE_STAND.x, z: STAGE_STAND.z, r: STAGE_STAND.r },
      handoff: { sight: 'The pin rolls off the gallery and tumbles round and round the slide, and far off in the field the juggler waves both arms', at: at2(MAT), sound: 'call', actor: { who: 'juggler', act: 'call' } },
      beacon: { sight: 'a twinkle where the slide ends, and the juggler waiting in the open field, waving to her', at: at2(MAT), actor: { who: 'juggler', act: 'look' } },
      notice: { x: MAT.x, y: 0.3, z: MAT.z }, state: 'the pin is back with the juggler', stamp: '🎪',
      kidSays: 'The pin slid all the way down! I pick it up and carry it over to the juggler waiting in the field.',
      fx: ['fair-slide', 'callring', 'clearzone'],
    },
  ],
});

// ---- the fortune teller's ball -----------------------------------------------------------------------------------------------
const teller = () => ({ type: 'fair-teller', who: 'teller', at: at2(TELLER), yaw: yawFacing(TELLER, STAND) });
const ballAt = () => ({ type: 'fair-ball', who: 'ball', at: at2(BALL_SPOTS[0]) }); // it has rolled away already: she sees it glinting on the path

const FORTUNE_STEPS = Object.freeze([
  { // 1. the teller peers at her empty stand, then down the midway where a ball glints
    kind: 'listen', where: { x: TENT_LISTEN.x, z: TENT_LISTEN.z, r: TENT_LISTEN.r },
    handoff: { sight: 'A fortune teller stands by a stand with nothing on it, looks at it and then away down the midway', at: at2(TENT_CUE), sound: 'call', actor: { who: 'teller', act: 'look' } },
    beacon: { sight: 'a pale ring spreads round the empty stand in the tent, and a ball glints on the path outside', at: at2(TENT_CUE), sound: 'chime' },
    notice: { x: STAND.x, y: STAND.y, z: STAND.z }, state: 'she is at the tent with the empty stand', stamp: '🔮',
    kidSays: 'The lady in the tent is looking at an empty stand, and then she looks away down the path!',
    fx: ['fair-stand-ring', 'clearzone'],
  },
  { // 2. the ball rolls and bounces away ahead of her; she pounces on it
    kind: 'hunt', where: { x: BALL_HUNT.x, z: BALL_HUNT.z, r: BALL_HUNT.r }, retry: at2(TENT_LISTEN),
    mover: { type: 'flee', spots: BALL_SPOTS.map(at2), spook: 2.6, speed: 1.8, actor: { who: 'ball' } },
    handoff: { sight: 'The ball glints and rolls off down the path ahead of her, chiming at every bounce', at: at2(BALL_SPOTS[0]), sound: 'chime' },
    beacon: { sight: 'a twinkle on the rolling ball, bouncing along the midway', at: at2(BALL_SPOTS[0]) },
    notice: { x: BALL_SPOTS[0].x, y: 0.4, z: BALL_SPOTS[0].z }, state: 'she has caught the ball', stamp: '✨',
    kidSays: 'The shiny ball is rolling away! I chase it and pounce on it.',
    fx: ['fair-ball-glint', 'clearzone'],
  },
  { // 3. back to the tent: the ball goes down in the glow before the stand
    kind: 'carry', item: 'fair-ball', itemKind: 'egg', itemAt: at2(BALL_SPOTS[0]), autoDrop: true, where: { x: DROP.x, z: DROP.z, r: DROP.r },
    handoff: { sight: 'The fortune teller waves both hands from her tent', at: at2(TENT_CUE), sound: 'call', actor: { who: 'teller', act: 'show' } },
    beacon: { sight: 'a pool of light before the table and rings round the empty stand, the teller waiting with her hands out', at: at2(TENT_CUE), pools: [{ x: DROP.x, z: DROP.z, r: DROP.r }] },
    notice: { x: STAND.x, y: STAND.y, z: STAND.z }, state: 'the ball is back on the stand', stamp: '🏠',
    kidSays: 'The lady holds out her hands. I carry the ball back to the glow in her tent.',
    fx: ['fair-ball-item', 'lightpool', 'fair-stand-ring', 'clearzone'],
  },
]);
const FORTUNE_JOB = Object.freeze({
  id: 'fair-fortune', place: 'fair', icon: 'ball', premise: 'fair.job.fortune.premise', finish: 'fair.job.fortune.finish', ending: 'fair-ball-home',
  cast: [teller(), ballAt()],
  // the tent with its empty stand, then the ball down the path
  glimpse: [
    { x: 11, y: 2.6, z: 31.6, lookX: STAND.x, lookY: 1, lookZ: STAND.z },
    { x: 16, y: 4, z: 36, lookX: MIDWAY_LOOK.x, lookY: 0.4, lookZ: MIDWAY_LOOK.z },
  ],
  steps: FORTUNE_STEPS,
});
// The carry step's itemAt moves to where the ball was caught: each walk gets its own copy to move.
const FORTUNE = Object.freeze({ ...FORTUNE_JOB, resolve: () => ({ ...FORTUNE_JOB, steps: FORTUNE_STEPS.map((s) => (s.kind === 'carry' ? { ...s, itemAt: at2(/** @type {import('../../types/jobs.js').XZ} */ (s.itemAt)) } : s)) }) });

// ---- the music box's lost tune -----------------------------------------------------------------------------------------------
const post = (/** @type {number} */ i) => ({ type: 'fair-post', who: `post${i}`, index: i, at: at2(POSTS[i]) });
const TUNE = Object.freeze({
  signal: Object.freeze({ hush: true }), signalWhen: 'unfixed', id: 'fair-tune', place: 'fair', noticeStill: 0.6, icon: 'music', premise: 'fair.job.tune.premise', finish: 'fair.job.tune.finish', ending: 'fair-tune-home',
  cast: [post(0), post(1), post(2), post(3)],
  // the stuttering box, then the posts round the ride
  glimpse: [
    { x: 5, y: 3.2, z: -13, lookX: BOX.x, lookY: 0.9, lookZ: BOX.z },
    { x: 0, y: 6.5, z: 16, lookX: 0, lookY: 1, lookZ: 2 },
  ],
  steps: [
    { // 1. by the merry-go-round: the box behind it stutters on three notes
      kind: 'listen', where: { x: MGR_SOUTH.x, z: MGR_SOUTH.z, r: MGR_SOUTH.r },
      handoff: { sight: 'Three broken notes stutter from behind the merry-go-round, and four coloured posts stand round it', at: at2(MGR_SOUTH), sound: 'chime' },
      beacon: { sight: 'a column of light by the ride while the box behind it stutters', at: at2(MGR_SOUTH), spot: [{ ...at2(MGR_SOUTH), h: 6 }] },
      notice: { x: BOX.x, y: 1, z: BOX.z }, state: 'she is beside the merry-go-round', stamp: '🎵',
      kidSays: 'Something behind the merry-go-round is playing a broken tune. I go and listen.',
      fx: ['fair-broken-tune', 'spot', 'clearzone'],
    },
    { // 2. the posts light in turn with a note each; she touches them in the same order
      kind: 'repeat', colors: POST_COLOURS, showHeight: 8, where: { x: TUNE_AREA.x, z: TUNE_AREA.z, r: TUNE_AREA.r }, order: [...TUNE_ORDER], points: POSTS.map(at2),
      handoff: { sight: 'The coloured posts light one after another, a note with each', at: at2(POSTS[TUNE_ORDER[0]]), sound: 'chime' },
      beacon: { sight: 'the lamps on the posts glow in the order of the tune, over and over', at: at2(POSTS[TUNE_ORDER[0]]) },
      notice: { x: POSTS[TUNE_ORDER[0]].x, y: 1.6, z: POSTS[TUNE_ORDER[0]].z }, state: 'she has touched the posts in the right order', stamp: '🎹',
      kidSays: 'The lamps light up in turn! I walk to the posts in the same order.',
      fx: ['fair-lamps', 'clearzone'],
    },
    { // 3. the box plays only for a quiet cat: creep up (running makes it stutter and puts her back)
      kind: 'sneak', where: { x: BOX_STAND.x, z: BOX_STAND.z, r: BOX_STAND.r }, retry: at2(BOX_RETRY),
      handoff: { sight: 'The little music box behind the ride shivers and glows, shy', at: at2(BOX), sound: 'chime' },
      beacon: { sight: 'a soft glow on the box and a pool of light in front of it; it wobbles if a cat runs up', at: at2(BOX_STAND), pools: [{ x: BOX_STAND.x, z: BOX_STAND.z, r: 1.1 }] },
      notice: { x: BOX.x, y: 1.2, z: BOX.z }, state: 'she crept up and the tune is playing', stamp: '🤫',
      kidSays: 'The little box is shy. I creep up very quietly so it can play.',
      fx: ['fair-shy-box', 'lightpool', 'clearzone'],
    },
  ],
});

export const RECIPES = Object.freeze([JUGGLE, FORTUNE, TUNE]);
