// Lighthouse Point: "Gull Rock", Pebble's rescue (src/placestory/lighthouse/), the way with Long Leap
// (test/pebblestory.test.js). The save is set up: the kitten job done twice, and the walked cat holds Long Leap.
import { NEAR_POST, FAR_POST, PEBBLE_AT, BISCUIT_AT, BLANKET_AT, COILS, PULLS } from '../../../../src/placestory/lighthouse/spots.js';
import { rec, xz, holds } from './_f2.js';

const coil = (id) => COILS.find((c) => c.id === id);

export default {
  id: 'story-lighthouse', place: 'lighthouse', title: 'Gull Rock',
  premise: 'Card: “Pebble is out on Gull Rock, and Biscuit can’t reach her.”',
  async *run(h) {
    const r = () => rec(h, 'lighthouse');
    await h.load({
      place: 'lighthouse',
      save: (p) => {
        p.state.journal.lhjobkitten = 2;
        p.state.trialRule = 1;
        p.state.catStats ??= {};
        for (const id of new Set(['tabby', p.state.selectedCat].filter(Boolean))) p.state.catStats[id] = { grow: { speed: 0, agility: 1.5, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: ['long-leap'] };
        p.state.skills = ['long-leap'];
      },
    });
    h.note('save set up: Pebble brought home twice before (the chapter’s gate), and the walked cat holds Long Leap');
    await h.explore();
    yield await h.arrive();
    const take = (title, spot, say, id, intent) => h.step({
      title, kind: 'take', intent, cue: spot, go: () => h.stand(h.shortOf(spot, h.at, 0.65), spot, 1200),
      act: () => h.press(say), check: () => holds(h, id),
    });
    const hopId = (id) => h.S().areaData.traversal.hops.find((x) => x.id === id);

    yield* h.step({
      title: 'find Biscuit and see Pebble across', kind: 'go', intent: 'Paw prints from the porch lead to the cliff lip: Biscuit paws at the snapped line; Pebble is on the rock',
      cue: NEAR_POST, go: () => h.stand({ x: -35, z: -29 }, PEBBLE_AT, 1500),
      act: () => h.stand({ x: NEAR_POST.x + 0.8, z: NEAR_POST.z + 1 }, PEBBLE_AT, 800), check: () => r().step >= 1,
    });
    yield* take('take a rope (the furry one)', coil('frayed'), 'furry rope', 'frayed', 'Three coils with red-bound ends lie about: one reaches and holds');
    yield* h.step({
      title: 'try the furry rope at the post', kind: 'try', intent: 'It frays and splashes into the sea: wrong rope, it goes back',
      cue: NEAR_POST, at: NEAR_POST, face: FAR_POST, wait: 900, act: () => h.press('take one end'), after: 1500, check: () => !holds(h, 'frayed'),
    });
    await h.sleep(2500);
    yield* take('take the big smooth rope', coil('sound'), 'smooth rope', 'sound', 'At the back of the cave: the right one');
    yield* h.step({
      title: 'tie it at the post', kind: 'press', intent: 'It reaches and holds: she keeps the end in her mouth to take across',
      cue: NEAR_POST, at: NEAR_POST, face: FAR_POST, wait: 900, act: () => h.press('take one end'), after: 1500, check: () => holds(h, 'sound'),
    });
    await h.sleep(2000);
    const onRock = () => h.cat.position.x < -42;
    yield* h.step({
      title: 'leap the gap to Gull Rock', kind: 'jump', intent: 'The long leap, rope and all',
      cue: PEBBLE_AT,
      go: async () => { const x = hopId('long-gull-out'); await h.stand({ x: x.x0, z: x.z0 }, { x: x.x1, z: x.z1 }, 1200); },
      act: async () => { await h.jump(); await h.sleep(2200); h.at = xz(h.cat.position); }, check: onRock,
    });
    if (!onRock()) h.note('the leap did not put her on the rock as driven: placed there');
    yield* h.step({
      title: 'hook the rope on the rock’s post', kind: 'press', intent: 'The line is up again, with the basket on it',
      cue: FAR_POST, at: FAR_POST, face: NEAR_POST, wait: 900, act: () => h.press('hook the rope'), check: () => r().step >= 2, after: 900,
    });
    await h.stand({ x: NEAR_POST.x + 1.2, z: NEAR_POST.z + 1.2 }, PEBBLE_AT, 1500);
    h.note('after hooking she is placed back on the near side (the leap back is not filmed)');
    yield* h.step({
      title: 'watch: Pebble will not get in the basket', kind: 'watch', intent: 'The basket slides over, Pebble sniffs it, will not climb in, looks to the porch: she wants her blanket',
      cue: PEBBLE_AT, act: async () => { await h.sleep(7000); }, after: 200,
    });
    await h.sleep(7000);
    yield h.shot('basket-back', 'extra', 'the basket has come back empty');
    yield* take('fetch Pebble’s blanket', BLANKET_AT, 'blanket', 'blanket', 'By the cottage porch, where Pebble looked');
    yield* h.step({
      title: 'put the blanket in the basket', kind: 'give', intent: 'Over it goes, and Pebble climbs aboard',
      cue: NEAR_POST, at: NEAR_POST, face: PEBBLE_AT, wait: 900, act: async () => { await h.press('put the blanket'); await h.sleep(3500); }, after: 1000,
      check: () => !holds(h, 'blanket'),
    });
    await h.sleep(2500);
    yield* h.step({
      title: 'pull the rope, three times', kind: 'press', intent: 'Haul Pebble home in the basket',
      cue: PEBBLE_AT, act: async () => { for (let i = 0; i < PULLS; i++) { await h.press('pull'); await h.sleep(1500); } }, after: 500,
      check: () => r().done === 1, last: true,
    });
    await h.sleep(2500);
    h.put(h.at, BISCUIT_AT);
    await h.sleep(1000);
    yield h.shot('finish', 'bottom', 'Pebble home with Biscuit');
  },
};
