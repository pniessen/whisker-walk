// The landscape map, flat (slice 2, docs/superpowers/plans/2026-12-22-landscape-2d.md): behind ?landscape=1, off by default.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readdirSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { setLandscape } from '../src/landscapeflag.js';
import { renderWorldMapHtml, keptLandscapeModel } from '../src/ui/territorymap.js';
import { worldMapModel } from '../src/worldmap.js';
import { CATALOG } from '../src/progression.js';
import { PLACES, ROADS, SECRET_IDS, TOUR_IDS, REGION_IDS } from '../src/mapregions.js';
import { renderLandscapeHtml, landscapePlaces, labelsFor, roadsFor } from '../src/ui/landscapemap.js';
import { labelRect, rectOverlap, DOT_R } from '../src/ui/landscapelabels.js';
import { spotOf, isTourStop, regionBox, regionView, lsLandScale, lsWorldScale, lsStartView, LS_HIT_R, STAR_HIT_R, fitBoard, LAND_REGIONS } from '../src/ui/landscapeframe.js';
import { landscapeTargets } from '../src/ui/landscapepan.js';
import { minScaleFor } from '../src/ui/mapframe.js';

afterEach(() => { setLandscape(null); vi.unstubAllGlobals(); });

const save = { edition: 'clan', walks: {}, unlocked: { areas: ['neighborhood'] } };
/** A model with every place on the landscape map (the secret ones walked), plus two World Tour stops. */
function fullModel(skip = /** @type {string[]} */ ([])) {
  const real = worldMapModel(save, CATALOG);
  const ids = [...Object.keys(PLACES), 'greatwall', 'polder'].filter((id) => !skip.includes(id));
  return { ...real, regions: ids.map((id) => ({ id, areaId: id, name: id[0].toUpperCase() + id.slice(1), x: 0, y: 0, r: 84, status: 'built', locked: id === 'savanna', line: 'opens later', selected: id === 'park' })) };
}
// Every tag of the drawing has name="value" attributes only (the pan parses it as XML: a bare attribute would break the map).
const bad = (/** @type {string} */ h) => [...h.matchAll(/<([a-zA-Z]+)([^<>]*?)\/?>/g)].filter((m) => !/^(\s+[\w:-]+="[^"<]*")*\s*$/.test(m[2])).map((m) => m[0].slice(0, 200));
const placeSpots = (/** @type {string} */ html) => new Map([...html.matchAll(/data-region="(?!island")[^"]*" data-dr-map-place="([^"]+)"[^>]*?data-x="([-\d.]+)" data-y="([-\d.]+)"/g)].map((m) => [m[1], [Number(m[2]), Number(m[3])]]));

describe('the switch', () => {
  it('off: Change place draws today\'s map, the same string whether the switch is unset or forced off', () => {
    const m = worldMapModel(save, CATALOG);
    const today = renderWorldMapHtml(m);
    setLandscape(false);
    expect(renderWorldMapHtml(m)).toBe(today);
    expect(today).not.toContain('data-landscape');
    expect(today).toContain('data-tier="land"');
  });
  it('off: the model keeps today\'s positions', () => {
    const before = worldMapModel(save, CATALOG).regions.map((r) => [r.id, r.x, r.y]);
    setLandscape(false);
    expect(worldMapModel(save, CATALOG).regions.map((r) => [r.id, r.x, r.y])).toEqual(before);
  });
  it('on: a shell of sea is drawn at start-up and the model is kept for the kit', () => {
    setLandscape(true);
    const m = worldMapModel(save, CATALOG);
    const html = renderWorldMapHtml(m);
    expect(html).toContain('data-landscape');
    expect(html).toContain('class="territory-map world-map ls-map"');
    expect(html.length).toBeLessThan(400);
    expect(keptLandscapeModel()).toBe(m);
  });
});

describe('the drawing', () => {
  it('parses as XML and puts every place at its spot, the town at the neighborhood\'s', () => {
    const html = renderLandscapeHtml(fullModel());
    expect(bad(html)).toEqual([]);
    const spots = placeSpots(html);
    for (const [id, [, x, y]] of Object.entries(PLACES)) expect(spots.get(id), id).toEqual([x, y]);
    const real = renderLandscapeHtml(worldMapModel(save, CATALOG));
    expect(bad(real)).toEqual([]);
    expect(placeSpots(real).get('neighborhood')).toEqual([PLACES.neighborhood[1], PLACES.neighborhood[2]]);
  });
  it('World Tour stops leave the land', () => {
    const spots = placeSpots(renderLandscapeHtml(fullModel()));
    for (const id of TOUR_IDS) expect(spots.has(id), id).toBe(false);
  });
  it('a place this game does not have is not drawn, nor any road to it: never an open door', () => {
    const html = renderLandscapeHtml(fullModel(['souk', 'tinytown']));
    expect(placeSpots(html).has('souk')).toBe(false);
    const shown = new Set(landscapePlaces(fullModel(['souk', 'tinytown'])).map((p) => p.areaId));
    expect(roadsFor(shown).some((r) => [r.from, r.to].some((id) => id === 'souk' || id === 'tinytown'))).toBe(false);
    expect(roadsFor(shown).length).toBe(ROADS.filter((r) => ![r.from, r.to].some((id) => id === 'souk' || id === 'tinytown')).length);
  });
  it('a secret path only once its secret place is on the map (walked once)', () => {
    const none = new Set(landscapePlaces(fullModel(SECRET_IDS)).map((p) => p.areaId));
    expect(roadsFor(none).some((r) => r.kind === 'secret' || SECRET_IDS.includes(r.to))).toBe(false);
    expect(renderLandscapeHtml(fullModel(SECRET_IDS))).not.toContain('ls-secret');
    expect(renderLandscapeHtml(fullModel())).toContain('class="ls-secret"');
  });
  it('one badge per region with places, each a keyboard button, and the World Tour badge when the tour is on', () => {
    vi.stubGlobal('location', { search: '' });
    const html = renderLandscapeHtml(fullModel());
    const badges = [...html.matchAll(/<g class="wm-badge ls-badge"[^>]*>/g)].map((m) => m[0]);
    expect(badges.length).toBe(REGION_IDS.length + 1);
    for (const b of badges) expect(b).toMatch(/role="button" tabindex="0" aria-label="[^"]+"/);
    expect(badges.filter((b) => b.includes('data-ls-tour')).length).toBe(1);
    const few = renderLandscapeHtml(fullModel(Object.keys(PLACES).filter((id) => PLACES[id][0] === 'sky' || PLACES[id][0] === 'jungle')));
    expect(few).not.toContain('data-land="sky"');
    expect(few).not.toContain('data-land="jungle"');
  });
  it('Peopleville has the home marker and a larger name', () => {
    const html = renderLandscapeHtml(fullModel());
    expect(html).toMatch(/data-dr-map-place="neighborhood"[^]*?class="ls-home"[^]*?font-size="58"/);
  });
});

describe('names never sit on each other', () => {
  for (const [what, skip] of [['every place', []], ['without the secret ones', SECRET_IDS]]) {
    it(what, () => {
      const m = fullModel(/** @type {string[]} */ (skip));
      const places = landscapePlaces(m);
      const star = fitBoard([m.star.x, m.star.y]);
      const labels = labelsFor(places, { x: star[0], y: star[1], name: m.island.name });
      const boxes = [...labels.values()].map((l) => ({ id: l.id, r: labelRect(l) }));
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) expect(rectOverlap(boxes[i].r, boxes[j].r), `${boxes[i].id} / ${boxes[j].id}`).toBe(0);
      for (const b of boxes) {
        for (const p of places) {
          if (p.areaId === b.id) continue;
          const dot = { x0: p.mx - DOT_R, y0: p.my - DOT_R, x1: p.mx + DOT_R, y1: p.my + DOT_R };
          expect(rectOverlap(b.r, dot), `${b.id} covers ${p.areaId}`).toBe(0);
        }
      }
    });
  }
});

describe('the frame', () => {
  const phone = { w: 362, h: 772 }, ipad = { w: 1069, h: 748 }, laptop = { w: 1163, h: 728 };
  const min = minScaleFor(landscapeTargets(worldMapModel(save, CATALOG).regions.map((r) => /** @type {any} */ (r)).concat([{ areaId: 'pines', x: 455, y: 314, r: 46 }])));
  it('every tap target is 44 px or more at the land tier', () => {
    for (const box of [phone, ipad, laptop]) expect(2 * Math.min(LS_HIT_R, STAR_HIT_R) * lsLandScale(box, min)).toBeGreaterThanOrEqual(44 - 1e-9);
  });
  it('one region fills a screen: each region\'s places all in its view (on a phone held upright, the regions narrower than it)', () => {
    for (const box of [phone, ipad, laptop]) {
      for (const r of LAND_REGIONS) {
        if (box === phone && !['home', 'farm', 'mountains', 'jungle'].includes(r)) {
          const b = regionBox(r), v = regionView(r, box, min);
          expect(Math.abs(v.x + v.w / 2 - (b.x + b.w / 2)), r).toBeLessThan(1); // (wider than the phone: centred, a drag shows the rest)
          continue;
        }
        const v = regionView(r, box, min);
        for (const id of Object.keys(PLACES).filter((k) => PLACES[k][0] === r)) {
          const [, x, y] = PLACES[id];
          expect(x > v.x && x < v.x + v.w && y > v.y && y < v.y + v.h, `${r}: ${id} on ${box.w}x${box.h}`).toBe(true);
        }
      }
    }
  });
  it('the world tier shows the whole frame, a clear step out from the land tier', () => {
    for (const box of [phone, ipad, laptop]) expect(lsLandScale(box, min)).toBeGreaterThanOrEqual(lsWorldScale(box) * 1.6);
  });
  it('the map opens round today\'s place', () => {
    for (const id of ['neighborhood', 'docks', 'savanna', 'lighthouse', 'aurora']) {
      const [region, x, y] = PLACES[id];
      const v = lsStartView(phone, [x, y], region, min);
      expect(x > v.x && x < v.x + v.w && y > v.y && y < v.y + v.h, id).toBe(true);
    }
    expect(regionBox('nowhere').w).toBeGreaterThan(0);
  });
  it('tap targets move to their spots; the island\'s star moves with her board; World Tour stops go', () => {
    const t = landscapeTargets([{ id: 'town', areaId: 'neighborhood', x: 860, y: 540, r: 84 }, { id: 'polder', areaId: 'polder', x: 1, y: 1, r: 84 }, /** @type {any} */ ({ areaId: 'pines', x: 455, y: 314, r: 46 })]);
    expect(t).toEqual([{ id: 'town', areaId: 'neighborhood', x: 2270, y: 1520, r: LS_HIT_R }, { areaId: 'pines', x: 1835, y: 1239.92, r: STAR_HIT_R }]);
  });
});

describe('every world has its place', () => {
  it('each world (rooms aside) stands on the map or is a World Tour stop', () => {
    const rooms = ['den', 'garden', 'playroom', 'upstairs'];
    for (const f of readdirSync('features/worlds')) {
      const id = f.replace(/\.json$/, '');
      if (rooms.includes(id)) continue;
      expect(!!spotOf(id) || isTourStop(id), id).toBe(true);
    }
    expect(spotOf('family')).toEqual([2050, 1850]);
    expect(spotOf('toString')).toBe(null);
  });
});

describe('start-up and the lazy chunk', () => {
  const lazy = ['landscapemap.js', 'landscapeframe.js', 'landscapelabels.js', 'landscapeland.js', 'landscapepan.js'];
  it('the lazy files import neither the grass nor the nature planter', () => {
    for (const f of lazy) {
      const src = readSource(`src/ui/${f}`);
      expect(src, f).not.toMatch(/render\/grass\.js|world\/natureplant\.js/);
    }
  });
  it('start-up files never import the landscape map\'s data or drawing (only the pan, in the sheet kit, does)', () => {
    for (const f of ['src/ui/territorymap.js', 'src/ui/mapframe.js', 'src/worldmap.js', 'src/ui/dressingroom.js', 'src/ui/homenav.js']) {
      const src = readSource(f);
      expect(src, f).not.toMatch(/from '[./]*(mapregions|ui\/landscape\w+|landscape(map|frame|labels|land|pan))\.js'/);
    }
    expect(readSource('src/ui/mappan.js')).toMatch(/from '\.\/landscapepan\.js'/);
  });
});
