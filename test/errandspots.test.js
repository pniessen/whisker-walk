// The shared errands test (job sets B3.0, the completeness gate B4 checks): every place has its errands as the spec's table says (section 3.1),
// and every start spot is on ground a cat can stand on and walk to from where she arrives, in the world as built.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { describeRows } from './helpers/table.js';

stubCanvasDocument({ measureText: 10 });

const { ERRAND_SPOTS, errandsFor } = await import('../src/errands/spots.js');
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
await import('./helpers/jobtools.js');
const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
const { NOTICE_R, troubleAnchor } = await import('../src/jobs/notice.js');
const { PERSON_R, TOUCH_R } = await import('../src/errands/lendpaw.js');
const { createErrand } = await import('../src/errands/index.js');
const { flood } = await import('./helpers/errandflood.js');
const { jobPoints } = await import('./helpers/errandjobspots.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { isWalkableAt } = await import('../src/player.js');
const { groundOf } = await import('../src/ground.js');

// the spec's table, section 3.1: R race, H hop, S stalk, N sniff out, B brave it, L lend a paw
const TABLE = {
  neighborhood: 'RHSBL', park: 'RHSNL', seaside: 'RHSNBL', docks: 'RHSNBL', woods: 'RHSNBL', river: 'RHSNBL', moor: 'RHSNL', pines: 'RHSNBL', gorge: 'RHSNBL',
  farm: 'RHSNBL', fair: 'RHSNBL', roofs: 'RHSNL', market: 'RHSNL', house: 'RHSNBL', lighthouse: 'RHNB', greenhouse: 'RHN', moon: 'RHNBL', reef: 'RHNBL',
  crystal: 'RHNBL', treehouse: 'RHNL', jungle: 'RHNBL', snowville: 'RHNBL', venice: 'RHNL', savanna: 'RHS', granite: 'RHS', terraces: 'RHS',
};
const LETTER = { race: 'R', hop: 'H', stalk: 'S', sniff: 'N', brave: 'B', lend: 'L' };
describe('the errands that fit each place', () => {
  it('there is a row for each of the 26 places and no other', () => {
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

describeRows('the spots of every place', JOB_PLACES, ({ it, beforeAll }, place) => {
  /** @type {any} */ let area;
  /** @type {(x: number, z: number, r?: number) => boolean} */ let reaches;
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    ({ reaches } = flood(area));
  }, 120_000);

  const points = () => Object.entries(ERRAND_SPOTS[place]).flatMap(([kind, spot]) => [
    [kind, spot],
    ...(kind === 'lend' && spot.to ? [[`${kind} (the other end)`, spot.to]] : []),
    ...(kind === 'race' ? (spot.course ?? []).map((c, i) => [`${kind} ring ${i + 1}`, c]) : []), // (hop, stalk and brave check their own: some are up high or in water)
  ]);

  it('each is on dry ground inside the bounds', () => {
    const bad = points().filter(([name, p]) => !(name.endsWith('(the other end)') && !(name.startsWith('lend') && ERRAND_SPOTS[place].lend.who === 'neighbor'))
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
  // every errand's start, and how near she must be to start it
  const starts = () => {
    const out = Object.entries(ERRAND_SPOTS[place]).map(([kind, p]) => [kind, p, kind === 'lend' && p.deeds.includes('greet') ? PERSON_R : TOUCH_R]);
    const { lend } = ERRAND_SPOTS[place];
    if (lend?.deeds.includes('fetch')) out.push(['lend (the one who lost something)', lend.to, PERSON_R]);
    return out;
  };
  it('walking up to an errand never walks into a Big Job\'s trouble first', async () => {
    await loadPlace(place);
    const anchors = (RECIPES_BY_PLACE[place] ?? []).map(troubleAnchor).filter(Boolean);
    expect(anchors.length).toBeGreaterThan(0);
    const bad = starts().flatMap(([name, p, reach]) => anchors.filter((a) => Math.hypot(a.x - p.x, a.z - p.z) < NOTICE_R + reach).map((a) => `${name} (${p.x}, ${p.z}) by (${a.x}, ${a.z})`));
    expect(bad).toEqual([]);
  });
  it('nor on a hand-built job or an errand of the day', async () => {
    const ground = groundOf(area);
    const jobs = await jobPoints(place, area);
    const bad = starts().flatMap(([name, p, reach]) => jobs
      .filter((j) => Math.hypot(j.x - p.x, j.z - p.z) < j.reach + reach && ground.sameLevel(j.x, j.z, p.x, p.z))
      .map((j) => `${name} (${p.x}, ${p.z}) by ${j.name} (${j.x}, ${j.z})`));
    expect(bad).toEqual([]);
  });
  it('everything errandsFor() lists is really built there', () => {
    const scene = new THREE.Scene();
    const cat = new THREE.Object3D();
    for (const kind of errandsFor(place)) {
      const made = createErrand(kind, { place, scene, ground: groundOf(area), area, cat, seed: 7, log: { count: () => 0, award: () => 0 }, course: area.raceCourse ?? area.pois });
      expect(made, kind).toBeTruthy();
      made.dispose();
    }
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
