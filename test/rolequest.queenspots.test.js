// Where the queen's quest puts things (src/rolequest/anchors.js, section 5.3): in each of the five territories every spot is on ground a cat can
// stand on and walk to, the wanderer's far path and the moss patch are real walks from the den, and the two hiding places are apart.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });
const A = await import('../src/rolequest/anchors.js');
A.setErrandSpots((await import('../src/errands/spots.js')).ERRAND_SPOTS);
const { flood } = await import('./helpers/errandflood.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { isWalkableAt } = await import('../src/player.js');
const { campLayout } = await import('../src/world/camplayout.js');
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe.each(A.CLAN_PLACES)('the queen spots of %s', (place) => {
  /** @type {any} */ let area;
  /** @type {(x: number, z: number, r?: number) => boolean} */ let reaches;
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    ({ reaches } = flood(area));
  }, 120_000);
  it('every spot is on dry ground and can be walked to', () => {
    const L = campLayout(place);
    const spots = [['door', A.homeSpot(place)], ['far path', A.pathEnd(place)], ['moss', A.mossSpot(place)], ...A.hideSpots(place).map((p, i) => [`hide ${i}`, p]), ...A.storeSpots(place).map((p, i) => [`nest ${i}`, p]), ...L.seats.kits.slice(0, 2).map((p, i) => [`kit seat ${i}`, p])];
    const bad = spots.filter(([, p]) => !p || !isWalkableAt(area, p.x, p.z) || !reaches(p.x, p.z, 0.75)).map(([n, p]) => `${n} ${p ? `(${p.x.toFixed(1)}, ${p.z.toFixed(1)})` : 'missing'}`);
    expect(bad).toEqual([]);
  });
  it('the walks are real: the wanderer, the moss and both hiders are well away from the den; the cast has the elder and two kits', () => {
    const door = A.homeSpot(place), hides = A.hideSpots(place);
    expect(dist(A.pathEnd(place), door)).toBeGreaterThan(8);
    expect(dist(A.mossSpot(place), door)).toBeGreaterThan(8);
    expect(hides.length).toBe(2);
    expect(dist(hides[0], hides[1])).toBeGreaterThanOrEqual(6);
    for (const h of hides) expect(dist(h, door)).toBeGreaterThan(9);
    expect(A.castMember(place, 1)?.rank).toBe('elder');
    expect([2, 3].map((s) => A.castMember(place, s)?.rank)).toEqual(['kit', 'kit']);
  });
});
