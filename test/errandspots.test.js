// The shared errands test (job sets B3.0, the completeness gate B4 checks): every place has its errands as the spec's table says (section 3.1),
// and every start spot is on ground a cat can stand on and walk to from where she arrives, in the world as built.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });

const { ERRAND_SPOTS, errandsFor } = await import('../src/errands/spots.js');
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
await import('./helpers/jobtools.js');
const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
const { NOTICE_R, troubleAnchor } = await import('../src/jobs/notice.js');
const { PERSON_R, TOUCH_R } = await import('../src/errands/lendpaw.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { isWadeableAt, isWalkableAt } = await import('../src/player.js');
const { groundOf } = await import('../src/ground.js').then(async (g) => ('groundOf' in g ? g : import('../src/world/builder.js')));

// the spec's table, section 3.1: R race, H hop, S stalk, N sniff out, B brave it, L lend a paw
const TABLE = {
  neighborhood: 'RHSBL', park: 'RHSNL', seaside: 'RHSNBL', docks: 'RHSNBL', woods: 'RHSNBL', river: 'RHSNBL', moor: 'RHSNL', pines: 'RHSNBL', gorge: 'RHSNBL',
  farm: 'RHSNBL', fair: 'RHSNBL', roofs: 'RHSNL', market: 'RHSNL', house: 'RHSNBL', lighthouse: 'RHNB', greenhouse: 'RHN', moon: 'RHNBL', reef: 'RHNBL',
  crystal: 'RHNBL', treehouse: 'RHNL', jungle: 'RHNBL', snowville: 'RHNBL',
};
const LETTER = { race: 'R', hop: 'H', stalk: 'S', sniff: 'N', brave: 'B', lend: 'L' };
const STEP = 0.5;

/** Every grid cell she can walk to from the spawn (no hops, no swimming). */
function flood(area) {
  const { minX, maxX, minZ, maxZ } = area.bounds;
  const nx = Math.round((maxX - minX) / STEP) + 1, nz = Math.round((maxZ - minZ) / STEP) + 1;
  const ground = groundOf(area);
  const cx = (i) => minX + i * STEP, cz = (j) => minZ + j * STEP;
  const seen = new Uint8Array(nx * nz);
  const si = Math.round((area.spawn.x - minX) / STEP), sj = Math.round((area.spawn.z - minZ) / STEP);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = stack.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      if (!isWadeableAt(area, cx(p), cz(q)) || !ground.canStep(cx(i), cz(j), cx(p), cz(q))) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  return (x, z, r = 0.75) => {
    for (let i = Math.floor((x - r - minX) / STEP); i <= Math.ceil((x + r - minX) / STEP); i++) {
      for (let j = Math.floor((z - r - minZ) / STEP); j <= Math.ceil((z + r - minZ) / STEP); j++) {
        if (i >= 0 && j >= 0 && i < nx && j < nz && seen[i * nz + j] && Math.hypot(cx(i) - x, cz(j) - z) <= r) return true;
      }
    }
    return false;
  };
}

describe('the errands that fit each place', () => {
  it('there is a row for each of the 22 places and no other', () => {
    expect(Object.keys(ERRAND_SPOTS).sort()).toEqual([...JOB_PLACES].sort());
  });
  it('matches the spec table, with at least 3 in every place', () => {
    for (const place of JOB_PLACES) {
      expect(errandsFor(place).map((k) => LETTER[k]).sort().join(''), place).toBe([...TABLE[place]].sort().join(''));
      expect(errandsFor(place).length, place).toBeGreaterThanOrEqual(3);
    }
  });
  it('Greenhouse is exactly race, hop and sniff out; no stalk or brave it where the spec says', () => {
    expect(errandsFor('greenhouse')).toEqual(['race', 'hop', 'sniff']);
    for (const p of ['moon', 'reef', 'crystal', 'jungle', 'snowville', 'lighthouse', 'greenhouse', 'treehouse']) expect(errandsFor(p), p).not.toContain('stalk');
    for (const p of ['park', 'moor', 'roofs', 'market', 'greenhouse', 'treehouse']) expect(errandsFor(p), p).not.toContain('brave');
    for (const p of ['lighthouse', 'greenhouse']) expect(errandsFor(p), p).not.toContain('lend');
  });
  it('the places with no strays only ever deliver', () => {
    for (const p of ['reef', 'treehouse', 'jungle', 'crystal']) expect(ERRAND_SPOTS[p].lend.deeds, p).toEqual(['deliver']);
  });
  it('nowhere unknown has errands', () => { expect(errandsFor('den')).toEqual([]); expect(errandsFor('toString')).toEqual([]); });
});

describe.each(JOB_PLACES)('the spots of %s', (place) => {
  /** @type {any} */ let area;
  /** @type {(x: number, z: number, r?: number) => boolean} */ let reaches;
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    reaches = flood(area);
  }, 120_000);

  const points = () => Object.entries(ERRAND_SPOTS[place]).flatMap(([kind, spot]) => [
    [kind, spot],
    ...(spot.to ? [[`${kind} (the other end)`, spot.to]] : []),
    ...(spot.course ?? []).map((c, i) => [`${kind} ring ${i + 1}`, c]),
  ]);

  it('each is on dry ground inside the bounds', () => {
    const bad = points().filter(([name, p]) => !(name.endsWith('(the other end)') && ERRAND_SPOTS[place].lend.who !== 'neighbor')
      && !isWalkableAt(area, p.x, p.z)).map(([name, p]) => `${name} (${p.x}, ${p.z})`);
    expect(bad).toEqual([]);
  });
  it('each can be walked to from where she arrives (a person: to within a paw of them)', () => {
    const bad = points().filter(([name, p]) => !reaches(p.x, p.z, name.endsWith('(the other end)') ? 2 : 0.75)).map(([name, p]) => `${name} (${p.x}, ${p.z})`);
    expect(bad).toEqual([]);
  });
  it('no errand starts under her feet on arrival, and no two starts crowd each other', () => {
    const starts = Object.entries(ERRAND_SPOTS[place]);
    for (const [kind, p] of starts) expect(Math.hypot(p.x - area.spawn.x, p.z - area.spawn.z), `${kind} is at the spawn`).toBeGreaterThan(3.5);
    for (const [a, p] of starts) for (const [b, q] of starts) if (a < b) expect(Math.hypot(p.x - q.x, p.z - q.z), `${a} and ${b}`).toBeGreaterThan(2.5);
  });
  it('walking up to a built errand never walks into a job\'s trouble first', async () => {
    await loadPlace(place);
    const anchors = (RECIPES_BY_PLACE[place] ?? []).map(troubleAnchor).filter(Boolean);
    expect(anchors.length).toBeGreaterThan(0);
    const { race, lend } = ERRAND_SPOTS[place];
    const starts = [['race', race, TOUCH_R]];
    if (lend) starts.push(['lend', lend, lend.deeds.includes('greet') ? PERSON_R : TOUCH_R]);
    if (lend?.deeds.includes('fetch')) starts.push(['lend (the one who lost something)', lend.to, PERSON_R]);
    const bad = starts.flatMap(([name, p, reach]) => anchors.filter((a) => Math.hypot(a.x - p.x, a.z - p.z) < NOTICE_R + reach).map((a) => `${name} (${p.x}, ${p.z}) by (${a.x}, ${a.z})`));
    expect(bad).toEqual([]);
  });
  it('a delivery is a walk: its two ends are well apart', () => {
    const l = ERRAND_SPOTS[place].lend;
    if (l?.to) expect(Math.hypot(l.x - l.to.x, l.z - l.to.z)).toBeGreaterThan(12);
  });
  it('a race has a course of five: the place\'s points of interest, its own climb, or a listed one', () => {
    const course = ERRAND_SPOTS[place].race.course ?? area.raceCourse ?? area.pois;
    expect(course.length).toBeGreaterThanOrEqual(5);
  });
  it('the neighbour is where the spot says, in a place that has people', () => {
    const l = ERRAND_SPOTS[place].lend;
    if (l?.who !== 'neighbor') return;
    const people = area.critterSpawns.filter((c) => c.type === 'villager');
    expect(people.length).toBeGreaterThanOrEqual(2);
    expect(Math.hypot(people[1].x - l.to.x, people[1].z - l.to.z)).toBeLessThan(1);
  });
});
