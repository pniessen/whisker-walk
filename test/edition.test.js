import { test, expect } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { CLAN_SUFFIX, PLACE_WORDS } from '../src/clanwords.js';
import { rivalFor } from '../src/rivalclans.js';
import { TRUCE_AREAS } from '../src/clanhomes.js';
import { ISLAND_LAND, BRIDGE_DECK } from '../src/world/island.js';
import { DEFAULT_EDITION, sanitizeEdition, legacyCarry, editionTitle, gameTitle, areaShown, placeName, effectiveArea } from '../src/edition.js';

// Legacy Edition is retired (2026-11-28): one edition, so no per-edition rows here. The old Legacy-only cases
// (areaInEdition, roomAreaMove, rivalForWalk, accessoryName, isClanEdition) went with the functions.
const CAT = { areas: { neighborhood: {}, park: {}, woods: { edition: 'canon' } } };

test('the default edition', () => {
  expect(DEFAULT_EDITION).toBe('canon');
});
test('sanitizeEdition turns every input, the retired legacy too, into canon', () => {
  for (const v of ['legacy', 'canon', undefined, null, 'Legacy', 'clan', 42, {}]) expect(sanitizeEdition(v)).toBe('canon');
});
test('legacyCarry is true only for a stored legacy or a state carrying it', () => {
  expect(legacyCarry({ edition: 'legacy' })).toBe(true);
  expect(legacyCarry({ edition: 'canon', editionStored: 'legacy' })).toBe(true);
  for (const v of [null, undefined, {}, { edition: 'canon' }, { edition: 'Legacy' }]) expect(legacyCarry(v)).toBe(false);
});
test('editionTitle and gameTitle name the one edition', () => {
  expect(editionTitle()).toBe(`${CLAN_SUFFIX} Edition`);
  expect(gameTitle()).toBe(`Whisker Walk 2: ${CLAN_SUFFIX} Edition`);
});
test('areaShown: every place is shown (the switches for gates, the Treehouse and the Jungle are tested where they live)', () => {
  expect(areaShown({ edition: 'canon' })).toBe(true);
  expect(areaShown({})).toBe(true);
});
test('placeName calls the Neighborhood Twolegplace', () => {
  expect(placeName('neighborhood', 'canon', CATALOG)).toBe(PLACE_WORDS.town);
  expect(placeName('park', 'canon', CATALOG)).toBe('City Park');
  expect(placeName('__proto__', 'canon', CATALOG)).toBe('');
});
test('effectiveArea keeps a Clan-only place now that every place is real', () => {
  const s = { area: 'woods' };
  expect(effectiveArea(s, CAT)).toBe('woods');
  expect(s).toEqual({ area: 'woods' });
  for (const id of ['moor', 'pines', 'gorge', 'river']) expect(effectiveArea({ area: id }, CATALOG)).toBe(id);
});
test('the rivals: the usual one follows the picks, and CliffClan patrols its camp', () => {
  expect(rivalFor('park')).toEqual(rivalFor('park'));
  expect(rivalFor('woods', []).clan).toBe('woods');
  expect(rivalFor('woods', ['woods']).clan).not.toBe('woods');
  expect(rivalFor('moor', []).clan).toBe('moor');
  expect(rivalFor('moor', ['moor']).clan).not.toBe('moor');
  expect(rivalFor('pines', []).clan).toBe('pines');
  expect(rivalFor('pines', ['pines']).clan).not.toBe('pines');
  expect(rivalFor('river', []).clan).toBe('river');
  const cliff = { name: 'CliffClan', clan: 'gorge', cx: 12, cz: 41.5, r: 5.2 };
  expect(rivalFor('gorge')).toEqual(cliff);
  expect(rivalFor('gorge', ['moor'])).toEqual(cliff);
  expect(rivalFor('island', [])).toBeNull();
});

test('the island is inside the Pines, so no patrol is there', () => {
  expect(Object.hasOwn(CATALOG.areas, 'island')).toBe(false);
  expect(TRUCE_AREAS).toContain('island');
  // The island is walked as part of the Pines, so "no patrol there" is
  // geometry: the Pines' camp, whoever patrols it, stays well off the island
  // and the bridge (test/rivalworld.test.js checks the truce path too).
  expect(rivalFor('pines', [])).not.toBeNull();
  for (const picks of [[], ['pines'], ['pines', 'river']]) {
    const camp = rivalFor('pines', picks);
    // Every pick set has a camp in the Pines: a missing one fails here rather
    // than skipping the distance checks below.
    expect(camp, `picks ${JSON.stringify(picks)}`).toBeTruthy();
    expect(Number.isFinite(camp.cx) && Number.isFinite(camp.cz) && Number.isFinite(camp.r), `picks ${JSON.stringify(picks)}`).toBe(true);
    expect(Math.hypot(camp.cx - ISLAND_LAND.x, camp.cz - ISLAND_LAND.z) - ISLAND_LAND.r - camp.r).toBeGreaterThanOrEqual(3);
    for (const [x, z] of [[BRIDGE_DECK.x1, BRIDGE_DECK.z1], [BRIDGE_DECK.x2, BRIDGE_DECK.z2]]) {
      expect(Math.hypot(camp.cx - x, camp.cz - z) - camp.r).toBeGreaterThanOrEqual(3);
    }
  }
});
