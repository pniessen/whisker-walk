// =============================================================================
// PLACE JOBS, THE SEASIDE: THE STOLEN FLAG (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   seaside-flag  A gull stole the flag off a sand castle   listen (the boy runs up the beach and points at the pier), sneak (past the gull on its post), hunt (it hops down and runs; pounce, it lets go), carry (back to the castle)
// Where things are: seasidedata.js. What the gull, the crates and the finish look like and do: seasideacts.js. Every step is found from where the last one ended by SIGHT, and each is shown by a CHARACTER:
// the boy (who stands in for the beach's kneeling boy, who sits this walk out) runs a few steps up the sand and points at the pier while a gull cries out there; the gull sits on the first post, turning
// its head, with the red flag in its beak (the pale cone on the deck shows where it looks, and a stack of fish crates stands on the deck to hide behind); when she is close it hops down and bolts
// along the deck; when she pounces it lets go and flies off, unhurt; the boy waves from his mound. No light pillar anywhere. The pier's own first-post gull and the gull-heist moment sit out on a job
// walk (world: seasidelife.js, seaside.js), so there is never a second thief.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerSeasideActs } from './seasideacts.js';
import {
  KID_START, KID_RUN, KID_WAVE, KID_KNEEL, CASTLE, DELIVER, POST, DECK_Y, PIER_FOOT, SNEAK_RETRY, SNEAK_TO, STACK_HIDE, WATCH_YAWS, HUNT, HUNT_RETRY,
} from './seasidedata.js';

registerJobText({
  'seaside.job.flag.premise': () => phrase('seaside.job.flag.premise'),
  'seaside.job.flag.finish': () => phrase('seaside.job.flag.finish'),
});
registerSeasideActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const yawFacing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the person and critter models face -z
const GULL_AT = { x: POST.x, y: POST.y, z: POST.z };
const FLAG_AT = { x: POST.x, y: POST.y + 0.9, z: POST.z }; // the red flag in its beak, for a sparkle
// the boy the beach's kneeling boy is (same swimsuit and sunhat): the job's own stands in for him
const boy = () => ({
  type: 'person', who: 'kid', kind: 'child', scale: 1.5, at: at2(KID_START), yaw: yawFacing(KID_START, PIER_FOOT),
  dress: { sex: 'm', skin: 0xefcfb4, top: { kind: 'tshirt', color: 0x4a9ad0 }, bottom: { kind: 'shorts', color: 0xe2433a }, shoes: 0xefcfb4, hat: { kind: 'sunhat', color: 0xe8b83a }, glasses: false },
});
const gull = () => ({ type: 'seaside-gull', who: 'gull', flag: true, at: GULL_AT, yaw: yawFacing(POST, PIER_FOOT) });

const FLAG = Object.freeze({
  id: 'seaside-flag', place: 'seaside', icon: 'flag', premise: 'seaside.job.flag.premise', finish: 'seaside.job.flag.finish', ending: 'seaside-plant',
  cast: [boy(), gull()], // the boy and the thief are there from the glimpse to the ending
  // the gull on its post with the flag, then the boy and his mound, where it ends
  glimpse: [
    { x: 17, y: 3.2, z: -3, lookX: POST.x, lookY: 1.6, lookZ: POST.z },
    { x: 15, y: 2.6, z: 24, lookX: 8.5, lookY: 0.7, lookZ: 13.5 },
  ],
  steps: [
    { // 1. the boy runs a few steps up the sand and points at the pier, calling; a gull cries out there, a red flag glinting on its post
      kind: 'listen', where: { x: PIER_FOOT.x, z: PIER_FOOT.z, r: PIER_FOOT.r },
      handoff: { sight: 'A boy on the beach points up toward the pier and calls, pale rings spreading from him', at: at2(KID_START), sound: 'call', actor: { who: 'kid', act: 'show', to: at2(PIER_FOOT) } },
      beacon: { sight: 'the boy runs a few steps up the sand toward the pier, and far off on the pier a gull cries, a red flag glinting in its beak', at: FLAG_AT, sound: 'gull', actor: { who: 'kid', act: 'walkTo', to: at2(KID_RUN) } },
      notice: { x: KID_START.x, y: 1, z: KID_START.z }, state: 'she is at the foot of the pier, and the gull is on its post up ahead', stamp: '🏖️',
      kidSays: 'A boy is pointing at the pier, and a gull is crying out there with a red flag in its beak! I go to the pier.',
      fx: ['callring', 'seaside-crates'],
    },
    { // 2. the gull sits on its post and turns its head, slowly: down the deck at her, then out to sea. Fish crates on the deck to hide behind.
      kind: 'sneak', where: { x: SNEAK_TO.x, z: SNEAK_TO.z, r: SNEAK_TO.r }, retry: at2(SNEAK_RETRY),
      watcher: { at: at2(POST), yaws: WATCH_YAWS.slice(), hold: [3, 5], depth: 7, half: 0.7, hides: [{ x: STACK_HIDE.x, z: STACK_HIDE.z, r: STACK_HIDE.r }], actor: { type: 'seaside-ward', who: 'eyes', of: 'gull' } },
      handoff: { sight: 'The gull on the post has the flag in its beak and slowly turns its head; a pale cone on the deck shows where it looks', at: GULL_AT, sound: 'gull', actor: { who: 'eyes', act: 'call' } },
      beacon: { sight: 'a glint on the red flag in the gull\'s beak, and a stack of fish crates on the deck to creep behind', at: FLAG_AT },
      notice: { x: POST.x, y: POST.y + 0.4, z: POST.z }, state: 'she is right under the gull and it never saw her', stamp: '🤫',
      kidSays: 'The gull is watching the pier. I creep behind the crates when it looks away, then sneak up close!',
      fx: ['seaside-crates'],
    },
    { // 3. it hops down from the post and bolts along the deck with the flag; stalk and pounce, and it lets go (never hurt)
      kind: 'hunt', where: { x: HUNT[0].x, z: HUNT[0].z, r: 5 }, retry: at2(HUNT_RETRY),
      mover: { type: 'flee', spots: HUNT.map(at2), spook: 3, actor: { who: 'gull' } },
      handoff: { sight: 'The gull flaps down from the post onto the deck with the flag in its beak and squawks at her', at: { x: HUNT[0].x, y: DECK_Y, z: HUNT[0].z }, sound: 'gull', actor: { who: 'gull', act: 'call' } },
      beacon: { sight: 'a sparkle on the gull with the flag, which bolts along the deck whenever she comes near; far off on the beach the boy runs up toward the pier', at: { x: HUNT[0].x, y: DECK_Y + 0.7, z: HUNT[0].z } },
      notice: { x: HUNT[0].x, y: DECK_Y + 0.3, z: HUNT[0].z }, state: 'she has caught the gull; it lets go of the flag and flies off', stamp: '🐾',
      kidSays: 'The gull ran along the pier with the flag! I sneak up and pounce, and it lets go and flies away.',
      fx: ['seaside-crates', 'seaside-chase', 'seaside-boy'],
    },
    { // 4. the flag in her mouth, back along the pier and up the beach to the mound; the boy jumps and waves
      kind: 'carry', item: 'seaside-flag', itemKind: 'flag', itemAt: at2(HUNT[0]), autoDrop: true, where: { x: DELIVER.x, z: DELIVER.z, r: DELIVER.r },
      handoff: { sight: 'The gull drops the flag on the deck and flaps away over the sea; the boy at the pier\'s landward end jumps up and down and waves', at: at2(KID_WAVE), sound: 'call', actor: { who: 'kid', act: 'call' } },
      beacon: { sight: 'a sparkle on the flag lying on the deck, and the boy waving to her, pale rings spreading from him; once she has the flag he trots back up the beach to his sand mound, waiting when she falls back', at: { x: HUNT[0].x, y: DECK_Y + 0.3, z: HUNT[0].z }, sound: 'call', soundAt: at2(KID_WAVE), actor: { who: 'kid', act: 'call' } }, // (his call sounds from where he stands, the pier's landward end, not from the flag)
      notice: { x: CASTLE.x, y: 0.6, z: CASTLE.z }, state: 'the flag is back at the sand castle', stamp: '🚩',
      kidSays: 'The flag is on the pier, and the boy is waving! I pick it up and follow him back to his sand castle.',
      fx: ['seaside-crates', 'seaside-drop', 'callring'],
    },
  ],
});

export const RECIPES = Object.freeze([FLAG]);
