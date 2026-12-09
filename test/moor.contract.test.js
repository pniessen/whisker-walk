// The Moor: the one contract for its beauty passes (the test diet, docs/test-diet.md).
// A new pass adds rows to the tables here, not a new test file. Counts are CEILINGS/exact pins of the
// seeded scatter: change them only with the reason in the commit.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const m_dress = await import('../src/world/moordress.js');
const m_moor = await import('../src/world/moor.js');
const { waterGap } = await import('../src/world/builder.js');

const { SPAWN, MOOR_WATERS, MOOR_PATHS, MOOR_KEEP_CLEAR, MOOR_DECKS, TORS, HIGH_TOR } = m_moor;
const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

// ---------- MOR-3: waymark cairns and a ring of low standing stones (2026-12-09) ----------
// [what, count, min distance from the paths/trails/water, max height m]
const ROWS = [
  ['cairns', 3, 2.2],
  ['ring', 1, 3.5],
];

describe('Moor beauty: MOR-3 cairns and stone ring', () => {
  let a, b;
  beforeAll(() => {
    a = m_dress.addMoorDressing(new THREE.Scene());
    b = m_dress.addMoorDressing(new THREE.Scene());
  }, 120_000);

  it.each(ROWS)('%s: the count, and clear of paths, trails, water, decks, the spawn and the tors', (name, count, gap) => {
    expect(a[name]).toHaveLength(count);
    for (const p of a[name]) {
      for (const s of MOOR_PATHS) {
        const [x1, z1, x2, z2] = s;
        const t = Math.max(0, Math.min(1, ((p.x - x1) * (x2 - x1) + (p.z - z1) * (z2 - z1)) / ((x2 - x1) ** 2 + (z2 - z1) ** 2)));
        expect(Math.hypot(p.x - x1 - t * (x2 - x1), p.z - z1 - t * (z2 - z1)), name).toBeGreaterThan(gap);
      }
      expect(m_dress.fitsMoor(p.x, p.z, { water: 1, deck: 2, path: 1.9, trail: 1.4, clear: 1.5, spawn: 5, tor: 0.3, trunk: 0.6, camp: 0 }), `${name} ${p.x},${p.z}`).toBe(true);
      for (const [px, pz] of MOOR_KEEP_CLEAR) expect(Math.hypot(p.x - px, p.z - pz)).toBeGreaterThan(1.5);
      expect(MOOR_WATERS.every((w) => waterGap({ ...w, decks: [] }, p.x, p.z) > 1)).toBe(true);
      expect(MOOR_DECKS.length).toBeGreaterThan(0);
      expect(Math.hypot(p.x - SPAWN.x, p.z - SPAWN.z)).toBeGreaterThan(5);
      for (const t of [...TORS, HIGH_TOR]) expect(Math.hypot(p.x - t.x, p.z - t.z)).toBeGreaterThan(t.r);
    }
  });

  it('the same seed gives the same cairns, ring and meshes', () => {
    expect(b.cairns).toEqual(a.cairns);
    expect(b.ring).toEqual(a.ring);
    expect(Array.from(b.dressing.geometry.attributes.position.array)).toEqual(Array.from(a.dressing.geometry.attributes.position.array));
  });

  it('adds no mesh: still the two noCast meshes, under the triangle ceiling', () => {
    expect(a.dressing.userData.noCast).toBe(true);
    expect(a.paint.userData.noCast).toBe(true);
    expect(triCount(a.dressing.geometry) + triCount(a.paint.geometry)).toBeLessThanOrEqual(6250);
  });
});
