import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createTouchPlay } from '../src/board/touchplay.js';
import { createRoles, createMarks, createSpotter, spotterOn, SPOT_MS, SPOT_FADE_MS, SPOT_MAX } from '../src/board/spotter.js';
import { worldToScreen } from '../src/board/screenmath.js';
import { readSource } from './helpers/readsrc.js';

const W = 1920;
const H = 1080;
function cam() {
  const c = new THREE.PerspectiveCamera(50, W / H, 0.1, 400);
  c.position.set(0, 8, 10);
  c.lookAt(0, 3, 0);
  c.updateMatrixWorld(true);
  c.updateProjectionMatrix();
  return c;
}

function rig({ spotterOn: on = true } = {}) {
  const listeners = {};
  const root = { addEventListener: (t, fn) => { (listeners[t] ||= []).push(fn); } };
  const wrap = { contains: () => true, classList: { contains: () => false } };
  const stick = [];
  const orbit = [];
  const draws = [];
  const squirrel = { type: 'squirrel', group: { position: { x: 2, y: 0, z: -3 } } };
  const sess = {
    areaData: { bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }, colliders: [], waters: [] },
    ground: null, cat: { position: new THREE.Vector3(0, 0, 0) }, critters: { list: [squirrel] }, lookAt: null,
  };
  const player = { setTouchMove: (v) => stick.push(v), addOrbit: (dx, dy) => orbit.push([dx, dy]), yaw: 0, inputYaw: null, perchY: 0 };
  let t = 0;
  const walk = { player, session: sess, camera: cam(), act: () => {} };
  const spotter = on ? createSpotter({ getWalk: () => walk, size: () => ({ w: W, h: H }), now: () => t, raf: () => 1, draw: (m) => draws.push(m) }) : undefined;
  const tp = createTouchPlay({ root, wrap, getWalk: () => walk, onZoom: () => {}, size: () => ({ w: W, h: H }), flipped: () => false, now: () => t, raf: () => 1, caf: () => {}, spotter });
  const fire = (type, touches) => {
    const e = { type, changedTouches: touches.map(([id, x, y]) => ({ identifier: id, clientX: x, clientY: y, target: { closest: () => null } })), preventDefault: vi.fn(), stopPropagation: vi.fn() };
    for (const fn of listeners[type] || []) fn(e);
    return e;
  };
  const sq = worldToScreen({ x: 2, y: 0.25, z: -3 }, walk.camera, W, H);
  return { tp, fire, stick, orbit, draws, spotter, sess, walk, squirrel, sq, advance: (ms) => { t += ms; }, tick: () => tp.tick() };
}

describe('Board spotter: who steers', () => {
  it('the first finger steers and every other is a spotter', () => {
    const r = createRoles();
    expect(r.down(1)).toBe('steerer');
    expect(r.down(2)).toBe('spotter');
    expect(r.down(3)).toBe('spotter');
    expect(r.roleOf(1)).toBe('steerer');
    expect(r.roleOf(2)).toBe('spotter');
  });

  it('when the lead lifts the next finger to land steers; a finger already down stays a spotter', () => {
    const r = createRoles();
    r.down(1); r.down(2);
    r.up(1);
    expect(r.steerer).toBeNull();
    expect(r.roleOf(2)).toBe('spotter');
    expect(r.down(3)).toBe('steerer');
    expect(r.roleOf(2)).toBe('spotter');
  });

  it('the joystick owns the move source: every finger is a spotter', () => {
    const r = createRoles();
    r.setJoystick(true);
    expect(r.down(1)).toBe('spotter');
    r.setJoystick(false);
    expect(r.down(2)).toBe('steerer');
  });

  it('the flag reads ?spotter=1 only', () => {
    expect(spotterOn('?spotter=1')).toBe(true);
    expect(spotterOn('?a=1&spotter=1')).toBe(true);
    expect(spotterOn('')).toBe(false);
    expect(spotterOn('?spotter=0')).toBe(false);
  });
});

describe('Board spotter: ring lifetime', () => {
  it('a ring stays 6 s at full strength, fades over the last second, then goes', () => {
    const m = createMarks();
    m.add('critter', { x: 0, y: 0, z: 0 }, 0.2, 1000);
    const ring = () => m.live(now)[0];
    let now = 1000 + SPOT_MS - SPOT_FADE_MS - 1;
    expect(m.alpha(ring(), now)).toBe(1);
    now = 1000 + SPOT_MS - SPOT_FADE_MS / 2;
    expect(m.alpha(ring(), now)).toBeCloseTo(0.5, 5);
    now = 1000 + SPOT_MS;
    expect(m.live(now)).toHaveLength(0);
  });

  it('only a few rings at once: a new one takes the oldest\'s place', () => {
    const m = createMarks();
    for (let i = 0; i <= SPOT_MAX; i++) m.add('ground', { x: i, y: 0, z: 0 }, 0, i);
    expect(m.live(10).map((x) => x.pos.x)).toEqual([1, 2, 3]);
  });
});

describe('Board spotter: the fingers', () => {
  it('a second finger tapping a critter rings it for 6 s and the cat looks at it; the steerer is not touched', () => {
    const r = rig();
    r.fire('touchstart', [[1, 400, 300]]); // the steerer holds
    r.advance(400);
    r.tick();
    expect(r.tp.leading).toBe(true);
    const sticks = r.stick.length;
    r.fire('touchstart', [[2, r.sq.x, r.sq.y]]);
    r.advance(80);
    r.fire('touchend', [[2, r.sq.x, r.sq.y]]);
    expect(r.spotter.marks.live(0).length).toBe(1);
    expect(r.sess.lookAt).toMatchObject({ x: 2, z: -3 });
    expect(r.draws.at(-1)).toHaveLength(1);
    expect(r.draws.at(-1)[0].kind).toBe('critter');
    expect(r.tp.leading).toBe(true); // still leading
    expect(r.stick.length).toBe(sticks); // nothing taken off or put on the stick
    expect(r.stick.includes(null)).toBe(false);
    expect(r.orbit).toHaveLength(0); // a second finger is not the camera
    expect(r.spotter.marks.live(480 + SPOT_MS - 1)).toHaveLength(1);
    expect(r.spotter.marks.live(480 + SPOT_MS + 1)).toHaveLength(0);
  });

  it('a spotter tap on open ground puts a ground ring and sends no one walking', () => {
    const r = rig();
    r.fire('touchstart', [[1, 400, 300]]);
    r.advance(400);
    r.tick();
    r.fire('touchstart', [[2, 960, 800]]);
    r.advance(60);
    r.fire('touchend', [[2, 960, 800]]);
    expect(r.draws.at(-1)[0].kind).toBe('ground');
    expect(r.tp.routing).toBe(false);
    expect(r.tp.leading).toBe(true);
  });

  it('a spotter that lifts or is cancelled never stops the lead', () => {
    const r = rig();
    r.fire('touchstart', [[1, 400, 300]]);
    r.advance(400);
    r.tick();
    r.fire('touchstart', [[2, 900, 800]]);
    r.fire('touchcancel', [[2, 900, 800]]);
    expect(r.tp.leading).toBe(true);
    expect(r.spotter.marks.live(0)).toHaveLength(0); // a cancelled touch is not a tap
  });

  it('the lead lifting while a spotter holds: the spotter does not take over, a new finger steers', () => {
    const r = rig();
    r.fire('touchstart', [[1, 400, 300]]);
    r.fire('touchstart', [[2, 900, 800]]);
    r.fire('touchend', [[1, 400, 300]]);
    r.advance(400);
    r.tick();
    expect(r.tp.leading).toBe(false);
    r.fire('touchstart', [[3, 500, 300]]);
    r.advance(400);
    r.tick();
    expect(r.tp.leading).toBe(true);
    expect(r.tp.roles.steerer).toBe(3);
  });
});

describe('Board spotter: nothing without the flag, nothing outside the Board', () => {
  it('without the spotter dependency a second finger is the camera, as before', () => {
    const r = rig({ spotterOn: false });
    r.fire('touchstart', [[1, 400, 300]]);
    r.fire('touchstart', [[2, 900, 800]]);
    r.fire('touchmove', [[2, 930, 810]]);
    expect(r.orbit.length).toBeGreaterThan(0);
    expect(r.sess.lookAt).toBeNull();
  });

  it('only the Board build loads it: nothing else imports the module', () => {
    for (const f of ['src/main.js', 'src/ui/touchui.js', 'src/touchinput.js']) expect(readSource(f)).not.toMatch(/spotter/i);
    expect(readSource('src/board/boot.js')).toMatch(/spotterOn\(location\.search\)/);
  });
});
