import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { canvasStub } from './helpers/growriver.js';
import { stubCanvasDocument } from './helpers/canvas.js';

vi.stubGlobal('document', canvasStub);

const H = await import('../src/world/houseplan.js');
const { STACK_GAP, STACK_SLAB } = await import('../src/world/houseplanextras.js'); // the stacked-floor constants
const { build } = await import('../src/world/house.js');
const { createLevelDrawing } = await import('../src/houselevels.js');
const { createStackColliders } = await import('../src/world/housestack.js');
const { createGround, validateGround, FLAT_GROUND, MAX_PATH_GRADE } = await import('../src/ground.js');
stubCanvasDocument({ measureText: 10, pointerLock: true });
const { createPlayer } = await import('../src/player.js');
const { buildCat } = await import('../src/cat/model.js');

// Stacked floors (plan.stack) and a plan's own stair cap (plan.maxGrade): opt-in, off for every other plan.
//   west  (mid 0.85)  x -12..0,  z 0..10   the way up, the 3 m flight climb (0,5) -> (3,5), 1:1.54
//   over  (up  2.8)   x   3..13, z 0..10   stands directly OVER
//   under (low 0)     x   3..13, z 0..10   (a second room beside it, over2, shares the stack)
//   yard  (low 0)     x -12..13, z 11.4..21.4, joined to west by the 1.4 m flight down
const freeze = Object.freeze;
const base = {
  id: 'stacked',
  levels: freeze([{ id: 'low', y: 0 }, { id: 'mid', y: 0.85 }, { id: 'up', y: 2.8 }]),
  rooms: freeze([
    { id: 'under', level: 'low', minX: 3, maxX: 13, minZ: 0, maxZ: 10 },
    { id: 'west', level: 'mid', minX: -12, maxX: 0, minZ: 0, maxZ: 10 },
    { id: 'over', level: 'up', minX: 3, maxX: 8, minZ: 0, maxZ: 10 },
    { id: 'over2', level: 'up', minX: 8, maxX: 13, minZ: 0, maxZ: 5 },
    { id: 'yard', level: 'low', minX: -12, maxX: 13, minZ: 11.4, maxZ: 21.4, open: true },
  ]),
  stairs: freeze([
    { id: 'climb', from: 'mid', to: 'up', x0: 0, z0: 5, x1: 3, z1: 5, width: 2, open: true },
    { id: 'down', from: 'mid', to: 'low', x0: -6, z0: 10, x1: -6, z1: 11.4, width: 2, open: true },
  ]),
  doorways: freeze([]),
  windows: freeze([]),
  bounds: freeze({ minX: -20, maxX: 22, minZ: -8, maxZ: 30 }),
  frontDoor: freeze({ x: 0, z: 21.4, faces: 'south', arrive: freeze({ x: 0, z: 24, yaw: 0 }) }),
  start: 'low',
};
const STACK = freeze({ ...base, stack: freeze({ climb: 0.45 }), maxGrade: 0.7 });
const NOCAP = freeze({ ...base, stack: freeze({ climb: 0.45 }) });
const PLAIN = freeze({ ...base }); // the same rooms with no stack: the old highest-wins ground

const area = () => H.houseArea(STACK);

describe('stacked floors are opt-in', () => {
  it('the Old House spec and a plain plan have no stack, no cap and no ceilings', () => {
    expect(Object.keys(H.houseGroundSpec())).toEqual(['base', 'strips', 'discs', 'ceilings']);
    expect(H.houseGroundSpec().ceilings).toEqual([]);
    expect(Object.keys(H.houseGroundSpec(PLAIN))).toEqual(['base', 'strips', 'discs', 'ceilings']);
  });
  it('the Old House colliders carry no spans', () => {
    expect(H.houseColliders().every((c) => c.y0 === undefined && c.y1 === undefined)).toBe(true);
    expect(H.houseColliders(PLAIN).every((c) => c.y0 === undefined)).toBe(true);
  });
  it('a plain ground has no focus; the flat ground has none either', () => {
    expect(FLAT_GROUND.focus).toBeUndefined();
    expect(H.houseArea(PLAIN).ground.focus).toBeUndefined();
    expect(area().ground.focus).toBeTypeOf('function');
  });
  it('the old rule: with no stack the higher floor wins over the lower one', () => {
    const g = H.houseArea(PLAIN).ground;
    expect(g.y(8, 5)).toBeCloseTo(2.8, 6);
    expect(g.ceil(8, 5)).toBe(Infinity);
  });
});

describe('the floor she stands on', () => {
  it('under a floor she reads the lower one; on it the upper one; with no focus yet the highest', () => {
    const { ground } = area();
    expect(ground.y(5, 5)).toBeCloseTo(2.8, 6); // before her first step: the plain rule
    ground.focus(0, 5, 5);
    expect(ground.y(5, 5)).toBeCloseTo(0, 6);
    ground.focus(2.8, 5, 5);
    expect(ground.y(5, 5)).toBeCloseTo(2.8, 6);
    ground.focus(0.85, -5, 5);
    expect(ground.y(-5, 5)).toBeCloseTo(0.85, 6); // a room with nothing over or under it
    expect(ground.y(5, 5)).toBeCloseTo(0, 6); // the upper floor is overhead: not hers
  });
  it('a lawn spot under no floor reads the lawn whatever floor she is on', () => {
    const { ground } = area();
    ground.focus(2.8, 5, 5);
    expect(ground.y(0, 16)).toBeCloseTo(0, 6);
  });
  it('the ceiling over the lower room is hers only from below', () => {
    const { ground } = area();
    ground.focus(0, 5, 5);
    expect(ground.ceil(5, 5)).toBeCloseTo(2.8 - STACK_SLAB, 6);
    ground.focus(2.8, 5, 5);
    expect(ground.ceil(5, 5)).toBe(Infinity);
  });
  it('the derived ceilings stand where a room lies over a lower one, and over the flight where it is a metre up', () => {
    const spec = H.houseGroundSpec(STACK);
    const xs = spec.ceilings.map((c) => c.x0).sort((a, b) => a - b);
    expect(xs.length).toBeGreaterThanOrEqual(2);
    expect(spec.ceilings.every((c) => c.y > 1.8)).toBe(true);
    expect(validateGround(spec)).toEqual([]);
  });
  it('the camera ground: under a floor it reads as she does (the camera may sit under it), else every floor stops the camera', () => {
    const a = area(); // resets the plan's cell
    const floor = H.houseFloorGround(STACK);
    a.ground.focus(0, 5, 5); // she is in the lower room, under the upper floor
    expect(floor.y(5, 5)).toBeCloseTo(0, 6);
    expect(floor.y(11, 2)).toBeCloseTo(0, 6); // the camera swung out under the other upper room: still her ceiling
    expect(floor.ceil(11, 2)).toBeCloseTo(2.8 - STACK_SLAB, 6);
    expect(floor.y(-5, 5)).toBeCloseTo(0.85, 6); // a floor over nothing of hers still stops the camera
    a.ground.focus(0.85, -5, 5); // she is on the west floor: nothing over her
    expect(floor.y(5, 5)).toBeCloseTo(2.8, 6); // the camera never dips under a floor that is not over her
    expect(floor.ceil(5, 5)).toBe(Infinity);
    a.ground.focus(0, 0, 16); // on the lawn
    expect(floor.y(5, 5)).toBeCloseTo(2.8, 6);
    expect(floor.y(0, 5)).toBeCloseTo(0.85, 6);
  });
  it('the main ground and the camera ground share the one cell', () => {
    const a = area();
    const floor = H.houseFloorGround(STACK);
    a.ground.focus(0, 5, 5);
    expect(floor.focusY()).toBe(0);
  });
});

describe('stairs and levels on a stacked ground', () => {
  it('a 3 m flight rising 1.95 m is a stair with the plan\'s cap and a problem without it', () => {
    expect(validateGround(H.houseGroundSpec(STACK))).toEqual([]);
    expect(validateGround(H.houseGroundSpec(NOCAP)).some((p) => p.includes('1 in 3'))).toBe(true);
    expect(H.houseGroundSpec(STACK).maxGrade).toBe(0.7);
    expect(1.95 / 3).toBeGreaterThan(MAX_PATH_GRADE);
  });
  it('she climbs the short flight from the west floor to the upper floor, and her floor follows', () => {
    const a = area();
    const camera = new THREE.PerspectiveCamera();
    const player = createPlayer(camera, { addEventListener() {} });
    const cat = buildCat('tabby');
    cat.position.set(-3, a.ground.y(-3, 5), 5);
    player.setAvatar(cat, 3.5);
    player.setGround(a.ground);
    player.enable();
    player.addOrbit(-Math.PI / 0.0045, 0); // yaw so that a touch of {x: 0, z: -1} walks +z; turn to walk +x below
    player.setTouchMove({ x: 1, z: 0, mag: 1 });
    const seen = new Set();
    for (let f = 0; f < 12 * 60; f++) {
      player.update(1 / 60, a.colliders, a.bounds, a.waters);
      seen.add(Math.round(cat.position.y * 100) / 100);
    }
    // wherever the touch walked her, she never fell through or jumped a floor: the heights she read are the floors'
    const ys = [...seen].sort((p, q) => p - q);
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeLessThan(0.3);
    expect(Math.abs(cat.position.y - a.ground.y(cat.position.x, cat.position.z))).toBeLessThan(1e-9);
    expect(a.ground.focusY()).toBeCloseTo(cat.position.y, 9); // the player writes her floor each frame (player.js)
  });
  it('walking the flight by steps: every step is legal and her height follows the flight up to the upper floor', () => {
    const { ground } = area();
    let x = -3;
    ground.focus(0.85, x, 5);
    let guard = 0;
    while (x < 6 && guard++ < 400) {
      const nx = x + 0.05;
      expect(ground.canStep(x, 5, nx, 5), `at ${x}`).toBe(true);
      x = nx;
      ground.focus(ground.y(x, 5), x, 5);
    }
    expect(ground.y(x, 5)).toBeCloseTo(2.8, 6);
    // and back down
    guard = 0;
    while (x > -3 && guard++ < 400) {
      const nx = x - 0.05;
      expect(ground.canStep(x, 5, nx, 5), `back at ${x}`).toBe(true);
      x = nx;
      ground.focus(ground.y(x, 5), x, 5);
    }
    expect(ground.y(x, 5)).toBeCloseTo(0.85, 6);
  });
  it('from the lower room she cannot step onto the floor over it: the floor over her is a ceiling, and the rim is a wall', () => {
    const { ground } = area();
    ground.focus(0, 5, 5);
    // walking east along z = 5 under the upper rooms: always the lower floor
    for (let x = 3.2; x < 12.8; x += 0.2) {
      expect(ground.canStep(x, 5, x + 0.2, 5)).toBe(true);
      expect(ground.y(x, 5)).toBeCloseTo(0, 6);
    }
    // and from the lawn she cannot step up onto the middle floor's wall feet or the west room: a rim
    ground.focus(0, 0, 16);
    expect(ground.canStep(-6, 11.6, -6, 9.9)).toBe(true); // the flight down/up is a path
    expect(ground.canStep(-3, 11, -3, 9)).toBe(false); // the west room's south edge from the yard: a wall
  });
  it('the level drawing hands the stacked zone lookup her floor height', () => {
    const calls = [];
    const wing = { zoneAt: (x, z, y) => { calls.push(y); return y > 2 ? 'zu' : 'zl'; }, isWing: (id) => id === 'zu' || id === 'zl', outdoors: () => false, joins: [], near: 5, leave: 6 };
    const drawing = createLevelDrawing(new THREE.Scene(), { levels: base.levels, links: [], start: 'low', wing });
    drawing.update(2.8, 5, 5, 5, 5);
    drawing.update(0, 5, 5, 5, 5);
    expect(calls).toEqual([2.8, 0]);
    expect(drawing.current).toBe('zl');
  });
});

describe('walls of the other floors do not hold her', () => {
  const rows = H.houseColliders(STACK);
  it('every wall row carries a span; a wall over a lower room starts at its base, one over nothing at -Infinity', () => {
    const wall = rows.filter((c) => c.level);
    expect(wall.every((c) => c.y0 !== undefined && c.y1 !== undefined)).toBe(true);
    const over = wall.filter((c) => c.level === 'up');
    expect(over.every((c) => c.y0 === 2.8 - 0.3)).toBe(true); // all of the upper walls stand over the lower room
    const west = wall.filter((c) => c.level === 'mid');
    expect(west.every((c) => c.y0 === -Infinity)).toBe(true);
    const under = wall.filter((c) => c.level === 'low');
    expect(under.every((c) => c.y0 === -Infinity)).toBe(true);
  });
  it('on the upper floor the lower room\'s walls are held aside; in the lower room the upper ones are', () => {
    const live = rows.map((c) => ({ ...c }));
    const total = live.length;
    const stack = createStackColliders(live);
    stack.update(2.8);
    expect(live.some((c) => c.level === 'low')).toBe(false);
    expect(live.some((c) => c.level === 'up')).toBe(true);
    stack.update(0);
    expect(live.some((c) => c.level === 'up')).toBe(false);
    expect(live.some((c) => c.level === 'low')).toBe(true);
    stack.update(0.85);
    expect(live.some((c) => c.level === 'mid')).toBe(true);
    stack.dispose();
    expect(live.length).toBe(total);
  });
  it('rows without a span (posts, gates, the lawn\'s flues) always stay', () => {
    const live = [...rows.map((c) => ({ ...c })), { x: 0, z: 0, r: 0.3 }, { x: 4, z: 4, r: 0.3, level: 'low' }];
    const stack = createStackColliders(live);
    for (const fy of [0, 0.85, 2.8, 4]) {
      stack.update(fy);
      expect(live.filter((c) => c.y0 === undefined).length).toBe(2);
    }
    stack.dispose();
  });
  it('the live list is changed in place (the walk reads the one array) and a floor that repeats changes nothing', () => {
    const live = rows.map((c) => ({ ...c }));
    const ref = live;
    const stack = createStackColliders(live);
    stack.update(0);
    expect(live).toBe(ref);
    const n = live.length;
    stack.update(0);
    expect(live.length).toBe(n);
    stack.update(Infinity); // no floor yet: nothing moves
    expect(live.length).toBe(n);
  });
  it('a cat in the lower room walks through the footprint of the upper walls; on the upper floor the lower walls are no wall', () => {
    const a = area();
    const camera = new THREE.PerspectiveCamera();
    const player = createPlayer(camera, { addEventListener() {} });
    const cat = buildCat('tabby');
    const live = a.colliders; // the plan's own rows are the live list here
    const stack = createStackColliders(live);
    // the upper rooms' shared wall at x = 8 (over | over2) is a wall on the upper floor only
    cat.position.set(6, 0, 2);
    player.setAvatar(cat, 3.5);
    player.setGround(a.ground);
    player.enable();
    a.ground.focus(0, 6, 2);
    stack.update(0);
    player.addOrbit(-Math.PI / 0.0045, 0);
    const walkEast = () => {
      player.setTouchMove({ x: -1, z: 0, mag: 1 });
      for (let f = 0; f < 3 * 60; f++) { player.update(1 / 60, live, a.bounds, a.waters); stack.update(a.ground.focusY()); }
      player.setTouchMove({ x: 0, z: 0, mag: 0 });
    };
    walkEast();
    expect(cat.position.x).toBeGreaterThan(8.8); // she passed under the upper wall line at x = 8 (the lower room has none there)
    expect(cat.position.x).toBeLessThan(13);
    stack.dispose();
  });
});

describe('the sections of a stacked plan', () => {
  it('a wall\'s outer side looks for a room of its own level (rooms of other levels lie under it)', () => {
    const secs = H.houseSections(STACK);
    const piece = secs.filter((s) => s.owner === 'over' && s.side === 'e' && s.kind === 'wall');
    // over's east wall (x = 8, z 0..10): the first third faces over2 (same level, so inside), the rest the open air
    const facing = piece.map((s) => ({ z: (s.z0 + s.z1) / 2, outer: s.outer }));
    expect(facing.some((f) => f.z < 5 && f.outer === false)).toBe(true);
    expect(facing.some((f) => f.z > 5 && f.outer === true)).toBe(true);
  });
  it('a plan with its rooms side by side gives the same answers as ever (the Old House)', () => {
    const secs = H.houseSections(H.OLD_HOUSE_PLAN);
    expect(secs.some((s) => s.outer)).toBe(true);
    expect(secs.some((s) => !s.outer)).toBe(true);
  });
});

describe('the drawing of a stacked plan', () => {
  it('a room over another has an underside (its ceiling below); one over nothing has none', () => {
    const scene = new THREE.Scene();
    build(scene, { plan: STACK });
    const tri = (sc, name) => sc.getObjectByName(name).geometry.index.count / 3;
    const plain = new THREE.Scene();
    build(plain, { plan: PLAIN });
    expect(tri(scene, 'houseFloor:over')).toBeGreaterThan(tri(plain, 'houseFloor:over'));
    expect(tri(scene, 'houseFloor:west')).toBe(tri(plain, 'houseFloor:west'));
    expect(tri(scene, 'houseFloor:under')).toBe(tri(plain, 'houseFloor:under'));
  });
});
