// =============================================================================
// PLACE JOBS, THE MARKET SQUARE: THE RUNAWAY CHEESE (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   market-cheese  A cheese rolled off its stall   listen (the seller waves, the cheese rolls off), follow (the rolling cheese, round the fountain), sneak (the stray guards it), carry (home)
// Where things are: marketdata.js. What they look and sound like: marketacts.js. Every step is found from where the last one ended by SIGHT: the cheese seller stands in the square in
// view of the spawn and waves while his cheese rolls away from his feet (the seller and the rolling cheese are the cue; no light pillar anywhere), the cheese bumps the fountain and rolls on
// (she follows at a walk), the stray sits by the fish stall and looks about (a pale cone on the ground shows where), and the seller waves from his stall. A sound is only an extra.
// The Market's own missions and the stallholders' treats sit out on a job walk, and so does the cheese stall's own keeper (the seller stands in for him): world/marketlife.js.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerMarketActs } from './marketacts.js';
import { SELLER_START, SELLER_MEET, CHEESE_START, ROLL, CHEESE_REST, SELLER_HOME, SNEAK_RETRY, SNEAK_R, STRAY_AT, STRAY_YAWS, STACK, FISH_STALL, DELIVER, COUNTER_AT } from './marketdata.js';

registerJobText({
  'market.job.cheese.premise': () => phrase('market.job.cheese.premise'),
  'market.job.cheese.finish': () => phrase('market.job.cheese.finish'),
});
registerMarketActs();

const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat and person models face -z
const P1 = ROLL[0];
const seller = () => ({ type: 'market-seller', who: 'seller', at: at2(SELLER_START), yaw: yawFacing(SELLER_START, { x: 0, z: 20.5 }) }); // he faces the child
const cheese = () => ({ type: 'market-cheese', who: 'cheese', at: at2(CHEESE_START), yaw: yawFacing(CHEESE_START, P1) });
const stray = () => ({ type: 'market-stray', who: 'stray', at: at2(STRAY_AT), yaw: yawFacing(STRAY_AT, { x: -6, z: 0.6 }) });

const CHEESE_JOB = Object.freeze({
  id: 'market-cheese', place: 'market', noticeR: 3.5, noticeStill: 0.6, icon: 'cheese', premise: 'market.job.cheese.premise', finish: 'market.job.cheese.finish', ending: 'market-nibble',
  cast: [seller(), cheese(), stray()], // the seller and his cheese in the square, and the stray by the fish stall, from the glimpse to the ending
  // the square from the south with the seller and the fountain, then the cheese stall's counter, where it ends
  glimpse: [
    { x: -5.5, y: 3.4, z: 21.5, lookX: 1, lookY: 1, lookZ: 8 },
    { x: 2, y: 3, z: -3.6, lookX: 6.4, lookY: 1, lookZ: -9.2 },
  ],
  steps: [
    { // 1. the seller waves; the cheese rolls away from his feet, spinning, toward the fountain
      kind: 'listen', where: { x: 1.2, z: 10, r: 2.4 },
      handoff: { sight: 'A cheese seller stands in the square with his arms up while a round cheese rolls away from his feet, spinning, toward the fountain', at: at2(CHEESE_START), sound: 'rattle', actor: { who: 'cheese', act: 'walkTo', to: at2(P1) } },
      beacon: { sight: 'twinkles on the rolling cheese, and the seller waving and calling after it, pale rings spreading from him', at: at2(P1), sound: 'call', actor: { who: 'seller', act: 'show', to: at2(P1) } },
      notice: { x: SELLER_START.x, y: 1.4, z: SELLER_START.z }, state: 'she is beside the cheese seller, the cheese rolling just ahead', stamp: '🧀',
      kidSays: 'A man is waving and shouting, and his round cheese is rolling away across the square!',
      fx: ['callring', 'clearzone'],
    },
    { // 2. it rolls on to the fountain, bumps the basin, rolls round it and across the square to the fish stall; he trots home. She follows at a walk; a rush and it keeps still.
      kind: 'follow', where: { x: CHEESE_REST.x, z: CHEESE_REST.z, r: 1.2 }, retry: at2(P1),
      mover: { type: 'follow', path: ROLL.map((p) => (p.stop ? { x: p.x, z: p.z, stop: p.stop } : at2(p))), hides: [], wake: 4.5, lag: 9, speed: 2.1, actor: { who: 'cheese', type: 'market-cheese' } },
      handoff: { sight: 'The cheese rolls on across the cobbles toward the fountain, spinning, while the seller trots off round the fountain to the cobbles beyond', at: at2(P1), sound: 'rattle', actor: { who: 'seller', act: 'walkTo', to: { x: SELLER_MEET.x, z: SELLER_MEET.z, route: 'meet' } } },
      beacon: { sight: 'twinkles ride on the rolling cheese; it bumps the fountain, waits a moment, and rolls on whenever she comes near', at: at2(P1) },
      notice: { x: P1.x, y: 0.3, z: P1.z }, state: 'the cheese has rolled to rest by the fish stall, in front of her', stamp: '🏃',
      kidSays: 'The cheese bumped the fountain and rolled on! It waits for me, so I follow it, but I do not rush.',
      fx: ['clearzone'],
    },
    { // 3. the stray sits by the cheese, behind the fish stall, looking about; creep past its gaze, behind the stall and the crates
      kind: 'sneak', where: { x: CHEESE_REST.x, z: CHEESE_REST.z, r: SNEAK_R }, retry: at2(SNEAK_RETRY),
      watcher: {
        at: at2(STRAY_AT), yaws: STRAY_YAWS.slice(), hold: [3, 5], depth: 7, half: 0.7,
        hides: [{ x: STACK.x, z: STACK.z, r: STACK.r }, ...FISH_STALL.map((p) => ({ x: p.x, z: p.z, r: 1.1 }))],
        actor: { type: 'market-ward', who: 'ward', of: 'stray' },
      },
      handoff: { sight: 'The stray cat sits by the fish stall, guarding the cheese that came to rest by it, and turns its head slowly; a pale cone on the ground shows where it looks', at: at2(STRAY_AT), sound: 'mew', actor: { who: 'ward', act: 'call' } },
      beacon: { sight: 'twinkles on the cheese, lying beside the stray; the stall and the crate stack hide her from its gaze', at: at2(CHEESE_REST) },
      notice: { x: STRAY_AT.x, y: 0.6, z: STRAY_AT.z }, state: 'she is beside the cheese and the stray never saw her', stamp: '🤫',
      kidSays: 'A stray cat is guarding the cheese. I creep behind the stall and the crates when it looks away, then sneak up to the cheese!',
      fx: ['callring', 'clearzone'],
    },
    { // 4. the cheese in her mouth, home across the square; the seller waves from his stall
      kind: 'carry', item: 'market-cheese', itemKind: 'cheese', itemAt: at2(CHEESE_REST), autoDrop: true, where: { x: DELIVER.x, z: DELIVER.z, r: DELIVER.r },
      handoff: { sight: 'The cheese seller stands on the cobbles across the square, waving both arms and calling to her, pale rings spreading from him', at: at2(SELLER_MEET), sound: 'call', actor: { who: 'seller', act: 'show', to: at2(CHEESE_REST) } },
      beacon: { sight: 'twinkles on the cheese by the fish stall; once she has it the seller walks off to his stall, looking back whenever she falls behind', at: at2(CHEESE_REST), actor: { who: 'seller', act: 'walkTo', to: { x: SELLER_HOME.x, z: SELLER_HOME.z, route: 'lead' } } },
      notice: { x: COUNTER_AT.x, y: 1.2, z: COUNTER_AT.z }, state: 'the cheese is back on its counter', stamp: '🏠',
      kidSays: 'The cheese is mine to carry! The seller is waving from his cheese stall, so I take it back to him.',
      fx: ['callring', 'market-take', 'clearzone'],
    },
  ],
});

export const RECIPES = Object.freeze([CHEESE_JOB]);
