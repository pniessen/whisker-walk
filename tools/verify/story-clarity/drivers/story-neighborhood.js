// The Neighbourhood: "The Odd Sock Mystery" (src/placestory/neighborhood/), the way through of test/sockstory.test.js, then the
// later walk's button case.
import * as L from '../../../../src/placestory/neighborhood/layout.js';
import { FLAG } from '../../../../src/placestory/neighborhood/rules.js';
import { homeOf } from '../../../../src/placestory/neighborhood/scene.js';
import { rec, near, waitFor, held, forgetWalk } from './_f1.js';

const WOMAN = { x: L.WOMAN.x, z: L.WOMAN.z };
const BY_WOMAN = { x: L.WOMAN.x - 0.9, z: L.WOMAN.z + 0.4 };
const PORCH = { x: L.PORCH.x, z: L.PORCH.z };
const BY_NEST = { x: L.NEST.x - 0.4, z: L.NEST.z + 0.7 };
const FAR = { x: 6, z: 4 };
const shift = (h, down) => { const w = h.win(); w.document.body.dispatchEvent(new w.KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'ShiftLeft', key: 'Shift', bubbles: true })); };

export default {
  id: 'story-neighborhood', place: 'neighborhood', title: 'The Odd Sock Mystery',
  premise: 'Card: “Socks keep vanishing from the washing line, one at a time. Somebody on this street knows where they go.” (placestory/cards.js)',
  async *run(h) {
    const flags = () => rec(h, 'neighborhood').flags;
    const has = (bits) => () => (flags() & bits) === bits;
    await h.load({ place: 'neighborhood' });
    await h.explore();
    yield await h.arrive();
    yield h.shot('near', 'top', (h.put(h.at, L.PEG), 'turned toward the washing line'));
    await h.sleep(900);
    yield h.shot('near-2', 'top', 'facing the washing line from where she starts');

    yield* h.step({
      title: 'sniff the thread on the peg', kind: 'clue', intent: 'A clue at the washing line (a pale glint: “what is worth a look now”)',
      cue: L.PEG, go: () => h.stand(near(h, L.PEG, 0.6), L.PEG), act: () => h.press('sniff the thread'), check: has(FLAG.THREAD),
    });
    yield* h.step({
      title: 'sniff the line in the dirt', kind: 'clue', intent: 'Something was dragged from here',
      cue: L.DRAG_FROM, go: () => h.stand(near(h, L.DRAG_FROM, 0.6), L.DRAG_FROM), act: () => h.press('sniff the line'), check: has(FLAG.DRAG),
    });
    yield* h.step({
      title: 'follow the drag line to its end', kind: 'follow', intent: 'The trail leads somewhere; walking to its end teaches that somebody took the sock',
      cue: L.TRAIL_END, go: () => h.stand(near(h, L.TRAIL_END, 2.2), L.TRAIL_END), act: () => h.travel([h.at, L.TRAIL_END], 1.5), check: has(FLAG.TRAIL),
    });
    let n = 0;
    for (const [who, label, bit] of [['mouse', 'first', FLAG.HOOK_MOUSE], ['squirrel', 'second', FLAG.HOOK_SQUIRREL], ['dog', 'third (creeping, by the dog)', FLAG.HOOK_DOG]]) {
      if (who === 'dog') shift(h, true);
      yield* h.step({
        title: `hook wool at the ${label} bare patch`, kind: 'trap', intent: 'Set a wool trap for each of three suspects: bare earth patches',
        cue: L.PATCHES[who], go: () => h.stand(near(h, L.PATCHES[who], 0.6), L.PATCHES[who]),
        act: () => h.press('hook a strand'), check: bit ? has(bit) : () => rec(h, 'neighborhood').step >= (++n, 1),
      });
      shift(h, false);
    }
    const STUBS = FLAG.STUB_DOG | FLAG.STUB_SQUIRREL | FLAG.STUB_MOUSE;
    yield* h.step({
      title: 'go away and wait 20 s', kind: 'wait', intent: '“They won’t come while you’re watching.” Stay far for 20 s and the patches change',
      cue: FAR, go: () => h.stand(FAR, { x: 22, z: -9 }),
      act: async () => { await waitFor(h, has(STUBS), 'the patches to change', 60000); }, check: has(STUBS),
    });
    yield* h.step({
      title: 'pick up the stub of wool at the thief’s patch', kind: 'take', intent: 'One stub has tiny signs: carry it to name the thief',
      cue: L.PATCHES.mouse, go: () => h.stand(near(h, L.PATCHES.mouse, 0.6), L.PATCHES.mouse), act: () => h.press('stub'), check: () => !!held(h),
    });
    yield* h.step({
      title: 'show the woman the stub', kind: 'name', intent: 'Naming the thief: she nods or shrugs',
      cue: WOMAN, at: BY_WOMAN, face: WOMAN, act: () => h.press('show her'), check: has(FLAG.NAMED), after: 1200,
    });
    shift(h, true);
    yield* h.step({
      title: 'creep under the porch to the nest', kind: 'sneak', intent: 'A thread leads under a porch: come slowly or the mouse blocks the way',
      cue: PORCH, at: BY_NEST, face: L.NEST, act: () => h.sleep(2000), check: has(FLAG.NEST),
    });
    shift(h, false);
    yield* h.step({
      title: 'take the woolly pompom', kind: 'take', intent: 'The babies are cold: only the pompom is soft, dry and small',
      cue: L.SOFT.pompom, go: () => h.stand(near(h, L.SOFT.pompom, 0.6), L.SOFT.pompom), act: () => h.press('pompom'), check: () => !!held(h),
    });
    yield* h.step({
      title: 'give the pompom to the mouse', kind: 'give', intent: 'A warm bed in place of the socks',
      cue: L.NEST, at: BY_NEST, face: L.NEST, act: () => h.press('give it to the mouse'), check: has(FLAG.WARM), after: 1200,
    });
    for (let i = 1; i <= 3; i++) {
      const sock = homeOf(`sock${i}`);
      const bit = [FLAG.SOCK1, FLAG.SOCK2, FLAG.SOCK3][i - 1];
      const take = { title: `take sock ${i} from the nest`, kind: 'take', intent: 'The socks can go home now', cue: sock, at: { x: sock.x, z: sock.z + 0.5 }, face: sock, act: () => h.press('sock'), check: () => !!held(h) };
      const give = { title: `give her sock ${i}`, kind: 'give', intent: '“My socks! Thank you.”', cue: WOMAN, at: BY_WOMAN, face: WOMAN, act: () => h.press('give her the sock'), check: bit ? has(bit) : () => !held(h), after: 1200 };
      if (i === 1) { yield* h.step(take); yield* h.step(give); }
      else {
        await h.stand(take.at, sock); await h.press('sock');
        if (i === 2) { await h.stand(BY_WOMAN, WOMAN); await h.press('give her the sock'); } else yield* h.step(give);
      }
    }
    await h.sleep(5000);
    yield h.shot('finish', 'bottom', '5 s after the end of the sock case (the mouse follows)');
    h.note('socks 2 and (the take of) 3 were done off camera: the same as sock 1');

    // ---- a later walk: the button ----
    await h.sleep(1000);
    // a NEW walk, not "Welcome back!": the old page may no longer leave its note of the walk
    forgetWalk(h);
    await h.load({ place: 'neighborhood' });
    await h.explore();
    yield h.shot('later-arrive', 'mid', (await h.sleep(3500), 'a later walk, as she arrives'));
    h.closeCards();
    h.note('the button case is a LATER walk on the same save');
    const open = () => rec(h, 'neighborhood').slot[2] === 1;
    yield* h.step({ title: 'later walk: see what is wrong', kind: 'talk', intent: '“Now a button has gone from my coat.”', cue: WOMAN, at: BY_WOMAN, face: WOMAN, act: () => h.press('see what is wrong'), check: open });
    await h.stand({ x: L.PORCH.x, z: L.PORCH.z + 3 }, PORCH);
    await h.meow();
    await h.sleep(1500);
    const foot = { x: L.CRACK.x, z: L.PORCH.z + L.PORCH.d / 2 + 0.6 };
    const up = () => !!h.S().perched?.storyRoof && Math.abs(h.S().perched.x - L.CRACK.x) < 0.1;
    yield* h.step({
      title: 'climb on the porch roof (nut shells lead there)', kind: 'climb', intent: 'Nut shells run from the line to the porch; call the mouse (meow) and climb to the crack',
      cue: PORCH, at: foot, face: PORCH, act: async () => { for (let i = 0; i < 5 && !up(); i++) { await h.jump(); await h.sleep(1000); } }, check: up,
    });
    h.at = { x: L.CRACK.x, z: L.CRACK.z, y: 1.38 };
    await h.meow();
    await h.sleep(2500);
    yield* h.step({
      title: 'show the mouse the crack', kind: 'helper', intent: '“Only something tiny could squeeze in there.” The mouse fetches the button',
      act: () => h.press('show the mouse'), after: 3500, check: () => h.prompt()?.includes('button'),
    });
    yield* h.step({ title: 'pick up the button', kind: 'take', intent: 'The mouse has brought it out', act: () => h.press('button'), check: () => !!held(h) });
    yield* h.step({ title: 'give her the button', kind: 'give', intent: '“My button! What a clever pair you are.”', cue: WOMAN, at: BY_WOMAN, face: WOMAN, act: () => h.press('give her the button'), check: has(FLAG.BUTTON), after: 1200, last: true });
    await h.sleep(3000);
    yield h.shot('later-finish', 'bottom', '3 s after the button case');
  },
};
