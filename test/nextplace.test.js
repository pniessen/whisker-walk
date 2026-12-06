// The "where next" pointer (src/nextplace.js): one place she has not tried, on the real world map model, and its ring in the map pan.
import { describe, it, expect } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { worldMapModel, tapTargets } from '../src/worldmap.js';
import { attachMapPan } from '../src/ui/mappan.js';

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
  it('after the Woods, points at one place the Woods opens (never two), and the map pan draws one ring', () => {
    const s = save({ neighborhood: 2, woods: 2 }, { area: 'woods' });
    const got = flagged(s);
    expect(got).toHaveLength(1);
    expect(['river', 'moor']).toContain(got[0]);
    const rings = [];
    const svg = { getBoundingClientRect: () => ({ width: 390, height: 600, left: 0, top: 0 }), setAttribute() {}, appendChild: (c) => rings.push(c), ownerDocument: { createElementNS: () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }) } };
    attachMapPan({ querySelector: () => svg, querySelectorAll: () => [] }, { targets: tapTargets(worldMapModel(s, CATALOG)) });
    expect(rings).toHaveLength(1);
    expect(rings[0].attrs.class).toBe('wm-next');
  });
  it('goes quiet for a place she has walked, and moves on to the next one', () => {
    const base = { neighborhood: 2, woods: 2 };
    const first = flagged(save(base, { area: 'woods' }))[0];
    const second = flagged(save({ ...base, [first]: 1 }, { area: 'woods' }));
    expect(second).toHaveLength(1);
    expect(second[0]).not.toBe(first);
  });
  it('is gone when every place she can go to has been walked', () => {
    const s = save({ neighborhood: 2, woods: 2 }, { area: 'woods' });
    for (let i = 0; i < 40; i++) { const k = worldMapModel(s, CATALOG).regions.find((r) => r.next); if (!k) break; s.walks[k.areaId] = 1; }
    expect(flagged(s)).toEqual([]);
    expect(s.walks.river).toBe(1);
  });
  it('never points at a locked place, or a paid one she cannot afford', () => {
    const s = save({ neighborhood: 2 });
    const m = worldMapModel(s, CATALOG);
    const hit = m.regions.find((r) => r.next);
    expect(hit.locked).toBe(false);
    expect(hit.owned || hit.price === 0 || hit.canOpen).toBe(true);
  });
  it('reads a hostile walks table as not walked, without throwing', () => {
    const s = save({ neighborhood: 2 });
    s.walks.woods = 'x'; s.walks.moor = NaN;
    expect(flagged(s)).toEqual(['woods']);
    s.walks = null;
    expect(() => worldMapModel(s, CATALOG)).not.toThrow();
  });
});
