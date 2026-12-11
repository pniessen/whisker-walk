// =============================================================================
// PLACE JOBS, THE ROOFTOPS: THE THREE JOBS (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   roofs-pigeon  The youngest pigeon   listen (the white guide pigeon hops from the alley to the bin and the shed roof), follow (it hops roof to roof to the clock tower), reach (the chick on the belfry), lead (the chick follows her home to the pigeon loft)
//   roofs-kite     The snagged kite      listen, reach (the ridge by its stack), hunt (gusts along the ridge), carry (to the front eave, a child below)
//   roofs-chimneys Follow-the-leader     listen, repeat (three chimneys in the pigeons' order), follow (to the warm stack)
// Where things are: roofsdata.js. What the birds look like and do: roofsacts.js. Every step is found from where the last one ended by SIGHT, and the one that shows it is a CHARACTER:
// the white guide pigeon waits in the alley 4.7 m from the spawn, calls, and hops up to the bin; at the clock tower it flies up onto the belfry's edge and calls over a lost chick that cheeps in rings
// of pale light; and on the way home it flies on ahead across the warehouse roof to the loft. No light pillar anywhere; one set of stair twinkles (the belfry's climb, hidden from below).
// The Rooftops' own flock guide sits out on a job walk (world: roofslife.js), so there is never a second white pigeon. No Long Leap is needed anywhere on the way.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerRoofsActs } from './roofsacts.js';
import { registerRoofsProps } from './roofsprops.js';
import {
  GUIDE_START, SHED_ROOF, ROUTE_SHED, TOWER_PATH, TOWER_FOOT, TOWER_RETRY, BELFRY_Y, CHICK_START, GUIDE_BELFRY, STAIR_BELFRY,
  LOFT_Y, CHICK_HOME, GUIDE_LOFT, ROUTE_HOME,
  KITE_STACK, KITE_NOTICE, KITE_LISTEN, KITE_REACH, KITE_RETRY, KITE_STAIRS, KITE_RUN, EAVE, KITE_CHILD,
  CHIMNEY_STACKS, CHIMNEY_ORDER, CHIMNEY_LISTEN, WARM_STACK, LEADER_PATH, LEADER_RETRY,
  THIMBLE, LL_RIM, LL_NOTICE, LL_GUIDE_START, LL_DROP, LL_PERCH, LL_PATH, LL_START, HOME_RETRY,
} from './roofsdata.js';

registerJobText({
  'roofs.job.pigeon.premise': () => phrase('roofs.job.pigeon.premise'),
  'roofs.job.pigeon.finish': () => phrase('roofs.job.pigeon.finish'),
  'roofs.job.kite.premise': () => phrase('roofs.job.kite.premise'),
  'roofs.job.kite.finish': () => phrase('roofs.job.kite.finish'),
  'roofs.job.chimneys.premise': () => phrase('roofs.job.chimneys.premise'),
  'roofs.job.chimneys.finish': () => phrase('roofs.job.chimneys.finish'),
  'roofs.job.longleap.premise': () => phrase('roofs.job.longleap.premise'),
  'roofs.job.longleap.finish': () => phrase('roofs.job.longleap.finish'),
});
registerRoofsActs();
registerRoofsProps();
// The kite job's child needs the people kit, which the Rooftops' own pack does not carry (places/registry.js loads it for a job walk).
export const NEEDS_PEOPLE = true;

const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
const at3 = (/** @type {{ x: number, y: number, z: number }} */ p) => ({ x: p.x, y: p.y, z: p.z });
const whitePigeon = () => ({ type: 'roofs-pigeon', who: 'guide', look: 'guide', at: at3(GUIDE_START), yaw: Math.PI, path: TOWER_PATH.map(at3), routes: { shed: ROUTE_SHED.map(at3), home: ROUTE_HOME.map(at3) } });
const lostChick = () => ({ type: 'roofs-pigeon', who: 'chick', look: 'chick', at: at3(CHICK_START), yaw: Math.PI });

const JOB = Object.freeze({
  id: 'roofs-pigeon', place: 'roofs', noticeR: 1.5, noticeStill: 1, icon: 'chick', premise: 'roofs.job.pigeon.premise', finish: 'roofs.job.pigeon.finish', ending: 'roofs-coo',
  cast: [whitePigeon(), lostChick()], // the white guide waits in the alley from the glimpse on; the chick sits on the belfry (out of sight from below) until she reaches it
  // the guide in the alley, then the chick on the clock tower, then the pigeon loft, where the job ends
  glimpse: [
    { x: 3, y: 2.8, z: 44.5, lookX: GUIDE_START.x, lookY: 0.5, lookZ: GUIDE_START.z },
    { x: 14, y: 17.5, z: -8, lookX: CHICK_START.x, lookY: BELFRY_Y + 0.4, lookZ: CHICK_START.z },
    { x: -20, y: 16.5, z: -33, lookX: GUIDE_LOFT.x, lookY: LOFT_Y + 0.6, lookZ: GUIDE_LOFT.z },
  ],
  steps: [
    { // 1. the white pigeon in the alley coos, then hops up onto the bin lid; the shed roof is the next hop (it waits for her each time)
      kind: 'listen', where: { x: SHED_ROOF.x, z: SHED_ROOF.z, r: SHED_ROOF.r },
      handoff: { sight: 'The white pigeon coos in the alley, looking at her', at: at3(GUIDE_START), sound: 'call', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'it flutters onto the bin lid, then the shed roof', at: at3(ROUTE_SHED[0]), sound: 'call', actor: { who: 'guide', act: 'walkTo', to: { ...at2(ROUTE_SHED[1]), route: 'shed' } } },
      notice: { x: GUIDE_START.x, y: 0.6, z: GUIDE_START.z }, state: 'she is up on the shed roof, and the white pigeon is on it with her', stamp: '🕊️',
      kidSays: 'A white pigeon is cooing at me, and it flutters up to the bin and the shed roof! I climb up after it.',
      fx: ['callring'],
    },
    { // 2. it hops roof to roof, plank to pipe to ridge to chimney, and waits whenever she falls behind; it stops on the clock tower's first ring
      kind: 'follow', where: { x: TOWER_FOOT.x, y: TOWER_FOOT.y, z: TOWER_FOOT.z, r: 3 }, retry: TOWER_RETRY,
      mover: { type: 'follow', path: TOWER_PATH.map((p) => ({ x: p.x, z: p.z, stop: 1.2 })), wake: 12, lag: 13, speed: 3.8, actor: { who: 'guide' } },
      handoff: { sight: 'it coos from the shed roof and flies on', at: at3(TOWER_PATH[0]), sound: 'call', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'rings from the white pigeon as it hops from roof to roof', at: at3(TOWER_PATH[1]), sound: 'call', actor: { who: 'guide', act: 'look' } },
      notice: { x: TOWER_PATH[0].x, y: TOWER_PATH[0].y + 0.6, z: TOWER_PATH[0].z }, state: 'she is on the clock tower, beside the white pigeon', stamp: '🏙️',
      kidSays: 'The white pigeon hops from roof to roof, and waits when I fall behind. I follow it all the way to the clock tower!',
      fx: ['callring', 'spot'], // (spot: a slim column of light that rides the guide, so it is seen from afar and stays lit on the first ring)
    },
    { // 3. the pigeon flies up onto the belfry's edge and calls; a small chick cheeps up there, rings of light spreading from it; twinkles climb the belfry's one climb
      kind: 'reach', where: { x: CHICK_START.x, y: BELFRY_Y, z: CHICK_START.z, r: 1.5 }, retry: at2(TOWER_FOOT),
      handoff: { sight: 'The white pigeon calls from the edge of the belfry', at: at3(GUIDE_BELFRY), sound: 'squeak', actor: { who: 'guide', act: 'walkTo', to: at3(GUIDE_BELFRY) } },
      beacon: { sight: 'rings from a chick on the belfry, twinkles up the one way', at: at3(CHICK_START), stairs: STAIR_BELFRY.map(at3), sound: 'squeak', actor: { who: 'chick', act: 'call' }, beckon: 'chick' },
      notice: { x: GUIDE_BELFRY.x, y: GUIDE_BELFRY.y + 0.6, z: GUIDE_BELFRY.z }, state: 'she is on the belfry beside the little chick', stamp: '🐥',
      kidSays: 'The white pigeon is on the belfry calling, and a little chick is cheeping up there! I climb up to it.',
      fx: ['beckon', 'stairglow'], // (beckon: the chick waves, hops and cheeps toward her under a column of light, again and again)
    },
    { // 4. the chick follows her down and along the warehouse roof; the white pigeon flies on ahead, perch by perch, to the pigeon loft, where the other pigeons coo
      kind: 'lead', where: { x: CHICK_HOME.x, y: LOFT_Y, z: CHICK_HOME.z, r: 3 },
      mover: { type: 'lead', start: at2(CHICK_START), home: at2(CHICK_HOME), near: 1.3, far: 8, call: 14, speed: 3.4, actor: { who: 'chick' } },
      handoff: { sight: 'The chick hops down; the white pigeon flies off west', at: at3(ROUTE_HOME[0]), sound: 'call', actor: { who: 'guide', act: 'walkTo', to: { ...at2(ROUTE_HOME[0]), route: 'home' } } },
      beacon: { sight: 'the white pigeon hops on toward the loft', at: at3(GUIDE_LOFT), sound: 'call', actor: { who: 'guide', act: 'look' }, path: [at3(CHICK_START), ...ROUTE_HOME.map(at3)] },
      notice: { x: GUIDE_LOFT.x, y: LOFT_Y + 0.5, z: GUIDE_LOFT.z }, state: 'the little chick is on the pigeon loft, home', stamp: '🏠',
      kidSays: 'The chick hops after me, and the white pigeon flies ahead toward the pigeon loft! I lead the chick home.',
      fx: ['callring', 'wisp'], // (wisp: motes streaming from the chick along the warehouse roof toward the loft)
    },
  ],
});

// ---- the snagged kite -----------------------------------------------------------------------------------------------------------
const KITE_NOTICE_UP = Object.freeze({ x: KITE_NOTICE.x, y: 6.6, z: KITE_NOTICE.z }); // on the roof terrace, where the motes set off
const kite = () => ({ type: 'roofs-kite', who: 'kite', at: at3(KITE_STACK) });
const waver = () => ({ type: 'roofs-child', who: 'child', at: at3(KITE_CHILD) });

const KITE_JOB = Object.freeze({
  signal: Object.freeze({ lookUp: KITE_STACK }), // the Rooftops' own pigeons look up at it (roofslife.js)
  trouble: Object.freeze({ type: 'roofs-kite', at: at3(KITE_STACK) }), // the kite itself on its chimney while it waits, so there is something to look up at
  id: 'roofs-kite', place: 'roofs', noticeAt: KITE_NOTICE, noticeY: 6, noticeR: 5.5, noticeStill: 0.6, also: Object.freeze({ type: 'job-beam', height: 14 }), icon: 'flag', premise: 'roofs.job.kite.premise', finish: 'roofs.job.kite.finish', ending: 'roofs-kite-down',
  cast: [kite(), waver()], // the kite tugs on its chimney and the child waits below from the glimpse on
  // the kite on the stack, then the child under the front eave
  glimpse: [
    { x: 15, y: 11.5, z: 17, lookX: KITE_STACK.x, lookY: 8.8, lookZ: KITE_STACK.z },
    { x: 8, y: 3, z: -9, lookX: KITE_CHILD.x, lookY: -2, lookZ: KITE_CHILD.z },
  ],
  steps: [
    { // 1. a kite's string whistles and its tail flaps on a far chimney
      kind: 'listen', where: { x: KITE_LISTEN.x, z: KITE_LISTEN.z, r: KITE_LISTEN.r },
      handoff: { sight: 'A bright kite flaps and whistles on a chimney', at: at3(KITE_STACK), sound: 'rattle' },
      beacon: { sight: 'a column of light on the kite, motes up to the ridge', at: at3(KITE_STAIRS[1]), stairs: KITE_STAIRS.map(at3), path: [KITE_NOTICE_UP, at3(KITE_STAIRS[2]), at3(KITE_STACK)], spot: [{ ...at3(KITE_STACK), h: 8 }] },
      notice: { x: KITE_STACK.x, y: 9, z: KITE_STACK.z }, state: 'she is on the roof terrace under the ridge', stamp: '🪁',
      kidSays: 'A kite is stuck up on a chimney, flapping and whistling! I go to the roof under it.',
      fx: ['stairglow', 'wisp', 'spot', 'clearzone'],
    },
    { // 2. up to the chimney stack and along the ridge to the kite
      kind: 'reach', where: { x: KITE_REACH.x, z: KITE_REACH.z, y: KITE_REACH.y, r: KITE_REACH.r }, retry: at2(KITE_RETRY),
      handoff: { sight: 'The kite tugs harder on its chimney and whistles', at: at3(KITE_STACK), sound: 'rattle' },
      beacon: { sight: 'twinkles climb to the chimney stack and the ridge leads along to the kite', at: at3(KITE_STACK), stairs: KITE_STAIRS.map(at3) },
      notice: { x: KITE_STACK.x, y: 9, z: KITE_STACK.z }, state: 'she is on the ridge beside the kite', stamp: '🧗',
      kidSays: 'I climb up to the chimney and walk along the ridge to the kite.',
      fx: ['stairglow', 'clearzone'],
    },
    { // 3. a gust frees it; it skitters along the ridge in gusts until it is caught on the end stack
      kind: 'hunt', where: { x: KITE_RUN[3].x, z: KITE_RUN[3].z, y: KITE_RUN[3].y, r: 1.5 }, retry: at2(KITE_RETRY),
      mover: { type: 'flee', spots: KITE_RUN.map(at2), actor: { who: 'kite' } },
      handoff: { sight: 'A gust tugs the kite free and it skips away along the ridge, whistling', at: at3(KITE_RUN[0]), sound: 'rattle' },
      beacon: { sight: 'a twinkle where the kite lands next, each gust a little further downwind', at: at3(KITE_RUN[3]) },
      notice: { x: KITE_RUN[0].x, y: 8.9, z: KITE_RUN[0].z }, state: 'she has pinned the kite', stamp: '💨',
      kidSays: 'The wind pushes the kite along the ridge! I follow until I can pin it.',
      fx: ['roofs-gust', 'clearzone'],
    },
    { // 4. down to the front eave, where a child waves up from the pavement
      kind: 'carry', item: 'roofs-kite-item', itemKind: 'kite', itemAt: at2(KITE_RUN[3]), autoDrop: true, where: { x: EAVE.x, z: EAVE.z, y: EAVE.y, r: EAVE.r },
      handoff: { sight: 'A child waves from the pavement below', at: at3(KITE_CHILD), sound: 'call' },
      beacon: { sight: 'a pool of light over the waving child', at: { x: EAVE.x, y: EAVE.y, z: EAVE.z }, pools: [{ x: EAVE.x, z: EAVE.z, r: EAVE.r }] },
      notice: { x: KITE_CHILD.x, y: -2, z: KITE_CHILD.z }, state: 'the kite has gone down to the child', stamp: '🏠',
      kidSays: 'Someone small is waving from the street! I carry the kite to the glowing edge.',
      fx: ['roofs-kite-taken', 'lightpool', 'beckon', 'clearzone'],
    },
  ],
});

// Each walk gets its own copy of the carry step's itemAt: the fx moves it to where the kite was pinned.
// @ts-expect-error itemAt is optional on the other step kinds; a recipe's function source is part of the jobs key (test/jobskey.test.js), so the line stays as it was
const KITE = Object.freeze({ ...KITE_JOB, resolve: () => ({ ...KITE_JOB, steps: KITE_JOB.steps.map((s) => (s.kind === 'carry' ? { ...s, itemAt: at2(s.itemAt) } : s)) }) });

// ---- follow-the-leader across the chimneys ---------------------------------------------------------------------------------------
const flockBird = (/** @type {number} */ i) => ({ type: 'roofs-pigeon', who: `p${i}`, look: 'flock', at: at3(CHIMNEY_STACKS[i]), yaw: Math.PI, ...(i === 2 ? { path: LEADER_PATH.map(at3) } : {}) });

const CHIMNEYS = Object.freeze({
  id: 'roofs-chimneys', place: 'roofs', noticeAt: Object.freeze({ x: -11, z: 8.5 }), noticeY: 6, noticeR: 5, noticeStill: 0.6, also: Object.freeze({ type: 'job-beam', height: 12 }), icon: 'chick', premise: 'roofs.job.chimneys.premise', finish: 'roofs.job.chimneys.finish', ending: 'roofs-smoke-ring',
  cast: [flockBird(0), flockBird(1), flockBird(2)],
  // the three chimneys with their pigeons, then the warm stack where it ends
  glimpse: [
    { x: -15, y: 14, z: 27, lookX: -15, lookY: 8.1, lookZ: 7.5 },
    { x: -6, y: 11, z: 17, lookX: WARM_STACK.x, lookY: 8.8, lookZ: WARM_STACK.z },
  ],
  steps: [
    { // 1. pigeons coo on the ridge, and one fluffs up on a chimney with a wisp of smoke
      kind: 'listen', where: { x: CHIMNEY_LISTEN.x, z: CHIMNEY_LISTEN.z, r: CHIMNEY_LISTEN.r },
      handoff: { sight: 'A pigeon puffs smoke on a chimney', at: at3(CHIMNEY_STACKS[1]), sound: 'call', actor: { who: 'p1', act: 'call' } },
      beacon: { sight: 'a column of light on it, motes along the ridge', at: at3(CHIMNEY_STACKS[1]), spot: [{ ...at3(CHIMNEY_STACKS[1]), h: 7 }], path: [at3({ x: -9.9, y: 8.1, z: 7.5 }), at3(CHIMNEY_STACKS[1])] },
      notice: { x: CHIMNEY_STACKS[1].x, y: 8.6, z: CHIMNEY_STACKS[1].z }, state: 'she is by the puffing chimney', stamp: '🕊️',
      kidSays: 'A pigeon is puffing smoke on a chimney! I go up to see.',
      fx: ['roofs-one-smoke', 'wisp', 'spot', 'clearzone'],
    },
    { // 2. three pigeons, three chimneys, one after another; she stands by each in the same order
      kind: 'repeat', showHeight: 5, where: { x: CHIMNEY_STACKS[CHIMNEY_ORDER[0]].x, z: CHIMNEY_STACKS[CHIMNEY_ORDER[0]].z, r: 3 }, order: [...CHIMNEY_ORDER], points: CHIMNEY_STACKS.map(at2),
      handoff: { sight: 'The pigeons flutter in turn, each puffing', at: at3(CHIMNEY_STACKS[CHIMNEY_ORDER[0]]), sound: 'call' },
      beacon: { sight: 'one column of light after another, in order', at: at3(CHIMNEY_STACKS[CHIMNEY_ORDER[0]]) },
      notice: { x: CHIMNEY_STACKS[CHIMNEY_ORDER[0]].x, y: 8.8, z: CHIMNEY_STACKS[CHIMNEY_ORDER[0]].z }, state: 'she has stood by all three chimneys in order', stamp: '💨',
      kidSays: 'The chimneys puff one after another. I go and stand by them in the same order!',
      fx: ['roofs-smoke-show', 'clearzone'],
    },
    { // 3. the last pigeon hops on along the ridge to the warm chimney, waiting for her
      kind: 'follow', where: { x: WARM_STACK.x, z: WARM_STACK.z, y: WARM_STACK.y, r: 3 }, retry: at2(LEADER_RETRY),
      mover: { type: 'follow', path: LEADER_PATH.map((p) => ({ x: p.x, z: p.z, stop: 0.8 })), wake: 12, lag: 5, speed: 2.4, actor: { who: 'p2' } },
      handoff: { sight: 'The last pigeon hops off along the ridge and looks back', at: at3(LEADER_PATH[0]), sound: 'call', actor: { who: 'p2', act: 'call' } },
      beacon: { sight: 'the warm chimney curls smoke into rings and the pigeon hops toward it', at: at3(WARM_STACK) },
      notice: { x: WARM_STACK.x, y: 8.8, z: WARM_STACK.z }, state: 'the pigeon and the cat are at the warm chimney', stamp: '♨️',
      kidSays: 'The pigeon wants me to follow it to the warm chimney with the smoke rings!',
      fx: ['roofs-warm-rings', 'callring', 'clearzone'],
    },
  ],
});

// ---- the Long Leap job ------------------------------------------------------------------------------------------------------------
// The Rooftops' front door for the Long Leap (design 2026-12-09): a pigeon drops a thimble on the lantern roof; the tank's rim shows the lock (the 🏹, src/trials/wants.js); the pigeon
// leads her down and west over the three side-return leaps to the trial's start; the trial's own offer ("Level up Long Leap now?") is step 3, and passing it takes her over the gap.
// Offered only alone, while the trial is ready and the skill is not held (needs: longleap, answered in game/walkjobs.js). offerOk on step 3 lets the trial's card appear while the job waits.
const llGuide = () => ({ type: 'roofs-pigeon', who: 'guide', look: 'guide', at: at3(LL_GUIDE_START), yaw: Math.PI / 2, path: LL_PATH.map(at3) });
const thimble = () => ({ type: 'roofs-thimble', who: 'thimble', at: at3(THIMBLE) });

const LONG_LEAP = Object.freeze({
  id: 'roofs-long-leap', place: 'roofs', needs: ['longleap'], noticeAt: LL_NOTICE, noticeY: 11, noticeR: 1.5, noticeStill: 0.6, icon: 'chick', premise: 'roofs.job.longleap.premise', finish: 'roofs.job.longleap.finish', ending: 'roofs-long-leap-coo',
  cast: [llGuide(), thimble()], // the guide waits on the warehouse roof east of the lantern; the thimble is hidden until the pigeon drops it
  // the lantern roof across the gap (the thimble's place), then the course's start on ext-7 where the pigeon waits
  glimpse: [
    { x: -29, y: 15, z: -31.5, lookX: THIMBLE.x, lookY: 12.8, lookZ: THIMBLE.z },
  ],
  steps: [
    { // 1. the pigeon swoops over the lantern roof and drops something shiny; it glints there across the gap, and the pigeon coos from the rim
      kind: 'listen', where: { x: LL_RIM.x, z: LL_RIM.z, y: LL_RIM.y, r: LL_RIM.r },
      handoff: { sight: 'A pigeon flaps over the lantern roof and drops something shiny', at: at3(LL_DROP), sound: 'call', actor: { who: 'guide', act: 'walkTo', to: at3(LL_DROP) } },
      beacon: { sight: 'the shiny thing sparkles on the far roof; the pigeon coos from the tank\'s rim', at: at3(THIMBLE), sound: 'call', actor: { who: 'guide', act: 'walkTo', to: at3(LL_PERCH) } },
      notice: { x: THIMBLE.x, y: 13.4, z: THIMBLE.z }, state: 'she is at the tank\'s rim, looking across at the shiny thing', stamp: '✨',
      kidSays: 'A pigeon dropped something shiny on the far roof! The gap is too wide for me yet, but I look across.',
      fx: ['roofs-thimble-drop', 'callring'],
    },
    { // 2. the pigeon hops ahead and waits at each landing: down the warehouse, back to the extensions, west over the three little leaps to the course's start
      kind: 'follow', where: { x: LL_START.x, y: LL_START.y, z: LL_START.z, r: 3 }, retry: at2(HOME_RETRY),
      mover: { type: 'follow', path: LL_PATH.map((p) => ({ x: p.x, z: p.z, stop: 1.2 })), wake: 12, lag: 13, speed: 3.8, actor: { who: 'guide' } },
      handoff: { sight: 'it coos from the rim and flies on', at: at3(LL_PERCH), sound: 'call', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'rings from the pigeon as it hops from roof to roof, and over the little gaps', at: at3(LL_PATH[1]), sound: 'call', actor: { who: 'guide', act: 'look' } },
      notice: { x: LL_PATH[1].x, y: LL_PATH[1].y + 0.6, z: LL_PATH[1].z }, state: 'she is on the back extension where the leaping course starts, beside the pigeon', stamp: '🏙️',
      kidSays: 'The pigeon hops ahead and waits for me at every roof, even over the little gaps! I follow it.',
      fx: ['callring', 'spot'],
    },
    { // 3. the course's own marker glows here (🏹) and the pigeon waits on it; the trial card asks; on a pass she leaps the long gap and lands where the shiny thing lies
      kind: 'reach', offerOk: true, where: { x: THIMBLE.x, y: THIMBLE.y, z: THIMBLE.z, r: 1.8 }, retry: at2(HOME_RETRY),
      handoff: { sight: 'the pigeon waits on the glowing marker and coos', at: at3(LL_START), sound: 'call', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'far away the shiny thing sparkles on the lantern roof', at: at3(THIMBLE), sound: 'call', actor: { who: 'guide', act: 'call' } },
      notice: { x: LL_START.x, y: LL_START.y + 0.6, z: LL_START.z }, state: 'she has leaped the long gap and is by the shiny thing', stamp: '🏹',
      kidSays: 'The pigeon waits on the glowing marker, and the shiny thing sparkles far away. I learn the long leap, and sail across!',
      fx: ['callring'],
    },
  ],
});

export const RECIPES = Object.freeze([JOB, KITE, CHIMNEYS, LONG_LEAP]);
