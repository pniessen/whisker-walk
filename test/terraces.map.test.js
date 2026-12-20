// Andean Terraces on the maps (behind the terraces flag: on for everyone, ?terraces=0 turns it off, src/terracesflag.js): the 2-D map, the walkable map and Juniper's balloon.
// With the flag on the place shows, opens, and the cat can walk there and back; with it off nothing about the maps changes.
import { describe, it, expect, afterEach } from 'vitest';
import { setTele } from '../src/teleflag.js';
import { setTerraces } from '../src/terracesflag.js';
import { CATALOG } from '../src/progression.js';
import { worldMapModel, LAYOUT, PLACE_R } from '../src/worldmap.js';
import { renderWorldMapHtml } from '../src/ui/territorymap.js';
import { walkMapModel, tripTo, targetNode } from '../src/worldwalk/model.js';
import { reachable, atNode } from '../src/worldwalk/graph.js';
import { drawLandmark } from '../src/worldwalk/landmarks.js';
import { openStops, STOPS } from '../src/tour/stops.js';
import { tourWords } from '../src/tour/words.js';
import { TERRACES_SPAWN, createTerracesGround, terracesColliders } from '../src/world/terracesplan.js';
import { areaShown } from '../src/edition.js';

const save = (walks = 2) => ({
  edition: 'canon', points: 0, area: 'neighborhood', walks: { neighborhood: walks, park: 0, seaside: 0, den: 0, docks: 0, woods: 0 },
  unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' },
});
const ids = Object.keys(CATALOG.areas);
/** Every place walked and open (its road joins the River, which is shut in a fresh save). */
const open = () => ({ ...save(), points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), unlocked: { cats: ['tabby'], accessories: [], areas: ids } });
afterEach(() => { setTerraces(null); setTele(null); });

describe('Andean Terraces on the 2-D map', () => {
  it('shows by default: its spot, name, icon and land colour, and is open from the start (a free place with no walks needed)', () => {
    setTerraces(true);
    const r = worldMapModel(save(2), CATALOG).regions.find((x) => x.id === 'terraces');
    expect(r).toMatchObject({ kind: 'street', areaId: 'terraces', name: 'Andean Terraces', status: 'built', x: LAYOUT.terraces[0], y: LAYOUT.terraces[1], r: PLACE_R, locked: false, price: 0 });
    expect(worldMapModel(save(0), CATALOG).regions.find((x) => x.id === 'terraces')?.locked).toBe(false);
    const html = renderWorldMapHtml(worldMapModel(save(2), CATALOG));
    expect(html).toContain('data-region="terraces"');
    expect(html).toContain('⛰️');
  });
  it('is not there with ?terraces=0: not in the model, the drawing or the shown list', () => {
    setTerraces(false);
    const m = worldMapModel(save(), CATALOG);
    expect(m.regions.some((r) => r.id === 'terraces')).toBe(false);
    expect(renderWorldMapHtml(m)).not.toMatch(/terraces|Andean/i);
    expect(areaShown(CATALOG.areas.terraces)).toBe(false);
  });
  it('stands at least 168 from every other place', () => {
    for (const [id, p] of Object.entries(LAYOUT)) if (id !== 'terraces' && id !== 'moon') expect(Math.hypot(p[0] - LAYOUT.terraces[0], p[1] - LAYOUT.terraces[1]), id).toBeGreaterThanOrEqual(168);
  });
});

describe('Andean Terraces on the walkable map', () => {
  it('is a stop joined by a road: the cat can travel there and back', () => {
    setTerraces(true);
    const m = walkMapModel(open(), CATALOG);
    const stop = m.stops.find((s) => s.id === 'terraces');
    expect(stop).toMatchObject({ name: 'Andean Terraces', open: true });
    expect(m.links.some((l) => l.a === 'terraces' || l.b === 'terraces')).toBe(true);
    expect(reachable(m.graph, 'neighborhood').has('terraces')).toBe(true);
    const there = tripTo(m, atNode(m.graph, 'neighborhood'), 'terraces');
    expect(there?.to).toBe(targetNode(m, 'terraces'));
    const back = tripTo(m, atNode(m.graph, 'terraces'), 'neighborhood');
    expect(back?.to).toBe('neighborhood');
  });
  it('is not a stop with ?terraces=0', () => {
    setTerraces(false);
    expect(walkMapModel(save(), CATALOG).stops.some((s) => s.id === 'terraces')).toBe(false);
  });
  it('has a landmark of its own (not the plain sign post), drawn from cheap boxes', () => {
    let boxes = 0;
    const soup = new Proxy({}, { get: (_t, name) => (...a) => { if (name === 'box') boxes++; return a; } });
    drawLandmark(/** @type {any} */ (soup), { id: 'terraces', x: 0, z: 0, h: 0 }, () => [1, 1, 1]);
    expect(boxes).toBeGreaterThan(10);
    expect(boxes).toBeLessThan(80);
  });
});

describe('Andean Terraces as a stop of Juniper\'s balloon', () => {
  const built = { hollow: () => {}, terraces: () => {} };
  it('is offered by default, and hidden only with ?terraces=0, in its own words', () => {
    expect(openStops(built, '?tour=1').map((s) => s.id)).toEqual(['terraces']);
    setTerraces(false);
    try {
      expect(openStops(built, '?tour=1').map((s) => s.id)).toEqual(['practice']);
    } finally { setTerraces(null); }
    expect(tourWords('off').names.terraces).toBe('Andean Terraces');
    expect(tourWords('on').names.terraces).toBe('Andean Terraces');
  });
  it('sets the balloon down on open ground of the water terrace, clear of every collider, with the cat stepping out beside it', () => {
    const stop = STOPS.find((s) => s.id === 'terraces');
    const ground = createTerracesGround();
    expect(ground.y(stop.balloon.x, stop.balloon.z)).toBe(0);
    expect(ground.y(stop.arrive.x, stop.arrive.z)).toBe(0);
    for (const c of terracesColliders()) expect(Math.hypot(c.x - stop.balloon.x, c.z - stop.balloon.z), JSON.stringify(c)).toBeGreaterThan(c.r + 0.75 + 0.5);
    expect(Math.hypot(stop.arrive.x - TERRACES_SPAWN.x, stop.arrive.z - TERRACES_SPAWN.z)).toBeLessThan(1);
  });
});
