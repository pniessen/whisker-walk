// Mochi, the Hush lesson (src/placestory/mochi/index.js hushDetect, lesson.js). No words at all.
import { loadMochi, mochi, greetStep, kit } from './_f3m.js';
import { waitFor } from './_f3.js';
import { FLAG_UP, HAYLOFT } from '../../../../src/placestory/mochi/next.js';
import { PREY } from '../../../../src/placestory/mochi/slice2.js';

export default {
  id: 'story-mochi-hush', place: 'farm', title: 'Mochi: the Hush lesson',
  premise: 'Words: none. Mochi barges at prey and sends it running; creep up quietly three times while she watches.',
  async *run(h) {
    await loadMochi(h, 'farm', { flags: FLAG_UP | HAYLOFT.seen | HAYLOFT.done });
    yield await h.arrive();
    yield* greetStep(h);
    await h.sleep(2500);
    const hush = () => mochi(h).hush.s;
    const prey = () => {
      const cat = h.cat.position;
      const all = (h.S().critters?.list ?? []).filter((c) => PREY.has(c.type) && !c.hidden && c.group && !c.fleeing);
      const c = all.sort((a, b) => h.dist(a.group.position, cat) - h.dist(b.group.position, cat))[0];
      return c ? { x: c.group.position.x, z: c.group.position.z, type: c.type } : null;
    };
    if (!prey()) { h.note('no prey critter found at the Farm'); return; }
    h.note(`prey used first: ${prey().type}`);
    yield* h.step({
      title: 'creep near an animal: Mochi rushes at it', kind: 'creep', intent: 'Her first Hush “can’t” (it counts only while the cat creeps, Shift): she rushes, sits and watches',
      cue: prey(), go: async () => { const p = prey(); await h.travel([h.at, h.shortOf(p, h.at, 11)], 3); },
      act: async () => { shift(h, true); const p = prey(); await h.travel([h.at, h.shortOf(p, h.at, 6)], 1.5); await waitFor(h, () => hush().open, 'her can’t', 8000); h.note(`after the creep: stalking ${h.ww().player.stalking}, lesson ${hush().phase}, mode ${mochi(h).mode}`); shift(h, false); },
      after: 1200, check: () => hush().open,
    });
    const creep = async () => {
      await waitFor(h, () => hush().phase === 'watch', 'her watching', 15000);
      for (let k = 0; k < 4 && hush().phase === 'watch'; k++) {
        const p = prey();
        if (!p) { await h.sleep(2000); continue; }
        shift(h, true);
        await h.stand(h.shortOf(p, h.at, 5), p, 1500);
        const q = prey() ?? p;
        h.put(h.shortOf(q, h.at, 1.5), q);
        h.at = h.shortOf(q, h.at, 1.5);
        await h.sleep(700);
      }
    };
    let n = 0;
    for (const [title, intent, wait] of [['creep up on an animal (1 of 3)', 'Show 1: she tries and pounces too soon', 2800], ['creep up again (2 of 3)', 'Show 2: she nearly does it', 3400], ['creep up a third time: she learns', 'Got it: a trill, a turn, the second bead', 5000]]) {
      n++;
      const want = n;
      yield* h.step({
        title, kind: 'show', intent, cue: prey() ?? kit(h),
        before: () => waitFor(h, () => hush().phase === 'watch' || hush().phase === 'idle', 'ready', 12000),
        act: creep, after: wait, check: () => hush().learned || hush().halves >= want, last: want === 3,
      });
    }
    shift(h, false);
    yield h.shot('finish', 'bottom', `after the lesson (learned: ${hush().learned}, halves ${hush().halves})`);
  },
};

// creeping is the game's own Shift, held
function shift(h, down) {
  const w = h.win();
  w.document.body.dispatchEvent(new w.KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'ShiftLeft', key: 'Shift', shiftKey: down, bubbles: true }));
}
