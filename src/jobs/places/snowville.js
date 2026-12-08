// =============================================================================
// PLACE JOBS, SNOWVILLE: THE MISSING GINGERBREAD (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   snowville-ginger  The baker's gingerbread went missing   listen (the baker stands by the arch with an empty tray, looks down at it and along the lamps to the robin), follow (the robin hops lamp to lamp up the lane, back, and over the arch to the gate court, waiting when she falls behind), sneak (the fox sleeps in the brazier's glow with the gingerbread by her paws; she opens an eye now and then), carry (grab: the gingerbread), carry (back to the baker)
// Where things are: snowvilledata.js. What the baker, the robin, the fox and the finish look like and do: snowvilleacts.js. Every step is found from where the last one ended by a CHARACTER and a sound: the baker's wave and look,
// the robin's chirp and hops, the fox's turning head and the pale cone. No light pillar. NO new static geometry: the baker is a person of the job's own, the robin and the fox are the world's own, driven (jobFlags).
// The story gate is in jobflag.js (not dealt until Tilly's story is told, step 7); Tilly's errand of the day and its words sit out on a job walk (world/snowville.js); Tilly herself may stand by, she posts nothing and leads nowhere.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerSnowvilleActs } from './snowvilleacts.js';
import {
  SPAWN, BAKER_AT, ROBIN_PATH, ROBIN_START, ROBIN_END, ROBIN_SPEED, LISTEN_WHERE, FOLLOW_WHERE, FOLLOW_RETRY, FOX_AT, GINGER_AT, SNEAK_WHERE, SNEAK_RETRY, WATCH_YAWS, WATCH, BRAZIER_HIDE, BRAZIER, GRAB_WHERE,
  DELIVER_WHERE, GLIMPSE,
} from './snowvilledata.js';

export const NEEDS_PEOPLE = true; // the baker is a person: the jobs layer loads the people kit for this place (places/registry.js)

registerJobText({
  'snowville.job.ginger.premise': () => phrase('snowville.job.ginger.premise'),
  'snowville.job.ginger.finish': () => phrase('snowville.job.ginger.finish'),
});
registerSnowvilleActs();

const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the person model faces -z
// the baker: a white cap and apron-white jumper, flour on his trousers' colour
const BAKER_DRESS = { sex: 'm', skin: 0xe8c4a4, height: 1.74, top: { kind: 'jumper', color: 0xf2eee4 }, bottom: { kind: 'trousers', color: 0x6a5a4a }, shoes: 0x4a3a2c, hat: { kind: 'cap', color: 0xf8f4ea }, glasses: false };

const JOB = Object.freeze({
  id: 'snowville-ginger', place: 'snowville', noticeR: 2, noticeStill: 0.6, icon: 'gingerbread', premise: 'snowville.job.ginger.premise', finish: 'snowville.job.ginger.finish', ending: 'snow-crumb',
  cast: [
    { type: 'snow-baker', who: 'baker', at: at2(BAKER_AT), yaw: yawFacing(BAKER_AT, SPAWN), dress: { ...BAKER_DRESS } }, // by the arch with his empty tray
    { type: 'snow-robin', who: 'robin', at: at2(ROBIN_START) }, // the world's own robin, on the first lamp
    { type: 'snow-fox', who: 'fox' }, // the world's own fox asleep in the brazier's glow
  ],
  glimpse: GLIMPSE.map((g) => ({ ...g })),
  steps: [
    { // 1. the baker stands by the arch holding an empty tray, looks down at it, then along the lamps to a robin that chirps on the first one
      kind: 'listen', where: { ...LISTEN_WHERE },
      handoff: { sight: 'A baker stands by the arch holding an empty tray, and waves to her', at: at2(BAKER_AT), sound: 'call', actor: { who: 'baker', act: 'call' } },
      beacon: { sight: 'the baker looks down at his empty tray, then along the lamp posts to a robin chirping on the first one', at: at2(ROBIN_START), sound: 'call', actor: { who: 'robin', act: 'call' } },
      notice: { x: BAKER_AT.x, y: 1.6, z: BAKER_AT.z }, state: 'she is by the baker and his empty tray', stamp: '👂',
      kidSays: 'The baker is holding an empty tray, and he looks at a robin on the lamp post! I go and see.',
      fx: ['callring', 'snow-moves'],
    },
    { // 2. the robin hops from lamp post to lamp post up the lane, back, and over the arch to the gate court, pausing on each, waiting whenever she falls behind
      kind: 'follow', where: { ...FOLLOW_WHERE }, retry: at2(FOLLOW_RETRY),
      mover: { type: 'follow', path: ROBIN_PATH.map((p) => (p.stop ? { x: p.x, z: p.z, stop: p.stop } : at2(p))), hides: [], wake: 4.5, lag: 9, speed: ROBIN_SPEED, actor: { who: 'robin' } },
      handoff: { sight: 'The robin hops off its lamp post to the next one and looks back at her', at: at2(ROBIN_START), sound: 'call', actor: { who: 'robin', act: 'call' } },
      beacon: { sight: 'the robin hopping from lamp post to lamp post up the lane, stopping to chirp and look back; at the far end by the gate court a warm glow', at: at2(ROBIN_END), sound: 'call', actor: { who: 'robin', act: 'call' } },
      notice: { x: ROBIN_END.x, y: 3.4, z: ROBIN_END.z }, state: 'the robin is on the last lamp post, by the gate court', stamp: '🐦',
      kidSays: 'The robin hops from lamp to lamp and waits for me every time I fall behind. I follow it all the way round to the gate court!',
      fx: ['callring', 'snow-moves'],
    },
    { // 3. the robin, on the last lamp, flies down to the brazier and perches there looking at the fox, then goes silent; the fox sleeps in the glow with the gingerbread by her paws, her slow snore the only sound; she lifts her chin, turns her head and looks (a pale cone on the snow); the brazier is a place to creep behind
      kind: 'sneak', where: { ...SNEAK_WHERE }, retry: at2(SNEAK_RETRY),
      watcher: { at: at2(FOX_AT), yaws: WATCH_YAWS.slice(), hold: WATCH.hold.slice(), depth: WATCH.depth, half: WATCH.half, hides: [{ ...BRAZIER_HIDE }], actor: { type: 'snow-ward', who: 'ward', of: 'fox' } },
      handoff: { sight: 'The robin flies down from the lamp to perch by the glowing brazier, looking at a fox curled up asleep there with a gingerbread cat by her paws; a pale cone on the snow shows where she looks', at: at2(BRAZIER), sound: 'snore', actor: { who: 'fox', act: 'stand' } },
      beacon: { sight: 'the robin perched silent by the brazier, looking at the sleeping fox; her slow snore from the brazier; the gingerbread cat by her paws, the brazier to creep behind', at: at2(BRAZIER), sound: 'snore', actor: { who: 'fox', act: 'stand' } },
      notice: { x: FOX_AT.x, y: 0.5, z: FOX_AT.z }, state: 'she is by the gingerbread and the fox never saw her', stamp: '🤫',
      kidSays: 'The robin flew down and is staring at a sleeping fox by the fire, and I can hear her snore! The gingerbread is by her paws. I creep up behind the brazier when she looks away.',
      fx: ['callring', 'snow-moves'],
    },
    { // 4. the gingerbread cat lies on the snow by her paws; pick it up
      kind: 'carry', item: 'snowville-ginger', itemKind: 'gingerbread', itemAt: at2(GINGER_AT), grab: true, where: { ...GRAB_WHERE },
      handoff: { sight: 'The gingerbread cat lies on the snow by the sleeping fox, twinkling', at: at2(GINGER_AT), sound: 'call', actor: { who: 'robin', act: 'call' } },
      beacon: { sight: 'a sparkle on the gingerbread cat, and the robin perched by the brazier looking at it', at: at2(GINGER_AT), actor: { who: 'robin', act: 'call' } },
      notice: { x: GINGER_AT.x, y: 0.3, z: GINGER_AT.z }, state: 'the gingerbread is in her mouth', stamp: '🍪',
      kidSays: 'There is the gingerbread cat! I pick it up in my mouth, very softly.',
      fx: ['callring', 'snow-moves'],
    },
    { // 5. back to the baker, who waves her in
      kind: 'carry', item: 'snowville-ginger', itemKind: 'gingerbread', itemAt: at2(GINGER_AT), autoDrop: true, where: { ...DELIVER_WHERE },
      handoff: { sight: 'By the arch the baker waves both arms to her, calling', at: at2(BAKER_AT), sound: 'call', actor: { who: 'baker', act: 'call' } },
      beacon: { sight: 'the baker with his tray held out, looking at her', at: at2(BAKER_AT), actor: { who: 'baker', act: 'look' } },
      notice: { x: BAKER_AT.x, y: 1.2, z: BAKER_AT.z }, state: 'the gingerbread is on the baker\'s tray', stamp: '🎉',
      kidSays: 'The baker is waving for his gingerbread! I carry it back to him and put it on his tray.',
      fx: ['callring', 'snow-moves'],
    },
  ],
});

export const RECIPES = Object.freeze([JOB]);
