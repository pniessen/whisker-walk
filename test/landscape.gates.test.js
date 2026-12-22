// Landscape signposts (?landscape=1): every row of src/landscapegates.js is checked against the placement rules,
// and with the switch off the gateway table is exactly today's.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { canvasDocument } from './helpers/canvas.js';

vi.stubGlobal('document', canvasDocument());
const { GATEWAY_ENDS, gateTable, endsFor, endById, arrivalFor, loadLandscapeGates } = await import('../src/gateways.js');
const { LANDSCAPE_ROWS, sideToward } = await import('../src/landscapegates.js');
const { setLandscape } = await import('../src/landscapeflag.js');
const { loadWorld, breaks } = await import('./helpers/gaterules.js');
const { openFrom, TODAY_ONLY } = await import('../src/mapregions.js');

await loadLandscapeGates();
afterEach(() => setLandscape(null));

describe('landscape signposts, switch off', () => {
  it('is today\'s table itself', () => {
    setLandscape(false);
    expect(gateTable()).toBe(GATEWAY_ENDS);
  });
});

describe('landscape signposts, switch on', () => {
  it('lists pairs: two ends each, twins of one another, on the side where the neighbour lies', () => {
    expect(LANDSCAPE_ROWS.length % 2).toBe(0);
    for (let i = 0; i < LANDSCAPE_ROWS.length; i += 2) {
      const [a, b] = [LANDSCAPE_ROWS[i], LANDSCAPE_ROWS[i + 1]];
      expect([a[0], a[1]]).toEqual([b[1], b[0]]);
      for (const r of [a, b]) {
        expect(r[4], `${r[0]}->${r[1]}`).toBe(sideToward(r[0], r[1]));
        expect(openFrom(r[0], () => true), `${r[0]}->${r[1]} is a road`).toContain(r[1]);
        expect(TODAY_ONLY.includes(r[0]) || TODAY_ONLY.includes(r[1])).toBe(false);
      }
    }
  });

  it('every end is found by id, has its twin, and has an arrival spot', () => {
    setLandscape(true);
    const t = gateTable();
    for (const [from, to] of LANDSCAPE_ROWS) {
      const e = endById(`${from}-${to}`, t);
      expect(e?.areaId, `${from}-${to}`).toBe(from);
      expect(endById(e.end.twin, t)?.areaId).toBe(to);
      expect(arrivalFor(e.end.twin, t), `${from}-${to} arrival`).toBeTruthy();
      expect(endsFor(from, t).filter((x) => x.to === to)).toHaveLength(1);
    }
  });

  const worlds = [...new Set(LANDSCAPE_ROWS.map((r) => r[0]))];
  it.each(worlds)('%s: every signpost keeps the placement rules', async (id) => {
    const w = await loadWorld(id);
    const mine = LANDSCAPE_ROWS.filter((r) => r[0] === id).map(([, to, x, z, faces]) => ({ id: `${id}-${to}`, x, z, faces }));
    for (const row of mine) {
      expect(breaks(w, row, mine.filter((o) => o !== row)), row.id).toEqual([]);
    }
  }, 60000);
});
