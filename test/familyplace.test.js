import { describe, it, expect } from 'vitest';
import { importAsFamily } from './helpers/family.js';
import { memoryStorage } from './helpers/storage.js';

// The family's own house as a place of the private family build (docs/family-private.md): in the catalogue, open from the
// start, on the world map, indoors; and nowhere in any other build.
describe('the family house as a place', () => {
  it('is in no other build: not in the catalogue, the walks, the map or the indoor list', async () => {
    const { CATALOG, createProgression } = await import('../src/progression.js');
    const fresh = () => createProgression(memoryStorage()).state;
    const { LAYOUT, TOWN_PLACES } = await import('../src/worldmap.js');
    const { INDOOR_AREAS } = await import('../src/indoor.js');
    expect(Object.hasOwn(CATALOG.areas, 'family')).toBe(false);
    expect(Object.hasOwn(fresh().walks, 'family')).toBe(false);
    expect(fresh().unlocked.areas).toEqual(['neighborhood']);
    expect(Object.hasOwn(LAYOUT, 'family')).toBe(false);
    expect(TOWN_PLACES.some((p) => p.id === 'family')).toBe(false);
    expect(INDOOR_AREAS).toEqual(['den', 'house', 'upstairs', 'playroom']); // (the den's Upstairs is indoors in every build)
  });

  it('in the family build: a free place, open from the start, a town place on the map named from the catalogue, indoors', async () => {
    await importAsFamily(async () => ({
      progression: await import('../src/progression.js'),
      worldmap: await import('../src/worldmap.js'),
      indoor: await import('../src/indoor.js'),
      edition: await import('../src/edition.js'),
    }), async ({ progression, worldmap, indoor, edition }) => {
      const row = progression.CATALOG.areas.family;
      expect(row).toBeTruthy();
      expect(row.price).toBe(0);
      expect(row.name).toBe('Our House');
      const st = progression.createProgression(memoryStorage()).state; // a fresh family save
      expect(st.walks.family).toBe(0);
      expect(st.unlocked.areas).toContain('family');
      const spot = worldmap.TOWN_PLACES.find((p) => p.id === 'family');
      expect(spot).toBeTruthy();
      expect(spot.areaId).toBe('family');
      // clear of every other place on the map (the same radius each)
      const others = Object.entries(worldmap.LAYOUT).filter(([id]) => id !== 'family');
      for (const [id, [x, y]] of others) expect(Math.hypot(x - spot.x, y - spot.y), id).toBeGreaterThanOrEqual(2 * worldmap.PLACE_R);
      expect(edition.placeName('family', null, progression.CATALOG)).toBe('Our House');
      expect(indoor.isIndoor('family')).toBe(true);
    });
  });
});
