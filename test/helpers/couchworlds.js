// Every couch-ready world of the registry through the couch place checks (test/helpers/couchplace.js), on the real built place.
// Data-driven: a new world is picked up from src/world/registry/ with no edit here. In three files so the CI shards stay even.
import { describe } from 'vitest';
import { stubCanvasDocument } from './canvas.js';
import { registryIds } from '../../scripts/worldcards.mjs';
import { coopReady } from '../../src/coop/table.js';

stubCanvasDocument({ pointerLock: true, measureText: 10 });
const { placeSuite } = await import('./couchplace.js');

// Spots where the place's own walk stops the test's route-follower with no help from cat two (a solo cat met by the same route).
const KNOWN_LIPS = {
  hillpath: { x: 15.07, z: 4.01, why: 'a cat alone, walked along this route, stops on the same spot' },
  castlehill: { x: 4.13, z: -1.01, why: 'the follower counts a cell reached 0.3 m short, on the low side of the wall walk rim' },
};

/** Runs the third (or `of`th) `part` of the ready worlds; venice has a file of its own (test/coopm5venice.test.js). */
export async function couchWorlds(part, of = 3) {
  const ids = registryIds().filter((id) => id !== 'venice' && coopReady(id)).filter((_, i) => i % of === part);
  const worlds = await Promise.all(ids.map(async (id) => ({ id, world: await (await import(`../../src/world/registry/${id}.js`)).default() })));
  for (const { id, world } of worlds) {
    describe(id, () => { placeSuite({ id, build: world.build, knownLip: KNOWN_LIPS[id] ?? null }); });
  }
}
