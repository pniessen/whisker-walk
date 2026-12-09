// The Greenhouse: "The Gardener's Jobs" (src/world/greenhouselife.js): the seed packets and the thirsty pots, the story card's two jobs.
import { arrive, words, by } from './_f4.js';

export default {
  id: 'story-greenhouse', place: 'greenhouse', title: 'The Gardener’s Jobs',
  premise: 'Card: “The gardener could use a helping paw. Two jobs wait at the potting bench: find the seed packets, and water the pots with a little cloud over them.” (ui/storycardwords.js)',
  async *run(h) {
    yield* arrive(h, { place: 'greenhouse' });
    const P = await h.mod('/src/world/greenhouseplan.js');
    const find = (o, depth) => {
      if (!o || typeof o !== 'object') return null;
      if (typeof o.jobOffers === 'function' && o.meshes?.packets) return o;
      if (depth > 1) return null;
      for (const k of Object.keys(o)) { let v = null; try { v = find(o[k], depth + 1); } catch { /* a getter that throws */ } if (v) return v; }
      return null;
    };
    const life = find(h.S(), 0);
    if (!life) { h.note('the greenhouse’s own jobs were not found on this walk'); return; }
    const T = { sow: await words(h, 'greenhouse.seed.prompt'), can: await words(h, 'greenhouse.can.prompt'), water: await words(h, 'greenhouse.water.prompt') };
    const st = () => life.state;
    const bench = P.POTTING;
    yield* h.step({
      title: 'go to the potting bench: what is wanted?', kind: 'look', intent: '“Two jobs wait at the potting bench” (the guide ring points there)', cue: bench,
      go: () => h.stand(by(h, P.POTTING.canHome, 3.0), bench), act: () => h.sleep(1500),
    });
    const spots = st().set;
    const near = (list) => list.slice().sort((a, b) => h.dist(a, h.at) - h.dist(b, h.at));
    let left = spots.slice();
    for (let n = 1; n <= 5; n++) {
      const s = near(left)[0];
      left = left.filter((p) => p !== s);
      if (n === 1 || n === 5) {
        yield* h.step({
          title: n === 1 ? 'find the first seed packet' : 'find the last of five packets', kind: 'find', intent: '“find the seed packets” (five lie about; walking over one picks it up)', cue: s,
          go: () => h.stand(by(h, s, 2.4), s), act: () => h.stand({ x: s.x, z: s.z }, bench, 700), check: () => st().seeds >= n, after: 700,
        });
      } else { await h.stand(by(h, s, 2.4), s); await h.stand({ x: s.x, z: s.z }, bench, 700); }
    }
    yield* h.step({ title: 'sow the seeds at the potting tray', kind: 'use', intent: '“All five! Take them to the potting tray.”', cue: bench.tray, go: () => h.stand(by(h, bench.tray, 2.0), bench.tray), act: () => h.press(T.sow), check: () => st().seedState === 'sown', after: 1800 });
    yield h.shot('sprouts', 'mid', (h.put(h.at, P.KITCHEN_BED), 'turned toward the kitchen bed'));
    await h.sleep(900);
    yield h.shot('sprouts-2', 'mid', 'the kitchen bed, where the sprouts come up');
    const can = bench.canHome;
    yield* h.step({ title: 'pick up the watering can', kind: 'take', intent: '“water the pots with a little cloud over them” (first, the can by the bench)', cue: can, go: () => h.stand(by(h, can, 1.2), can), act: () => h.press(T.can), check: () => st().held, after: 900 });
    let pots = st().thirsty.map((i) => P.WATER_POT_SPOTS[i]);
    for (let n = 1; n <= 4; n++) {
      const p = near(pots)[0];
      pots = pots.filter((q) => q !== p);
      if (n === 1 || n === 4) {
        yield* h.step({
          title: n === 1 ? 'water the first thirsty pot' : 'water the last of four pots', kind: 'use', intent: 'A little cloud floats over each thirsty pot: water it', cue: p,
          go: () => h.stand(by(h, p, 1.4), p), act: () => h.press(T.water), check: () => st().watered >= n, after: 1100, last: n === 4,
        });
      } else { await h.stand(by(h, p, 1.4), p); await h.press(T.water); await h.sleep(900); }
    }
    await h.sleep(2500);
    yield h.shot('finish', 'bottom', 'both jobs done');
  },
};
