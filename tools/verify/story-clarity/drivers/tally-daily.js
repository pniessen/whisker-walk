// The daily tallies (src/goals.js): three small goals in a box at the top left. Only how the list shows, and what changes when
// a count goes up and when one is done. The deeds are counted through the walk's own goal book (session.goals.note), as a
// pick-up or a greeting would count them: the deed itself is not filmed.
export default {
  id: 'tally-daily', place: 'neighborhood', title: 'Daily tallies (Today’s errands list)',
  premise: 'Three goals a walk, e.g. “Spot 4 animals”; the first unfinished one has a line saying how (src/goals.js, ui/hud.js setGoals)',
  async *run(h) {
    await h.load({ place: 'neighborhood', save: (p) => { p.state.placeStories = { ...(p.state.placeStories ?? {}), neighborhood: { step: 9, done: 1, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] } }; } });
    h.note('the place story is marked finished so its card is out of the way');
    await h.explore();
    yield await h.arrive();
    await h.sleep(1500);
    const bus = await h.mod('/src/events.js');
    const goals = () => h.S().goals.goals;
    h.note(`this walk's tallies: ${goals().map((g) => `${g.text} (${g.progress}/${g.target})`).join(', ')}`);
    // the walk counts a deed when the log says "discovery" (game/walkevents.js): the same event is sent here
    const deed = (type) => bus.bus.emit('discovery', { type, label: 'the check', points: 0 });
    const g = goals().find((x) => !x.done && x.target > 1) ?? goals().find((x) => !x.done);
    yield* h.step({ title: `one towards “${g.text}”`, kind: 'count', intent: 'The number in the box goes up by one', act: () => deed(g.type), check: () => g.progress >= 1 });
    yield* h.step({
      title: `finish “${g.text}”`, kind: 'done', intent: 'A tick in the list, an “Errand done” toast and points; the next goal gets the how-line',
      act: async () => { while (!g.done) { deed(g.type); await h.sleep(150); } }, check: () => g.done,
    });
    yield* h.step({
      title: 'finish all three', kind: 'done', intent: 'All three: the jackpot',
      act: async () => { for (const o of goals()) while (!o.done) { deed(o.type); await h.sleep(150); } }, check: () => goals().every((o) => o.done),
    });
  },
};
