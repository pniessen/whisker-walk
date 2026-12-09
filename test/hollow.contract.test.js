// The Harvest Hollow contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/hollowplan.js';

describe('Harvest Hollow: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.HOLLOW_NAME).toBe('Harvest Hollow');
    expect(P.HOLLOW_SPAWN.x).toBeGreaterThan(P.HOLLOW_BOUNDS.minX);
    expect(P.HOLLOW_SPAWN.x).toBeLessThan(P.HOLLOW_BOUNDS.maxX);
    expect(P.HOLLOW_SPAWN.z).toBeGreaterThan(P.HOLLOW_BOUNDS.minZ);
    expect(P.HOLLOW_SPAWN.z).toBeLessThan(P.HOLLOW_BOUNDS.maxZ);
  });
});
