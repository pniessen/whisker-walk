// The Fairground: "The Ginger Show-off" (src/placestory/fair/), the way through of test/placestoryfair.walk.test.js. The
// pounce at the bell pad is a real run (the up key held) and a real jump; the horse is left with a real jump.
import * as L from '../../../../src/placestory/fair/layout.js';
import { rec, waitFor } from './_f1.js';

const LEAP = 1.8;
const down = (h, code, on) => { const w = h.win(); w.document.body.dispatchEvent(new w.KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); };

export default {
  id: 'story-fair', place: 'fair', title: 'The Ginger Show-off',
  premise: 'Card: “A ginger cat is showing off, and the crowd loves him. He looks as if he would like some competition.” (placestory/cards.js)',
  async *run(h) {
    const R = () => rec(h, 'fair');
    const thing = (name) => h.S().scene.getObjectByName(`fairStory:${name}`);
    const rival = () => { const p = thing('rival').position; return { x: p.x, z: p.z }; };
    const ribbons = (who) => (thing(who)?.visible ? thing(who).userData.shown : 0);
    const turn = () => thing('rings')?.userData.turn ?? null;
    const fair = () => h.S().fair;
    const angle = (s) => Math.atan2(s.z, s.x);
    const offBy = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const beside = () => { const r = rival(); return { x: r.x + 0.2, z: r.z + 1.1 }; };

    // run at the bell pad from the west and pounce
    async function ding() {
      const start = { x: L.PAD.x - LEAP - 7, z: L.PAD.z };
      await h.sleep(1600);
      await h.stand(start, L.PAD, 900);
      down(h, 'KeyW', true);
      const end = Date.now() + 15000;
      while (h.cat.position.x < L.PAD.x - LEAP && Date.now() < end) await h.sleep(15);
      down(h, 'KeyW', false);
      await h.jump();
      await h.sleep(1500);
      h.at = { x: h.cat.position.x, z: h.cat.position.z };
      h.note(`bell pad go: ${ribbons('hers')} ribbons, run-up ${fair().games.bell.primed?.toFixed?.(1)}`);
    }
    async function board() {
      if (fair().riding?.seatKind === 'horse') return;
      h.put({ x: 0, z: 6 }, L.MGR);
      await h.sleep(600);
      for (let i = 0; i < 40 && fair().riding?.seatKind !== 'horse'; i++) { await h.jump(); await h.sleep(1300); }
    }
    async function hopOff(h2 = h) {
      await waitFor(h2, () => fair().riding && offBy(angle(fair().riding), L.HOP_ANGLE) < 0.09, 'her horse to reach the star', 40000);
      await h2.jump();
      await h2.sleep(1500);
      h2.at = { x: h2.cat.position.x, z: h2.cat.position.z };
      h2.note(`star hop: ${ribbons('hers')} ribbons`);
    }

    await h.load({ place: 'fair' });
    await h.explore();
    yield await h.arrive();
    h.put(h.at, L.HOME);
    await h.sleep(900);
    yield h.shot('near', 'top', 'turned toward the ginger cat from where she starts');

    yield* h.step({
      title: 'go to the ginger cat and take up his challenge', kind: 'meet', intent: '“He looks as if he would like some competition.”',
      cue: rival(), go: () => h.stand(beside(), rival()), act: () => h.press('take up his challenge'), check: () => R().step >= 1,
    });
    // he shows both tricks slowly
    await waitFor(h, () => ribbons('his') > 0, 'him to show the bell pad', 60000);
    h.put(h.at, rival()); await h.sleep(700);
    yield h.shot('demo-bell', 'mid', 'he shows the bell pad (the camera turned toward him)');
    await waitFor(h, () => Math.hypot(rival().x, rival().z) < 4.2, 'him to show the star hop', 60000);
    h.put(h.at, rival()); await h.sleep(500);
    yield h.shot('demo-hop', 'mid', 'he shows the star hop');
    await waitFor(h, () => Math.hypot(rival().x - L.HOME.x, rival().z - L.HOME.z) < 0.3, 'him to come home', 60000);

    const startAt = { x: L.PAD.x - LEAP - 7, z: L.PAD.z };
    yield* h.step({
      title: 'practise the bell pad: run and pounce on it', kind: 'trick', intent: '“Practise the bell pad and the star hop as often as you like.” A full run and a middle landing: 3 ribbons',
      cue: L.PAD, at: startAt, face: L.PAD, act: ding, after: 200, check: () => ribbons('hers') > 0,
    });
    yield* h.step({
      title: 'ask for star-hop practice at the flag', kind: 'ask', intent: 'The tall flag with the star: practice is asked for there',
      cue: L.FLAG, at: L.FLAG_ASK, face: L.FLAG, act: () => h.press('practise the star hop'), check: () => fair().sim.mgr.offOnly,
    });
    yield* h.step({
      title: 'ride a horse and jump off at the star', kind: 'trick', intent: 'Get on the merry-go-round; jump off when the horse comes to the star',
      cue: L.MGR, at: { x: 0, z: 6 }, face: L.MGR,
      go: async () => { await board(); await h.sleep(500); },
      act: () => hopOff(), after: 200, check: () => !fair().riding,
    });
    yield* h.step({
      title: 'start the show beside him', kind: 'meet', intent: '“In a show he goes first.” The crowd gathers',
      cue: rival(), go: () => h.stand(beside(), rival()), act: () => h.press('show'), after: 2000, check: () => R().step >= 2,
    });
    await waitFor(h, () => ribbons('his') > 0 || turn() === 'his', 'his first go', 60000);
    h.put(h.at, rival()); await h.sleep(600);
    yield h.shot('his-go', 'mid', 'his turn (the camera turned toward him)');
    yield* h.step({
      title: 'her turn at the bell pad', kind: 'show', intent: 'The rings and the pad say it is her go',
      cue: L.PAD, at: h.at, go: async () => { await waitFor(h, () => turn() === 'hers', 'her turn at the pad', 90000); h.put(h.at, L.PAD); await h.sleep(900); },
      act: ding, after: 500, check: () => ribbons('hers') > 0,
    });
    yield* h.step({
      title: 'her turn at the star hop', kind: 'show', intent: 'Now the horse and the star; he and the crowd watch',
      cue: L.MGR, go: async () => { await waitFor(h, () => fair().sim.mgr.offOnly && fair().games.bell.lent, 'her turn at the star', 60000); await h.sleep(800); h.put({ x: 0, z: 8 }, L.MGR); await h.sleep(900); },
      act: async () => { await board(); await hopOff(); }, after: 1000,
    });
    // ties and losses: play on until he is her friend (a picture each time keeps the runner from giving up)
    const atHome = () => Math.hypot(rival().x - L.HOME.x, rival().z - L.HOME.z) < 0.4;
    for (let i = 0; i < 5 && !R().done; i++) {
      await waitFor(h, () => !fair().games.bell.lent || turn() === 'hers', 'the verdict', 60000);
      if (fair().games.bell.lent) {
        yield h.shot(`tie-${i}`, 'mid', 'a level show: one more go at the pad');
        await ding();
        continue;
      }
      if (await waitFor(h, () => R().done === 1, 'friendship after the verdict', 20000)) break;
      h.note(`show ${i + 1} not won (his ${ribbons('his')}); another asked for`);
      yield h.shot(`lost-${i}`, 'mid', 'the show was not won');
      await waitFor(h, atHome, 'him to be home', 40000);
      await h.stand(beside(), rival());
      await h.press('show');
      await waitFor(h, () => turn() === 'hers', 'her turn at the pad', 90000);
      yield h.shot(`again-${i}`, 'mid', 'another show: her turn');
      await ding();
      await waitFor(h, () => fair().sim.mgr.offOnly && fair().games.bell.lent, 'her turn at the star', 60000);
      yield h.shot(`again-star-${i}`, 'mid', 'her turn at the star');
      await board(); await hopOff();
    }
    await waitFor(h, () => R().done === 1, 'the show to be won', 20000);
    await h.sleep(1500);
    h.put(h.at, rival()); await h.sleep(900);
    yield h.shot('won', 'mid', 'the show is won (turned toward him)');
    await h.sleep(5000);
    yield h.shot('won-2', 'mid', '6 s later: where he goes now');

    // ---- the leg-up ----
    const mark = L.MARKS[L.ROSETTE_MARK].mark;
    yield* h.step({
      title: 'sit on the chalk mark by the bandstand', kind: 'friend', intent: '“Sit on a chalk mark by the bandstand and he gives you a leg-up.” (the mark under the rosette)',
      cue: mark, at: mark, face: L.BAND, act: () => h.sleep(6000), after: 500,
      check: () => Math.hypot(rival().x - L.MARKS[L.ROSETTE_MARK].crouch.x, rival().z - L.MARKS[L.ROSETTE_MARK].crouch.z) < 0.2,
    });
    yield* h.step({
      title: 'jump onto his back', kind: 'jump', intent: 'He crouches: jump on him',
      face: L.MARKS[L.ROSETTE_MARK].crouch, act: () => h.jump(), check: () => !!h.S().perched?.storyBack,
    });
    yield* h.step({
      title: 'jump from his back to the roof', kind: 'jump', intent: 'From his back the bandstand roof is in reach; the rosette is there',
      act: () => h.jump(), after: 1500, check: () => !!h.S().perched?.storyRoof, last: true,
    });
    await h.sleep(4000);
    yield h.shot('finish', 'bottom', 'on the bandstand roof');
  },
};
