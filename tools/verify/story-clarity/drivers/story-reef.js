// The Reef: "Marlo and the Reef" (src/reefmission.js, world/reefmarlo.js, reefhouse.js). The Sealab and wreck tales are not filmed here.
import { arrive, words, rec, by, meowShot } from './_f4.js';

export default {
  id: 'story-reef', place: 'reef', title: 'Marlo and the Reef',
  premise: 'Card: “A shy little crab named Marlo needs a new shell. Say hello to him on the sand by the ladder.” (ui/storycardwords.js)',
  async *run(h) {
    yield* arrive(h, { place: 'reef' });
    const S = await h.mod('/src/world/reefstory.js');
    const W = await h.mod('/src/world/reefwing.js');
    const marlo = S.MARLO.start;
    const P = {
      meet: await words(h, 'reef.marlo.prompt'), take: await words(h, 'reef.shell.prompt'), give: await words(h, 'reef.marlo.give'),
    };
    const step = () => rec(h, 'reef').step ?? 0;
    yield* h.step({
      title: 'say hello to Marlo', kind: 'meet', intent: '“Say hello to him on the sand by the ladder.”',
      cue: marlo, at: by(h, marlo, 2.0), face: marlo, act: () => h.press(P.meet), check: () => step() >= 1, after: 1000,
    });
    const shells = S.STORY_SHELLS;
    yield* meowShot(h, 'meow-1', shells[0]);
    const where = ['“in the Kelp Garden”', '“up on the coral ledge” (hold the kick button to float up)', '“in a little cave”'];
    const names = ['too-small', 'too-big', 'just-right'];
    // where she gives each shell: open sand a few steps back; Marlo follows and comes to her
    const give = [{ x: -17, z: 20 }, { x: 12, z: 6 }, { x: 22, z: -18 }];
    for (let i = 0; i < 3; i++) {
      const s = shells[i];
      await h.sleep(2000);
      yield* h.step({
        title: `get the ${names[i]} shell`, kind: s.minLift ? 'float+take' : 'take', intent: `“Find three shells for him” ${where[i]}`, cue: s,
        go: () => h.stand(by(h, s, s.minLift ? 1.6 : 1.1), s),
        act: async () => {
          if (!s.minLift) { await h.press(P.take); return; }
          const held = h.key('Space', 3200);
          await h.sleep(2400);
          await h.press(P.take);
          await held;
        },
        after: 900,
      });
      yield* h.step({
        title: `give Marlo the ${names[i]} shell`, kind: 'give', intent: 'Bring each shell to Marlo; he tries it (too small, too big, just right)', cue: marlo,
        go: async () => { await h.stand(give[i], s); await h.sleep(3500); },
        act: () => h.press(P.give), check: () => step() >= i + 2, after: 1200,
      });
    }
    await h.until(() => step() >= 5, 'Marlo to try it on', 30000).catch(() => h.note('Marlo never tried the shell on'));
    await h.sleep(3000);
    yield h.shot('tryon', 'mid', 'Marlo has tried the shell on (happens by itself)');
    for (let i = 0; i < 3; i++) {
      const l = W.LANTERNS[i];
      yield* h.step({
        title: `touch lantern coral ${i + 1}`, kind: 'touch', intent: '“Now light up the coral: touch the three lantern corals, one after another.” (just stand beside one)', cue: l,
        go: () => h.stand(by(h, l, 3.2), l),
        act: () => h.stand(by(h, l, 1.2), l, 600), check: i === 2 ? () => step() >= 6 : undefined, after: 1200,
      });
    }
    yield* h.step({
      title: 'watch the housewarming parade (it starts by itself)', kind: 'watch', intent: '“Every lantern is lit! … Everyone is swimming over to say welcome home!” (the card still says “Start the housewarming”, but the third coral starts it)',
      act: () => h.sleep(4000), after: 800, last: true,
    });
    await h.sleep(6000);
    yield h.shot('show', 'bottom', 'the parade');
    await h.until(() => step() >= 7, 'the parade to pay', 40000).catch(() => h.note('the story never paid'));
    await h.sleep(2500);
    yield h.shot('finish', 'bottom', 'the story is told');
  },
};
