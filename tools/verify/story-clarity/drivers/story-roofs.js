// The Rooftops: "The Magpie's Stash" (src/placestory/roofs/), the way with Long Leap (test/magpiestory.test.js). The save is
// set up so the walked cat holds Long Leap. The long walk up from the alley is not driven: she is placed on the roofs.
import * as S from '../../../../src/placestory/roofs/spots.js';
import { FLAG } from '../../../../src/placestory/roofs/rules.js';
import { rec, obj, xz, waitFor, holds } from './_f2.js';

const CRATE = { x: 35.85, z: 8.15 };

export default {
  id: 'story-roofs', place: 'roofs', title: 'The Magpie’s Stash',
  premise: 'Card: “A magpie stole the pigeons’ bell!”',
  async *run(h) {
    const r = () => rec(h, 'roofs');
    const has = (b) => (r().flags & b) !== 0;
    await h.load({
      place: 'roofs',
      save: (p) => {
        p.state.trialRule = 1;
        p.state.catStats ??= {};
        for (const id of new Set(['tabby', p.state.selectedCat].filter(Boolean))) p.state.catStats[id] = { grow: { speed: 0, agility: 1.5, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: ['long-leap'] };
        p.state.skills = ['long-leap'];
      },
    });
    h.note('save set up so the walked cat holds the Long Leap skill (the story’s first way)');
    await h.explore();
    yield await h.arrive();
    // a spot on the roofs: the roof itself is the ground; only what stands above it is given as a height
    const at = (p) => { const g = h.S().ground.y(p.x, p.z); return p.y !== undefined && p.y - g > 0.3 ? { x: p.x, z: p.z, y: p.y - g } : { x: p.x, z: p.z }; };
    const bird = () => xz(obj(h, 'magpieStory:magpie')?.position ?? S.NEST);

    yield* h.step({
      title: 'watch the magpie take the bell', kind: 'watch', intent: 'The magpie swoops down with the bell, chatters in front of her, and flies off to its nest',
      cue: S.THEFT_PASS,
      go: async () => { await waitFor(h, () => obj(h, 'magpieStory:magpie')?.visible, 'the magpie coming', 15000); h.put(h.at, bird()); await h.sleep(900); },
      act: async () => { await h.sleep(2000); h.put(h.at, bird()); await h.sleep(500); }, check: () => r().step >= 1, after: 300,
    });
    await h.sleep(2500);
    h.put(h.at, bird());
    await h.sleep(600);
    yield h.shot('theft-away', 'extra', 'the magpie going away over the roofs');
    await h.sleep(7000);
    yield h.shot('theft-over', 'extra', 'after the theft: what is left to go by');

    h.note('the climb from the alley to the high roofs is not driven (a long traversal course): she is placed on the warehouse roof');
    await h.stand(at({ x: -27, y: S.HIGH_Y, z: -34 }), S.NEST, 2500);
    yield h.shot('on-roofs', 'extra', 'placed on the high roofs, facing the nest');
    yield* h.step({
      title: 'try to leap at the sitting magpie', kind: 'jump', intent: 'It will not let her: it flaps up, a mark over its head, and the foil’s glint stands out',
      cue: S.NEST, at: at(S.TAKEOFF), face: S.NEST, wait: 900, act: () => h.jump(), after: 900, check: () => !has(FLAG.DOWN),
    });
    await h.sleep(4000);
    yield* h.step({
      title: 'pick up the scrap of foil', kind: 'take', intent: 'Foil flashes: a thing a magpie likes (glint over it)',
      cue: S.FOIL_AT, at: at(S.FOIL_AT), face: S.NEST, wait: 900, act: () => h.press('foil'), check: () => holds(h, 'foil'),
    });
    yield* h.step({
      title: 'put the foil down in the sun', kind: 'place', intent: 'Three places may take it; only in the sun does it flash and lure the magpie (the others are in shadow)',
      cue: S.FOIL_SPOTS[S.SUN], at: at(S.FOIL_SPOTS[S.SUN]), face: S.NEST, wait: 900, act: () => h.press('put the foil'), check: () => has(FLAG.LURED), after: 1800,
    });
    const onLantern = () => { const p = h.cat.position; return p.x > S.LANTERN.x0 - 0.3 && p.x < S.LANTERN.x1 + 0.3 && p.z > S.LANTERN.z0 - 0.3 && p.z < S.LANTERN.z1 + 0.3 && p.y > S.HIGH_Y - 0.4; };
    yield* h.step({
      title: 'leap to the lantern roof', kind: 'jump', intent: 'The nest is not guarded: the long leap from the tank',
      cue: S.NEST, at: at(S.TAKEOFF), face: { x: -20.65, z: -34 }, wait: 1200,
      act: async () => { await h.jump(); await h.sleep(2200); h.at = xz(h.cat.position); }, check: onLantern,
    });
    if (!onLantern()) { h.note('the leap did not land her on the lantern roof as driven: she is placed there'); }
    yield* h.step({
      title: 'tip the nest', kind: 'press', intent: 'Tip it: everything falls to the roof below',
      cue: S.NEST, at: at({ x: S.NEST.x - 0.9, y: S.HIGH_Y, z: S.NEST.z }), face: S.NEST, wait: 900, act: () => h.press('tip'), check: () => has(FLAG.DOWN), after: 900,
    });
    const take = (id, label, title, intent, face) => h.step({
      title, kind: 'take', intent, cue: S.PILE[id], at: at(h.shortOf(S.PILE[id], face, 0.5)), face: S.PILE[id], wait: 900,
      act: () => h.press(label), check: () => holds(h, id),
    });
    yield* take('bell', 'bell', 'take the bell', 'Three things fell: the bell is the pigeons’', { x: -20.2, z: -27 });
    // sneak: moving while its head is up loses the bell
    const pose = () => obj(h, 'magpieStory:magpie')?.userData.pose;
    const LOFT_SIDE = { x: -33, y: S.HIGH_Y, z: -43.6 };
    yield* h.step({
      title: 'take the bell home to the loft, freezing when it looks', kind: 'sneak', intent: 'The magpie watches from the loft: move while it preens, keep still when its head comes up; then hang the bell',
      cue: LOFT_SIDE,
      go: async () => {
        await h.sleep(3000);
        await h.stand(at({ x: -28, y: S.HIGH_Y, z: -40 }), LOFT_SIDE, 200);
        if (!holds(h, 'bell')) h.note('the magpie took the bell back on the way (she moved under its eye): fetched again');
      },
      act: async () => {
        for (let i = 0; i < 3 && !has(FLAG.BELL); i++) {
          if (!holds(h, 'bell')) { await h.stand(at(S.PILE.bell), S.PILE.bell, 800); await h.press('bell'); await h.sleep(4000); }
          await waitFor(h, () => pose() === 'look', 'its look', 15000);
          await waitFor(h, () => pose() === 'preen', 'its preening', 15000);
          h.put(at(LOFT_SIDE), { x: -33, z: -42.8 });
          await h.sleep(600);
          await h.press('hang up the bell');
          await h.sleep(500);
        }
        h.at = xz(h.cat.position);
      },
      check: () => has(FLAG.BELL),
    });
    yield* take('eyepiece', 'eyepiece', 'take the brass eyepiece', 'The second thing: it belongs to the telescope', { x: -18.6, z: -27 });
    yield* h.step({
      title: 'fit the eyepiece in the telescope', kind: 'give', intent: 'The telescope on the corner shop has an empty brass ring',
      cue: S.TELESCOPE_AT, at: at(S.TELESCOPE_AT), face: S.RING_AT, wait: 900, act: () => h.press('fit the eyepiece'), check: () => has(FLAG.EYE),
    });
    const crate = () => h.S().areaData.perches.find((p) => Math.hypot(p.x - CRATE.x, p.z - CRATE.z) < 0.1);
    yield* h.step({
      title: 'climb the crate and look through', kind: 'climb', intent: 'Looking through shows a bare spike on the clock tower: that is where the weathercock belongs',
      cue: CRATE, at: at({ x: CRATE.x, z: CRATE.z + 1 }), face: CRATE, wait: 900,
      act: async () => {
        await h.jump(); await h.sleep(1500);
        if (!has(FLAG.LOOKED)) {
          h.note('the jump did not put her on the telescope crate as driven: she is set on it');
          const c = crate();
          h.put({ x: c.x, z: c.z, y: c.y }, S.TELESCOPE_AT); h.S().perched = c;
          await h.sleep(1500);
        }
      },
      check: () => has(FLAG.LOOKED), after: 600,
    });
    h.S().perched = null;
    h.at = xz(h.cat.position);
    yield* take('cock', 'weathercock', 'take the little weathercock', 'The magpie lets it go now', { x: -17, z: -27 });
    yield* h.step({
      title: 'set it on the tower spike', kind: 'give', intent: 'Top of the clock tower; the pigeons wheel round her',
      cue: S.SPIKE_AT, at: at({ x: S.SPIKE_AT.x - 0.8, y: S.TOP_Y, z: S.SPIKE_AT.z }), face: S.SPIKE_AT, wait: 900,
      act: () => h.press('spike'), check: () => r().done === 1, after: 1500, last: true,
    });
    await h.sleep(4000);
    yield h.shot('finish', 'bottom', '4 s after the end');
  },
};
