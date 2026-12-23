// The five batch map steps, the second batch (Himalayan Trail, Scottish Highlands, The Steppe, Tumbleford) and Stillwater Garden (Temple Garden) all on at once: no two places closer than 168 (a label needs the room), each island above the sea and inside the pan outline,
// every road over land and inside the outline too.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { alone } from './helpers/alone.js';

vi.stubGlobal('document', {
  createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ w, /** @type {number} */ h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }),
});
afterEach(() => { vi.unstubAllGlobals(); });

const NEW = ['tidepoolcove', 'mangroveboardwalk', 'starobservatory', 'redwoodfog', 'redrockdesert', 'himalayantrail', 'scottishhighlands', 'steppe', 'scentmeadow', 'tumbleford'];
const HOSTS = { tidepoolcove: 'chimneyvale', mangroveboardwalk: 'kettlequay', starobservatory: 'bamboo', redwoodfog: 'hollow', redrockdesert: 'cenote', himalayantrail: 'aurora', scottishhighlands: 'sunreed', steppe: 'sunreed', scentmeadow: 'sunreed', tumbleford: 'cenote' };
const along = (/** @type {number[][]} */ road) => Array.from({ length: 37 }, (_v, k) => {
  const t = (k + 4) / 40, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [w.reduce((a, wk, q) => a + wk * road[q][0], 0) / 10, w.reduce((a, wk, q) => a + wk * road[q][1], 0) / 10];
});

/** @param {string} search */
async function load(search) {
  vi.resetModules();
  vi.stubGlobal('location', { search });
  const wm = await import('../src/worldmap.js');
  const terrain = await import('../src/worldwalk/terrain.js');
  const { inside } = await import('../src/worldwalk/camera.js');
  const lands = await import('../src/maplands.js');
  return { wm, terrain, inside, lands };
}
const ALL = `?${NEW.map((i) => `${i}=1`).join('&')}&chimneyvale=1&kettlequay=1&bamboo=1&cenote=1&hillpath=1&templegarden=1&hollow=1&aurora=1&sunreed=1`;

describe('the nine batch map steps together', () => {
  it('every place is 168 or more from every other (no label overlaps), and from every slot of every land', async () => {
    const { wm, lands } = await load(alone(ALL));
    const entries = Object.entries(wm.LAYOUT).filter(([id]) => id !== 'moon');
    for (const id of NEW) expect(wm.LAYOUT[id], id).toBeTruthy();
    for (const a of NEW) for (const [id, [px, py]] of entries) if (id !== a) expect(Math.hypot(wm.LAYOUT[a][0] - px, wm.LAYOUT[a][1] - py), `${a} to ${id}`).toBeGreaterThanOrEqual(168);
    for (const a of NEW) {
      const [x, y] = wm.LAYOUT[a];
      for (const land of Object.values(lands.MAPLANDS)) for (const [sx, sy] of land.slots) if (sx !== x || sy !== y) expect(Math.hypot(x - sx, y - sy), `${a} to slot ${sx},${sy}`).toBeGreaterThanOrEqual(168);
    }
  });

  it('every island is above the sea and inside the pan outline, and so is every road to it', async () => {
    const { wm, terrain, inside } = await load(alone(ALL));
    for (const id of NEW) {
      const [x, z] = [wm.LAYOUT[id][0] / 10, wm.LAYOUT[id][1] / 10];
      expect(inside(terrain.PAN_LAND, x, z), id).toBe(true);
      expect(terrain.groundH(x, z), id).toBeGreaterThan(terrain.SEA_Y + 0.5);
      const road = wm.GATEWAYS.find((g) => g.id === `${HOSTS[/** @type {'tidepoolcove'} */ (id)]}-${id}`);
      if (!road) throw new Error(`no road to ${id}`);
      for (const [px, pz] of along(road.road)) {
        expect(terrain.groundH(px, pz), `${id} ${px},${pz}`).toBeGreaterThan(terrain.SEA_Y);
        expect(inside(terrain.PAN_LAND, px, pz), `${id} ${px},${pz} in the pan outline`).toBe(true);
      }
    }
  });
});
