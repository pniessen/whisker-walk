// The Market: "A Button for a Key" (src/placestory/market/). The way through is the ribbon route of test/placestorymarket.walk.test.js.
import { BOY, HOMES, BALCONY, offerSpot, keySpot } from '../../../../src/placestory/market/layout.js';
import { FLAG, KEY_IDS } from '../../../../src/placestory/market/rules.js';
import { stallById, stallClimb } from '../../../../src/world/marketplan.js';
import { rec, near, waitFor, held } from './_f1.js';

const stallAt = (id) => stallById(id).at;
const BY_BOY = { x: BOY.x + 0.5, z: BOY.z + 0.3 };
const MIDDLE = { x: 0, z: 6 };

export default {
  id: 'story-market', place: 'market', title: 'A Button for a Key',
  premise: 'Card: “A toy boat sits still beside the fountain. A big red button lies on the cobbles nearby.” (placestory/cards.js). Ribbon way.',
  async *run(h) {
    const flags = () => rec(h, 'market').flags;
    const stage = () => rec(h, 'market').slot[2];
    await h.load({ place: 'market' });
    await h.explore();
    yield await h.arrive();

    yield* h.step({
      title: 'look at the boy’s boat', kind: 'look', intent: 'A boy’s boat has lost its key: see the shape of the keyhole (“everything is told in the world”)',
      cue: BOY, at: BY_BOY, face: BOY, act: () => h.press('look at the boat'),
    });
    await h.press('close the picture');
    yield* h.step({
      title: 'take the big red button', kind: 'take', intent: '“A big red button lies on the cobbles nearby.”',
      cue: HOMES.button, go: () => h.stand(near(h, HOMES.button, 0.7), HOMES.button), act: () => h.press('pick up'),
      check: () => !!held(h),
    });
    const offer = (title, stall, intent, check) => h.step({ title, kind: 'swap', intent, cue: stallAt(stall), at: offerSpot(stall), face: stallAt(stall), act: () => h.press('offer'), check });
    yield* offer('offer the button at the toy stall', 'toys', 'The toy seller wants the button (shown on the counter shelf) and gives a short ribbon', () => stage() === 1);
    yield* offer('offer the ribbon at the flower stall', 'flowers', 'The flower seller wants the ribbon and gives a posy', () => stage() === 2);
    yield* offer('offer the posy at the trinket stall', 'bric', 'The trinket seller wants flowers; the three keys come out', () => stage() === 5);
    const right = keySpot(KEY_IDS.indexOf('keyright'));
    yield* h.step({
      title: 'take the right key', kind: 'choose', intent: 'Three keys on the counter: take the one that matches the boat’s keyhole',
      cue: right, at: right, face: stallAt('bric'), act: () => h.press('take this key'), check: () => held(h)?.includes('keyright'),
    });
    yield* h.step({
      title: 'show the boy the key', kind: 'give', intent: 'The key fits: the boat sails, then the wind takes its flag up to a balcony',
      cue: BOY, at: BY_BOY, face: BOY, act: () => h.press('show him the key'), check: () => flags() & FLAG.FITTED, after: 1500,
    });
    await h.sleep(8000);
    yield h.shot('flag-gone', 'mid', '8 s later: the boat has sailed and the wind has taken the flag');
    yield h.shot('flag-balcony', 'mid', (h.put(h.at, BALCONY), 'turned toward the balcony'));
    await h.sleep(900);
    yield h.shot('flag-balcony-2', 'mid', 'facing the balcony');

    yield* h.step({
      title: 'take the thick wedge', kind: 'take', intent: 'The butcher’s block wobbles: the wedge lies in the square',
      cue: HOMES.wedge, go: () => h.stand(near(h, HOMES.wedge), HOMES.wedge), act: () => h.press('wedge'), check: () => held(h)?.includes('wedge'),
    });
    yield* offer('offer the wedge to the butcher', 'butcher', 'He puts up a board over the stalls: the first half of a high road', () => flags() & FLAG.BOARD_BUTCHER);
    yield* h.step({
      title: 'let the cheese seller finish lunch', kind: 'wait', intent: 'See what he wants (a brush), go away to the middle, he finishes lunch (comment: lunch())',
      cue: stallAt('cheese'), at: offerSpot('cheese'), face: stallAt('cheese'),
      act: async () => { await h.sleep(800); await h.stand(MIDDLE, stallAt('cheese'), 2000); await waitFor(h, () => flags() & FLAG.LUNCH, 'lunch', 8000); },
      check: () => flags() & FLAG.LUNCH, after: 300,
    });
    yield* h.step({
      title: 'take the little brush', kind: 'take', intent: 'The cheese board is dusty: bring the brush',
      cue: HOMES.brush, go: () => h.stand(near(h, HOMES.brush), HOMES.brush), act: () => h.press('brush'), check: () => held(h)?.includes('brush'),
    });
    yield* offer('offer the brush to the cheese seller', 'cheese', 'He puts up the second board, to the balcony', () => flags() & FLAG.BOARD_CHEESE);

    const crate = stallClimb('butcher').crate;
    const foot = { x: crate.x + 0.4, z: crate.z };
    const onBalcony = () => { const p = h.S().perched; return !!p && p.x === BALCONY.x && p.y === BALCONY.y; };
    yield* h.step({
      title: 'climb the boards to the balcony', kind: 'climb', intent: 'Both boards make a road: jump, jump again, up to the little flag',
      cue: foot, at: foot, face: { x: crate.x, z: crate.z },
      act: async () => { for (let i = 0; i < 24 && !onBalcony(); i++) { await h.jump(); await h.sleep(900); } },
      check: onBalcony,
    });
    h.at = { x: BALCONY.x, z: BALCONY.z, y: BALCONY.y };
    yield* h.step({ title: 'take the little flag', kind: 'take', intent: 'The boat’s flag is up here: take it', act: () => h.press('flag'), check: () => held(h)?.includes('flag') });
    yield* h.step({
      title: 'give the boy his flag', kind: 'give', intent: '“The flag is back on the boat.”',
      cue: BOY, at: BY_BOY, face: BOY, act: () => h.press('give him the flag'), check: () => rec(h, 'market').done === 1, after: 1500, last: true,
    });
    await h.sleep(5000);
    yield h.shot('finish', 'bottom', '5 s after the end');
  },
};
