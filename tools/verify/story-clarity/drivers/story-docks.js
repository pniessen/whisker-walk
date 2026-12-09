// The Docks: "Where Does the Supper Go?" (src/placestory/docks/). The way through follows test/dockstory.test.js.
import { PLATE, PATH, COVERS, OLD, SIT, MOORINGS, PUNT, STEPS_X, THINGS } from '../../../../src/placestory/docks/layout.js';
import { FLAG } from '../../../../src/placestory/docks/rules.js';
import { rec, obj, xz, waitFor } from './_f2.js';

const north = MOORINGS.north.land;

export default {
  id: 'story-docks', place: 'docks', title: 'Where Does the Supper Go?',
  premise: 'Card: “The supper plate by the market is nearly empty again. Someone very quiet comes for it.”',
  async *run(h) {
    const r = () => rec(h, 'docks');
    await h.load({ place: 'docks' });
    await h.explore();
    yield await h.arrive();
    const grey = () => obj(h, 'dockStory:grey');
    const mode = () => grey()?.userData.mode;
    const passed = () => grey()?.userData.passed ?? 0;
    const behind = (i) => {
      const corner = PATH.find((p) => p.look === i), c = COVERS[i];
      const dx = c.x - corner.x, dz = c.z - corner.z, d = Math.hypot(dx, dz);
      return { x: c.x + (dx / d) * 0.9, z: c.z + (dz / d) * 0.9 };
    };
    yield* h.step({
      title: 'go to the supper plate', kind: 'go', intent: 'A thin grey cat takes a piece of supper from the plate and slips away: follow it (pale light over the plate)',
      cue: PLATE, go: () => h.stand({ x: PLATE.x + 3, z: PLATE.z }, PLATE, 600),
      act: () => waitFor(h, () => mode() === 'walk', 'the grey cat setting off'), check: () => mode() !== 'plate',
    });
    for (let i = 0; i < 3; i++) {
      yield* h.step({
        title: `hide from its look, corner ${i + 1}`, kind: 'hide', intent: 'Its ear flicks, then it looks back: be behind the crates (pale light over the crate)',
        cue: COVERS[i],
        go: async () => {
          await h.stand(behind(i), xz(grey().position), 700);
          await waitFor(h, () => ['flick', 'wash'].includes(mode()) && passed() <= i, 'the ear flick', 30000);
          h.put(behind(i), xz(grey().position)); await h.sleep(300);
        },
        act: () => waitFor(h, () => passed() > i, `getting past corner ${i + 1}`, 30000), after: 400,
        check: () => passed() > i,
      });
    }
    yield* h.step({
      title: 'come up to the old cat', kind: 'follow', intent: 'The grey cat took the supper to an old cat by an upturned rowboat: go to them',
      cue: OLD,
      go: async () => { await waitFor(h, () => mode() === 'there', 'the grey cat arriving', 40000); await h.stand({ x: OLD.x - 6, z: OLD.z - 1 }, OLD, 800); },
      act: () => h.stand({ x: OLD.x - 4, z: OLD.z - 1 }, OLD, 600), check: () => r().step >= 1,
    });
    yield* h.step({
      title: 'sit still by the old cat', kind: 'wait', intent: 'A mat (and pale light) mark where to sit; keep still until the old cat trusts her. Then a gull tips her things in the canal',
      cue: SIT, at: SIT, face: OLD, wait: 600, act: () => waitFor(h, () => r().step >= 2, 'the old cat deciding', 20000), check: () => r().step >= 2,
    });
    await h.sleep(1500);
    yield h.shot('gull', 'extra', 'the gull tips the blanket and supper into the canal');
    await h.sleep(3000);
    yield* h.step({
      title: 'climb into the punt', kind: 'board', intent: 'Her things float in the canal: the punt at the steps (pale light) will take her to them',
      cue: MOORINGS.north, at: north, face: MOORINGS.north, wait: 900, act: () => h.press('climb into the punt'),
      after: 1800, check: () => obj(h, 'dockStory:punt').userData.aboard,
    });
    const fish = (kind, to) => async () => {
      const bit = kind === 'blanket' ? FLAG.BLANKET : FLAG.SUPPER;
      let dest = to;
      for (let tries = 0; tries < 3 && !(r().flags & bit); tries++) {
        const thing = obj(h, `dockStory:${kind}`);
        const at = MOORINGS[dest === 'south' ? 'north' : 'south'];
        const lane = (dest === 'south' ? -1 : 1) * THINGS[kind].lane;
        const due = Math.abs(at.z - lane) / PUNT.speed;
        let early = false;
        await waitFor(h, () => {
          const eta = (STEPS_X - thing.position.x) / THINGS[kind].speed;
          if (thing.visible && eta > due + 0.5) early = true;
          return early && thing.visible && eta > 0 && eta <= due;
        }, `the ${kind} drifting into line`, 70000);
        await h.press('push off');
        await h.sleep((4.4 / PUNT.speed) * 1000 + 600);
        dest = dest === 'south' ? 'north' : 'south';
      }
    };
    const came = (kind) => async () => {
      await waitFor(h, () => { const t = obj(h, `dockStory:${kind}`); return t.visible && t.position.x > 23 && t.position.x < 25; }, `the ${kind} in sight`, 70000);
    };
    yield* h.step({
      title: 'push off and meet the blanket', kind: 'catch', intent: 'The punt glides straight across at one speed: push off at the right moment (pale light over the thing)',
      go: came('blanket'), act: fish('blanket', 'south'), after: 200, check: () => r().flags & FLAG.BLANKET,
    });
    const side = () => (obj(h, 'dockStory:punt').userData.at === 'south' ? 'north' : 'south');
    yield* h.step({
      title: 'push off and meet the supper', kind: 'catch', intent: 'Again, for the supper',
      go: came('supper'), act: () => fish('supper', side())(), after: 200, check: () => r().step >= 3,
    });
    yield* h.step({
      title: 'hop ashore', kind: 'jump', intent: 'Both things are aboard: back to the old cat',
      cue: OLD, act: () => h.jump(), after: 1800, check: () => !obj(h, 'dockStory:punt').userData.aboard,
    });
    h.at = xz(h.cat.position);
    yield* h.step({
      title: 'give the old cat her things', kind: 'give', intent: '“Three cats share supper, and the punt is hers.”',
      cue: OLD, at: { x: OLD.x - 1.2, z: OLD.z }, face: OLD, wait: 900, act: () => h.press('give the old cat'), check: () => r().done === 1, last: true,
    });
    await h.sleep(4000);
    yield h.shot('finish', 'bottom', '4 s after the end');
  },
};
