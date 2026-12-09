// Shared by the mission stories in src/world (moon, reef, crystal, jungle, snowville, treehouse, greenhouse drivers).

export const rec = (h, key) => h.progression.state[key] ?? {};
export const words = async (h, id) => (await h.mod('/src/clanphrases.js')).phrase(id);

// a spot `d` metres short of a thing, from where she is, at height y (a deck, a branch)
export function by(h, thing, d = 1.1, y) {
  const p = h.shortOf({ x: thing.x, z: thing.z }, h.at, d);
  return y ? { x: p.x, z: p.z, y } : { x: p.x, z: p.z };
}

// load a place's walk and wait for the arrival glimpse (if any) to be over
export async function* arrive(h, opts) {
  await h.load(opts);
  await h.explore();
  yield await h.arrive();
  await h.until(() => !h.S().glimpseHold, 'the arrival glimpse to end', 30000).catch(() => h.note('the arrival glimpse never ended'));
  await h.sleep(500);
}

// what the meow shows for the goal now (a child may well meow)
export async function* meowShot(h, name, face, noteText = 'a meow: what it shows of the next goal') {
  if (face) h.put(h.at, face);
  await h.sleep(700);
  await h.meow();
  await h.sleep(1400);
  yield h.shot(name, 'mid', noteText);
}

// The Jungle, Snowville and Treehouse shape: meet someone, carry three things (one at a time) to their places, two finishing deeds, a show.
//   cfg: key (save), who {x,z,y?,intent,title,prompt}, trips [{item,itemY,dest,destY,take,give,takeIntent,giveIntent,takePrompt,givePrompt}], finals [{...step}]
export async function* fetchStory(h, cfg) {
  const step = () => rec(h, cfg.key).step ?? 0;
  const { who } = cfg;
  yield* h.step({
    title: who.title, kind: 'meet', intent: who.intent,
    cue: who, at: who.stand ?? by(h, who, 1.8, who.y), face: who,
    act: () => h.press(who.prompt), check: () => step() >= 1, after: 1000,
  });
  yield* meowShot(h, 'meow-1', cfg.trips[0].item);
  let n = 1;
  for (const t of cfg.trips) {
    await h.sleep(1500);
    yield* h.step({
      title: t.take, kind: 'take', intent: t.takeIntent, cue: t.item,
      go: () => h.stand(by(h, t.item, 1.1, t.itemY), t.item),
      act: () => h.press(t.takePrompt), after: 900,
    });
    n++;
    const want = n;
    yield* h.step({
      title: t.give, kind: 'deliver', intent: t.giveIntent, cue: t.dest,
      go: () => h.stand(t.destStand ?? by(h, t.dest, 1.4, t.destY), t.dest),
      act: () => h.press(t.givePrompt), check: () => step() >= want, after: 1200,
    });
  }
  for (const f of cfg.finals) {
    await h.sleep(1500);
    yield* h.step(f);
  }
}
