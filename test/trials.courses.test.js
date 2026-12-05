import { describe, it, expect } from 'vitest';
import { COURSES, coursesFor, COURSE_AREAS_FOR } from '../src/trials/courses.js';
import { HOOP_LIFT } from '../src/trials/coursekit.js';
import { RING_Y } from '../src/race.js';
import { BASE_ABILITIES, LONG_LEAP_ID } from '../src/traversal.js';
import { roofsArea, LEVELS } from '../src/world/roofsplan.js';
import { lighthouseArea, PINNACLE } from '../src/world/lighthouseplan.js';
import { floodTraversal } from './helpers/traversalflood.js';
import { route } from './helpers/lighthousepath.js';
import { readSource } from './helpers/readsrc.js';

// The two Long Leap courses (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.4, §6.4; the plan's Task 4 and
// its Amendment): plain data, proved doable with the base moves alone. Each course names its route, the moves in order;
// the proof walks that chain over the real plan: every move exists and needs no skill, each one starts where the last
// one ended (the same flood region, and a collider-aware walk between them that never comes down to the ground below
// the course), and the hoops lie on the chain in order, on the surface they float over. The last hoop is at the
// take-off of the course's long gap.

/** @typedef {import('../src/types/trials.js').Course} Course */

const AREAS = { roofs: roofsArea(), lighthouse: lighthouseArea() };
const FLOODS = { roofs: floodTraversal(AREAS.roofs, { abilities: BASE_ABILITIES }), lighthouse: floodTraversal(AREAS.lighthouse, { abilities: BASE_ABILITIES }) };
// The ground below each course: the yards, the alley and the street (0 and -4) on the Rooftops; the shore, the cave and
// the sea's edge (0) at the Lighthouse. A walk between two moves never comes down to it.
const FLOOR = { roofs: LEVELS.GROUND, lighthouse: 0 };
// The lowest of each course's per-leg floors is the ground below the whole course (the data's own, pinned here).
const lowestFloor = (course) => Math.min(...course.floors);
const EPS = 1e-6;

const moveOf = (area, id) => area.traversal.hops.find((h) => h.id === id) ?? area.traversal.crossings.find((c) => c.id === id);
const isCrossing = (m) => Array.isArray(m.ends);
// The rail's height under (x, z) when the rail passes within 0.3 m of it, else null.
function railY(c, x, z) {
  let best = null;
  let bestD = 0.3;
  for (const s of c.segs) {
    const t = s.len > 0 ? Math.min(Math.max(((x - s.x0) * s.tx + (z - s.z0) * s.tz) / s.len, 0), 1) : 0;
    const d = Math.hypot(s.x0 + s.dx * t - x, s.z0 + s.dz * t - z);
    if (d <= bestD) { bestD = d; best = s.y0 + s.dy * t; }
  }
  return best;
}

// Walks a course's route. Returns the chain of places, one per state: { region, at: {x,z,y} } after each move, and the
// crossings in between, plus the walks between moves (for the floor check) and any problem found.
function walkRoute(/** @type {Course} */ course) {
  const area = AREAS[course.area];
  const flood = FLOODS[course.area];
  const problems = [];
  const start = course.start;
  let region = flood.regionAt(start.x, start.z, start.y);
  let at = { x: start.x, z: start.z, y: start.y };
  const states = [{ pos: 0, region, crossing: null }];
  const legs = [];
  (course.route ?? []).forEach((id, i) => {
    const m = moveOf(area, id);
    if (!m) { problems.push(`${id}: no such move`); return; }
    let entry;
    let exit;
    if (isCrossing(m)) {
      const k = m.ends.findIndex((e) => flood.regionAt(e.x, e.z, e.y) === region);
      if (k < 0) { problems.push(`${id}: neither end is where the route is`); return; }
      entry = m.ends[k];
      exit = m.ends[1 - k];
      states.push({ pos: 2 * i + 1, region: null, crossing: m });
    } else {
      if (m.requires) problems.push(`${id}: needs ${m.requires}`);
      if (m.kind === 'climb' && m.dy > BASE_ABILITIES.climb) problems.push(`${id}: a climb of ${m.dy}, over the base ${BASE_ABILITIES.climb}`);
      entry = { x: m.x0, z: m.z0, y: m.y0 };
      exit = { x: m.x1, z: m.z1, y: m.y1 };
      if (flood.regionAt(entry.x, entry.z, entry.y) !== region) problems.push(`${id}: its take-off is not where the route is`);
    }
    legs.push([at, entry]);
    region = flood.regionAt(exit.x, exit.z, exit.y);
    at = exit;
    states.push({ pos: 2 * i + 2, region, crossing: null });
  });
  return { area, flood, problems, states, legs, end: { region, at } };
}

// Where a hoop lies on the chain: the first state after `after` whose region (or crossing) holds the hoop's foot.
function hoopPlace(walk, hoop, after) {
  const foot = hoop.y - HOOP_LIFT;
  const { ground } = walk.area;
  const onGround = Math.abs(ground.y(hoop.x, hoop.z) - foot) < EPS ? walk.flood.regionAt(hoop.x, hoop.z, foot) : -1;
  for (const s of walk.states) {
    if (s.pos <= after) continue;
    if (s.crossing) {
      const y = railY(s.crossing, hoop.x, hoop.z);
      if (y !== null && Math.abs(y - foot) < 0.05) return { pos: s.pos, region: null, crossing: s.crossing };
    } else if (onGround >= 0 && s.region === onGround) return { pos: s.pos, region: onGround, crossing: null };
  }
  return null;
}

describe('the Long Leap courses: the list', () => {
  it('one course on the Rooftops and one at Lighthouse Point, none elsewhere', () => {
    expect(coursesFor('roofs')).toHaveLength(1);
    expect(coursesFor('lighthouse')).toHaveLength(1);
    expect(coursesFor('park')).toEqual([]);
    expect(coursesFor('roofs')[0].area).toBe('roofs');
    expect(coursesFor('lighthouse')[0].area).toBe('lighthouse');
    expect(COURSE_AREAS_FOR('long-leap')).toEqual(['roofs', 'lighthouse']);
    expect(COURSE_AREAS_FOR('tightrope-tail')).toEqual([]);
  });

  it('every course is Long Leap\'s, with a unique id, and the data is frozen all the way down', () => {
    expect(new Set(COURSES.map((c) => c.id)).size).toBe(COURSES.length);
    const frozen = (o) => !o || typeof o !== 'object' || (Object.isFrozen(o) && Object.values(o).every(frozen));
    expect(frozen(COURSES)).toBe(true);
    for (const c of COURSES) {
      expect(c.skill).toBe(LONG_LEAP_ID);
      expect(c.key).toBeUndefined(); // the keys task is on hold
    }
  });

  it('a hoop floats at the race ring\'s height over its surface, and is generous', () => {
    expect(HOOP_LIFT).toBe(RING_Y);
    for (const c of COURSES) {
      expect(c.hoops.length, c.id).toBeGreaterThanOrEqual(5);
      expect(c.hoops.length, c.id).toBeLessThanOrEqual(7);
      // a hoop is checked once a frame, so a small one could be skipped in a long frame mid-leap; and the cat's feet
      // must be inside it while she stands under its centre
      for (const h of c.hoops) expect(h.r, c.id).toBeGreaterThan(Math.max(0.9, HOOP_LIFT));
    }
  });

  it('the course data imports nothing outside src/trials/, so the lazy trial chunk does not pull in a place\'s plan', () => {
    for (const f of ['courses.js', 'coursekit.js', 'longleap-roofs.js', 'longleap-lighthouse.js']) {
      const froms = [...readSource(`src/trials/${f}`).matchAll(/^\s*import\b[^;]*?from\s+'([^']+)'/gm)].map((m) => m[1]);
      for (const p of froms) expect([f, p]).toEqual([f, expect.stringMatching(/^\.\/[a-z-]+\.js$/)]);
    }
  });

  it('the clock is between 30 and 180 seconds', () => {
    for (const c of COURSES) {
      expect(c.seconds, c.id).toBeGreaterThanOrEqual(30);
      expect(c.seconds, c.id).toBeLessThanOrEqual(180);
    }
  });

  it('every hazard has a unique id and a learnable rhythm: idle, a tell of about a second, then a short active window', () => {
    for (const c of COURSES) {
      expect(new Set(c.hazards.map((h) => h.id)).size, c.id).toBe(c.hazards.length);
      for (const h of c.hazards) {
        const { period, tell, active, offset } = h.rhythm;
        expect([h.id, period >= 5 && period <= 8], c.id).toEqual([h.id, true]);
        expect([h.id, tell >= 0.8 && tell <= 1.2], c.id).toEqual([h.id, true]);
        expect([h.id, active >= 1 && active <= 2], c.id).toEqual([h.id, true]);
        expect([h.id, offset >= 0 && offset < period], c.id).toEqual([h.id, true]);
        expect(h.radius, h.id).toBeGreaterThan(0);
      }
    }
  });
});

for (const course of COURSES) {
  describe(`the ${course.area} course (${course.id})`, () => {
    const walk = walkRoute(course);
    const { area, flood } = walk;
    const base = flood.reachable(walk.states[0].region);

    it('starts on the walkable ground of a roof or the plateau, above the ground below the course', () => {
      const { x, y, z } = course.start;
      expect(area.ground.y(x, z)).toBeCloseTo(y, 9);
      expect(walk.states[0].region).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThan(FLOOR[course.area]);
    });

    it('its route is a chain of base moves, each starting where the last one ended', () => {
      expect(walk.problems).toEqual([]);
      expect(course.route?.length).toBeGreaterThan(0);
      for (const s of walk.states) if (!s.crossing) expect(base.has(s.region)).toBe(true);
    });

    it('the walks between the moves go round the colliders and never come down to the ground below the course', () => {
      const legs = [...walk.legs, [walk.end.at, course.hoops[course.hoops.length - 1]]];
      for (const [a, b] of legs) {
        const path = route(area, a, b);
        expect(path, `${a.x},${a.z} -> ${b.x},${b.z}`).not.toBeNull();
        const low = Math.min(...path.map((p) => p.y));
        expect([`${a.x},${a.z} -> ${b.x},${b.z}`, low > FLOOR[course.area] + 0.5]).toEqual([`${a.x},${a.z} -> ${b.x},${b.z}`, true]);
      }
    });

    it('has one ground-below height per leg, each under where that leg starts and ends, the lowest the place\'s own', () => {
      expect(course.floors).toHaveLength(course.hoops.length);
      expect(lowestFloor(course)).toBe(FLOOR[course.area]);
      course.floors.forEach((f, i) => {
        const from = i === 0 ? course.start.y : course.hoops[i - 1].y - HOOP_LIFT;
        expect([i, f < from - 0.5, f < course.hoops[i].y - HOOP_LIFT - 0.5]).toEqual([i, true, true]);
      });
    });

    it('every hoop is on the route, in order, at the ring height over the roof, plateau or rail under it', () => {
      // each hoop is found strictly after the one before it on the chain, so each needs at least one more move
      let after = 0;
      course.hoops.forEach((h, i) => {
        const p = hoopPlace(walk, h, after);
        expect([i, p !== null]).toEqual([i, true]);
        after = p.pos;
        if (p.region !== null) expect([i, base.has(p.region)]).toEqual([i, true]);
      });
    });

    it('each hoop is reachable from the one before it with the base moves alone (no gap with requires)', () => {
      const regionOf = (h) => {
        const p = hoopPlace(walk, h, 0);
        if (!p) return -1;
        if (p.region !== null) return p.region;
        return flood.regionAt(p.crossing.ends[0].x, p.crossing.ends[0].z, p.crossing.ends[0].y);
      };
      let prev = walk.states[0].region;
      course.hoops.forEach((h, i) => {
        const r = regionOf(h);
        expect([i, r >= 0 && flood.reachable(prev).has(r)]).toEqual([i, true]);
        prev = r;
      });
    });

    it('the last hoop is at the take-off of the finale\'s long gap, which needs Long Leap', () => {
      const gap = area.traversal.hops.find((g) => g.id === course.finale.gap);
      expect(gap).toBeDefined();
      expect(gap.kind).toBe('leap');
      expect(gap.requires).toBe(LONG_LEAP_ID);
      const last = course.hoops[course.hoops.length - 1];
      expect(last.x).toBeCloseTo(gap.x0, 9);
      expect(last.z).toBeCloseTo(gap.z0, 9);
      expect(last.y).toBeCloseTo(gap.y0 + HOOP_LIFT, 9);
      expect(walk.end.region).toBe(flood.regionAt(gap.x0, gap.z0, gap.y0)); // the route ends where the leap takes off
      expect(course.route).not.toContain(course.finale.gap);
    });

    it('every hazard\'s gap or crossing exists here, and the gaps and crossings it names are on the route', () => {
      for (const h of course.hazards) {
        if (h.gap !== undefined) {
          expect(area.traversal.hops.some((g) => g.id === h.gap && g.kind === 'leap'), h.gap).toBe(true);
          expect(course.route, h.id).toContain(h.gap);
        }
        if (h.crossing !== undefined) {
          expect(area.traversal.crossings.some((c) => c.id === h.crossing), h.crossing).toBe(true);
          expect(course.route, h.id).toContain(h.crossing);
        }
      }
    });
  });
}

describe('the Rooftops course\'s hazards', () => {
  const [course] = coursesFor('roofs');
  const { area } = walkRoute(course);
  const kinds = course.hazards.map((h) => h.kind).sort();
  const byKind = (k) => course.hazards.find((h) => h.kind === k);

  it('washing over a side-return leap, a dozing cat on a sill, pigeons on a landing', () => {
    expect(kinds).toEqual(['flock', 'sleeper', 'washing']);
    expect(byKind('washing').gap).toMatch(/^return-\d+-(east|west)$/);
  });

  it('the washing hangs over the middle of its gap', () => {
    const w = byKind('washing');
    const g = area.traversal.hops.find((h) => h.id === w.gap);
    expect(Math.hypot(w.at.x - (g.x0 + g.x1) / 2, w.at.z - (g.z0 + g.z1) / 2)).toBeLessThan(0.3);
  });

  it('the sleeper is beside the route, within its reach of a move on it but not on it', () => {
    const s = byKind('sleeper');
    expect(s.radius).toBe(2);
    const ends = course.route.map((id) => moveOf(area, id)).filter((m) => !isCrossing(m)).flatMap((m) => [[m.x0, m.z0], [m.x1, m.z1]]);
    const near = Math.min(...ends.map(([x, z]) => Math.hypot(x - s.at.x, z - s.at.z)));
    expect(near).toBeLessThan(s.radius);
    expect(near).toBeGreaterThan(0.6);
  });

  it('the pigeons sit on a roof beside the landing of a leap on the route', () => {
    const f = byKind('flock');
    expect(f.radius).toBe(1.5);
    expect(area.ground.y(f.at.x, f.at.z)).toBeCloseTo(f.at.y, 9);
    const leaps = course.route.map((id) => moveOf(area, id)).filter((m) => m.kind === 'leap');
    expect(leaps.some((g) => Math.hypot(g.x1 - f.at.x, g.z1 - f.at.z) < f.radius && Math.abs(g.y1 - f.at.y) < EPS)).toBe(true);
  });
});

describe('the Lighthouse course\'s hazards', () => {
  const [course] = coursesFor('lighthouse');
  const { area } = walkRoute(course);
  const byKind = (k) => course.hazards.find((h) => h.kind === k);

  it('wind on the railing walk, waves over the Pinnacle, gulls on its top', () => {
    expect(course.hazards.map((h) => h.kind).sort()).toEqual(['gulls', 'wave', 'wind']);
    expect(byKind('wind').crossing).toBe('rail-walk');
    expect(byKind('wave').gap).toBe('leap-pinnacle-out');
  });

  it('the wave breaks over the Pinnacle, and the gulls sit on its top beside the landing', () => {
    const w = byKind('wave');
    expect(Math.hypot(w.at.x - PINNACLE.x, w.at.z - PINNACLE.z)).toBeLessThan(0.3);
    const g = byKind('gulls');
    expect(g.radius).toBe(1.5);
    expect(Math.hypot(g.at.x - PINNACLE.x, g.at.z - PINNACLE.z)).toBeLessThan(PINNACLE.land);
    expect(area.ground.y(g.at.x, g.at.z)).toBeCloseTo(g.at.y, 9);
    const out = area.traversal.hops.find((h) => h.id === 'leap-pinnacle-out');
    expect(Math.hypot(out.x1 - g.at.x, out.z1 - g.at.z)).toBeLessThan(g.radius);
  });

  it('the wind blows along the middle of the railing walk', () => {
    const wind = byKind('wind');
    const rail = area.traversal.crossings.find((c) => c.id === 'rail-walk');
    expect(railY(rail, wind.at.x, wind.at.z)).toBeCloseTo(wind.at.y, 6);
  });
});

describe('the ground below the Lighthouse course', () => {
  const course = coursesFor('lighthouse')[0];
  it('is the plateau on the tower\'s legs (to the gallery and to the rail), and the shore once the plateau\'s hoop is next', () => {
    const plateau = lighthouseArea().ground.y(course.start.x, course.start.z);
    expect(course.floors[1]).toBe(plateau);
    expect(course.floors[2]).toBe(plateau);
    expect(course.floors[0]).toBe(0); // she starts on the plateau, at the stair's foot
    for (const f of course.floors.slice(3)) expect(f).toBe(0); // the stair down to the plateau is fair once its hoop is next
  });
});
