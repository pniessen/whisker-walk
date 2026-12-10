// Mochi, the Hayloft at Appletree Farm (src/placestory/mochi/hayloft.js, hayrules.js; test/mochi.hayloft.walk.test.js).
import { loadMochi, mochi, kit, greetStep, hopOn } from './_f3m.js';
import { waitFor } from './_f3.js';
import { FLAG_UP, HAYLOFT } from '../../../../src/placestory/mochi/next.js';

const FOOT = { x: 4.6, z: -8.5 };
const NEAR = { x: 4.6, z: -6.5 };

export default {
  id: 'story-mochi-hayloft', place: 'farm', title: 'Mochi: the Hayloft',
  premise: 'Card: “Something is mewing up in the barn. Mochi has heard it too.” (hayloft.js)',
  async *run(h) {
    await loadMochi(h, 'farm', { flags: FLAG_UP });
    yield await h.arrive();
    yield* greetStep(h);
    await h.sleep(2500);
    const rec = () => h.progression.state.placeStories.mochi;
    yield* h.step({
      title: 'go to the barn', kind: 'go', intent: 'A two-line card, a 3 s glimpse of an orange kitten at the hay door; Mochi trots to the foot of the bales; the goat comes',
      cue: NEAR, go: async () => { await h.travel([h.at, h.shortOf(NEAR, h.at, 8)], 3); h.put(h.at, FOOT); await h.sleep(900); },
      act: async () => {
        await h.travel([h.at, NEAR], 2.5); h.put(h.at, FOOT);
        await waitFor(h, () => mochi(h).hay && mochi(h).hay.phase !== 'offer', 'the card', 10000);
      },
      after: 1500, check: () => (rec().flags & HAYLOFT.seen) !== 0,
    });
    await h.sleep(4500);
    yield h.shot('glimpse', 'mid', `about 8 s after the barn: phase ${mochi(h).hay.phase}`);
    await waitFor(h, () => mochi(h).hay.phase === 'climb', 'the goat in place', 30000);
    await h.sleep(500);
    const route = h.S().areaData.anchors.baleRoute;
    const hay = () => mochi(h).hay;
    // the goat butts every few seconds: she hops just after one, so that Mochi (a beat behind) has landed before the next
    const calm = () => waitFor(h, () => hay().clock.s.phase === 'rest' && hay().clock.s.t < 0.6 && hay().climb.s.phase === 'wait', 'a calm moment', 25000);
    const up = async (i) => {
      const prev = i ? route[i - 1] : NEAR;
      const from = i ? { x: prev.x, z: prev.z, y: prev.y } : h.shortOf(route[0], NEAR, 1.1);
      await calm();
      if (!i) await hopOn(h, route[i], from);
      else {
        h.put(from, route[i]); h.S().perched = route[i - 1]; await h.sleep(150); await h.jump(); await h.sleep(900);
        if (h.S().perched !== route[i]) { h.note(`bale landing ${i + 1}: placed on it`); h.S().perched = route[i]; h.ww().player.perchY = route[i].y; h.cat.position.set(route[i].x, route[i].y, route[i].z); }
        h.at = { x: route[i].x, z: route[i].z, y: route[i].y };
      }
    };
    yield* h.step({
      title: 'hop onto the first bale', kind: 'hop', intent: 'Mochi hops up a beat behind her; the goat backs up and bleats, then butts the stack',
      cue: route[0], wait: 1500, act: () => up(0), after: 1500, check: () => hay().climb.s.at >= 0,
    });
    yield* h.step({
      title: 'climb to the loft between the goat’s butts', kind: 'climb', intent: 'Hop just after a butt, so the kitten a beat behind has landed before the next; a mistimed hop drops her into soft hay',
      face: route[3], act: async () => { await up(1); await up(2); await up(3); }, after: 2200, check: () => (rec().flags & HAYLOFT.done) !== 0, last: true,
    });
    await h.sleep(2500);
    yield h.shot('finish', 'bottom', 'the pay-off: the kittens, the barn cat, the corn-husk mouse');
    await h.sleep(5000);
    yield h.shot('finish-over', 'bottom', '5 s later');
    await h.sleep(5500);
    yield h.shot('want', 'bottom', 'the want: the orange kitten creeps up on a mouse, Mochi barges in');
  },
};
