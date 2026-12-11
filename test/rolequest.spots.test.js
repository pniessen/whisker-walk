// Where the medicine cat's quest puts things (src/rolequest/anchors.js): in each of the five territories, every spot is on ground she
// can stand on and can walk to from where she arrives, and three plants lie 6 m apart for every rotation of the duty.
import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });
const A = await import('../src/rolequest/anchors.js');
A.setErrandSpots((await import('../src/errands/spots.js')).ERRAND_SPOTS);
const { flood } = await import('./helpers/errandflood.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { isWalkableAt } = await import('../src/player.js');

describe('the medicine cat spots', () => {
  /** @type {Record<string, Promise<{ area: any, reaches: (x: number, z: number, r?: number) => boolean }>>} */ const made = {};
  const load = (/** @type {string} */ place) => (made[place] ??= (async () => {
    const pack = await AREA_LOADERS[place]();
    const area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    return { area, reaches: flood(area).reaches };
  })());
  const spots = (place) => [
    ['mentor', A.mentorSpot(place)], ['door', A.campSpots(place)?.door],
    ...A.storeSpots(place).map((p, i) => [`pile ${i}`, p]), ['hurt', A.hurtSpot(place)],
    ...[0, 1, 2, 3, 4, 5, 6].flatMap((s) => A.herbSpots(place, s).map((p, i) => [`plant ${s}.${i}`, p])),
  ];
  it('every place: has a camp and three plants, 6 m apart, for every rotation', () => eachRow(A.CLAN_PLACES, String, (place) => {
    expect(A.campSpots(place)).toBeTruthy();
    for (let s = 0; s < 8; s++) {
      const h = A.herbSpots(place, s);
      expect(h.length, `seed ${s}`).toBe(3);
      for (const p of h) for (const q of h) if (p !== q) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThanOrEqual(6);
    }
  }), 600_000);
  it('every place: every spot is on dry ground and can be walked to', () => eachRow(A.CLAN_PLACES, String, async (place) => {
    const { area, reaches } = await load(place);
    const bad = spots(place).filter(([, p]) => !p || !isWalkableAt(area, p.x, p.z) || !reaches(p.x, p.z, 0.75)).map(([n, p]) => `${n} ${p ? `(${p.x.toFixed(1)}, ${p.z.toFixed(1)})` : 'missing'}`);
    expect(bad).toEqual([]);
  }), 600_000);
  it('every place: the mentor, the hurt warrior and the piles are told apart', () => eachRow(A.CLAN_PLACES, String, (place) => {
    expect(A.mentorLook(place)?.name).toBeTruthy();
    expect(A.hurtCat(place)?.name).toBeTruthy();
    expect([...A.pileOrder(place)].sort()).toEqual([0, 1, 2]);
    const m = A.mentorSpot(place);
    for (const p of A.storeSpots(place)) expect(Math.hypot(p.x - m.x, p.z - m.z)).toBeGreaterThan(0.9);
  }), 600_000);
});
