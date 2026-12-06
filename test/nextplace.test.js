// The "where next" pointer (src/nextplace.js): one place she has not tried, on the real world map model and drawing.
import { describe, it, expect } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { worldMapModel } from '../src/worldmap.js';
import { renderWorldMapHtml } from '../src/ui/territorymap.js';
import { nextPlaceId } from '../src/nextplace.js';

const save = (walks, extra = {}) => ({
  edition: 'canon', points: 0, walks: { neighborhood: 0, park: 0, seaside: 0, den: 0, docks: 0, woods: 0, ...walks },
  unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' }, area: 'neighborhood', ...extra,
});
const flagged = (s) => worldMapModel(s, CATALOG).regions.filter((r) => r.next).map((r) => r.areaId);

describe('where next', () => {
  it('is quiet before her first walk', () => {
    expect(flagged(save({}))).toEqual([]);
  });
  it('after two town walks, points at the Woods, and only the Woods', () => {
    expect(flagged(save({ neighborhood: 2 }))).toEqual(['woods']);
  });
  it('after the Woods, points at one place the Woods opens (never two), and the map draws one ring', () => {
    const s = save({ neighborhood: 2, woods: 2 }, { area: 'woods' });
    const got = flagged(s);
    expect(got).toHaveLength(1);
    expect(['river', 'moor']).toContain(got[0]);
    expect(renderWorldMapHtml(worldMapModel(s, CATALOG)).match(/class="wm-next"/g)).toHaveLength(1);
  });
  it('goes quiet for a place she has walked, and moves on to the next one', () => {
    const base = { neighborhood: 2, woods: 2 };
    const first = flagged(save(base, { area: 'woods' }))[0];
    const second = flagged(save({ ...base, [first]: 1 }, { area: 'woods' }));
    expect(second).toHaveLength(1);
    expect(second[0]).not.toBe(first);
  });
  it('goes quiet for the place picked as today\'s place', () => {
    const s = save({ neighborhood: 2, woods: 2 }, { area: 'river' });
    expect(flagged(s)).not.toContain('river');
  });
  it('is gone when every open place has been walked', () => {
    const s = save({ neighborhood: 2, woods: 2, river: 2, moor: 2, pines: 1, gorge: 1 }, { area: 'woods' });
    const m = worldMapModel(s, CATALOG);
    const left = nextPlaceId(s, m.regions, CATALOG);
    if (left) s.walks[left] = 1; // (paid street places the test save cannot afford stay unflagged; drain any that remain)
    for (let i = 0; i < 40; i++) { const k = nextPlaceId(s, worldMapModel(s, CATALOG).regions, CATALOG); if (!k) break; s.walks[k] = 1; }
    expect(flagged(s)).toEqual([]);
    expect(renderWorldMapHtml(worldMapModel(s, CATALOG))).not.toContain('wm-next');
  });
  it('never points at a locked place, or a paid one she cannot afford', () => {
    const s = save({ neighborhood: 2 });
    const m = worldMapModel(s, CATALOG);
    const hit = m.regions.find((r) => r.next);
    expect(hit.locked).toBe(false);
    expect(hit.owned || hit.price === 0 || hit.canOpen).toBe(true);
  });
  it('reads a hostile walks table as nothing walked', () => {
    expect(nextPlaceId({ walks: { woods: 'x', park: NaN } }, [], CATALOG)).toBeNull();
    expect(nextPlaceId({ walks: null }, [], CATALOG)).toBeNull();
  });
});
