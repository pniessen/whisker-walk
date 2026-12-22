// Bonebrook Valley on the maps and its way in (the map step): the spot, road, icon, land, region, the River's signpost and the Valley's way back,
// the 3-D map's stop. All exist unless ?bonebrook=0 is in the address (on for everyone) (the tables spread them in at load, as Dune Oasis's are),
// so each test imports fresh modules under its own address.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { alone } from './helpers/alone.js';

/** @param {string} search */
async function load(search) {
  vi.resetModules();
  vi.stubGlobal('location', { search });
  const gw = await import('../src/gateways.js');
  const wm = await import('../src/worldmap.js');
  const { CATALOG } = await import('../src/progression.js');
  const regions = await import('../src/regions.js');
  const icons = await import('../src/ui/territorymap.js');
  return { gw, wm, CATALOG, regions, icons };
}

/** @param {Record<string, any>} CATALOG @param {number} riverWalks */
const save = (CATALOG, riverWalks) => ({
  edition: 'canon', points: 500, area: 'river', walks: Object.fromEntries([...Object.keys(CATALOG.areas), 'den'].map((id) => [id, id === 'river' ? riverWalks : 3])),
  unlocked: { cats: ['tabby'], accessories: [], areas: Object.keys(CATALOG.areas) }, equipped: { cat: 'tabby' },
});

beforeEach(() => { vi.unstubAllGlobals(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Bonebrook Valley on the maps: ?bonebrook=0 (switched off)', () => {
  it('is in no table, road, sign, region or icon list', async () => {
    const { gw, wm, CATALOG, regions, icons } = await load(alone('?bonebrook=0'));
    expect(gw.GATEWAY_ENDS.river?.map((e) => e.id) ?? []).not.toContain('river-bonebrook'); // (the River's table also holds Sunset Savanna's and Granite Valley's ends, always or by default; dunesmap.test.js does the same)
    expect(gw.GATEWAY_ENDS.bonebrook).toBeUndefined();
    expect(wm.LAYOUT.bonebrook).toBeUndefined();
    expect(wm.STREET_PLACES.map((p) => p.id)).not.toContain('bonebrook');
    expect(wm.STREET_LAND.bonebrook).toBeUndefined();
    expect(wm.GATEWAYS.map((g) => g.id)).not.toContain('river-bonebrook');
    expect(regions.regionOf('bonebrook')).toBeNull();
    expect(icons.STREET_ICON.bonebrook).toBeUndefined();
    expect(wm.worldMapModel(save(CATALOG, 9), CATALOG).regions.map((r) => r.id)).not.toContain('bonebrook');
  });
});

describe('Bonebrook Valley on the maps: on for everyone', () => {
  it('has a spot clear of every place, a land colour, an icon, a region and a road from the River; open after two River walks', async () => {
    const { wm, CATALOG, regions, icons } = await load(alone('?bonebrook=1&dunes=1'));
    const [x, y] = wm.LAYOUT.bonebrook;
    for (const [id, [px, py]] of Object.entries(wm.LAYOUT)) if (id !== 'bonebrook' && id !== 'moon') expect(Math.hypot(x - px, y - py), id).toBeGreaterThanOrEqual(168);
    expect(wm.STREET_LAND.bonebrook).toMatch(/^#[0-9a-f]{6}$/);
    expect(icons.STREET_ICON.bonebrook).toBeTruthy();
    expect(regions.regionOf('bonebrook')).toBe('other');
    expect(wm.GATEWAYS.find((g) => g.id === 'river-bonebrook')).toMatchObject({ from: 'river', to: 'bonebrook' });
    const model = wm.worldMapModel(save(CATALOG, 2), CATALOG);
    const open = model.regions.find((r) => r.id === 'bonebrook');
    expect(open).toMatchObject({ kind: 'street', name: 'Bonebrook Valley', status: 'built' });
    expect(open?.locked).toBeFalsy();
    expect(icons.renderWorldMapHtml(model)).toContain('data-region="bonebrook"');
    const shut = wm.worldMapModel({ ...save(CATALOG, 0), unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] } }, CATALOG).regions.find((r) => r.id === 'bonebrook');
    expect(shut?.locked).toBe(true);
  });

  it('the River has a named signpost to it, the Valley a way back, both live; with Dune Oasis on the River keeps both', async () => {
    const { gw, CATALOG } = await load(alone('?bonebrook=1&dunes=0&granite=0&savanna=0&hollow=0&floatingmarket=0')); // (floatingmarket=0: the Floating Market's River end is on by default too; hollow=0: Harvest Hollow's River end is on by default too; savanna=0: Sunset Savanna's River end is on by default and would be live; dunes=0: Dune Oasis is on by default and its River end would be live; granite=0: Granite Valley's River end is on by default and would be live too)
    expect(gw.liveEndsFor('river', CATALOG)).toMatchObject([{ id: 'river-bonebrook', to: 'bonebrook', look: 'signpost', sign: true, x: 30, z: 48, faces: 'south' }]);
    expect(gw.liveEndsFor('bonebrook', CATALOG)).toMatchObject([{ id: 'bonebrook-river', to: 'river', look: 'signpost', x: 0, z: 29.5, faces: 'south' }]);
    expect(gw.arrivalFor('river-bonebrook')?.areaId).toBe('bonebrook');
    expect(gw.arrivalFor('bonebrook-river')?.areaId).toBe('river');
    const both = await load(alone('?bonebrook=1&dunes=1&granite=0&floatingmarket=0'));
    expect(both.gw.endsFor('river').map((e) => e.id)).toEqual(['river-hollow', 'river-savanna', 'river-dunes', 'river-bonebrook']); // (Harvest Hollow's and Sunset Savanna's ends are always in the River's list; liveEndsFor hides each while its switch is off)
  });

  it('is a stop of the 3-D map joined to the River; the stick, the pad and a tap all go there and back', async () => {
    const { CATALOG } = await load(alone('?bonebrook=1'));
    const model = await import('../src/worldwalk/model.js');
    const graph = await import('../src/worldwalk/graph.js');
    const m = model.walkMapModel(save(CATALOG, 2), CATALOG);
    const stop = m.stops.find((s) => s.id === 'bonebrook');
    const river = m.stops.find((s) => s.id === 'river');
    if (!stop || !river) throw new Error('missing stop');
    expect(m.blocked).not.toContain('bonebrook');
    const dx = stop.x - river.x, dz = stop.z - river.z, n = Math.hypot(dx, dz);
    expect(graph.stepFrom(m.graph, 'river', dx / n, dz / n)).toBe('bonebrook');
    expect(graph.stepFrom(m.graph, 'bonebrook', -dx / n, -dz / n)).toBe('river');
    expect(model.tripTo(m, graph.atNode(m.graph, 'river'), 'bonebrook')?.to).toBe('bonebrook');
    expect(model.tripTo(m, graph.atNode(m.graph, 'bonebrook'), 'river')?.to).toBe('river');
    expect(model.tripToPoint(m, graph.atNode(m.graph, 'river'), stop.x, stop.z, graph.TAP_SNAP)?.to).toBe('bonebrook');
  });
});
