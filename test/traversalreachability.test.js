import { describe, it, expect } from 'vitest';
import { roofsArea } from '../src/world/roofsplan.js';
import { BASE_ABILITIES } from '../src/traversal.js';
import { floodTraversal } from './helpers/traversalflood.js';

describe('Rooftops traversal reachability: never stuck', () => {
  const a = roofsArea();
  const climbs = a.traversal.hops.filter(h => h.kind === 'climb');
  const drops = a.traversal.hops.filter(h => h.kind === 'drop');
  const leaps = a.traversal.hops.filter(h => h.kind === 'leap');

  climbs.forEach(c => {
    it(`climb ${c.id}: after landing, can find a way down`, () => {
      // After climbing up, the cat is at (c.x1, c.z1, c.y1)
      // Find nearby drops or other hops that could lead down
      const nearbyDownHops = [...drops, ...leaps].filter(h => {
        const dist = Math.hypot(c.x1 - h.x0, c.z1 - h.z0);
        const levelOk = Math.abs(c.y1 - h.y0) < 0.5; // LEVEL_TOL
        return dist < 0.9 && levelOk; // SPOT_R
      });

      expect(nearbyDownHops.length).toBeGreaterThan(0);
    });
  });

  it('every reachable roof can reach the ground (alley)', () => {
    const flood = floodTraversal(a, { abilities: BASE_ABILITIES });
    const spawnRegion = flood.regionAt(a.spawn.x, a.spawn.z);
    const reachable = flood.reachable(spawnRegion);

    // All reachable regions should be able to reach back to spawn
    for (const region of reachable) {
      const canReachSpawn = flood.reachable(region).has(spawnRegion);
      expect(canReachSpawn, `Region ${region} reachable from spawn but can't reach back`).toBe(true);
    }
  });
});
