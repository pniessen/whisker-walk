// =============================================================================
// PLACE JOBS, THE GORGE: THE ECHO (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish. The Gorge is a canon territory: the premise names the young cat's rank
// through the word set in use (jobwords.js), the finish says "home"; both read the same in every word set.
//   gorge-echo  A young cat is lost in the caves   listen (a cat of the clan comes down to meet her in the Narrows, calls, trots across the stream and waits), search (three caves; a mew
//                                                  echoes from the right one, by the job seed), lead (the young cat follows her out, up the legs to the ledge, where the clan cat waits)
// Where things are: gorgedata.js. What they look like: gorgeacts.js. Every step is found from where the last one ended by a CHARACTER and a sound: the guide calls and runs ahead, then faces the
// cave the mew comes from; the young cat calls from her cave; the clan cat on the ledge calls down. No light pillar anywhere. No new static geometry; the clan's own seated cats are left alone, and
// the job ends on the turn between the legs, outside the camp disc, where the border patrol never turns a cat out. The climb race is quiet for the walk (gorgeacts.js).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerGorgeActs } from './gorgeacts.js';
import { COATS, SPAWN, GUIDE_AT, STOP, BANK, HOME, HOME_R, GUIDE_HOME, CAVES } from './gorgedata.js';

registerJobText({
  'gorge.job.echo.premise': () => phrase('gorge.job.echo.premise'),
  'gorge.job.echo.finish': () => phrase('gorge.job.echo.finish'),
});
registerGorgeActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const yawFacing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat models face -z
const MOUTH_Y = { echo: 0.7, snug: 9.6, glitter: 12.7 }; // a head-high height over each cave mouth's ground (the cat's ears turn to it)
const FX = ['callring', 'gorge-hush', 'clearzone'];

const guideCat = () => ({ type: 'cat', who: 'guide', name: 'Guide', coat: COATS.guide, scale: 1.2, at: at2(GUIDE_AT), yaw: yawFacing(GUIDE_AT, SPAWN) });
const homeCat = () => ({ type: 'cat', who: 'home', name: 'Ledge cat', coat: COATS.home, scale: 1.2, at: at2(GUIDE_HOME), yaw: yawFacing(GUIDE_HOME, { x: -3, z: 36 }) });
const youngCat = (c) => ({ type: 'cat', who: 'young', name: 'Young cat', coat: COATS.young, scale: 1.2, at: at2(c.young), yaw: yawFacing(c.young, c.mouth) });

// the steps for the cave the young cat is in
function stepsFor(c) {
  return [
    { // 1. a ginger cat beside her in the Narrows calls out, then trots east along it, across the stream, and waits on its far bank, looking back
      kind: 'listen', where: { ...BANK },
      handoff: { sight: 'A ginger cat in the corridor just ahead stands up and calls out to her, rings spreading from her', at: at2(GUIDE_AT), sound: 'call', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'the ginger cat trots away along the corridor, over the stream, and waits on the far bank looking back at her, rings spreading from her as she calls', at: at2(STOP), sound: 'call', actor: { who: 'guide', act: 'flee', to: at2(STOP) } },
      notice: { x: GUIDE_AT.x, y: 0.7, z: GUIDE_AT.z }, state: 'she is on the bank beside the ginger cat, across the stream', stamp: '👂',
      kidSays: 'A big ginger cat is calling and running away along the path, and she keeps looking back at me. I follow her!',
      fx: [...FX, 'gorge-away-home', 'gorge-away-young'],
    },
    { // 2. from the bank: a thin mew echoes from one of three caves, and the ginger cat turns to face that one
      kind: 'search', where: { ...c.where }, items: [at2(c.young)],
      handoff: { sight: 'A thin mew echoes down the gorge from the mouth of one cave, where the ginger cat stands facing in, calling', at: at2(c.mouth), sound: 'mew', actor: { who: 'guide', act: 'show', to: at2(c.mouth) } },
      beacon: { sight: 'twinkles at the mouth of the cave the mew comes from, rings spreading from the ginger cat who stands facing it', at: at2(c.mouth), sound: 'mew', actor: { who: 'guide', act: 'call' } },
      notice: { x: c.mouth.x, y: MOUTH_Y[c.id], z: c.mouth.z }, state: 'she is inside the cave beside the young cat', stamp: '🔍',
      kidSays: 'Somebody is mewing in a cave far off, and the ginger cat is standing at its mouth, looking in, with a little dust stirring. I go into the cave and look for her.',
      fx: [...FX, 'gorge-away-home', 'gorge-mouth', 'gorge-cave-clear'],
    },
    { // 3. the young cat trots after her, out of the cave and up the legs to the ledge, where a clan cat stands calling down
      kind: 'lead', where: { x: HOME.x, z: HOME.z, r: HOME_R },
      mover: { type: 'lead', start: at2(c.young), home: at2(HOME), near: 1.6, far: 7, call: 11, speed: 1.9, trail: true, actor: { type: 'cat', who: 'young' } },
      handoff: { sight: 'The young cat stands up and mews, then trots to her', at: at2(c.young), sound: 'mew', actor: { who: 'young', act: 'call' } },
      beacon: { sight: 'the cat on the high ledge stands calling down, rings spreading from her; the young cat trots after the cat', at: at2(GUIDE_HOME), sound: 'call', actor: { who: 'home', act: 'call' } },
      notice: { x: GUIDE_HOME.x, y: 8.7, z: GUIDE_HOME.z }, state: 'the young cat is beside the ledge cat', stamp: '🏠',
      kidSays: 'The little cat follows me! The cat up on the ledge is calling, so I walk slowly and take her up the climb.',
      fx: [...FX, 'gorge-away-guide'],
    },
  ];
}

const castFor = (c) => [guideCat(), homeCat(), youngCat(c)];
const ECHO = Object.freeze({
  id: 'gorge-echo', place: 'gorge', icon: 'kitten', premise: 'gorge.job.echo.premise', finish: 'gorge.job.echo.finish', ending: 'gorge-home',
  cast: castFor(CAVES[0]),
  // the guide in the corridor by the spawn, then the clan cat on the ledge, where the lost young cat is led
  glimpse: [
    { x: -47.6, y: 2.6, z: -9, lookX: GUIDE_AT.x, lookY: 0.9, lookZ: GUIDE_AT.z },
    { x: 1.5, y: 9.4, z: 27, lookX: GUIDE_HOME.x, lookY: 8.9, lookZ: GUIDE_HOME.z },
  ],
  steps: stepsFor(CAVES[0]),
  // the young cat is in one of the three caves, by the job seed (one cave a walk, the same on every device in a room)
  resolve(seed) {
    const c = CAVES[(seed >>> 0) % CAVES.length];
    return { ...ECHO, resolve: undefined, cast: castFor(c), steps: stepsFor(c) };
  },
});

export const RECIPES = Object.freeze([ECHO]);
