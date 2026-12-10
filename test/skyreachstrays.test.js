// Skyreach has no ordinary strays (docs/reviews/2026-12-10-skyreach.md, finding 2): two small islands in open air, where roaming cats walked on the cloud sea and their
// greet outranked the pad's Glide. Whole headless walks (test/helpers/walkharness.js). Its own file: the harness fails any test whose walk noted a job error.
import { describe, it, expect, beforeAll, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { createStrayCats } from '../src/straycats.js';
import { mulberry32 } from '../src/rng.js';

beforeAll(() => areas.ensureAll(['skyreach', 'park']));
afterEach(() => { vi.restoreAllMocks(); delete (/** @type {any} */ (globalThis)).document; });

/** the loose cats of one headless walk in an area */
function straysOnAWalk(/** @type {string} */ areaOverride) {
  /** @type {any} */ (globalThis).document = fakeDocument();
  const stream = mulberry32(20261210);
  vi.spyOn(Math, 'random').mockImplementation(() => stream());
  const h = walkHarness();
  h.w.startWalk({ areaOverride });
  const session = /** @type {any} */ (h.getSession());
  expect(session.areaId).toBe(areaOverride);
  const n = session.strayCats.strays.length;
  h.w.endWalk();
  return n;
}

describe('Skyreach spawns no ordinary strays', () => {
  it('a Skyreach walk has none, while a walk in the Park keeps its 22', () => {
    expect(straysOnAWalk('skyreach')).toBe(0);
    expect(straysOnAWalk('park')).toBe(22);
  });

  it('nor a fed colony cat or a visitor, whatever the walk asks for', async () => {
    const { build } = await import('../src/world/skyreach.js');
    const area = build(new THREE.Scene());
    expect(area.strays).toBe(false);
    const cats = createStrayCats(new THREE.Scene(), area, 22, mulberry32(7), { colonyCats: [{ name: 'Biscuit' }], extras: [{ name: 'Visitor', rng: mulberry32(8) }] });
    expect(cats.strays).toHaveLength(0);
  });
});
