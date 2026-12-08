// =============================================================================
// PLACE JOBS, THE GREENHOUSE: THE GARDENER'S STRAW HAT (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   greenhouse-hat  A bird took the gardener's hat for a nest   listen (the hatless gardener walks out of the court toward the potting shed, her arm up at its roof, and a bird chirps there),
//   reach (the pot stack, the rain barrel and the shed roof, where the bird sits in the hat), follow (it flutters hat in claws from perch to perch to the fern island in the Palm House),
//   carry (the hat to the gardener, who waits in the court in a line from the hall's south door, waving)
// Where things are: greenhousedata.js. What they look and sound like: greenhouseacts.js. Every step is found from where the last one ended by a CHARACTER, with no light pillar: the world's own
// gardener (driven, never a second one), who points and leads and waves, and one of the world's own birds (taken, never a second one), who chirps, sits, flutters and waits for the cat. The one
// glowing climb (stairglow) is the pot stack, the barrel and the roof: a stair of pots is not a thing a child reads as a stair. On a job walk the seed job, the watering job, the arrival card and the
// written guide (ring, line, arrow) sit out (world/greenhouselife.js, world/greenhouse.js); restoreErrand() and the finish bring them back.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerGreenhouseActs } from './greenhouseacts.js';
import {
  ROOF, ROOF_WHERE, ROOF_RETRY, STAIRS, LISTEN_WHERE, GARDENER_FROM, GARDENER_DOOR, GARDENER_END, BIRD_PATH, BIRD_HOME, BIRD_SPEED, FOLLOW_WHERE, FOLLOW_RETRY, HAT_AT, GLIMPSE,
} from './greenhousedata.js';

registerJobText({
  'greenhouse.job.hat.premise': () => phrase('greenhouse.job.hat.premise'),
  'greenhouse.job.hat.finish': () => phrase('greenhouse.job.hat.finish'),
});
registerGreenhouseActs();

const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the bird and person models face -z
const BIRD_END = BIRD_PATH[BIRD_PATH.length - 1];

const JOB = Object.freeze({
  id: 'greenhouse-hat', place: 'greenhouse', noticeR: 3, noticeStill: 0.6, icon: 'hat', premise: 'greenhouse.job.hat.premise', finish: 'greenhouse.job.hat.finish', ending: 'green-hat',
  cast: [
    { type: 'green-gardener', who: 'gardener', at: at2(GARDENER_FROM) }, // the world's own gardener, hatless, in the court
    { type: 'green-bird', who: 'bird', at: { x: BIRD_HOME.x, y: ROOF.y, z: BIRD_HOME.z }, yaw: yawFacing(BIRD_HOME, GARDENER_FROM) }, // one of the world's own birds, in the hat on the shed roof
  ],
  glimpse: GLIMPSE.map((g) => ({ ...g })),
  steps: [
    { // 1. the gardener, hatless, looks up at the potting shed's roof, points, and walks out toward it, waiting for the cat; a bird chirps up there
      kind: 'listen', where: { ...LISTEN_WHERE },
      handoff: { sight: 'The gardener stands in the court with no hat on, her arm up toward the potting shed roof, and sets off toward it, looking back at her', at: at2(GARDENER_FROM), sound: 'call', actor: { who: 'gardener', act: 'call' } },
      beacon: { sight: 'a little bird chirping on the shed roof, pale rings spreading from it, sitting in a straw hat', at: { x: BIRD_HOME.x, y: ROOF.y + 0.5, z: BIRD_HOME.z }, sound: 'squeak', actor: { who: 'bird', act: 'call' } },
      notice: { x: BIRD_HOME.x, y: ROOF.y + 0.6, z: BIRD_HOME.z }, state: 'she is on the lawn in front of the shed, with the gardener', stamp: '👂',
      kidSays: 'The gardener has lost her hat! She points up at the shed roof, and a bird is chirping up there.',
      fx: ['callring', 'green-moves', 'clearzone'],
    },
    { // 2. up the pot stack and the rain barrel to the roof, where the bird sits in the hat
      kind: 'reach', where: { ...ROOF_WHERE }, retry: at2(ROOF_RETRY),
      handoff: { sight: 'The bird on the shed roof sits up in the gardener\'s straw hat and chirps down at her', at: { x: BIRD_HOME.x, y: ROOF.y + 0.5, z: BIRD_HOME.z }, sound: 'squeak', actor: { who: 'bird', act: 'call' } },
      beacon: { sight: 'twinkles climb the pot stack, the rain barrel and the roof to the bird in the hat, which looks down and chirps', at: { x: STAIRS[0].x, y: STAIRS[0].y, z: STAIRS[0].z }, stairs: STAIRS.map((p) => ({ ...p })), sound: 'squeak', actor: { who: 'bird', act: 'look' } },
      notice: { x: BIRD_HOME.x, y: ROOF.y + 0.6, z: BIRD_HOME.z }, state: 'she is up on the shed roof, beside the bird in the hat', stamp: '🧗',
      kidSays: 'The bird is up on the roof in the hat! I hop up the pots and the barrel to get there.',
      fx: ['callring', 'stairglow', 'green-moves', 'clearzone'],
    },
    { // 3. the bird takes the hat in its claws and flutters from perch to perch to the fern island in the Palm House, waiting whenever she falls behind
      kind: 'follow', where: { ...FOLLOW_WHERE }, retry: at2(FOLLOW_RETRY),
      mover: { type: 'follow', path: BIRD_PATH.map((p) => (p.stop ? { x: p.x, z: p.z, stop: p.stop } : at2(p))), hides: [], wake: 4.5, lag: 9, speed: BIRD_SPEED, actor: { who: 'bird' } },
      handoff: { sight: 'The bird jumps up with the hat in its claws, flaps off the roof and perches on the potting bench, chirping back at her', at: { x: BIRD_HOME.x, y: ROOF.y + 0.5, z: BIRD_HOME.z }, sound: 'squeak', actor: { who: 'bird', act: 'call' } },
      beacon: { sight: 'twinkles on the hat the bird carries, from the bench to the hedge to the Palm House door and a palm; it waits and chirps whenever she falls behind, while the gardener walks to the hall door', at: at2(BIRD_PATH[1]) },
      notice: { x: BIRD_END.x, y: 0.8, z: BIRD_END.z }, state: 'the bird has led her to the fern island and let go of the hat', stamp: '🐦',
      kidSays: 'The bird flies off with the hat and waits for me at every stop. I follow it into the big glass house!',
      fx: ['green-moves', 'clearzone'],
    },
    { // 4. the hat has fallen by the fern island; the gardener waits at the hall's south door, in view, and waves; she leads the way back to the court
      kind: 'carry', item: 'green-hat', itemKind: 'hat', itemAt: at2(HAT_AT), autoDrop: true, where: { x: GARDENER_END.x, z: GARDENER_END.z, r: GARDENER_END.r },
      handoff: { sight: 'The bird lets go of the hat beside the fern island and chirps; the straw hat lies there, twinkling', at: at2(BIRD_END), sound: 'squeak', actor: { who: 'bird', act: 'call' } },
      beacon: { sight: 'the gardener at the hall\'s south door in plain view of the island, waving both arms, pale rings spreading from her, calling; once she has the hat she walks back to the court ahead of her', at: at2(GARDENER_DOOR), sound: 'call', actor: { who: 'gardener', act: 'call' } },
      notice: { x: HAT_AT.x, y: 0.4, z: HAT_AT.z }, state: 'the hat is at the gardener\'s feet', stamp: '👒',
      kidSays: 'There is the hat! The gardener is waving from the court, so I carry it to her.',
      fx: ['callring', 'green-moves', 'clearzone'],
    },
  ],
});

export const RECIPES = Object.freeze([JOB]);
