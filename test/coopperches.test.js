// Cat two's Cross gets it up on what cat one's gets her up on, in every place with something to climb: from the same spots, three presses
// each (up, along or up again), the same perches in the same order and the same heights (src/coop/acts.js `jump`; the place's own rules, src/climbing.js).
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { couchWalk, sameDice } from './helpers/couchwalk.js';
import { areas, fakeDocument } from './helpers/walkharness.js';
import { setCuesForced } from '../src/cues.js';

// (the Moon is left out: her jump there is the bound, cat one's own; the other new worlds, the Treehouse, Skyreach and Venice have nothing to climb by this rule)
const PLACES = ['park', 'neighborhood', 'gorge', 'jungle', 'crystal', 'greenhouse', 'market', 'granite', 'savanna', 'farm', 'river', 'woods', 'pines', 'docks', 'seaside', 'moor', 'fair'];
const SPOTS = 10; // spots tried in each place, spread over its list of perches
let c = null, dice = null;
beforeAll(async () => { await areas.ensureAll(PLACES); }, 180_000);
beforeEach(() => { dice = sameDice(); setCuesForced(false); globalThis.document = fakeDocument(); });
afterEach(() => { c?.end(); c = null; dice(); vi.restoreAllMocks(); setCuesForced(null); delete globalThis.document; });

describe.each(PLACES)('%s', (place) => {
  it('cat two climbs what cat one climbs', async () => {
    c = await couchWalk(place, { save: (p) => { if (!p.state.unlocked.areas.includes(place)) p.state.unlocked.areas.push(place); } });
    const s = c.session, list = s.areaData.perches ?? [];
    expect(list.length).toBeGreaterThan(0);
    s.critters.list.length = 0; s.strayCats.strays.length = 0;
    const down = (i) => { if (i) c.acts().perched = null; else { s.perched = null; c.player.perchY = 0; } };
    const home = [{ x: s.cat.position.x, z: s.cat.position.z }, { x: s.cat.position.x + 1.6, z: s.cat.position.z }];
    const climb = (i, at) => {
      down(1 - i); c.go(1 - i, home[1 - i]); down(i); c.go(i, at);
      const names = [];
      for (let n = 0; n < 3; n++) {
        c.frame(1);
        if (i) c.hop(1); else { s.pounceCooldown = 0; c.hop(0); }
        const on = i ? c.acts().perched : s.perched;
        names.push(on ? `${list.indexOf(on)}@${on.y}` : '-');
      }
      down(i);
      return names;
    };
    let climbed = 0;
    const step = Math.max(1, Math.floor(list.length / SPOTS));
    for (let k = place === 'fair' ? 6 : 0; k < list.length; k += step) { // (the Fair's first perches are the slide's steps: cat two's Cross takes its seat there)
      const p = list[k], at = { x: p.x + 0.6, z: p.z };
      const one = climb(0, at), two = climb(1, at);
      expect(two, `${place} perch ${k}`).toEqual(one);
      if (one[0] !== '-') climbed++;
    }
    expect(climbed, 'some of them are climbed').toBeGreaterThan(0);
  }, 60_000);
});
