// Skyreach on the maps (the map step, behind ?skyreach=1): with the switch off nothing of it shows on the 2-D map, the place list or the 3-D map;
// with it on it is a place in the sky over the Treehouse village, reached by a beam of cloud, open after two Treehouse walks, and the cat walks there and back.
import { describe, it, expect, afterEach } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { setSkyreach } from '../src/skyreachflag.js';
import { setTreehouse } from '../src/treehouseflag.js';
import { areaShown } from '../src/edition.js';
import { worldMapModel, LAYOUT, STREET_PLACES, GATE_PLACES, TOWN_PLACES, PLACE_R } from '../src/worldmap.js';
import { FLAG_PLACES, SKY_BEAM } from '../src/flagplaces.js';
import { renderWorldMapHtml } from '../src/ui/territorymap.js';
import { walkMapModel, tripTo, tripToPoint, targetNode } from '../src/worldwalk/model.js';
import { atNode, reachable, stepFrom, TAP_SNAP } from '../src/worldwalk/graph.js';
import { createWalker } from '../src/worldwalk/walker.js';
import { regionOf } from '../src/regions.js';

const ids = Object.keys(CATALOG.areas);
const save = (walks = 9) => ({
  edition: 'canon', points: 5000, area: 'neighborhood', walks: Object.fromEntries([...ids, 'den'].map((id) => [id, walks])),
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' },
});
afterEach(() => { setSkyreach(null); setTreehouse(null); });

describe('Skyreach on the maps', () => {
  it('has a catalog row behind its own switch, free after two Treehouse walks, in the "other worlds" region', () => {
    expect(CATALOG.areas.skyreach).toEqual({ name: 'Skyreach', price: 0, requires: { area: 'treehouse', walks: 2 }, flag: 'skyreach' });
    expect(regionOf('skyreach')).toBe('other');
    setSkyreach(false); expect(areaShown(CATALOG.areas.skyreach)).toBe(false);
    setSkyreach(true); expect(areaShown(CATALOG.areas.skyreach)).toBe(true);
  });
  it('is on no map table, so the land, the roads and the old pictures are exactly as before', () => {
    expect(Object.keys(LAYOUT)).not.toContain('skyreach');
    for (const t of [STREET_PLACES, GATE_PLACES, TOWN_PLACES]) expect(t.map((p) => p.id)).not.toContain('skyreach');
    expect(FLAG_PLACES.every((p) => p.r === PLACE_R)).toBe(true);
  });
  it('without the switch: not on the 2-D map, not in the picture, not on the 3-D map', () => {
    setSkyreach(false); setTreehouse(true);
    const wm = worldMapModel(save(), CATALOG);
    expect(wm.regions.map((r) => r.id)).not.toContain('skyreach');
    expect(renderWorldMapHtml(wm)).not.toMatch(/skyreach|Skyreach|wm-beam" d="M1085/);
    const m = walkMapModel(save(), CATALOG);
    expect(m.stops.map((s) => s.id)).not.toContain('skyreach');
    expect(m.links.filter((l) => l.a === 'skyreach' || l.b === 'skyreach')).toEqual([]);
  });
  it('with the switch: a sky place with a name and a beam on the 2-D map', () => {
    setSkyreach(true); setTreehouse(true);
    const wm = worldMapModel(save(), CATALOG);
    const r = wm.regions.find((x) => x.id === 'skyreach');
    expect(r).toMatchObject({ id: 'skyreach', areaId: 'skyreach', kind: 'street', afar: true, name: 'Skyreach', x: 940, y: -135, status: 'built' });
    const html = renderWorldMapHtml(wm);
    expect(html).toContain('data-dr-map-place="skyreach"');
    expect(html).toContain('☁️');
    expect(html).toContain(`M${SKY_BEAM[0][0]} ${SKY_BEAM[0][1]}`);
    for (const o of wm.regions) if (o.id !== 'skyreach') expect(Math.hypot(o.x - r.x, o.y - r.y), o.id).toBeGreaterThanOrEqual(2 * PLACE_R);
  });
  it('with the switch: on the 3-D map, up a beam from the Treehouse, and the cat walks there and back', () => {
    setSkyreach(true); setTreehouse(true);
    const m = walkMapModel(save(), CATALOG);
    const stop = m.stops.find((s) => s.id === 'skyreach');
    expect(stop).toBeTruthy();
    expect(stop.h).toBeGreaterThan(3);
    expect(m.links.some((l) => l.kind === 'beam' && [l.a, l.b].sort().join() === 'skyreach,treehouse')).toBe(true);
    expect(m.blocked).not.toContain('skyreach');
    expect(reachable(m.graph, 'neighborhood').has('skyreach')).toBe(true);
    const w = createWalker({ model: m });
    const there = tripTo(m, w.pos, 'skyreach');
    expect(there?.to).toBe(targetNode(m, 'skyreach'));
    w.walk(there);
    for (let t = 0; w.moving && t < 6; t += 0.05) w.tick(0.05);
    expect(w.pos.node).toBe('skyreach');
    w.walk(tripTo(m, w.pos, 'neighborhood'));
    for (let t = 0; w.moving && t < 9; t += 0.05) w.tick(0.05);
    expect(w.pos.node).toBe('neighborhood');
  });
  it('with the switch: the keys, the pad and a touch step up the beam and back (the stick north-west from the Treehouse, south-east from Skyreach)', () => {
    setSkyreach(true); setTreehouse(true);
    const m = walkMapModel(save(), CATALOG);
    expect(stepFrom(m.graph, 'treehouse', -0.6, -0.8)).toBe('skyreach');
    expect(stepFrom(m.graph, 'skyreach', 0.6, 0.8)).toBe('treehouse');
    const near = m.stops.find((s) => s.id === 'skyreach');
    const trip = tripToPoint(m, atNode(m.graph, 'treehouse'), near.x, near.z, TAP_SNAP); // a tap on the cloud island
    expect(trip?.to).toBe('skyreach');
  });
  it('is shut behind a gate until two Treehouse walks', () => {
    setSkyreach(true); setTreehouse(true);
    const s = save(0); s.unlocked.areas = ids.filter((id) => id !== 'skyreach');
    const m = walkMapModel(s, CATALOG);
    expect(m.blocked).toContain('skyreach');
  });
});
