// The way round (src/cueroute.js): the next turn she can see on the walkable way, steady, in small slices, the straight line when no way is known.
import { describe, it, expect, afterEach } from 'vitest';
import { createCueRoute, cueRouteOn, setCueRouteForced } from '../src/cueroute.js';

// a 60 x 60 field cut by a wall of posts at x = 0 from z = -30 to z = 20: the way from west to east goes round its north end (z > 20)
const wall = [];
for (let z = -30; z <= 20; z += 1) wall.push({ x: 0, z, r: 0.6 });
const area = { bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 }, colliders: wall, waters: [] };
const build = (a = area) => { const r = createCueRoute({ area: a }); for (let i = 0; i < 500 && !r.ready; i++) { r.aim(0, { x: -20, z: 0 }, goal, 0); r.work(5); } return r; };
const goal = { x: 20, z: 0 };

afterEach(() => setCueRouteForced(null));

describe('the way round', () => {
  it('leads round the wall, not through it', () => {
    const r = build();
    expect(r.ready).toBe(true);
    const a = r.aim(0, { x: -20, z: 0 }, goal, 1);
    expect(a).not.toBe(goal);
    expect(a.x).toBeLessThan(1.5); // a turn on her side of the wall (or at its end)
    expect(a.z).toBeGreaterThan(18); // towards the wall's open end
  });

  it('shows the goal itself once the line is clear, or the walk is short', () => {
    const r = build();
    expect(r.aim(0, { x: 10, z: -10 }, goal, 1)).toBe(goal);
    expect(r.aim(0, { x: 17, z: 3 }, goal, 2)).toBe(goal);
  });

  it('a simulated cat following only the shown points gets there', () => {
    const r = build();
    const cat = { x: -20, z: 0 };
    let t = 0;
    for (; t < 60 && Math.hypot(cat.x - goal.x, cat.z - goal.z) > 1.5; t += 0.1) {
      const a = r.aim(0, cat, goal, t);
      const d = Math.hypot(a.x - cat.x, a.z - cat.z), s = Math.min(d, 0.3);
      if (d > 1e-6) { cat.x += ((a.x - cat.x) / d) * s; cat.z += ((a.z - cat.z) / d) * s; }
      for (const c of wall) expect(Math.hypot(cat.x - c.x, cat.z - c.z)).toBeGreaterThan(c.r); // never through a post
    }
    expect(Math.hypot(cat.x - goal.x, cat.z - goal.z)).toBeLessThanOrEqual(1.5);
  });

  it('is steady: standing still, the shown turn does not flicker', () => {
    const r = build();
    const cat = { x: -20, z: 0 }, first = r.aim(0, cat, goal, 1);
    for (let t = 1.1; t < 5; t += 0.1) { const a = r.aim(0, { x: cat.x + Math.sin(t * 9) * 0.3, z: cat.z }, goal, t); expect(Math.hypot(a.x - first.x, a.z - first.z)).toBeLessThan(0.01); }
  });

  it('each cat gets her own way', () => {
    const r = build();
    const a = r.aim(0, { x: -20, z: 0 }, goal, 1), b = r.aim(1, { x: 15, z: 10 }, goal, 1);
    expect(a).not.toBe(goal);
    expect(b).toBe(goal);
  });

  it('no way known: the straight line, as before', () => {
    // the goal walled in all round
    const ring = [];
    for (let k = 0; k < 64; k++) ring.push({ x: 20 + Math.cos((k / 64) * Math.PI * 2) * 5, z: Math.sin((k / 64) * Math.PI * 2) * 5, r: 0.6 });
    const r = build({ ...area, colliders: ring });
    expect(r.aim(0, { x: -20, z: 0 }, goal, 1)).toBe(goal);
    expect(r.noWay({ x: -20, z: 0 })).toBe(true);
    // and before the field is made at all
    expect(createCueRoute({ area }).aim(0, { x: -20, z: 0 }, goal, 0)).toBe(goal);
  });

  // The slicing is judged by counted work, never by the clock (the build counts its own work: 1000 units per ms asked, about 1 ms of a Mac per ms asked
  // once warm). A slice may run to what was asked plus a small overshoot (one step or pop); the first one also draws the open cells (dry cells are not
  // counted against the budget until a wet one), measured 4754 units for this field. Both numbers are fixed.
  const BIG = { bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, colliders: wall, waters: [] };
  const ASKED_MS = 0.5, OVERSHOOT = 20, FIRST_SLICE_MAX = 6000;
  /** the work of each slice, with a fake clock so the real one is never read */
  const sliceWork = (ask = ASKED_MS) => {
    let tick = 0;
    const r = createCueRoute({ area: BIG, now: () => (tick += 0.01) });
    const work = [];
    for (let i = 0; i < 5000 && !r.ready; i++) { r.aim(0, { x: -20, z: 0 }, goal, 0); r.work(ask); work.push(r.stats.lastWork); }
    return { r, work };
  };
  const slicedWell = (/** @type {number[]} */ work) => work.length > 1 && work[0] <= FIRST_SLICE_MAX && work.slice(1).every((w) => w <= ASKED_MS * 1000 + OVERSHOOT);

  it('builds in slices under 1 ms (counted in work, not timed)', () => {
    const { r, work } = sliceWork();
    expect(r.ready).toBe(true);
    expect(r.stats.slices).toBeGreaterThan(20);
    expect(work[0]).toBeLessThanOrEqual(FIRST_SLICE_MAX);
    expect(Math.max(...work.slice(1))).toBeLessThanOrEqual(ASKED_MS * 1000 + OVERSHOOT);
    expect(slicedWell(work)).toBe(true);
  });

  it('the slicing check fails when slicing is taken out, or a slice does several times the work', () => {
    expect(slicedWell(sliceWork(1e6).work)).toBe(false); // one slice builds everything (about 29000 units)
    expect(slicedWell(sliceWork(ASKED_MS * 4).work)).toBe(false); // four times the work in a slice
  });

  it('makes the grid again when a door opens (a collider goes)', () => {
    const cols = wall.slice();
    const a = { ...area, colliders: cols };
    const r = build(a);
    expect(r.aim(0, { x: -20, z: 0 }, goal, 1)).not.toBe(goal);
    cols.splice(cols.findIndex((c) => c.z === 0), 6); // a gap opens at z = 0 .. 5
    for (let i = 0; i < 500; i++) { r.work(5); r.aim(0, { x: -20, z: 2 }, goal, 2 + i); }
    expect(r.aim(0, { x: -20, z: 2 }, goal, 600)).toBe(goal);
  });

  it('?cueroute=0 turns it off; on by default', () => {
    expect(cueRouteOn()).toBe(true);
    setCueRouteForced(false);
    expect(cueRouteOn()).toBe(false);
  });
});
