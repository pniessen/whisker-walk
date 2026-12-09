// Mochi Grows Up, slice 1: she comes along, and the Up lesson (src/placestory/mochi/index.js, lesson.js). No words at all.
import { loadMochi, mochi, kit, greetStep, hopOn, hopDown } from './_f3m.js';
import { waitFor } from './_f3.js';

export default {
  id: 'story-mochi-up', place: 'neighborhood', title: 'Mochi: she comes along; the Up lesson',
  premise: 'Words: none (mochi/index.js). She cannot make a hop; show her three times and she learns it.',
  async *run(h) {
    await loadMochi(h, 'neighborhood');
    yield await h.arrive();
    yield* greetStep(h);
    await h.sleep(2000);
    const perches = (h.S().areaData.perches ?? []).filter((p) => p.kind === 'furniture');
    const here = kit(h);
    const perch = perches.sort((a, b) => h.dist(a, here) - h.dist(b, here))[0];
    h.note(`the hop used: ${perch.label ?? 'a perch'} at ${perch.x.toFixed(1)}, ${perch.z.toFixed(1)}, ${perch.y} m, ${h.dist(perch, here).toFixed(0)} m from the gate`);
    const from = h.shortOf(perch, here, 1.1);
    const state = () => `lesson ${up().phase}, halves ${up().halves}, mode ${mochi(h).mode}, Mochi ${h.dist(kit(h), h.cat.position).toFixed(1)} m from her`;
    const up = () => mochi(h).up.s;
    yield* h.step({
      title: 'hop up on something: Mochi cannot', kind: 'hop', intent: 'She stops at the foot, slides down, sits and mews: “can’t” (lesson.js). Hop again where she can see',
      cue: perch,
      go: async () => { await h.travel([h.at, h.shortOf(perch, h.at, 3), from], 2); await h.sleep(1800); },
      act: async () => { await hopOn(h, perch, from); await waitFor(h, () => up().phase !== 'idle', 'her can’t', 12000); },
      check: () => up().open,
    });
    await waitFor(h, () => up().phase === 'watch', 'her watching', 8000);
    yield* h.step({
      title: 'show her: hop up again (1 of 3)', kind: 'show', intent: 'Show 1: she tries and fails early (the try IS the progress bar)',
      go: async () => { await hopDown(h, from); await h.sleep(600); },
      act: () => hopOn(h, perch, from), after: 2600, check: () => up().halves >= 2,
    });
    await waitFor(h, () => up().phase === 'watch', 'her watching again', 10000);
    yield* h.step({
      title: 'show her again (2 of 3)', kind: 'show', intent: 'Show 2: she nearly makes it',
      go: async () => { await hopDown(h, from); await h.sleep(600); },
      act: () => hopOn(h, perch, from), after: 3200, check: () => up().halves >= 4,
    });
    await waitFor(h, () => up().phase === 'watch', 'her watching again', 10000);
    yield* h.step({
      title: 'show her a third time: she makes it', kind: 'show', intent: 'Got it: a trill, a turn, the first bead on her collar',
      go: async () => { await hopDown(h, from); await h.sleep(600); },
      act: () => hopOn(h, perch, from), after: 5200, check: () => up().learned, last: true,
    });
    await h.sleep(2000);
    yield h.shot('finish', 'bottom', `after the lesson: ${state()}`);
    await hopDown(h, from);
    await h.travel([h.at, { x: h.at.x + 6, z: h.at.z }], 2);
    await h.sleep(75000);
    yield h.shot('look', 'bottom', `75 s later: the “look!” (she trots ahead to a find), mode ${mochi(h).mode}`);
  },
};
