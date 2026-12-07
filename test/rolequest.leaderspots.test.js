// Where the leader's quest puts things (anchors.js rockFoot/oldLeaderSeat, borderspots.js peaceOf, leaderdeeds.js gatherStarts, section 5.5): every spot in
// the five territories is on ground a cat can stand on and walk to, and the island's ring plans on the built Pines.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });
const A = await import('../src/rolequest/anchors.js');
A.setErrandSpots((await import('../src/errands/spots.js')).ERRAND_SPOTS);
const B = await import('../src/rolequest/borderspots.js');
const { gatherStarts } = await import('../src/rolequest/leaderdeeds.js');
const { WAY } = await import('../src/placestory/longdry/gathering.js');
const { flood } = await import('./helpers/errandflood.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { isWalkableAt } = await import('../src/player.js');
const { planGathering } = await import('../src/world/birthdaygathering.js');

describe.each(A.CLAN_PLACES)('the leader spots of %s', (place) => {
  /** @type {any} */ let area;
  /** @type {(x: number, z: number, r?: number) => boolean} */ let reaches;
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    ({ reaches } = flood(area));
  }, 120_000);
  it('the rock\'s foot, the neighbour\'s meeting spots and the old leader\'s seat can be stood on and walked to', () => {
    const p = B.peaceOf(place);
    const spots = [['rock foot', A.rockFoot(place)], ['old leader seat', A.oldLeaderSeat(place)], ['mark', p.mark], ['meet', p.meet], ['neighbour in', p.from]];
    const bad = spots.filter(([, q]) => !q || !isWalkableAt(area, q.x, q.z) || !reaches(q.x, q.z, 0.75)).map(([n, q]) => `${n} ${q ? `(${q.x.toFixed(1)}, ${q.z.toFixed(1)})` : 'missing'}`);
    expect(bad).toEqual([]);
  });
});

describe('the island deed on the Pines', () => {
  /** @type {any} */ let area;
  /** @type {(x: number, z: number, r?: number) => boolean} */ let reaches;
  beforeAll(async () => {
    const pack = await AREA_LOADERS.pines();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    ({ reaches } = flood(area));
  }, 120_000);
  it('the three wait on dry ground before the bridge, apart from the way\'s points, and the way\'s end is reachable', () => {
    const bad = gatherStarts().filter((q) => !isWalkableAt(area, q.x, q.z) || !reaches(q.x, q.z, 0.75));
    expect(bad).toEqual([]);
    const end = WAY[WAY.length - 1];
    expect(isWalkableAt(area, end.x, end.z)).toBe(true);
  });
  it('the ring plans, with seats for the cats of the other clans', () => {
    const plan = planGathering(area, { speaker: null, perClan: 2 });
    expect(plan).toBeTruthy();
    expect(plan.seats.length).toBeGreaterThan(3);
  });
});
