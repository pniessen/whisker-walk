import { describe, it, expect } from 'vitest';
import { tierOf, WORLD_TIER_SCALE, LAND_TIER_SCALE } from '../src/ui/mappan.js';

describe('tierOf: determine map tier from scale', () => {
  it('world tier when scale is at or below world tier scale', () => {
    expect(tierOf(WORLD_TIER_SCALE, WORLD_TIER_SCALE, LAND_TIER_SCALE)).toBe('world');
    expect(tierOf(WORLD_TIER_SCALE * 0.5, WORLD_TIER_SCALE, LAND_TIER_SCALE)).toBe('world');
  });

  it('land tier when scale is between world and land tier scales', () => {
    expect(tierOf(LAND_TIER_SCALE * 0.5, WORLD_TIER_SCALE, LAND_TIER_SCALE)).toBe('land');
    expect(tierOf(LAND_TIER_SCALE, WORLD_TIER_SCALE, LAND_TIER_SCALE)).toBe('land');
  });

  it('place tier when scale is above land tier scale', () => {
    expect(tierOf(LAND_TIER_SCALE * 2, WORLD_TIER_SCALE, LAND_TIER_SCALE)).toBe('place');
    expect(tierOf(LAND_TIER_SCALE * 4, WORLD_TIER_SCALE, LAND_TIER_SCALE)).toBe('place');
  });
});
