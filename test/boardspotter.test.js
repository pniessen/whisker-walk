import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createTouchPlay } from '../src/board/touchplay.js';
import { createRoles, createMarks, createTrail, TRAIL_MS, TRAIL_MAX, createSpotter, spotterOn, SPOT_MS, SPOT_FADE_MS, SPOT_MAX } from '../src/board/spotter.js';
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
  const trails = [];
  const squirrel = { type: 'squirrel', group: { position: { x: 2, y: 0, z: -3 } } };
  const sess = {
    areaData: { bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }, colliders: [], waters: [] },
    ground: null, cat: { position: new THREE.Vector3(0, 0, 0) }, critters: { list: [squirrel] }, lookAt: null,
  };
  const player = { setTouchMove: (v) => stick.push(v), addOrbit: (dx, dy) => orbit.push([dx, dy]), yaw: 0, inputYaw: null, perchY: 0 };
  let t = 0;
  const walk = { player, session: sess, camera: cam(), act: () => {} };
  const spotter = on ? createSpotter({ getWalk: () => walk, size: () => ({ w: W, h: H }), now: () => t, raf: () => 1, draw: (m) => draws.push(m), drawTrail: (d) => trails.push(d) }) : undefined;
  const tp = createTouchPlay({ root, wrap, getWalk: () => walk, onZoom: () => {}, size: () => ({ w: W, h: H }), flipped: () => false, now: () => t, raf: () => 1, caf: () => {}, spotter, joystickZone: (x, w) => x < w * 0.4 });
  const fire = (type, touches) => {
    const e = { type, changedTouches: touches.map(([id, x, y]) => ({ identifier: id, clientX: x, clientY: y, target: { closest: () => null } })), preventDefault: vi.fn(), stopPropagation: vi.fn() };
    for (const fn of listeners[type] || []) fn(e);
    return e;
  };
  const sq = worldToScreen({ x: 2, y: 0.25, z: -3 }, walk.camera, W, H);
  return { tp, fire, stick, orbit, draws, trails, spotter, sess, walk, squirrel, sq, advance: (ms) => { t += ms; }, tick: () => tp.tick() };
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

describe('Board spotter: the joystick steers, outside fingers help', () => {
  const held = () => {
    const r = rig();
    r.tp.setMode('joystick');
    r.fire('touchstart', [[1, 200, 600]]); // the stick finger, inside the left 40%
    return r;
  };
  it('a finger outside the joystick zone is a spotter: taken here, rings the squirrel, stick untouched', () => {
    const r = held();
    const e = r.fire('touchstart', [[2, r.sq.x, r.sq.y]]);
    expect(e.stopPropagation).toHaveBeenCalled();
    r.advance(80);
    r.fire('touchend', [[2, r.sq.x, r.sq.y]]);
    expect(r.spotter.marks.live(0)).toHaveLength(1);
    expect(r.draws.at(-1)[0].kind).toBe('critter');
    expect(r.stick).toHaveLength(0); // this layer never touches the stick in joystick mode
    expect(r.orbit).toHaveLength(0);
  });
  it('the stick finger and fingers in its zone are left alone for touchui.js', () => {
    const r = rig();
    r.tp.setMode('joystick');
    const a = r.fire('touchstart', [[1, 200, 600]]);
    expect(a.stopPropagation).not.toHaveBeenCalled();
    const b = r.fire('touchstart', [[2, 300, 700]]); // a second finger in the zone
    expect(b.stopPropagation).not.toHaveBeenCalled();
    const c = r.fire('touchend', [[1, 200, 600]]);
    expect(c.stopPropagation).not.toHaveBeenCalled();
  });
  it('with no stick held, an outside finger goes to touchui.js (it orbits as on a phone)', () => {
    const r = rig();
    r.tp.setMode('joystick');
    expect(r.fire('touchstart', [[5, 1200, 500]]).stopPropagation).not.toHaveBeenCalled();
  });
  it('after the stick lifts the next outside finger is no longer a spotter', () => {
    const r = held();
    r.fire('touchend', [[1, 200, 600]]);
    expect(r.fire('touchstart', [[3, 1200, 500]]).stopPropagation).not.toHaveBeenCalled();
  });
  it('without the flag nothing is taken in joystick mode', () => {
    const r = rig({ spotterOn: false });
    r.tp.setMode('joystick');
    r.fire('touchstart', [[1, 200, 600]]);
    expect(r.fire('touchstart', [[2, 1200, 500]]).stopPropagation).not.toHaveBeenCalled();
  });
});

describe('Board spotter: things', () => {
  const bench = { x: -3, z: -4, y: 0.58, kind: 'furniture' };
  const gated = { x: 6, z: -4, y: 1, kind: 'tree', requires: 'sure-claws' };
  const withThings = (r) => { r.sess.areaId = 'park'; r.sess.areaData.perches = [bench, gated]; r.sess.areaData.pois = [{ x: 0, z: -6 }]; r.sess.critters = { list: [] }; };
  it('a spotter tap on a bench names it, and the walk\'s own pick list does not include things', async () => {
    const { pickables } = await import('../src/board/pick.js');
    const r = rig();
    withThings(r);
    expect(pickables(r.sess).some((p) => p.kind === 'thing')).toBe(false);
    const things = pickables(r.sess, { things: true }).filter((p) => p.kind === 'thing');
    expect(things.some((p) => p.ref === bench)).toBe(true);
    expect(things.some((p) => p.ref === gated)).toBe(false); // a skill-gated perch is not leaked
    const s = worldToScreen({ x: -3, y: 0.58 + 0.4, z: -4 }, r.walk.camera, W, H);
    r.fire('touchstart', [[1, 400, 300]]);
    r.fire('touchstart', [[2, s.x, s.y]]);
    r.advance(60);
    r.fire('touchend', [[2, s.x, s.y]]);
    expect(r.draws.at(-1)[0].kind).toBe('thing');
    expect(r.sess.lookAt).toMatchObject({ x: -3, z: -4 });
  });
  it('a tap by the steerer on a bench is still just a walk (nothing picks things)', () => {
    const src = readSource('src/board/touchplay.js');
    expect(src).not.toMatch(/things:\s*true/);
  });
  it('the place\'s hiding spots are not things', () => {
    expect(readSource('src/board/pick.js')).not.toMatch(/foundwear|FIND_SPOTS/);
  });
  it('gates come from the place\'s gateway table', async () => {
    const { endsFor } = await import('../src/gateways.js');
    expect(Array.isArray(endsFor('park'))).toBe(true);
  });
});

describe('Board spotter: the drawn trail', () => {
  it('dots a half-metre apart, at most 40, each gone after 8 s with the last second fading', () => {
    const t = createTrail();
    expect(t.add({ x: 0, z: 0 }, 0)).toBe(true);
    expect(t.add({ x: 0.2, z: 0 }, 1)).toBe(false);
    for (let i = 1; i <= TRAIL_MAX + 5; i++) t.add({ x: i, z: 0 }, 10);
    expect(t.live(10)).toHaveLength(TRAIL_MAX);
    const d = t.live(10)[0];
    expect(t.alpha(d, 10 + TRAIL_MS - 1000)).toBe(1);
    expect(t.alpha(d, 10 + TRAIL_MS - 500)).toBeCloseTo(0.5, 5);
    expect(t.live(10 + TRAIL_MS)).toHaveLength(0);
  });
  it('a spotter drag lays a trail, draws it, and is not a tap; the steerer keeps leading', () => {
    const r = rig();
    r.fire('touchstart', [[1, 400, 300]]);
    r.advance(400);
    r.tick();
    const sticks = r.stick.length;
    r.fire('touchstart', [[2, 900, 700]]);
    for (let i = 1; i <= 8; i++) { r.advance(30); r.fire('touchmove', [[2, 900 + i * 60, 700]]); }
    r.fire('touchend', [[2, 1380, 700]]);
    expect(r.spotter.trail.live(r.spotter.trail.live(0).length ? 300 : 0).length).toBeGreaterThan(2);
    expect(r.trails.at(-1).length).toBeGreaterThan(2);
    expect(r.spotter.marks.live(300)).toHaveLength(0); // no ring: a drag is not a tap
    expect(r.tp.leading).toBe(true);
    expect(r.stick.length).toBe(sticks);
    expect(r.stick.includes(null)).toBe(false);
    expect(r.orbit).toHaveLength(0);
  });
  it('a drag by the joystick mode\'s outside finger lays a trail too; it fades out and is cleared on reset', () => {
    const r = rig();
    r.tp.setMode('joystick');
    r.fire('touchstart', [[1, 200, 600]]);
    r.fire('touchstart', [[2, 900, 700]]);
    for (let i = 1; i <= 6; i++) { r.advance(30); r.fire('touchmove', [[2, 900 + i * 60, 700]]); }
    expect(r.trails.at(-1).length).toBeGreaterThan(2);
    r.advance(TRAIL_MS + 10);
    r.spotter.refresh();
    expect(r.trails.at(-1)).toHaveLength(0);
    r.fire('touchmove', [[2, 1400, 700]]);
    r.tp.reset();
    expect(r.spotter.trail.live(0)).toHaveLength(0);
  });
  it('nothing is saved or sent', () => {
    const src = readSource('src/board/spotter.js');
    expect(src).not.toMatch(/localStorage|fetch\(|XMLHttpRequest|sendBeacon|supabase/i);
  });
});
