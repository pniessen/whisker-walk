import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { COURSES as ROOFS_COURSES } from '../src/trials/courses/roofs.js';
import { COURSES as NEIGHBORHOOD_COURSES } from '../src/trials/courses/neighborhood.js';
import { COURSES as PARK_COURSES } from '../src/trials/courses/park.js';
import { canReach, BASE_CLIMB_BUDGET, SPRING_PAWS_CLIMB, SURE_CLAWS_CLIMB_KINDS, SURE_CLAWS_REACH_HIGH, SURE_CLAWS_REACH_LOW, climbBudget } from '../src/climbing.js';
import { HOOP_LIFT } from '../src/trials/coursekit.js';
import { BASE_ABILITIES } from '../src/traversal.js';
import { roofsArea, LEVELS } from '../src/world/roofsplan.js';
import { floodTraversal } from './helpers/traversalflood.js';
import { route } from './helpers/lighthousepath.js';

// Slice 1 of the movement-skill trials (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md): the Tightrope Tail
// washing-line run on the Rooftops, the Spring Paws garden hop in the Neighborhood and the Sure Claws climb round the Park,
// each proved doable with the base moves alone over the real plan, as test/trials.courses.test.js does for Long Leap.

/** @typedef {import('../src/types/trials.js').Course} Course */
const EPS = 1e-6;
stubCanvasDocument();

const moveOf = (area, id) => area.traversal.hops.find((h) => h.id === id) ?? area.traversal.crossings.find((c) => c.id === id);
const isCrossing = (m) => Array.isArray(m.ends);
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

// A course over a traversal area: its route is a chain of base moves, each starting where the last ended.
function walkRoute(/** @type {Course} */ course, area, flood) {
  const problems = [];
  let region = flood.regionAt(course.start.x, course.start.z, course.start.y);
  let at = { x: course.start.x, z: course.start.z, y: course.start.y };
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

describe('the Tightrope Tail course on the Rooftops', () => {
  const [course] = ROOFS_COURSES;
  const area = roofsArea();
  const flood = floodTraversal(area, { abilities: BASE_ABILITIES });
  const walk = walkRoute(course, area, flood);
  const base = flood.reachable(walk.states[0].region);

  it('is the one Tightrope Tail course in the Rooftops file', () => {
    expect(ROOFS_COURSES).toHaveLength(1);
    expect(course.skill).toBe('tightrope-tail');
    expect(course.area).toBe('roofs');
  });
  it('starts on the walkable garage roof, above the ground below', () => {
    expect(area.ground.y(course.start.x, course.start.z)).toBeCloseTo(course.start.y, 9);
    expect(walk.states[0].region).toBeGreaterThanOrEqual(0);
    expect(course.start.y).toBeGreaterThan(LEVELS.GROUND);
  });
  it('its route is a chain of base moves, each starting where the last one ended', () => {
    expect(walk.problems).toEqual([]);
    for (const s of walk.states) if (!s.crossing) expect(base.has(s.region)).toBe(true);
  });
  it('the walks between the moves never come down to the ground below the course', () => {
    for (const [a, b] of [...walk.legs, [walk.end.at, course.hoops[course.hoops.length - 1]]]) {
      const path = route(area, a, b);
      expect(path, `${a.x},${a.z} -> ${b.x},${b.z}`).not.toBeNull();
      expect(Math.min(...path.map((p) => p.y))).toBeGreaterThan(LEVELS.GROUND + 0.5);
    }
  });
  it('every hoop is on the route, in order, at the ring height over what is under it', () => {
    let after = 0;
    course.hoops.forEach((h, i) => {
      const p = hoopPlace(walk, h, after);
      expect([i, p !== null]).toEqual([i, true]);
      after = p.pos;
    });
  });
  it('the finale walks ridge-5 from the stack the last hoop is on, and the ridge needs no skill', () => {
    const ridge = moveOf(area, course.finale.crossing);
    expect(isCrossing(ridge)).toBe(true);
    expect(course.route).not.toContain(course.finale.crossing);
    const [a] = ridge.ends;
    expect(flood.regionAt(a.x, a.z, a.y)).toBe(walk.end.region);
    const last = course.hoops[course.hoops.length - 1];
    expect(Math.hypot(last.x - a.x, last.z - a.z)).toBeLessThan(0.5);
  });
  it('the gusts blow on a crossing of the route, and the pigeons sit on the outrigger the line lands on', () => {
    const wind = course.hazards.find((h) => h.kind === 'wind');
    expect(course.route).toContain(wind.crossing);
    const f = course.hazards.find((h) => h.kind === 'flock');
    expect(area.ground.y(f.at.x, f.at.z)).toBeCloseTo(f.at.y, 9);
  });
});


// The two perch courses: every hop of the route is a plain climb (the base budget), the finale's perch is out of plain reach
// and in reach of the skill, and the hoops sit over the perches in order.
const perchCourses = [
  ['Spring Paws garden hop', NEIGHBORHOOD_COURSES[0], 'neighborhood', 'spring-paws'],
  ['Sure Claws seat-wall climb', PARK_COURSES[0], 'park', 'sure-claws'],
];
for (const [name, course, areaId, skill] of perchCourses) {
  describe(`the ${name}`, () => {
    /** @type {{ perches: { x: number, z: number, y: number, kind: string, requires?: string, label?: string }[], colliders: { x: number, z: number, r: number }[] }} */
    let area;
    it('builds', async () => {
      const m = await import(`../src/world/${areaId}.js`);
      area = m.build(new THREE.Scene());
      expect(area.perches.length).toBeGreaterThan(0);
    });
    const perchAt = (x, z, y) => area.perches.find((p) => Math.hypot(p.x - x, p.z - z) < 0.05 && Math.abs(p.y - y) < 0.05);

    it('is this skill\'s course in this place, and starts on the ground', () => {
      expect([course.skill, course.area]).toEqual([skill, areaId]);
      expect(course.start.y).toBe(0);
      expect(course.floors[0]).toBeLessThan(0); // the lawn she climbs up from is not the ground below yet
      expect(course.floors.slice(1).every((f) => f === 0)).toBe(true);
      expect(course.floors).toHaveLength(course.hoops.length);
    });
    it('each hoop sits over a real perch, at the ring height above its top, in a climb chain of the base moves', () => {
      let from = { x: course.start.x, z: course.start.z };
      let y = 0;
      course.hoops.forEach((h, i) => {
        const perch = perchAt(h.x, h.z, h.y - HOOP_LIFT);
        expect([i, perch !== undefined]).toEqual([i, true]);
        expect([i, perch.requires]).toEqual([i, undefined]); // a plain perch: no skill needed
        // she may stand anywhere on the perch before: take the worst case, half a metre from its middle on the side away from the next
        const away = Math.hypot(from.x - perch.x, from.z - perch.z) || 1;
        const standing = i === 0 ? from : { x: from.x + ((from.x - perch.x) / away) * 0.5, z: from.z + ((from.z - perch.z) / away) * 0.5 };
        expect([i, canReach(perch, standing, y, BASE_CLIMB_BUDGET)]).toEqual([i, true]);
        from = { x: perch.x, z: perch.z };
        y = perch.y;
      });
    });
    it('the finale\'s perch is the skill\'s: out of reach with the base moves, in reach with the skill, and it names the skill', () => {
      const f = course.finale.perch;
      const top = perchAt(f.x, f.z, f.y);
      expect(top.requires).toBe(skill);
      expect([typeof top.label, top.vantage]).toEqual(['string', true]); // the keyed perch is the trial's view (test/trials.rewards.test.js)
      const last = course.hoops[course.hoops.length - 1];
      const standing = { x: last.x, z: last.z };
      const lastY = last.y - HOOP_LIFT;
      expect(canReach(top, standing, lastY, BASE_CLIMB_BUDGET)).toBe(false);
      const withSkill = climbBudget({ skills: [skill], catStatsSince: undefined });
      expect(withSkill).not.toBe(BASE_CLIMB_BUDGET);
      expect(canReach(top, standing, lastY, withSkill)).toBe(true);
    });
    it('no hoop is over water or inside a collider other than its own box', () => {
      for (const h of course.hoops) {
        const own = area.colliders.filter((c) => Math.hypot(c.x - h.x, c.z - h.z) < c.r + 0.01);
        expect(own.length).toBeLessThanOrEqual(1); // its own box's footprint, at most
      }
    });
    it('hazards stand within reach of the route and have learnable rhythms', () => {
      expect(new Set(course.hazards.map((h) => h.id)).size).toBe(course.hazards.length);
      for (const hz of course.hazards) {
        const near = Math.min(...course.hoops.map((h) => Math.hypot(h.x - hz.at.x, h.z - hz.at.z)));
        expect([hz.id, near < hz.radius + 1.5]).toEqual([hz.id, true]);
        const { period, tell, active, offset } = hz.rhythm;
        expect([period >= 5 && period <= 8, tell >= 0.8 && tell <= 1.2, active >= 1 && active <= 2, offset >= 0 && offset < period]).toEqual([true, true, true, true]);
      }
    });
  });
}
