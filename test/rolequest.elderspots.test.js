// Where the elder's quest puts things (src/rolequest/anchors.js, section 5.2): in each of the five territories every spot is on ground a cat can
// stand on and walk to from where she arrives, the elder sits where the camp seats her, and the mouse has room to bolt.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });
const A = await import('../src/rolequest/anchors.js');
A.setErrandSpots((await import('../src/errands/spots.js')).ERRAND_SPOTS);
const { flood } = await import('./helpers/errandflood.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { isWalkableAt } = await import('../src/player.js');

describe.each(A.CLAN_PLACES)('the elder spots of %s', (place) => {
  /** @type {any} */ let area;
  /** @type {(x: number, z: number, r?: number) => boolean} */ let reaches;
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    ({ reaches } = flood(area));
  }, 120_000);
  it('every spot is on dry ground and can be walked to', () => {
    const spots = [['elder seat', A.elderSeat(place)], ['sit', A.sitSpot(place)], ...A.kitSpots(place).map((p, i) => [`kit ${i}`, p]), ['apprentice', A.apprenticeStart(place)], ['path end', A.pathEnd(place)], ['prey', A.preySpot(place)?.at]];
    const bad = spots.filter(([, p]) => !p || !isWalkableAt(area, p.x, p.z) || !reaches(p.x, p.z, 0.75)).map(([n, p]) => `${n} ${p ? `(${p.x.toFixed(1)}, ${p.z.toFixed(1)})` : 'missing'}`);
    expect(bad).toEqual([]);
  });
  it('the cast has the elder, two kits and the apprentice the deeds need, and the path is a real walk', () => {
    expect(A.castMember(place, 1)?.rank).toBe('elder');
    expect([2, 3].map((s) => A.castMember(place, s)?.rank)).toEqual(['kit', 'kit']);
    expect(A.castMember(place, 7)?.rank).toBe('apprentice');
    const a = A.apprenticeStart(place), e = A.pathEnd(place);
    expect(Math.hypot(a.x - e.x, a.z - e.z)).toBeGreaterThan(8);
  });
});
