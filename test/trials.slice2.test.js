import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { COURSES as SEASIDE_COURSES, SEAL_ROCK, SWIM_GOAL } from '../src/trials/courses/seaside.js';
import { COURSES as FARM_COURSES } from '../src/trials/courses/farm.js';
import { COURSES as PARK_COURSES } from '../src/trials/courses/park.js';
import { canReach, canFenceRun, bestPerch, BASE_CLIMB_BUDGET, FENCE_RUN_REACH, climbBudget } from '../src/climbing.js';
import { HOOP_LIFT } from '../src/trials/coursekit.js';
import { isWadeableAt, isWalkableAt, canSwim } from '../src/player.js';
import { WALK_SPEED } from '../src/traversal.js';
import { PARK_PATHS } from '../src/world/park.js';

// Slice 2 of the movement-skill trials (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md): the Sea Legs rock hop at
// the Seaside, the Fence Runner paddock fence at the Farm and the Long Zoomies squirrel race in the Park, each proved doable with
// the base moves alone over the real build, as test/trials.slice1.test.js does for slice 1.
stubCanvasDocument();

const [SEA] = SEASIDE_COURSES;
const [FENCE] = FARM_COURSES;
const ZOOM = PARK_COURSES.find((c) => c.skill === 'long-zoomies');

describe('the Sea Legs rock hop', () => {
  /** @type {any} */
  let area;
  it('builds', async () => {
    area = (await import('../src/world/seaside.js')).build(new THREE.Scene());
    expect(area.waters.length).toBeGreaterThan(0);
  });
  it('is the one Sea Legs course in the Seaside file, with the washed rule and a swim finale', () => {
    expect(SEASIDE_COURSES).toHaveLength(1);
    expect([SEA.skill, SEA.area, SEA.rule]).toEqual(['sea-legs', 'seaside', 'washed']);
    expect(SEA.finale).toEqual({ swim: SWIM_GOAL });
  });
  it('starts on the dry sand, and every hoop is over the shallows or the sand: a place a cat without Sea Legs can stand', () => {
    expect(isWadeableAt(area, SEA.start.x, SEA.start.z)).toBe(true);
    expect(isWalkableAt(area, SEA.start.x, SEA.start.z)).toBe(true); // dry
    for (const h of SEA.hoops) {
      expect(isWadeableAt(area, h.x, h.z), `${h.x},${h.z}`).toBe(true);
      expect(h.y - HOOP_LIFT).toBeCloseTo(0, 6); // the beach is flat
    }
  });
  it('the hoops can be walked in order over wadeable cells alone (a flood on a 0.25 m lattice)', () => {
    const step = 0.25;
    const key = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`;
    const seen = new Set([key(SEA.start.x, SEA.start.z)]);
    const todo = [[SEA.start.x, SEA.start.z]];
    while (todo.length) {
      const [x, z] = todo.pop();
      for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const nx = x + dx, nz = z + dz;
        if (seen.has(key(nx, nz)) || !isWadeableAt(area, nx, nz)) continue;
        seen.add(key(nx, nz));
        todo.push([nx, nz]);
      }
    }
    for (const h of SEA.hoops) expect(seen.has(key(h.x, h.z)), `${h.x},${h.z}`).toBe(true);
    // ...and the seal's rock and the swim goal are out of that flood: only a swimmer gets there
    expect(isWadeableAt(area, SWIM_GOAL.x, SWIM_GOAL.z)).toBe(false);
    expect(seen.has(key(SWIM_GOAL.x, SWIM_GOAL.z))).toBe(false);
    expect(isWadeableAt(area, SEAL_ROCK.x, SEAL_ROCK.z)).toBe(false);
  });
  it('the swim goal is in deep water, inside the walk\'s bounds, beside the rock and clear of every collider', () => {
    const { minX, maxX, minZ, maxZ } = area.bounds;
    expect(SWIM_GOAL.x).toBeGreaterThan(minX); expect(SWIM_GOAL.x).toBeLessThan(maxX);
    expect(SWIM_GOAL.z).toBeGreaterThan(minZ); expect(SWIM_GOAL.z).toBeLessThan(maxZ);
    expect(Math.hypot(SWIM_GOAL.x - SEAL_ROCK.x, SWIM_GOAL.z - SEAL_ROCK.z)).toBeGreaterThan(1.5);
    for (const c of area.colliders) expect(Math.hypot(SWIM_GOAL.x - c.x, SWIM_GOAL.z - c.z)).toBeGreaterThan(c.r);
  });
  it('the waves heave on the shallow line and the gulls sit by the last rock, each with a learnable rhythm', () => {
    const kinds = SEA.hazards.map((h) => h.kind).sort();
    expect(kinds).toEqual(['gulls', 'wave', 'wave']);
    for (const hz of SEA.hazards) {
      const near = Math.min(...SEA.hoops.map((h) => Math.hypot(h.x - hz.at.x, h.z - hz.at.z)));
      expect([hz.id, near < hz.radius + 1.5]).toEqual([hz.id, true]);
      const { period, tell, active, offset } = hz.rhythm;
      expect([period >= 5 && period <= 8, tell >= 0.8 && tell <= 1.2, active >= 1 && active <= 2, offset >= 0 && offset < period]).toEqual([true, true, true, true]);
    }
  });
  it('has the want: the badge floats over the buoy in the water, and the "can\'t" is at the shallow line', () => {
    expect(SEA.want.motion).toBe('crouch');
    expect(isWadeableAt(area, SEA.want.at.x, SEA.want.at.z)).toBe(true);
    expect(isWadeableAt(area, SEA.want.badge.x, SEA.want.badge.z)).toBe(false); // the buoy is out of her reach
  });
});

describe('the Fence Runner paddock fence', () => {
  /** @type {any} */
  let area;
  it('builds', async () => {
    area = (await import('../src/world/farm.js')).build(new THREE.Scene());
    expect(area.perches.length).toBeGreaterThan(0);
  });
  const perchAt = (x, z, y) => area.perches.find((p) => Math.hypot(p.x - x, p.z - z) < 0.05 && Math.abs(p.y - y) < 0.05);
  it('is the one Fence Runner course in the Farm file, on the ground rule, ending in a perch finale', () => {
    expect(FARM_COURSES).toHaveLength(1);
    expect([FENCE.skill, FENCE.area, FENCE.rule ?? 'ground']).toEqual(['fence-runner', 'farm', 'ground']);
    expect(FENCE.start.y).toBe(0);
    expect(FENCE.floors[0]).toBeLessThan(0);
    expect(FENCE.floors.slice(1).every((f) => f === 0)).toBe(true);
  });
  it('each hoop sits over a real, ungated post at the ring height, in a climb chain of the base moves', () => {
    let from = { x: FENCE.start.x, z: FENCE.start.z };
    let y = 0;
    FENCE.hoops.forEach((h, i) => {
      const perch = perchAt(h.x, h.z, h.y - HOOP_LIFT);
      expect([i, perch !== undefined]).toEqual([i, true]);
      expect([i, perch.requires]).toEqual([i, undefined]);
      const away = Math.hypot(from.x - perch.x, from.z - perch.z) || 1;
      const standing = i === 0 ? from : { x: from.x + ((from.x - perch.x) / away) * 0.5, z: from.z + ((from.z - perch.z) / away) * 0.5 };
      expect([i, canReach(perch, standing, y, BASE_CLIMB_BUDGET)]).toEqual([i, true]);
      from = { x: perch.x, z: perch.z };
      y = perch.y;
    });
  });
  it('the far post is Fence Runner\'s: a level dash away from the last post, out of every plain hop, and it names the skill', () => {
    const f = FENCE.finale.perch;
    const top = perchAt(f.x, f.z, f.y);
    expect(top.requires).toBe('fence-runner');
    expect(top.label).toBeUndefined(); // a gated perch carries no label and no vantage
    const last = FENCE.hoops[FENCE.hoops.length - 1];
    const lastY = last.y - HOOP_LIFT;
    const standing = { x: last.x, z: last.z };
    expect(canReach(top, standing, lastY, BASE_CLIMB_BUDGET)).toBe(false);
    expect(canReach(top, standing, lastY, climbBudget({ skills: ['fence-runner'] }))).toBe(false); // the dash, not the climb, is the skill
    expect(canFenceRun(top, standing, lastY)).toBe(true);
    expect(Math.hypot(top.x - last.x, top.z - last.z)).toBeLessThan(FENCE_RUN_REACH);
    // through the game's own picker: perched on the last post, she dashes with the skill and does not without it
    const lastPerch = perchAt(last.x, last.z, lastY);
    expect(bestPerch([top], standing, lastY, lastPerch, BASE_CLIMB_BUDGET, { state: { skills: ['fence-runner'] }, fenceRun: true })).toBe(top);
    expect(bestPerch([top], standing, lastY, lastPerch, BASE_CLIMB_BUDGET, { state: {}, fenceRun: false })).toBeNull();
  });
  it('no hoop is inside a collider other than its own post', () => {
    for (const h of FENCE.hoops) {
      const own = area.colliders.filter((c) => Math.hypot(c.x - h.x, c.z - h.z) < c.r + 0.01);
      expect(own.length).toBeLessThanOrEqual(1);
    }
  });
  it('the goat and the hens are within reach of the route and learnable', () => {
    expect(FENCE.hazards.map((h) => h.kind).sort()).toEqual(['butt', 'flock']);
    for (const hz of FENCE.hazards) {
      const near = Math.min(...FENCE.hoops.map((h) => Math.hypot(h.x - hz.at.x, h.z - hz.at.z)));
      expect([hz.id, near < hz.radius + 1.5]).toEqual([hz.id, true]);
      const { period, tell, active, offset } = hz.rhythm;
      expect([period >= 5 && period <= 8, tell >= 0.8 && tell <= 1.2, active >= 1 && active <= 2, offset >= 0 && offset < period]).toEqual([true, true, true, true]);
    }
  });
});

describe('the Long Zoomies squirrel race', () => {
  /** @type {any} */
  let area;
  it('builds', async () => {
    area = (await import('../src/world/park.js')).build(new THREE.Scene());
    expect(area.colliders.length).toBeGreaterThan(0);
  });
  it('is the Long Zoomies course in the Park file, on the clock-only rule, beside Sure Claws\'', () => {
    expect(PARK_COURSES.map((c) => c.skill)).toEqual(['sure-claws', 'long-zoomies']);
    expect([ZOOM.area, ZOOM.rule]).toEqual(['park', 'clock']);
  });
  it('runs down the long gravel walk: start and hoops on its line, on level ground, clear of colliders', () => {
    const [x1, z1, x2, z2] = PARK_PATHS[0];
    const along = (p) => ({ t: ((p.z - z1) / (z2 - z1)), off: Math.abs(p.x - x1) });
    for (const p of [ZOOM.start, ...ZOOM.hoops]) {
      const { t, off } = along(p);
      expect([p.z, t >= 0 && t <= 1, off < 0.6]).toEqual([p.z, true, true]);
            for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), `collider ${c.x},${c.z}`).toBeGreaterThan(c.r + 0.3);
    }
    for (const h of ZOOM.hoops) expect(h.y - HOOP_LIFT).toBeCloseTo(0, 6);
  });
  it('can be beaten at a walk, and not at a stroll: the clock asks for less than the walking pace and more than a slow one', () => {
    const last = ZOOM.hoops[ZOOM.hoops.length - 1];
    const metres = Math.hypot(last.x - ZOOM.start.x, last.z - ZOOM.start.z);
    const needed = metres / ZOOM.seconds;
    expect(needed).toBeLessThan(WALK_SPEED * 0.8);
    expect(needed).toBeGreaterThan(1.8);
  });
  it('the squirrel runs the walk to the last hoop and the jogger only dresses it (no fail but the clock)', () => {
    const racer = ZOOM.hazards.find((h) => h.kind === 'racer');
    const last = ZOOM.hoops[ZOOM.hoops.length - 1];
    expect(Math.hypot(racer.to.x - last.x, racer.to.z - last.z)).toBeLessThan(2);
    expect(ZOOM.hazards.map((h) => h.kind).sort()).toEqual(['crosser', 'racer']);
    const jog = ZOOM.hazards.find((h) => h.kind === 'crosser');
    expect(jog.rhythm.tell).toBeGreaterThanOrEqual(0.8); // the bell, a warning
  });
  it('has the want: a squirrel dashes past her on the walk, near the start', () => {
    expect(ZOOM.want.motion).toBe('dash');
    expect(Math.hypot(ZOOM.want.at.x - ZOOM.start.x, ZOOM.want.at.z - ZOOM.start.z)).toBeLessThan(5);
  });
  it('the seat wall and the Sure Claws course are unmoved', () => {
    expect(PARK_COURSES[0].id).toBe('sure-claws-park');
  });
});

describe('Sea Legs itself', () => {
  it('lets a save with the skill swim, and one without not (the trial hands it over, the walk reads it)', () => {
    expect(canSwim({ skills: ['sea-legs'] })).toBe(true);
    expect(canSwim({})).toBe(false);
  });
});
