import './helpers/jobtools.js';
// A JOB IS NEVER STARTED ON THE WAY TO SOMETHING ELSE (2026-12-04): walking up the Old House hall started the robin job, the Neighbourhood's race flag could not be reached without
// starting the bird-seed job, and the Lighthouse's glasses job began a few steps from where she arrives. Over every job of every place (and every shape a seeded one takes): its notice
// zone leaves room round where she arrives, round every errand's start and round every spot of a place story; and a zone that a straight walk to one of those crosses
// starts only when she stops at it (noticeStill), never as she goes by.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { describeRows } from './helpers/table.js';

stubCanvasDocument({ measureText: 10 });

const { ERRAND_SPOTS } = await import('../src/errands/spots.js');
const { PERSON_R, TOUCH_R } = await import('../src/errands/lendpaw.js');
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
const { NOTICE_R, troubleAnchor } = await import('../src/jobs/notice.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { PLACE_STORIES } = await import('../src/placestory/list.js');
const { storySpots } = await import('./helpers/storyspots.js');

const SPAWN_CLEAR = 4; // metres round where she arrives that no zone reaches into...
// ...but for a trouble that waits right by there by design (Mochi in the hall, the Gorge's guide, the pigeon, the keeper's glasses): then she has to walk right up to it (1.5 m) and stop
const walkUp = (z) => z.still >= 0.8 && z.r <= 1.5;
const clearBy = (z) => (walkUp(z) ? 0.5 : SPAWN_CLEAR);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// how near the straight way from a to b comes to p
const nearestOnWay = (p, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z, u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - a.x - dx * u, p.z - a.z - dz * u);
};

/** @type {Record<string, { x: number, z: number }>} */
const spawns = {};
/** @type {Record<string, Awaited<ReturnType<typeof storySpots>>>} */
const stories = {};
beforeAll(async () => {
  for (const place of JOB_PLACES) {
    await loadPlace(place);
    const pack = await AREA_LOADERS[place]();
    spawns[place] = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] }).spawn;
    stories[place] = await storySpots(place);
  }
}, 300_000);

// every zone of a place: one per job and per shape its seed can give it
const zones = (place) => {
  const out = new Map();
  for (const r0 of RECIPES_BY_PLACE[place]) {
    for (const r of r0.resolve ? [0, 1, 2, 3, 4, 5].map((n) => r0.resolve(n)) : [r0]) {
      const c = r.noticeAt ?? troubleAnchor(r);
      out.set(`${r.id} ${c.x},${c.z}`, { id: r.id, c, r: r.noticeR ?? NOTICE_R, still: r.noticeStill ?? 0 });
    }
  }
  return [...out.values()];
};
const errandStarts = (place) => {
  const out = Object.entries(ERRAND_SPOTS[place]).map(([kind, p]) => ({ name: `errand ${kind}`, x: p.x, z: p.z, reach: kind === 'lend' && p.deeds.includes('greet') ? PERSON_R : TOUCH_R }));
  const { lend } = ERRAND_SPOTS[place];
  if (lend?.deeds.includes('fetch')) out.push({ name: 'errand lend (who lost it)', x: lend.to.x, z: lend.to.z, reach: PERSON_R });
  return out;
};
// the spots of a place story count against every job the story does not keep back until it is told
const storyFor = (place, id) => (PLACE_STORIES[place]?.quiet?.includes(id) ? [] : stories[place]);
const say = (z, text) => `${z.id} (${z.c.x}, ${z.c.z}) r ${z.r}: ${text}`;

describeRows('the notice zones of every place', JOB_PLACES, ({ it }, place) => {
  it(`none reaches within ${SPAWN_CLEAR} m of where she arrives (a walk-up-and-stop trouble aside)`, () => {
    const bad = zones(place).filter((z) => flat(z.c, spawns[place]) - z.r < clearBy(z)).map((z) => say(z, `${(flat(z.c, spawns[place]) - z.r).toFixed(1)} m from the spawn`));
    expect(bad).toEqual([]);
  });
  it('none covers an errand start or a story spot', () => {
    const bad = zones(place).flatMap((z) => [...errandStarts(place), ...storyFor(place, z.id)]
      .filter((p) => flat(z.c, p) - z.r <= p.reach).map((p) => say(z, `covers ${p.name} (${p.x}, ${p.z})`)));
    expect(bad).toEqual([]);
  });
  it('one that lies across the way from the spawn to either starts only when she stops at it', () => {
    const bad = zones(place).filter((z) => !z.still).flatMap((z) => [...errandStarts(place), ...storyFor(place, z.id)]
      .filter((p) => nearestOnWay(z.c, spawns[place], p) <= z.r).map((p) => say(z, `on the way to ${p.name} (${p.x}, ${p.z})`)));
    expect(bad).toEqual([]);
  });
});
