// Where the deputy's quest puts things (src/rolequest/borderspots.js and anchors.js, section 5.4): in each of the five territories every border mark,
// patrol start and the stranger's standing place is on ground a cat can stand on and walk to, the marks are apart and well away from the den, and the
// leader (the mentor) sits on the camp's rock.
import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });
const A = await import('../src/rolequest/anchors.js');
A.setErrandSpots((await import('../src/errands/spots.js')).ERRAND_SPOTS);
const B = await import('../src/rolequest/borderspots.js');
const { flood } = await import('./helpers/errandflood.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { isWalkableAt } = await import('../src/player.js');
const { routePoint } = await import('../src/intruders.js');
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe('the deputy spots', () => {
  /** @type {Record<string, Promise<{ area: any, reaches: (x: number, z: number, r?: number) => boolean }>>} */ const made = {};
  const load = (/** @type {string} */ place) => (made[place] ??= (async () => {
    const pack = await AREA_LOADERS[place]();
    const area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    return { area, reaches: flood(area).reaches };
  })());
  it('every place: every spot is on dry ground and can be walked to', () => eachRow(A.CLAN_PLACES, String, async (place) => {
    const { area, reaches } = await load(place);
    const s = B.strangerOf(place);
    const spots = [
      ...B.borderMarks(place).map((p, i) => [`mark ${i}`, p]), ...A.patrolStarts(place).map((p, i) => [`warrior start ${i}`, p]),
      ['door', A.homeSpot(place)], ['stranger in', routePoint(s.route, 0)], ['stranger stands', routePoint(s.route, s.hold)],
    ];
    const bad = spots.filter(([, p]) => !p || !isWalkableAt(area, p.x, p.z) || !reaches(p.x, p.z, 0.75)).map(([n, p]) => `${n} ${p ? `(${p.x.toFixed(1)}, ${p.z.toFixed(1)})` : 'missing'}`);
    expect(bad).toEqual([]);
  }), 600_000);
  it('every place: the marks are three, apart, and a real walk from the den; the duty marks are two of them; the neighbour is a neighbour', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const door = A.homeSpot(place), marks = B.borderMarks(place);
    expect(marks.length).toBe(3);
    for (let i = 0; i < 3; i++) { expect(dist(marks[i], door)).toBeGreaterThan(8); for (let j = i + 1; j < 3; j++) expect(dist(marks[i], marks[j])).toBeGreaterThanOrEqual(12); }
    expect(B.dutyMarks(place)).toEqual(marks.slice(0, 2));
    const s = B.strangerOf(place);
    expect(s.clan).not.toBe(place);
    expect(['woods', 'river', 'moor', 'pines', 'gorge']).toContain(s.clan);
  }), 600_000);
  it('every place: the leader (slot 0) sits on the camp\'s rock, and the deputy of the cast is slot 9', () => eachRow(A.CLAN_PLACES, String, (place) => {
    const seat = A.leaderSeat(place);
    expect(seat.y).toBeGreaterThan(0);
    expect(A.castMember(place, 0)?.rank).toBe('leader');
    expect(A.castMember(place, 4)?.rank).toBe('warrior');
    expect(A.castMember(place, 9)?.rank).toBe('deputy');
  }), 600_000);
});
