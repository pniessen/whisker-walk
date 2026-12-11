// Focused cue-mark pictures for the first half of the place stories, run with and without ?cues=1: as she arrives (and the camera beat), the thing
// 5 m off, and the goal 15 m off before and after one meow.
export const skills = (p) => {
  p.state.trialRule = 1;
  p.state.catStats ??= {};
  for (const id of new Set(['tabby', p.state.selectedCat].filter(Boolean))) p.state.catStats[id] = { grow: { speed: 0, agility: 1.5, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: ['long-leap'] };
  p.state.skills = ['long-leap'];
};
export const record = (p, place, change) => p.savePlaceStory((s) => { s.placeStories = { ...s.placeStories, [place]: { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0], time: [0, 0], slot: [0, 0, 0], ...change } }; return true; });

export function focus({ place, title, goal, from, save, url }) {
  return {
    id: `focus-a-${place}`, place, title: `cue marks: ${title}`, premise: 'arrival and camera beat, then 5 m from the goal, then 15 m off before and after a meow',
    async *run(h) {
      await h.load({ place, url, save });
      await h.explore();
      const home = { ...h.at };
      yield await h.arrive();
      for (const n of [1, 2, 3, 4]) { await h.sleep(1100); yield h.shot(`beat-${n}`, 'a', `${(n * 1.1).toFixed(1)} s later${h.S().glimpseHold ? ' (camera beat)' : ''}`); }
      h.closeCards();
      const later = () => h.button(/^Later$/)?.click(); // (a found thing to wear may open its own card)
      const at = from ?? home;
      const near = h.shortOf(goal, at, 5);
      await h.stand(near, goal, 1200);
      await h.sleep(4500);
      later(); h.put(near, goal); await h.sleep(500);
      yield h.shot('near', 'b', '5 m from the goal');
      const far = h.shortOf(goal, at, 15);
      await h.stand(far, goal, 1200);
      await h.sleep(4500);
      later(); h.put(far, goal); await h.sleep(500);
      yield h.shot('far', 'c', '15 m off, no help asked');
      await h.meow(); await h.sleep(1500);
      yield h.shot('far-meow', 'c', 'after one meow');
    },
  };
}
