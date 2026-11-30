// =============================================================================
// PLACE JOBS, THE PINES: THE EGG IN THE LAKE (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   pines-egg  A duck egg rolled into the lake   listen, listen (a mother duck leads the way along the truce path), wade (the shallows), carry (pick the egg up), carry (over the bridge, to the nest)
// Where things are: pinesdata.js. What they look like: pinesacts.js. Every step is found from where the last one ended by a CHARACTER: the mother duck quacks ahead of the spawn, runs up the path and
// waits, looking back; two more ducks fuss about the egg bobbing in the shallows; once the egg is in the cat's mouth the mother swims over to the island and sits by the nest, calling. No light pillar:
// the island and the bridge are in sight from the shore. The premise and the finish say no clan word, so they read the same in every word set. No new static geometry; the camp is never near.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerPinesActs, EGG_ID } from './pinesacts.js';
import { MUM_AT, STOP_A, SHORE, MUM_SHORE, DUCK2_AT, DUCK3_AT, EGG, EGG_R, NEST, NEST_R, NEST_MUM, BRIDGE_FOOT } from './pinesdata.js';

registerJobText({
  'pines.job.egg.premise': () => phrase('pines.job.egg.premise'),
  'pines.job.egg.finish': () => phrase('pines.job.egg.finish'),
});
registerPinesActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const yawFacing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the critter models face -z
const duck = (who, at, to, scale, extra = {}) => ({ type: 'pines-duck', who, at: at2(at), yaw: yawFacing(at, to), scale, ...extra });
const FX = ['callring', 'pines-hush', 'clearzone'];

const EGG_JOB = Object.freeze({
  id: 'pines-egg', place: 'pines', icon: 'egg', premise: 'pines.job.egg.premise', finish: 'pines.job.egg.finish', ending: 'pines-nest',
  // the mother duck on the path ahead, the bank where the egg bobs between two fussing ducks, and the island's nest across the bay, where it ends
  cast: [
    duck('mum', MUM_AT, STOP_A, 3.4),
    duck('duck2', DUCK2_AT, EGG, 2.6, { fuss: at2(DUCK2_AT) }),
    duck('duck3', DUCK3_AT, EGG, 2.6, { fuss: at2(DUCK3_AT) }),
    { type: 'pines-egg', who: 'egg', at: at2(EGG) },
  ],
  glimpse: [
    { x: -23.5, y: 3.4, z: 48, lookX: MUM_AT.x, lookY: 0.7, lookZ: MUM_AT.z },
    { x: -1, y: 2.8, z: 11, lookX: EGG.x, lookY: 0.3, lookZ: EGG.z },
    { x: 7.5, y: 3.6, z: 8, lookX: NEST.x - 1, lookY: 0.6, lookZ: NEST.z - 1 },
  ],
  steps: [
    { // 1. a mother duck on the path ahead quacks at her, then waddles up the path to its first bend and waits there, looking back
      kind: 'listen', where: { x: STOP_A.x, z: STOP_A.z, r: 3.2 },
      handoff: { sight: 'A big duck on the path just ahead stands up and quacks at her, rings spreading from her', at: at2(MUM_AT), sound: 'call', actor: { who: 'mum', act: 'call' } },
      beacon: { sight: 'the duck waddles away up the path and waits at the bend, looking back at her, rings spreading from her as she quacks', at: at2(STOP_A), sound: 'call', actor: { who: 'mum', act: 'flee', to: at2(STOP_A) } },
      notice: { x: MUM_AT.x, y: 0.5, z: MUM_AT.z }, state: 'she is beside the duck at the bend of the path', stamp: '👂',
      kidSays: 'A big duck is quacking at me and waddling up the path, and she keeps looking back. I follow her!',
      fx: FX,
    },
    { // 2. she waddles on to the bank of the bay, and waits there, quacking, by the egg
      kind: 'listen', where: { x: SHORE.x, z: SHORE.z, r: 3 },
      handoff: { sight: 'The duck quacks again and waddles on across the grass to the water, past a pale egg floating in the shallows', at: at2(STOP_A), sound: 'call', actor: { who: 'mum', act: 'flee', to: at2(MUM_SHORE) } },
      beacon: { sight: 'a twinkle on a pale egg bobbing in the shallows of the bay, two ducks paddling round it and the big duck quacking on the bank', at: at2(EGG), sound: 'bubble', actor: { who: 'mum', act: 'call' } },
      notice: { x: STOP_A.x, y: 0.5, z: STOP_A.z }, state: 'she is on the bank, by the duck and the egg', stamp: '👂',
      kidSays: 'The duck runs down to the water, and there is an egg floating there with two ducks fussing round it!',
      fx: FX,
    },
    { // 3. the egg bobs in the shallow band, a paw-deep wade from the bank
      kind: 'wade', where: { x: EGG.x, z: EGG.z, r: EGG_R },
      handoff: { sight: 'The big duck stands at the water and quacks at the egg, turning her head toward it', at: at2(MUM_SHORE), sound: 'call', actor: { who: 'mum', act: 'show', to: at2(EGG) } },
      beacon: { sight: 'a twinkle on the egg bobbing in the shallows, ripples round it and two ducks paddling', at: at2(EGG), sound: 'bubble' },
      notice: { x: MUM_SHORE.x, y: 0.5, z: MUM_SHORE.z }, state: 'she is splashing in the shallows beside the egg', stamp: '💧',
      kidSays: 'The egg is out in the shallow water. I paddle in, just a little, to get it!',
      fx: FX,
    },
    { // 4. the egg in her mouth, gently
      kind: 'carry', item: EGG_ID, itemKind: 'egg', itemAt: at2(EGG), grab: true, where: { x: EGG.x, z: EGG.z, r: 1.4 },
      handoff: { sight: 'The big duck quacks and hops beside the egg bobbing at her paws', at: at2(EGG), sound: 'chime', actor: { who: 'mum', act: 'call' } },
      beacon: { sight: 'a twinkle on the egg in the water by her paws', at: at2(EGG), sound: 'bubble' },
      notice: { x: EGG.x, y: 0.3, z: EGG.z }, state: 'the egg is in her mouth', stamp: '🥚',
      kidSays: 'The egg is right there, bobbing by my paws. I pick it up gently in my mouth!',
      fx: FX,
    },
    { // 5. across the bridge to the island: the mother swims over, sits at the nest and calls; the egg goes down in front of her
      kind: 'carry', item: EGG_ID, itemKind: 'egg', itemAt: at2(EGG), autoDrop: true, where: { x: NEST.x, z: NEST.z, r: NEST_R },
      handoff: { sight: 'The big duck swims away across the bay to the island, past the long plank bridge, and sits down by a bare patch of grass, quacking', at: at2(MUM_SHORE), sound: 'call', actor: { who: 'mum', act: 'flee', to: at2(NEST_MUM) } },
      beacon: { sight: 'a twinkle on the grass by the big duck sitting on the island, rings spreading from her as she quacks, the plank bridge running to it from the bank', at: at2(NEST), sound: 'call', actor: { who: 'mum', act: 'call' } },
      notice: { x: BRIDGE_FOOT.x, y: 0.5, z: BRIDGE_FOOT.z }, state: 'the egg lies on the grass at the duck\'s feet', stamp: '🪺',
      kidSays: 'The mother duck swam over to the island and is waiting there. I carry the egg over the bridge to her!',
      fx: FX,
    },
  ],
});

export const RECIPES = Object.freeze([EGG_JOB]);
