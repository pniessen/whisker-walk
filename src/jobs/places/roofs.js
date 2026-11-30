// =============================================================================
// PLACE JOBS, THE ROOFTOPS: THE LOST PIGEON CHICK (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   roofs-pigeon  The youngest pigeon   listen (the white guide pigeon hops from the alley to the bin and the shed roof), follow (it hops roof to roof to the clock tower), reach (the chick on the belfry), lead (the chick follows her home to the pigeon loft)
// Where things are: roofsdata.js. What the birds look like and do: roofsacts.js. Every step is found from where the last one ended by SIGHT, and the one that shows it is a CHARACTER:
// the white guide pigeon waits in the alley 4.7 m from the spawn, calls, and hops up to the bin; at the clock tower it flies up onto the belfry's edge and calls over a lost chick that cheeps in rings
// of pale light; and on the way home it flies on ahead across the warehouse roof to the loft. No light pillar anywhere; one set of stair twinkles (the belfry's climb, hidden from below).
// The Rooftops' own flock guide sits out on a job walk (world: roofslife.js), so there is never a second white pigeon. No Long Leap is needed anywhere on the way.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerRoofsActs } from './roofsacts.js';
import {
  GUIDE_START, SHED_ROOF, ROUTE_SHED, TOWER_PATH, TOWER_FOOT, TOWER_RETRY, BELFRY_Y, CHICK_START, GUIDE_BELFRY, STAIR_BELFRY,
  LOFT_Y, CHICK_HOME, GUIDE_LOFT, ROUTE_HOME,
} from './roofsdata.js';

registerJobText({
  'roofs.job.pigeon.premise': () => phrase('roofs.job.pigeon.premise'),
  'roofs.job.pigeon.finish': () => phrase('roofs.job.pigeon.finish'),
});
registerRoofsActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const at3 = (p) => ({ x: p.x, y: p.y, z: p.z });
const whitePigeon = () => ({ type: 'roofs-pigeon', who: 'guide', look: 'guide', at: at3(GUIDE_START), yaw: Math.PI, path: TOWER_PATH.map(at3), routes: { shed: ROUTE_SHED.map(at3), home: ROUTE_HOME.map(at3) } });
const lostChick = () => ({ type: 'roofs-pigeon', who: 'chick', look: 'chick', at: at3(CHICK_START), yaw: Math.PI });

const JOB = Object.freeze({
  id: 'roofs-pigeon', place: 'roofs', icon: 'chick', premise: 'roofs.job.pigeon.premise', finish: 'roofs.job.pigeon.finish', ending: 'roofs-coo',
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
      handoff: { sight: 'A white pigeon stands in the alley ahead of her, cooing, pale rings spreading from it as it looks straight at her', at: at3(GUIDE_START), sound: 'call', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'the white pigeon flutters up onto the bin lid, then onto the shed roof, looking back at her each time', at: at3(ROUTE_SHED[0]), sound: 'call', actor: { who: 'guide', act: 'walkTo', to: { ...at2(ROUTE_SHED[1]), route: 'shed' } } },
      notice: { x: GUIDE_START.x, y: 0.6, z: GUIDE_START.z }, state: 'she is up on the shed roof, and the white pigeon is on it with her', stamp: '🕊️',
      kidSays: 'A white pigeon is cooing at me, and it flutters up to the bin and the shed roof! I climb up after it.',
      fx: ['callring'],
    },
    { // 2. it hops roof to roof, plank to pipe to ridge to chimney, and waits whenever she falls behind; it stops on the clock tower's first ring
      kind: 'follow', where: { x: TOWER_FOOT.x, y: TOWER_FOOT.y, z: TOWER_FOOT.z, r: 3 }, retry: TOWER_RETRY,
      mover: { type: 'follow', path: TOWER_PATH.map((p) => ({ x: p.x, z: p.z, stop: 1.2 })), wake: 12, lag: 13, speed: 3.8, actor: { who: 'guide' } },
      handoff: { sight: 'The white pigeon on the far end of the shed roof coos at her and flies off across the planks toward the next roof', at: at3(TOWER_PATH[0]), sound: 'call', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'pale rings spreading from the white pigeon as it hops from roof to roof ahead of her, stopping to look back', at: at3(TOWER_PATH[1]), sound: 'call', actor: { who: 'guide', act: 'look' } },
      notice: { x: TOWER_PATH[0].x, y: TOWER_PATH[0].y + 0.6, z: TOWER_PATH[0].z }, state: 'she is on the clock tower, beside the white pigeon', stamp: '🏙️',
      kidSays: 'The white pigeon hops from roof to roof, and waits when I fall behind. I follow it all the way to the clock tower!',
      fx: ['callring'],
    },
    { // 3. the pigeon flies up onto the belfry's edge and calls; a small chick cheeps up there, rings of light spreading from it; twinkles climb the belfry's one climb
      kind: 'reach', where: { x: CHICK_START.x, y: BELFRY_Y, z: CHICK_START.z, r: 1.5 }, retry: at2(TOWER_FOOT),
      handoff: { sight: 'The white pigeon flies up onto the edge of the belfry above her and calls down, looking at her', at: at3(GUIDE_BELFRY), sound: 'squeak', actor: { who: 'guide', act: 'walkTo', to: at3(GUIDE_BELFRY) } },
      beacon: { sight: 'pale rings spreading from a small chick up on the belfry, cheeping, and twinkles climbing the one way up', at: at3(CHICK_START), stairs: STAIR_BELFRY.map(at3), sound: 'squeak', actor: { who: 'chick', act: 'call' } },
      notice: { x: GUIDE_BELFRY.x, y: GUIDE_BELFRY.y + 0.6, z: GUIDE_BELFRY.z }, state: 'she is on the belfry beside the little chick', stamp: '🐥',
      kidSays: 'The white pigeon is on the belfry calling, and a little chick is cheeping up there! I climb up to it.',
      fx: ['callring', 'stairglow'],
    },
    { // 4. the chick follows her down and along the warehouse roof; the white pigeon flies on ahead, perch by perch, to the pigeon loft, where the other pigeons coo
      kind: 'lead', where: { x: CHICK_HOME.x, y: LOFT_Y, z: CHICK_HOME.z, r: 3 },
      mover: { type: 'lead', start: at2(CHICK_START), home: at2(CHICK_HOME), near: 1.3, far: 8, call: 14, speed: 3.4, actor: { who: 'chick' } },
      handoff: { sight: 'The little chick hops down to her side, and the white pigeon flies off west across the warehouse roof, looking back', at: at3(ROUTE_HOME[0]), sound: 'call', actor: { who: 'guide', act: 'walkTo', to: { ...at2(ROUTE_HOME[0]), route: 'home' } } },
      beacon: { sight: 'the white pigeon hopping on ahead along the warehouse roof toward the pigeon loft, pale rings spreading from it, and the loft pigeons cooing far off', at: at3(GUIDE_LOFT), sound: 'call', actor: { who: 'guide', act: 'look' } },
      notice: { x: GUIDE_LOFT.x, y: LOFT_Y + 0.5, z: GUIDE_LOFT.z }, state: 'the little chick is on the pigeon loft, home', stamp: '🏠',
      kidSays: 'The chick hops after me, and the white pigeon flies ahead toward the pigeon loft! I lead the chick home.',
      fx: ['callring'],
    },
  ],
});

export const RECIPES = Object.freeze([JOB]);
