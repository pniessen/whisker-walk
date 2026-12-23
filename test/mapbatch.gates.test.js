// The signposts of the nine batch map steps (Tidepool Cove, Mangrove Boardwalk, The Star Observatory, The Redwood Hollow, Long Shadow Flats) keep the placement rules
// every landscape signpost keeps (test/helpers/gaterules.js): 2.5 to 3.5 m from the edge, posts clear of colliders and water, reachable on foot, off the spawn's view.
import { describe, it, expect, vi } from 'vitest';
import { canvasDocument } from './helpers/canvas.js';
import { alone } from './helpers/alone.js';

vi.stubGlobal('document', canvasDocument());
vi.stubGlobal('location', { search: alone('?tidepoolcove=1&mangroveboardwalk=1&starobservatory=1&redwoodfog=1&redrockdesert=1&chimneyvale=1&kettlequay=1&bamboo=1&cenote=1&hillpath=1&aurora=1&sunreed=1&himalayantrail=1&scottishhighlands=1&steppe=1&scentmeadow=1&tumbleford=1') });
const { GATEWAY_ENDS } = await import('../src/gateways.js');
const { loadWorld, breaks } = await import('./helpers/gaterules.js');

/** [host, new world, id of the host's signpost, id of the world's own] */
const PAIRS = [
  ['chimneyvale', 'tidepoolcove'], ['kettlequay', 'mangroveboardwalk'], ['bamboo', 'starobservatory'], ['hollow', 'redwoodfog'], ['cenote', 'redrockdesert'],
  ['aurora', 'himalayantrail'], ['sunreed', 'scottishhighlands'], ['sunreed', 'steppe'], ['sunreed', 'scentmeadow'], ['cenote', 'tumbleford'],
];

describe('batch map steps: every signpost keeps the placement rules', () => {
  for (const [host, id] of PAIRS) {
    it(`${host} to ${id}, both ends`, async () => {
      for (const area of [host, id]) {
        const w = await loadWorld(area);
        const ends = /** @type {any[]} */ (GATEWAY_ENDS[/** @type {'hollow'} */ (area)] ?? []);
        const mine = ends.filter((e) => e.id === `${host}-${id}` || e.id === `${id}-${host}`);
        expect(mine.length, area).toBe(1);
        // (an end's lane is a path of its own, drawn when the end is built: The Steppe's nearest walk is far from every edge, so its signpost has a lane to it)
        const lane = /** @type {number[] | null} */ (mine[0].lane);
        if (lane) w.paths.push([...lane, 2]);
        expect(breaks(w, mine[0], ends), `${area}: ${mine[0].id}`).toEqual([]);
      }
    }, 120000);
  }
});
