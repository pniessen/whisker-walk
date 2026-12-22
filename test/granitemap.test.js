// Granite Valley on the maps (the 2-D world map, the walkable map, the River's signpost), on for everyone by default; ?granite=0 turns it off (src/graniteflag.js).
// By default the place shows, opens and the cat can walk there and back; with ?granite=0 nothing about it is on either map.
// The map tables are built when src/worldmap.js loads, so each half reloads the modules with the address set.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { alone } from './helpers/alone.js';

const ids = ['neighborhood', 'park', 'river', 'granite'];
const state = (/** @type {number} */ riverWalks) => ({
  edition: 'canon', points: 500, area: 'river', walks: { neighborhood: 4, park: 4, river: riverWalks, granite: 0, den: 0 },
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' },
});

/** Loads the modules fresh, with the address as given. */
async function load(/** @type {string} */ search) {
  vi.resetModules();
  vi.stubGlobal('location', { search });
  const [{ CATALOG }, wm, gw, ed, tm, model, graph, ui] = await Promise.all([
    import('../src/progression.js'), import('../src/worldmap.js'), import('../src/gateways.js'), import('../src/edition.js'),
    import('../src/worldwalk/model.js'), import('../src/worldwalk/model.js'), import('../src/worldwalk/graph.js'), import('../src/ui/territorymap.js'),
  ]);
  return { CATALOG, wm, gw, ed, tm, model, graph, ui };
}
afterEach(() => { vi.unstubAllGlobals(); });

describe('Granite Valley on the maps: with ?granite=0 nothing shows', () => {
  it('is in no table, on neither map, and has no signpost', async () => {
    const { CATALOG, wm, gw, ed, model, ui } = await load(alone('?granite=0'));
    expect(CATALOG.areas.granite).toBeUndefined(); // (the row exists only when the switch is on)
    expect(Object.hasOwn(wm.LAYOUT, 'granite')).toBe(false);
    expect(wm.STREET_PLACES.some((p) => p.id === 'granite')).toBe(false);
    expect(Object.hasOwn(wm.STREET_LAND, 'granite')).toBe(false);
    expect(wm.GATEWAYS.some((g) => g.to === 'granite')).toBe(false);
    const s = state(9);
    expect(wm.worldMapModel(s, CATALOG).regions.some((r) => r.areaId === 'granite')).toBe(false);
    expect(ui.renderWorldMapHtml(wm.worldMapModel(s, CATALOG))).not.toContain('granite');
    expect(model.walkMapModel(s, CATALOG).stops.some((x) => x.id === 'granite')).toBe(false);
    expect(gw.liveEndsFor('river', CATALOG).filter((e) => e.to === 'granite')).toEqual([]); // (the River's other signposts, Dune Oasis's, may show)
    expect(gw.endById('river-granite')).toBe(null);
  });
});

describe('Granite Valley on the maps: by default (on for everyone)', () => {
  it('has a map spot clear of every other place, inside the world, a land colour and an icon', async () => {
    const { wm, ui } = await load(alone('', 'granite'));
    const [x, y] = wm.LAYOUT.granite;
    for (const [id, [ox, oy]] of Object.entries(wm.LAYOUT)) if (id !== 'granite') expect(Math.hypot(x - ox, y - oy), id).toBeGreaterThanOrEqual(168);
    expect(x - wm.PLACE_R).toBeGreaterThanOrEqual(-20);
    expect(y + wm.PLACE_R).toBeLessThanOrEqual(wm.WORLD.h);
    expect(wm.STREET_PLACES.find((p) => p.id === 'granite')).toMatchObject({ areaId: 'granite', x, y, r: wm.PLACE_R });
    expect(wm.STREET_LAND.granite).toMatch(/^#[0-9a-f]{6}$/);
    expect(ui.STREET_ICON.granite).toBeTruthy();
  });

  it('shows on the 2-D map, its road is drawn, and it opens after two River walks', async () => {
    const { CATALOG, wm, ui } = await load(alone('', 'granite'));
    expect(CATALOG.areas.granite.flag).toBe('granite');
    const shut = wm.worldMapModel(state(0), CATALOG);
    expect(shut.regions.find((r) => r.areaId === 'granite')).toMatchObject({ kind: 'street', name: 'Granite Valley' });
    expect(shut.gateways.some((g) => g.id === 'river-granite' && g.from === 'river' && g.to === 'granite')).toBe(true);
    const html = ui.renderWorldMapHtml(shut);
    expect(html).toContain('data-region="granite"');
    expect(html).toContain('Granite Valley');
    expect(wm.worldMapModel(state(2), CATALOG).regions.find((r) => r.areaId === 'granite')?.locked).toBeFalsy();
  });

  it('is a stop of the walkable map joined to the River, and the cat can go there and back', async () => {
    const { CATALOG, model, graph } = await load(alone('', 'granite'));
    const m = model.walkMapModel(state(3), CATALOG);
    expect(m.stops.some((x) => x.id === 'granite')).toBe(true);
    expect(m.links.some((l) => (l.a === 'river' && l.b === 'granite') || (l.a === 'granite' && l.b === 'river'))).toBe(true);
    expect(m.blocked).not.toContain('granite');
    const there = model.tripTo(m, graph.atNode(m.graph, 'river'), 'granite');
    expect(there?.to).toBe('granite');
    const back = model.tripTo(m, graph.atNode(m.graph, 'granite'), 'river');
    expect(back?.to).toBe('river');
    expect(graph.walkSeconds(there.len)).toBeLessThanOrEqual(graph.MAX_S);
    expect(graph.reachable(m.graph, 'neighborhood').has('granite')).toBe(true);
  });

  it('stands behind a gate on the map while she has not walked the River twice', async () => {
    const { CATALOG, model } = await load(alone('', 'granite'));
    const s = state(0);
    s.unlocked.areas = ['neighborhood', 'park', 'river']; // (she does not own it yet)
    const m = model.walkMapModel(s, CATALOG);
    expect(m.blocked).toContain('granite');
    expect(model.targetNode(m, 'granite')).toBe('granite#gate');
  });

  it('has a signpost at each end that points at the other, and a name board on the River\'s', async () => {
    const { CATALOG, gw } = await load(alone('', 'granite'));
    const out = gw.liveEndsFor('river', CATALOG).filter((e) => e.to === 'granite'); // (the River's other signposts, Dune Oasis's, may show too)
    expect(out.map((e) => e.id)).toEqual(['river-granite']);
    expect(out[0]).toMatchObject({ to: 'granite', twin: 'granite-river', sign: true });
    const back = gw.liveEndsFor('granite', CATALOG);
    expect(back.map((e) => e.id)).toEqual(['granite-river']);
    expect(back[0]).toMatchObject({ to: 'river', twin: 'river-granite' });
    expect(gw.arrivalFor('river-granite')).toMatchObject({ areaId: 'granite' });
    expect(gw.arrivalFor('granite-river')).toMatchObject({ areaId: 'river' });
    const b = { minX: -55, maxX: 55, minZ: -38, maxZ: 38 };
    for (const e of back) { expect(e.x).toBeGreaterThanOrEqual(b.minX); expect(e.x).toBeLessThanOrEqual(b.maxX); }
  });
});
