// EVERY place's story, by cat two alone (the owner: "either player should be able to advance the storyline"): a plain bot goes where the open step's pin
// points and presses what it is offered, first as the only cat of a solo walk, then as cat two with cat one left at the spawn. Whatever kind of step the
// story opens with (talk, reach, pick up, bring, stand by, follow, dig), cat two must get as far as cat one did. A new story is in here by its row in list.js.
import './jobtools.js';
import { it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { couchWalk, sameDice } from './couchwalk.js';
import { areas, fakeDocument } from './walkharness.js';
import { setCuesForced } from '../../src/cues.js';
import { loadPlaceStory } from '../../src/placestory/hook.js';
import { PLACE_STORIES } from '../../src/placestory/list.js';

const ROUNDS = 40;
export const PLACES = Object.keys(PLACE_STORIES);

async function play(place, i) {
  const dice = sameDice();
  const c = await couchWalk(place, { save: (p) => { p.state.unlocked.areas.push(place); }, two: i === 1 });
  const pins = new Set(), kinds = new Set(), refused = [];
  try {
    const start = c.session.cat.position.clone();
    if (i) c.go(1, { x: start.x + 0.3, z: start.z });
    for (let n = 0; n < ROUNDS; n++) {
      const pin = c.session.cuePin;
      if (pin) {
        pins.add(`${Math.round(pin.x / 2)},${Math.round(pin.z / 2)}`);
        const b = c.cats[i].at().position, d = Math.hypot(b.x - pin.x, b.z - pin.z) || 1;
        c.go(i, { x: pin.x + ((b.x - pin.x) / d) * 0.6, z: pin.z + ((b.z - pin.z) / d) * 0.6 }, 0.3, 0.5);
      }
      c.frame(0.7);
      const o = i ? c.acts().offer : c.session.prompt;
      if (!o) continue;
      kinds.add(o.kind);
      if (o.blocked && o.kind === 'story') refused.push(o.kind);
      c.press(i);
    }
    const r = c.progression.state.placeStories?.[PLACE_STORIES[place].record ?? place];
    return { record: r ? { step: r.step, done: r.done, flags: r.flags, keeps: r.keeps } : null, pins: pins.size, kinds, refused };
  } finally { c.end(); dice(); }
}

export function storySuite(places) {
  const was = { doc: globalThis.document, loc: globalThis.location };
  beforeAll(() => setCuesForced(true));
  afterAll(() => { setCuesForced(null); });
  afterEach(() => { globalThis.document = was.doc; globalThis.location = was.loc; });
  it.each(places)('%s', async (place) => {
    globalThis.location = { search: '?raft=1&pocket=1&roundup=1&teasel=1&jobs=0' };
    globalThis.document = fakeDocument();
    await areas.ensureAll([place]);
    await loadPlaceStory(place, false, (_, err) => { throw err; });
    const one = await play(place, 0), two = await play(place, 1);
    expect(two.record, 'the same progress in the save').toEqual(one.record);
    expect(two.pins, 'as many steps opened (a pin that walks is counted roughly)').toBeGreaterThanOrEqual(Math.floor(one.pins * 0.75));
    for (const k of ['story', 'carry', 'lift']) if (one.kinds.has(k)) expect(two.kinds.has(k), `cat two is offered "${k}"`).toBe(true);
    expect(two.refused).toEqual([]);
  }, 60_000);
}
