import { describe, it, expect } from 'vitest';
import { GOLD_MICE, KNOWN_GOLD, GOLD_TOTAL, createGoldMice, goldForEdition } from '../src/goldmice.js';
import { CATALOG } from '../src/progression.js';

// mirrors progression.js's GOLD_ID_PATTERN — every id here must survive
// sanitizeGolden's shape check or a real find would get silently dropped
// on the next save load.
const GOLD_ID_PATTERN = /^gm-[a-z]{1,24}-[1-9]$/;

describe('GOLD_MICE', () => {
  it('has exactly 84 mice total, 3 per area (the Neighborhood, the Rooftops, the Seaside and the Farm four, the Park five, each with a skill-keyed mouse; five in the Old House: one on its top bunk, one on the cat tree\'s crown), 6 in the Pines (its island holds three) and 5 in the Reef (two stubs for the Sealab and the galleon)', () => {
    const all = Object.values(GOLD_MICE).flat();
    expect(all.length).toBe(84); // 81 until the slice 2 trials' keyed rewards added a mouse each to the Seaside, the Farm and the Park, 78 until the skill trials' keyed rewards added a mouse each to the Neighborhood, the Park and the Rooftops, 75 until the Old House's secret wonder room put one on its cat tree's crown, 74 until the Old House's east wing put a mouse on the kids' top bunk, 71 until the Jungle added its three, 54 until the Reef added its three, 51 until the Greenhouse added its three, 48 until the Moon added its three, 45 until Lighthouse Point added its three, 42 until the Old House added its three, 39 until the Market added its three, 36 until the Rooftops added its three
    expect(Object.keys(GOLD_MICE)).toEqual(['neighborhood', 'park', 'seaside', 'docks', 'woods', 'river', 'moor', 'pines', 'gorge', 'farm', 'fair', 'roofs', 'market', 'house', 'lighthouse', 'moon', 'greenhouse', 'reef', 'crystal', 'snowville', 'treehouse', 'jungle']);
    for (const [area, mice] of Object.entries(GOLD_MICE)) expect(mice.length, area).toBe(area === 'pines' ? 6 : area === 'house' ? 5 : area === "reef" ? 5 : area === "crystal" ? 7 : area === "moon" ? 4 : area === 'park' ? 5 : ['neighborhood', 'roofs', 'seaside', 'farm'].includes(area) ? 4 : 3);
    expect(GOLD_MICE.woods.map((m) => m.id)).toEqual(['gm-woods-1', 'gm-woods-2', 'gm-woods-3']);
    expect(GOLD_MICE.river.map((m) => m.id)).toEqual(['gm-river-1', 'gm-river-2', 'gm-river-3']);
    expect(GOLD_MICE.moor.map((m) => m.id)).toEqual(['gm-moor-1', 'gm-moor-2', 'gm-moor-3']);
    expect(GOLD_MICE.pines.map((m) => m.id)).toEqual(['gm-pines-1', 'gm-pines-2', 'gm-pines-3', 'gm-pines-4', 'gm-pines-5', 'gm-pines-6']);
    expect(GOLD_MICE.gorge.map((m) => m.id)).toEqual(['gm-gorge-1', 'gm-gorge-2', 'gm-gorge-3']);
    expect(GOLD_MICE.farm.map((m) => m.id)).toEqual(['gm-farm-1', 'gm-farm-2', 'gm-farm-3', 'gm-farm-4']);
    expect(GOLD_MICE.fair.map((m) => m.id)).toEqual(['gm-fair-1', 'gm-fair-2', 'gm-fair-3']);
    expect(GOLD_MICE.roofs.map((m) => m.id)).toEqual(['gm-roofs-1', 'gm-roofs-2', 'gm-roofs-3', 'gm-roofs-4']);
    expect(GOLD_MICE.market.map((m) => m.id)).toEqual(['gm-market-1', 'gm-market-2', 'gm-market-3']);
    expect(GOLD_MICE.house.map((m) => m.id)).toEqual(['gm-house-1', 'gm-house-2', 'gm-house-3', 'gm-house-4', 'gm-house-5']);
    expect(GOLD_MICE.moon.map((m) => m.id)).toEqual(['gm-moon-1', 'gm-moon-2', 'gm-moon-3', 'gm-moon-4']);
    expect(GOLD_MICE.greenhouse.map((m) => m.id)).toEqual(['gm-green-1', 'gm-green-2', 'gm-green-3']);
    expect(GOLD_MICE.reef.map((m) => m.id)).toEqual(['gm-reef-1', 'gm-reef-2', 'gm-reef-3', 'gm-reef-4', 'gm-reef-5']);
  });

  it('has unique ids, each matching the sanitize id pattern', () => {
    const all = Object.values(GOLD_MICE).flat();
    const seen = new Set();
    for (const m of all) {
      expect(GOLD_ID_PATTERN.test(m.id)).toBe(true);
      expect(seen.has(m.id)).toBe(false);
      seen.add(m.id);
    }
  });

  it('every mouse has finite x/z/y', () => {
    for (const m of Object.values(GOLD_MICE).flat()) {
      expect(Number.isFinite(m.x)).toBe(true);
      expect(Number.isFinite(m.z)).toBe(true);
      expect(Number.isFinite(m.y)).toBe(true);
    }
  });

  it('KNOWN_GOLD contains exactly the 84 GOLD_MICE ids, no more no less', () => {
    const ids = Object.values(GOLD_MICE).flat().map((m) => m.id);
    expect(KNOWN_GOLD.size).toBe(84); // 81 until the slice 2 trials' keyed rewards, 78 until the skill trials' keyed rewards, 75 until the cat tree's crown, 74 until the east wing's top bunk, 71 until the Jungle added its three, 54 until the Reef added its three, 51 until the Greenhouse added its three, 48 until the Moon added its three, 45 until Lighthouse Point added its three, 42 until the Old House added its three, 39 until the Market added its three
    for (const id of ids) expect(KNOWN_GOLD.has(id)).toBe(true);
  });

  it('the counter shows every mouse (Legacy Edition, which left the clan territories out, is retired)', () => {
    expect(goldForEdition().size).toBe(GOLD_TOTAL);
    expect(goldForEdition('legacy', CATALOG).size).toBe(GOLD_TOTAL);
  });

  it('GOLD_TOTAL is 84', () => {
    expect(GOLD_TOTAL).toBe(84); // 81 until the slice 2 trials' keyed rewards, 78 until the skill trials' keyed rewards, 75 until the cat tree's crown, 74 until the east wing's top bunk, 71 until the Jungle added its three, 51 until the Greenhouse added its three, 48 until the Moon added its three, 45 until Lighthouse Point added its three, 42 until the Old House added its three, 39 until the Market added its three
  });
});

const scene = { add() {}, remove() {} };

describe('createGoldMice', () => {
  it('spawns only mice not already in foundIds', () => {
    const found = new Set(['gm-neigh-1', 'gm-neigh-2']);
    const gm = createGoldMice(scene, 'neighborhood', found);
    expect(gm.list.map((m) => m.id)).toEqual(['gm-neigh-3', 'gm-neigh-4']);
  });

  it('spawns every mouse of an area when nothing is found yet', () => {
    const gm = createGoldMice(scene, 'seaside', new Set());
    expect(gm.list.map((m) => m.id).sort()).toEqual(['gm-sea-1', 'gm-sea-2', 'gm-sea-3', 'gm-sea-4']);
  });

  it('spawns nothing for an unknown areaId', () => {
    const gm = createGoldMice(scene, 'den', new Set());
    expect(gm.list).toEqual([]);
  });

  it('checkFind vertical gate: a grounded cat cannot grab a high mouse, but a cat perched at matching height can', () => {
    const gm = createGoldMice(scene, 'neighborhood', new Set());
    const ridge = GOLD_MICE.neighborhood.find((m) => m.id === 'gm-neigh-1'); // y 4.1, the roof ridge
    const catPos = { x: ridge.x, z: ridge.z };
    expect(gm.checkFind(catPos, 0)).toBeNull(); // grounded, wrong height
    const found = gm.checkFind(catPos, ridge.y); // perched at the ridge's own height
    expect(found?.id).toBe('gm-neigh-1');
  });

  it('checkFind respects the 1.0 horizontal gate', () => {
    const gm = createGoldMice(scene, 'neighborhood', new Set());
    const ridge = GOLD_MICE.neighborhood.find((m) => m.id === 'gm-neigh-1');
    const farPos = { x: ridge.x + 5, z: ridge.z };
    expect(gm.checkFind(farPos, ridge.y)).toBeNull();
  });

  it('a ground-level mouse (y 0) is findable by an unperched cat (perchY 0)', () => {
    const gm = createGoldMice(scene, 'neighborhood', new Set());
    const ground = GOLD_MICE.neighborhood.find((m) => m.y === 0);
    const found = gm.checkFind({ x: ground.x, z: ground.z }, 0);
    expect(found?.id).toBe(ground.id);
  });

  it('remove despawns a mouse so it is no longer in list or findable', () => {
    const gm = createGoldMice(scene, 'park', new Set());
    const first = gm.list[0];
    gm.remove(first.id);
    expect(gm.list.find((m) => m.id === first.id)).toBeUndefined();
    expect(gm.checkFind({ x: first.x, z: first.z }, first.y)).toBeNull();
  });

  it('dispose clears the list', () => {
    const gm = createGoldMice(scene, 'seaside', new Set());
    gm.dispose();
    expect(gm.list).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// v18 Whisker Sense ('whisker-sense') — nearestUnfound. The ability's one
// hard rule is that a mouse the player has already found never pings, so both
// routes to "already found" are pinned: the spawn-time filter, and the live
// state.golden set handed in per query.
// ---------------------------------------------------------------------------
describe('createGoldMice.nearestUnfound (v18 Whisker Sense)', () => {
  it('returns the nearest mouse inside maxDist with its distance', () => {
    const gm = createGoldMice(scene, 'seaside', new Set());
    // gm-sea-3 sits ~40 units from the dune pair, so 3 units off it is
    // unambiguously nearest.
    const near = GOLD_MICE.seaside.find((m) => m.id === 'gm-sea-3');
    const hit = gm.nearestUnfound({ x: near.x + 3, z: near.z }, 12, new Set());
    expect(hit.mouse.id).toBe('gm-sea-3');
    expect(hit.dist).toBeCloseTo(3, 5);
  });

  it('returns null when nothing is inside maxDist', () => {
    const gm = createGoldMice(scene, 'park', new Set());
    expect(gm.nearestUnfound({ x: 500, z: 500 }, 12, new Set())).toBeNull();
  });

  it('picks the CLOSEST when two are in range, not the first in the list', () => {
    const gm = createGoldMice(scene, 'park', new Set());
    // The bench gm-park-1 (3, 26) and the oak top gm-park-2 (4.5, 27.3) sit
    // ~2 apart horizontally and both fall inside a 12m radius from either.
    // Standing on the oak top, the SECOND entry in the list must win.
    const oak = GOLD_MICE.park.find((m) => m.id === 'gm-park-2');
    const hit = gm.nearestUnfound({ x: oak.x, z: oak.z }, 12, new Set());
    expect(hit.mouse.id).toBe('gm-park-2');
    expect(gm.list[0].id).toBe('gm-park-1'); // i.e. not simply first-match
  });

  it('measures horizontally only, so a rooftop mouse pings from the pavement', () => {
    const gm = createGoldMice(scene, 'neighborhood', new Set());
    const ridge = GOLD_MICE.neighborhood.find((m) => m.id === 'gm-neigh-1'); // y 4.1
    const hit = gm.nearestUnfound({ x: ridge.x, z: ridge.z }, 12, new Set());
    expect(hit.mouse.id).toBe('gm-neigh-1');
    expect(hit.dist).toBeCloseTo(0, 5);
  });

  it('never pings a mouse listed in the live found set', () => {
    const gm = createGoldMice(scene, 'seaside', new Set());
    const target = GOLD_MICE.seaside[0];
    const at = { x: target.x, z: target.z };
    expect(gm.nearestUnfound(at, 3, new Set())?.mouse.id).toBe(target.id);
    // The same query, with that id now recorded as found, must not return it.
    const hit = gm.nearestUnfound(at, 3, new Set([target.id]));
    expect(hit === null || hit.mouse.id !== target.id).toBe(true);
  });

  it('never pings a mouse that was already found at spawn time', () => {
    const target = GOLD_MICE.seaside[0];
    const gm = createGoldMice(scene, 'seaside', new Set([target.id]));
    const hit = gm.nearestUnfound({ x: target.x, z: target.z }, 3, new Set());
    expect(hit === null || hit.mouse.id !== target.id).toBe(true);
  });

  it('stops pinging a mouse the moment it is caught and removed', () => {
    const gm = createGoldMice(scene, 'park', new Set());
    const first = gm.list[0];
    const at = { x: first.x, z: first.z };
    expect(gm.nearestUnfound(at, 1, new Set())).not.toBeNull();
    gm.remove(first.id);
    expect(gm.nearestUnfound(at, 1, new Set())).toBeNull();
  });

  it('tolerates a missing or non-Set foundIds rather than throwing', () => {
    const gm = createGoldMice(scene, 'park', new Set());
    const first = gm.list[0];
    const at = { x: first.x, z: first.z };
    expect(gm.nearestUnfound(at, 1).mouse.id).toBe(first.id);
    expect(gm.nearestUnfound(at, 1, null).mouse.id).toBe(first.id);
    expect(gm.nearestUnfound(at, 1, 'gm-park-1').mouse.id).toBe(first.id);
  });
});
