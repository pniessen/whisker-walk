// =============================================================================
// PLACE JOBS, THE TREEHOUSE VILLAGE: THE KITE IN THE TREETOPS (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   treehouse-kite  The children's kite is stuck   listen (a kid from the swings runs toward her, points up and leads her to the foot of the Bakery's stair), reach (up the decks and over the rope bridge to the Crown), sneak (past the sleepy owl by
//   the bell), carry (grab: the kite, tail fluttering), carry (down to the children: the kid waves from the Bookshop deck and trots ahead)
// Where things are: treehousedata.js. What the kid, the owl, the kite and the finish look like and do: treehouseacts.js. Every step is found from where the last one ended by a CHARACTER or a sound: the kid
// (who stands in for the two painted kids on the swings, who sit this walk out) runs toward her, points at the Crown, runs on to the Bakery stair's foot and keeps pointing up from there; the kite's ribbon flutters on the Crown deck while the
// village's wind chime sounds up there; the village's own sleepy owl (driven, not replaced) turns and puffs up before each turn, and the pale cone on the deck shows where she looks. No light pillar, only a slim column riding on the child on the way down.
// The story gate is in jobflag.js (not dealt until the letter story is told); Nutmeg's post round sits out on a job walk (world/treehouse.js). No step needs a skill: stairs, bridges, a deck.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerTreehouseActs } from './treehouseacts.js';
import {
  KID_HOME, KID_OUT, KID_FOOT, KID_PERCH, LISTEN_WHERE, KITE_AT, STAIR_TOP, REACH_WHERE, OWL_AT, OWL_REST_YAW, OWL_YAWS, HUT, SNEAK_WHERE, SNEAK_RETRY, DELIVER, CROWN_Y,
} from './treehousedata.js';

registerJobText({
  'treehouse.job.kite.premise': () => phrase('treehouse.job.kite.premise'),
  'treehouse.job.kite.finish': () => phrase('treehouse.job.kite.finish'),
});
registerTreehouseActs();
export const NEEDS_PEOPLE = true; // the kid is a person: the jobs layer loads the people kit for this place (places/registry.js)

const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
const at3 = (/** @type {{ x: number, z: number }} */ p, /** @type {number} */ y) => ({ x: p.x, y, z: p.z });
const KITE_HIGH = at3(KITE_AT, CROWN_Y + 0.9); // the glint sits on the kite
const kid = () => ({
  type: 'tree-kid', who: 'kid', at: at2(KID_HOME), out: at2(KID_OUT), foot: at2(KID_FOOT), yaw: Math.PI, scale: 1.5,
  dress: { sex: 'f', skin: 0xe8c4a0, top: { kind: 'tshirt', color: 0xe88aa8 }, bottom: { kind: 'shorts', color: 0x4a7ac0 }, shoes: 0x6a4a3a, hat: { kind: 'sunhat', color: 0xf0d27a }, glasses: false },
}); // (the painted pair's pink and blue; she faces north, to the Crown)
const owl = () => ({ type: 'tree-owl', who: 'owl', at: { x: OWL_AT.x, z: OWL_AT.z }, yaw: OWL_REST_YAW });

const JOB = Object.freeze({
  id: 'treehouse-kite', place: 'treehouse', icon: 'kite', premise: 'treehouse.job.kite.premise', finish: 'treehouse.job.kite.finish', ending: 'tree-fly',
  cast: [kid(), owl()], // the kid and the owl, from the glimpse to the ending
  // the kite on the Crown deck with the owl above it, then the child at the Bakery stair's foot, where it ends
  glimpse: [
    { x: 3.5, y: 9.5, z: -5.5, lookX: -3, lookY: 6.4, lookZ: -17.4 },
    { x: -3, y: 3.6, z: 25, lookX: KID_FOOT.x, lookY: 1.4, lookZ: KID_FOOT.z },
  ],
  steps: [
    { // 1. a kid calls from the swings, runs a few steps toward her, points up at the kite on the Crown and runs on to the stair's foot; the village's wind chime sounds up there
      kind: 'listen', where: { ...LISTEN_WHERE },
      handoff: { sight: 'A child at the swings calls to her, pale rings spreading from her', at: at2(KID_HOME), sound: 'call', actor: { who: 'kid', act: 'call' } },
      beacon: { sight: 'the child runs toward her, points up at the Bell Tower, and runs on to the foot of the Bakery stair; far up on the Crown deck a kite tail flutters, a wind chime sounding', at: KITE_HIGH, sound: 'chime', actor: { who: 'kid', act: 'walkTo', to: { x: KID_OUT.x, z: KID_OUT.z, route: 'beckon' } } },
      notice: { x: KID_HOME.x, y: 1.2, z: KID_HOME.z }, state: 'she is at the foot of the stair with the child, who points up at the Crown', stamp: '🪁',
      kidSays: 'A girl is calling and pointing way up at the Bell Tower, where a kite is fluttering, and she runs to the bottom of the stairs! I go with her.',
      fx: ['callring', 'tree-kite'],
    },
    { // 2. the way up: the Bakery stair, the decks and the branch walk, the Bookshop deck, the far platform and the rope bridge, the stairs to the Crown deck; the child keeps pointing up
      kind: 'reach', where: { ...REACH_WHERE }, retry: at2(SNEAK_RETRY),
      handoff: { sight: 'The child at the foot of the stair faces the Bell Tower and points up at it, a long way north', at: at2(KID_FOOT), sound: 'call', actor: { who: 'kid', act: 'show', to: KITE_HIGH } },
      beacon: { sight: 'a kite tail fluttering on the Crown deck high above, a wind chime sounding, and the child pointing up the stair', at: KITE_HIGH, sound: 'chime', actor: { who: 'kid', act: 'walkTo', to: { x: KID_FOOT.x, z: KID_FOOT.z, route: 'show' } } },
      notice: { x: KITE_AT.x, y: CROWN_Y + 0.8, z: KITE_AT.z }, state: 'she is up on the Crown deck, at the top of the stairs', stamp: '🧗',
      kidSays: 'The kite is up on the top deck by the bell! I climb the decks and cross the rope bridge to get there.',
      fx: ['callring', 'tree-kite'],
    },
    { // 3. the sleepy owl by the bell turns her head and puffs up before each turn; the kite lies in the pocket beside the Bell Tower, out of her sight
      kind: 'sneak', where: { ...SNEAK_WHERE }, retry: at2(SNEAK_RETRY),
      watcher: { at: at2(OWL_AT), yaws: OWL_YAWS.slice(), hold: [3, 5], depth: 7, half: 0.7, hides: [{ x: HUT.x, z: HUT.z, r: HUT.r }], actor: { type: 'tree-ward', who: 'eyes', of: 'owl' } },
      handoff: { sight: 'The sleepy owl on her ledge by the bell turns her head and puffs herself up; a pale cone on the deck shows where she looks', at: at3(OWL_AT, OWL_AT.y), sound: 'call', actor: { who: 'eyes', act: 'call' } },
      beacon: { sight: 'the kite\'s ribbon fluttering beside the Bell Tower where the owl cannot see, a wind chime sounding', at: KITE_HIGH, sound: 'chime' },
      notice: { x: OWL_AT.x, y: OWL_AT.y - 0.5, z: OWL_AT.z }, state: 'she is beside the kite and the owl never saw her', stamp: '🤫',
      kidSays: 'The owl watches the top of the stairs! I creep over when she looks away and slip round the bell tower to the kite.',
      fx: ['tree-kite'],
    },
    { // 4. the kite lies in the corner, tail fluttering, glinting; pick it up
      kind: 'carry', item: 'treehouse-kite', itemKind: 'kite', itemAt: at2(KITE_AT), grab: true, where: { x: KITE_AT.x, z: KITE_AT.z, r: 1.4 },
      handoff: { sight: 'the kite lies tangled in the corner by the rail, its ribbon fluttering', at: KITE_HIGH, sound: 'chime' },
      beacon: { sight: 'a sparkle on the kite lying by the rail, a wind chime sounding; far below, the child starts up the stairs toward the Bookshop deck', at: KITE_HIGH, sound: 'chime', actor: { who: 'kid', act: 'walkTo', to: { x: KID_PERCH.x, z: KID_PERCH.z, route: 'climb' } } },
      notice: { x: KITE_AT.x, y: CROWN_Y + 0.4, z: KITE_AT.z }, state: 'the kite is in her mouth', stamp: '🪁',
      kidSays: 'There is the kite, all tangled up in the corner! I pick it up in my mouth.',
      fx: ['tree-kite-lies'], // (clarity, 2026-12-09) the item alone was a hand's width of orange behind her back: it lies big, leaning, its sail above her, orange on the frosted deck
    },
    { // 5. down the stairs and the bridges to the children, who call and wave from the swings; the kite goes down at their feet
      kind: 'carry', item: 'treehouse-kite', itemKind: 'kite', itemAt: at2(KITE_AT), autoDrop: true, where: { ...DELIVER },
      handoff: { sight: 'On the Bookshop deck below the child jumps and waves, pale rings spreading from her', at: at2(KID_PERCH), sound: 'call', actor: { who: 'kid', act: 'call' } },
      beacon: { sight: 'the child waving and calling from the Bookshop deck, then trotting down ahead of her along the branch walk and the stairs to the foot of the Bakery stair, waiting when she falls behind', at: at3(KID_PERCH, 4.2), sound: 'call', actor: { who: 'kid', act: 'walkTo', to: { x: KID_FOOT.x, z: KID_FOOT.z, route: 'greet' } } },
      notice: { x: KID_PERCH.x, y: 3.6, z: KID_PERCH.z }, state: 'the kite is at the child\'s feet', stamp: '🎈',
      kidSays: 'The girl is waving from the Bookshop deck, and now she runs down the walk ahead of me! I follow her with the kite, down to the bottom of the stairs.',
      fx: ['callring', 'spot'], // (clarity) the rings lie flat and far below the Crown: a slim column rides on her too, all the way down
    },
  ],
});

export const RECIPES = Object.freeze([JOB]);
