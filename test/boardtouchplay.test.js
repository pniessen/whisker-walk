import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { fingerLead, screenToGround, worldToScreen, stickFor, worldDirection, NEAR_DEAD_PX } from '../src/board/screenmath.js';
import { planRoute, createFollower } from '../src/board/route.js';
import { createTouchPlay, BOARD_TAP_PX, TAP_MS, IDLE_STOP_MS, PING_MS, REPLAN_S } from '../src/board/touchplay.js';
import { pickables, pickAt } from '../src/board/pick.js';
import { boardWalk } from '../src/board/boot.js';
import { createPlayer } from '../src/player.js';
import { createPieceTracker, CONFIRM_MS, DROP_MS } from '../src/board/pieces.js';
import { classifyTouch, isStalkMag } from '../src/touchinput.js';

const W = 1920;
const H = 1080;
// A camera behind the cat (+z) and above, looking at the origin: yaw 0 in the walk's terms.
function cam() {
  const c = new THREE.PerspectiveCamera(50, W / H, 0.1, 400);
  c.position.set(0, 8, 10);
  c.lookAt(0, 3, 0); // the top of the screen is sky
  c.updateMatrixWorld(true);
  c.updateProjectionMatrix();
  return c;
}

describe('Board touch: screen and ground', () => {
  it('a point on the ground goes to the screen and back', () => {
    const c = cam();
    const s = worldToScreen({ x: 3, y: 0, z: -4 }, c, W, H);
    const g = screenToGround(s.x, s.y, W, H, c);
    expect(g.x).toBeCloseTo(3, 4);
    expect(g.z).toBeCloseTo(-4, 4);
  });

  it('the horizon is not a place', () => {
    expect(screenToGround(W / 2, 0, W, H, cam())).toBeNull();
  });

  it('the ground height is read back, for a slope', () => {
    const c = cam();
    const s = worldToScreen({ x: 1, y: 1, z: -2 }, c, W, H);
    const g = screenToGround(s.x, s.y, W, H, c, (x, z) => 1, 1);
    expect(g.x).toBeCloseTo(1, 4);
    expect(g.z).toBeCloseTo(-2, 4);
    expect(g.y).toBe(1);
  });

  it('a finger above the cat leads it away from the camera, one below leads it toward the camera', () => {
    const cat = { x: 960, y: 540 };
    const up = fingerLead(cat, { x: 960, y: 200 }, W, H);
    expect(up.z).toBeLessThan(0);
    expect(Math.abs(up.x)).toBeLessThan(1e-9);
    expect(fingerLead(cat, { x: 960, y: 900 }, W, H).z).toBeGreaterThan(0);
    expect(fingerLead(cat, { x: 1500, y: 540 }, W, H).x).toBeGreaterThan(0);
  });

  it('a finger on the cat is still, one close is a stalk, one far is full speed', () => {
    const cat = { x: 960, y: 540 };
    expect(fingerLead(cat, { x: 960 + NEAR_DEAD_PX - 1, y: 540 }, W, H).mag).toBe(0);
    expect(isStalkMag(fingerLead(cat, { x: 960 + NEAR_DEAD_PX + 8, y: 540 }, W, H).mag)).toBe(true);
    expect(fingerLead(cat, { x: 1900, y: 540 }, W, H).mag).toBe(1);
  });

  it('stickFor undoes the walk\'s own turn, at any camera yaw', () => {
    for (const yaw of [0, 0.7, -2.1, 3]) {
      const stick = stickFor(3, -4, yaw, 1);
      const d = worldDirection(stick, yaw);
      expect(d.x).toBeCloseTo(0.6, 6);
      expect(d.z).toBeCloseTo(-0.8, 6);
    }
    expect(stickFor(0, 0, 1, 1).mag).toBe(0);
  });
});

// A flat map 40 by 40 with a wall of colliders across z = 0 from x = -20 to 8, so a way round exists at the east end.
function session({ wall = true, ground = null } = {}) {
  const colliders = [];
  if (wall) for (let x = -20; x <= 8; x += 1) colliders.push({ x, z: 0, r: 0.8 });
  return { areaData: { bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }, colliders, waters: [] }, ground, cat: { position: { x: -5, y: 0, z: 8 } } };
}

describe('Board touch: routes never leave the walkable ground', () => {
  it('goes round a wall the straight line would hit', () => {
    const way = planRoute(session(), { x: -5, z: 8 }, { x: -5, z: -8 });
    expect(way).not.toBeNull();
    expect(Math.max(...way.map((p) => p.x))).toBeGreaterThan(8);
    expect(way[way.length - 1].z).toBeLessThan(-6);
  });

  it('gives nothing for a place outside the map or far from any footing', () => {
    expect(planRoute(session(), { x: -5, z: 8 }, { x: 60, z: 8 })).toBeNull();
    expect(planRoute(session(), { x: -5, z: 8 }, { x: Number.NaN, z: 8 })).toBeNull();
  });

  it('gives nothing where a ledge is a wall (the ground says no step)', () => {
    const ground = { flat: false, canStep: (ax, az, bx, bz) => (az > 0) === (bz > 0) };
    expect(planRoute(session({ wall: false, ground }), { x: -5, z: 8 }, { x: -5, z: -8 })).toBeNull();
    expect(planRoute(session({ wall: false, ground }), { x: -5, z: 8 }, { x: 5, z: 12 })).not.toBeNull();
  });

  it('a tapped point inside a collider walks to the nearest footing, not into it', () => {
    const way = planRoute(session(), { x: -5, z: 8 }, { x: -5, z: 0 });
    expect(way).not.toBeNull();
    const end = way[way.length - 1];
    expect(Math.hypot(end.x + 5, end.z)).toBeGreaterThan(0.8);
  });

  it('the follower steers at the next point and ends near the end', () => {
    const f = createFollower([{ x: 0, z: -3 }, { x: 5, z: -3 }]);
    expect(worldDirection(f.step({ x: 0, z: 0 }, 0.4), 0.4).z).toBeLessThan(-0.99);
    expect(f.step({ x: 5, z: -3.2 }, 0)).toBeNull();
    const slow = createFollower([{ x: 0, z: -20 }], { slowM: 5 });
    expect(slow.step({ x: 0, z: -17 }, 0).mag).toBeLessThan(0.45);
    expect(slow.step({ x: 0, z: 0 }, 0).mag).toBe(1);
  });
});

describe('Board touch: tap against drag', () => {
  it('a Board tap may move 24 px, a phone\'s only 10', () => {
    expect(BOARD_TAP_PX).toBe(24);
    expect(classifyTouch(0, 100, 0, 0, 20, 0)).toBe('drag');
    expect(classifyTouch(0, 100, 0, 0, 20, 0, BOARD_TAP_PX)).toBe('tap');
    expect(classifyTouch(0, 100, 0, 0, 30, 0, BOARD_TAP_PX)).toBe('drag');
    expect(classifyTouch(0, 400, 0, 0, 2, 0, BOARD_TAP_PX)).toBe('drag');
  });
});

// ---- the controller, over fakes ------------------------------------------------------------------------------------
function rig({ sess = session(), mode, sound = () => {} } = {}) {
  const listeners = {};
  const root = { addEventListener: (t, fn) => { (listeners[t] ||= []).push(fn); } };
  const wrap = { contains: () => true, classList: { contains: () => false } };
  const stick = [];
  const orbit = [];
  const zoom = [];
  const acts = [];
  const rings = [];
  const player = { setTouchMove: (v) => stick.push(v), addOrbit: (dx, dy) => orbit.push([dx, dy]), stickYaw: 0, perchY: 0 };
  const camera = cam();
  const session0 = Object.assign(sess, { cat: { position: new THREE.Vector3(0, 0, 0) } });
  let t = 0;
  const walk = { player, session: session0, camera, act: (n) => acts.push(n) };
  let on = true;
  const tp = createTouchPlay({
    root, wrap, getWalk: () => (on ? walk : null), onZoom: (d) => zoom.push(d), size: () => ({ w: W, h: H }), flipped: () => false,
    now: () => t, raf: () => 1, caf: () => {}, ring: (x, y, k) => rings.push([x, y, k]), sound,
  });
  if (mode) tp.setMode(mode);
  const fire = (type, touches, target = { closest: () => null }) => {
    const e = { type, changedTouches: touches.map(([id, x, y]) => ({ identifier: id, clientX: x, clientY: y, target })), preventDefault: vi.fn(), stopPropagation: vi.fn() };
    for (const fn of listeners[type] || []) fn(e);
    return e;
  };
  return { tp, fire, stick, orbit, zoom, acts, rings, walk, player, advance: (ms) => { t += ms; }, off: () => { on = false; } };
}

describe('Board touch: the controller', () => {
  it('a held finger leads: the cat walks toward it, and lifting stops it', () => {
    const r = rig();
    const e = r.fire('touchstart', [[1, 960, 100]]);
    expect(e.stopPropagation).toHaveBeenCalled(); // the phone controls never see it
    r.advance(TAP_MS + 10);
    r.tp.tick();
    const v = r.stick.at(-1);
    expect(v.z).toBeLessThan(-0.5); // the finger is above the cat on the screen: toward -z
    r.fire('touchend', [[1, 960, 100]]);
    expect(r.stick.at(-1)).toBeNull();
    expect(r.acts).toEqual([]);
  });

  it('a finger that has only just landed does not move the cat (it may be a tap)', () => {
    const r = rig();
    r.fire('touchstart', [[1, 960, 100]]);
    r.advance(50);
    r.tp.tick();
    expect(r.stick).toEqual([]);
  });

  it('a finger that drags past the Board threshold leads at once; one that wobbles within it does not', () => {
    const r = rig();
    r.fire('touchstart', [[1, 960, 300]]);
    r.fire('touchmove', [[1, 970, 310]]);
    r.advance(30);
    r.tp.tick();
    expect(r.stick).toEqual([]);
    r.fire('touchmove', [[1, 960, 300 - BOARD_TAP_PX - 2]]);
    r.tp.tick();
    expect(r.tp.leading).toBe(true);
  });

  it('a tap 20 px off its landing still walks there; the cat follows a route and stops at the end', () => {
    const r = rig({ sess: session({ wall: false }) });
    const target = worldToScreen({ x: 4, y: 0, z: -6 }, r.walk.camera, W, H);
    r.fire('touchstart', [[1, target.x, target.y]]);
    r.advance(100);
    r.fire('touchend', [[1, target.x + 20, target.y]]);
    expect(r.rings.at(-1)[2]).toBe('go');
    expect(r.tp.routing).toBe(true);
    r.tp.tick();
    const v = r.stick.at(-1);
    expect(v.x).toBeGreaterThan(0);
    expect(v.z).toBeLessThan(0);
    r.walk.session.cat.position.set(4, 0, -6);
    r.tp.tick();
    expect(r.stick.at(-1)).toBeNull();
    expect(r.tp.routing).toBe(false);
  });

  it('a tap on a place the cat cannot reach does nothing but a faint ring', () => {
    const ground = { flat: false, y: () => 0, canStep: (ax, az, bx, bz) => (az > -3) === (bz > -3) };
    const r = rig({ sess: session({ wall: false, ground }) });
    const target = worldToScreen({ x: 4, y: 0, z: -6 }, r.walk.camera, W, H);
    r.fire('touchstart', [[1, target.x, target.y]]);
    r.advance(100);
    r.fire('touchend', [[1, target.x, target.y]]);
    expect(r.rings.at(-1)[2]).toBe('no');
    expect(r.tp.routing).toBe(false);
    expect(r.stick).toEqual([]);
  });

  it('a tap on the sky does nothing', () => {
    const r = rig();
    r.fire('touchstart', [[1, 960, 5]]);
    r.advance(100);
    r.fire('touchend', [[1, 960, 5]]);
    expect(r.tp.routing).toBe(false);
  });

  it('in photo mode a tap is the photo, not a walk', () => {
    const r = rig();
    r.walk.session.cameraMode = true;
    r.fire('touchstart', [[1, 900, 700]]);
    r.advance(100);
    r.fire('touchend', [[1, 900, 700]]);
    expect(r.acts).toEqual(['tapWorld']);
    expect(r.tp.routing).toBe(false);
  });

  it('a cat that is up on a perch or frozen is not walked by a tap', () => {
    const r = rig();
    r.player.perchY = 1;
    r.fire('touchstart', [[1, 900, 700]]);
    r.advance(100);
    r.fire('touchend', [[1, 900, 700]]);
    expect(r.tp.routing).toBe(false);
  });

  it('two fingers turn and zoom the camera and never walk or tap', () => {
    const r = rig();
    r.fire('touchstart', [[1, 800, 500]]);
    r.fire('touchstart', [[2, 1000, 500]]);
    r.fire('touchmove', [[1, 820, 520], [2, 1020, 520]]);
    expect(r.orbit.length).toBeGreaterThan(0);
    r.fire('touchmove', [[1, 600, 520], [2, 1220, 520]]);
    expect(r.zoom.at(-1)).toBe(-1); // fingers apart: zoom in
    r.advance(TAP_MS + 50);
    r.tp.tick();
    r.fire('touchend', [[1, 600, 520]]);
    r.fire('touchend', [[2, 1220, 520]]);
    expect(r.tp.leading).toBe(false);
    expect(r.tp.routing).toBe(false);
    expect(r.stick.filter((v) => v && v.mag > 0)).toEqual([]);
  });

  it('a finger resting unmoved for a long while stops leading', () => {
    const r = rig();
    r.fire('touchstart', [[1, 960, 100]]);
    r.advance(TAP_MS + 10);
    r.tp.tick();
    expect(r.stick.at(-1).mag).toBeGreaterThan(0);
    r.advance(IDLE_STOP_MS + 10);
    r.tp.tick();
    expect(r.stick.at(-1)).toBeNull();
  });

  it('the buttons are left alone, and in joystick mode so is everything', () => {
    const r = rig();
    const onButton = r.fire('touchstart', [[1, 1700, 900]], { closest: () => ({}) });
    expect(onButton.stopPropagation).not.toHaveBeenCalled();
    const j = rig({ mode: 'joystick' });
    const ev = j.fire('touchstart', [[1, 960, 100]]);
    expect(ev.stopPropagation).not.toHaveBeenCalled();
    j.advance(TAP_MS + 10);
    j.tp.tick();
    expect(j.stick).toEqual([]);
  });

  it('nothing happens, and no stick is left on, when the walk is not engaged', () => {
    const r = rig();
    r.off();
    const e = r.fire('touchstart', [[1, 960, 100]]);
    expect(e.stopPropagation).not.toHaveBeenCalled();
  });
});

const thing = (x, z, extra = {}) => ({ type: 'mouse', group: { position: new THREE.Vector3(x, 0, z) }, ...extra });

describe('Board touch: tapping things in the world', () => {
  it('picks the nearest cat, critter or person within a finger of the tap, nothing farther', () => {
    const c = cam();
    const mouse = thing(4, -6);
    const stray = thing(-5, -5, { type: 'cat' });
    const villager = thing(0, -9, { type: 'villager', people: [{}] });
    const hidden = thing(1, 1, { hidden: true });
    const fleeing = thing(2, 2, { fleeing: true });
    const sess = { critters: { list: [mouse, villager, hidden, fleeing] }, strayCats: { strays: [stray] }, clanCats: { list: [] } };
    const things = pickables(sess);
    expect(things.map((t) => t.kind).sort()).toEqual(['cat', 'critter', 'person']);
    const m = worldToScreen({ x: 4, y: 0.25, z: -6 }, c, W, H);
    expect(pickAt({ x: m.x + 20, y: m.y - 10 }, things, c, W, H).ref).toBe(mouse);
    const s = worldToScreen({ x: -5, y: 0.35, z: -5 }, c, W, H);
    expect(pickAt(s, things, c, W, H).kind).toBe('cat');
    expect(pickAt({ x: 30, y: 1000 }, things, c, W, H)).toBeNull();
  });

  const tapAt = (r, x, y) => { r.fire('touchstart', [[1, x, y]]); r.advance(100); r.fire('touchend', [[1, x, y]]); };

  it('a tap on a critter stalks it: full pace far off, a stalk (under 0.45) when close, stopping near it', () => {
    const mouse = thing(0, -14);
    const r = rig({ sess: Object.assign(session({ wall: false }), { critters: { list: [mouse] } }) });
    const m = worldToScreen({ x: 0, y: 0.25, z: -14 }, r.walk.camera, W, H);
    tapAt(r, m.x, m.y);
    expect(r.rings.at(-1)[2]).toBe('stalk');
    r.tp.tick();
    expect(r.stick.at(-1).mag).toBe(1);
    r.walk.session.cat.position.set(0, 0, -10);
    r.advance(100);
    r.tp.tick();
    expect(r.stick.at(-1).mag).toBeLessThan(0.45);
    r.walk.session.cat.position.set(0, 0, -13.3);
    r.tp.tick();
    expect(r.stick.at(-1)).toBeNull();
    expect(r.acts).toEqual([]);
  });

  it('a tap on a stray cat walks to it and greets it through the game\'s own prompt, but only when the prompt is that cat\'s', () => {
    const stray = thing(0, -10, { type: 'cat' });
    const r = rig({ sess: Object.assign(session({ wall: false }), { strayCats: { strays: [stray] } }) });
    const m = worldToScreen({ x: 0, y: 0.35, z: -10 }, r.walk.camera, W, H);
    tapAt(r, m.x, m.y);
    expect(r.rings.at(-1)[2]).toBe('greet');
    r.walk.session.cat.position.set(0, 0, -8.5);
    r.walk.session.prompt = { kind: 'collect', data: {} }; // some other offer
    r.tp.tick();
    expect(r.acts).toEqual([]);
    const r2 = rig({ sess: Object.assign(session({ wall: false }), { strayCats: { strays: [stray] } }) });
    tapAt(r2, m.x, m.y);
    r2.walk.session.cat.position.set(0, 0, -8.5);
    r2.walk.session.prompt = { kind: 'stray', data: stray };
    r2.tp.tick();
    expect(r2.acts).toEqual(['interact']);
  });

  it('a cat behind a ledge the ground forbids is not walked to', () => {
    const stray = thing(4, -10, { type: 'cat' });
    const ground = { flat: false, y: () => 0, canStep: (ax, az, bx, bz) => (az > -3) === (bz > -3) };
    const r = rig({ sess: Object.assign(session({ wall: false, ground }), { strayCats: { strays: [stray] } }) });
    const m = worldToScreen({ x: 4, y: 0.35, z: -10 }, r.walk.camera, W, H);
    tapAt(r, m.x, m.y);
    expect(r.rings.at(-1)[2]).toBe('no');
    expect(r.tp.routing).toBe(false);
  });

  it('a moving critter is followed: the walk looks again every half second', () => {
    const mouse = thing(0, -14);
    const r = rig({ sess: Object.assign(session({ wall: false }), { critters: { list: [mouse] } }) });
    const m = worldToScreen({ x: 0, y: 0.25, z: -14 }, r.walk.camera, W, H);
    tapAt(r, m.x, m.y);
    r.tp.tick();
    mouse.group.position.set(8, 0, -14);
    for (let i = 0; i < Math.ceil(REPLAN_S * 10) + 2; i++) { r.advance(100); r.tp.tick(); }
    expect(r.stick.at(-1).x).toBeGreaterThan(0);
  });
});

describe('Board touch: long press pings a spot', () => {
  it('a finger held still rings and sounds once, stops the walk it had started, and does not tap on lifting', () => {
    const sounds = [];
    const r = rig({ sound: (k) => sounds.push(k) });
    r.fire('touchstart', [[1, 700, 800]]);
    r.advance(TAP_MS + 20);
    r.tp.tick();
    expect(r.tp.leading).toBe(true);
    r.advance(PING_MS);
    r.tp.tick();
    expect(sounds).toEqual(['ping']);
    expect(r.rings.at(-1)[2]).toBe('ping');
    expect(r.tp.leading).toBe(false);
    expect(r.stick.at(-1)).toBeNull();
    r.advance(500);
    r.tp.tick();
    expect(sounds).toEqual(['ping']);
    r.fire('touchend', [[1, 700, 800]]);
    expect(r.tp.routing).toBe(false);
    expect(r.acts).toEqual([]);
  });

  it('a finger that moves is leading, never a ping', () => {
    const sounds = [];
    const r = rig({ sound: (k) => sounds.push(k) });
    r.fire('touchstart', [[1, 700, 800]]);
    r.fire('touchmove', [[1, 700, 700]]);
    r.advance(PING_MS + 100);
    r.tp.tick();
    expect(sounds).toEqual([]);
    expect(r.tp.leading).toBe(true);
  });
});

const piece = (x, y, extra = {}) => ({ contactId: 7, x, y, type: 1, phase: 5, glyphId: 3, isTouched: false, ...extra });

describe('Board touch: pieces as a cat toy', () => {
  it('a piece counts after it has stayed 200 ms, not before', () => {
    const t = createPieceTracker();
    expect(t.feed([piece(500, 500)], 0)).toBeNull();
    expect(t.feed([piece(500, 500)], CONFIRM_MS - 10)).toBeNull();
    expect(t.feed([piece(520, 500)], CONFIRM_MS)).toEqual({ x: 520, y: 500, touched: false });
  });

  it('fingers and blobs are not pieces', () => {
    const t = createPieceTracker();
    t.feed([piece(1, 1, { type: 0, glyphId: 0 }), piece(2, 2, { type: 2, glyphId: 0 })], 0);
    expect(t.feed([piece(1, 1, { type: 0, glyphId: 0 })], 1000)).toBeNull();
  });

  it('a flicker (the glyph id vanishing and returning inside 500 ms) keeps the toy; a longer gap drops it', () => {
    const t = createPieceTracker();
    t.feed([piece(10, 10)], 0);
    expect(t.feed([piece(10, 10)], 300)).not.toBeNull();
    expect(t.feed([], 500)).not.toBeNull(); // gone 200 ms
    expect(t.feed([piece(12, 10, { contactId: 99 })], 700)).not.toBeNull(); // back under a new contact id: the same toy
    expect(t.feed([], 800)).not.toBeNull();
    expect(t.feed([], 800 + DROP_MS + 5)).toBeNull();
  });

  it('a flicker of the glyph id to another id does not strand the toy: either piece keeps it', () => {
    const t = createPieceTracker();
    t.feed([piece(10, 10)], 0);
    t.feed([piece(10, 10)], 300);
    expect(t.feed([piece(10, 10, { glyphId: 5 })], 350)).not.toBeNull(); // the old id lingers; the new one confirms after 200 ms
    expect(t.feed([piece(10, 10, { glyphId: 5 })], 600)).not.toBeNull();
  });

  it('a cancelled contact (the system menu) drops the toy at once, and a lifted one waits out the debounce', () => {
    const t = createPieceTracker();
    t.feed([piece(10, 10)], 0);
    t.feed([piece(10, 10)], 300);
    expect(t.feed([piece(10, 10, { phase: 4 })], 310)).toBeNull();
    t.feed([piece(10, 10)], 400);
    t.feed([piece(10, 10)], 700);
    expect(t.feed([piece(10, 10, { phase: 3 })], 710)).not.toBeNull();
  });

  it('a hand on the piece is reported (the cat runs to a wiggled toy)', () => {
    const t = createPieceTracker();
    t.feed([piece(10, 10)], 0);
    expect(t.feed([piece(10, 10, { isTouched: true })], 300).touched).toBe(true);
  });

  it('the cat goes to the toy, stalks the last 4 m, stops beside it and lets go when the piece is lifted', () => {
    const r = rig({ sess: session({ wall: false }) });
    const spot = worldToScreen({ x: 0, y: 0, z: -10 }, r.walk.camera, W, H);
    r.tp.setToy({ x: spot.x, y: spot.y, touched: false });
    r.tp.tick();
    expect(r.tp.routing).toBe(true);
    expect(r.stick.at(-1).mag).toBe(1);
    r.walk.session.cat.position.set(0, 0, -7);
    r.advance(500);
    r.tp.tick(); r.tp.tick(); r.tp.tick(); r.tp.tick(); r.tp.tick(); r.tp.tick();
    expect(r.stick.at(-1).mag).toBeLessThan(0.45);
    r.walk.session.cat.position.set(0, 0, -9);
    r.tp.tick();
    expect(r.stick.at(-1)).toBeNull();
    r.tp.setToy(null);
    expect(r.tp.routing).toBe(false);
  });

  it('a toy the cat cannot reach (behind a ledge) is not walked to', () => {
    const ground = { flat: false, y: () => 0, canStep: (ax, az, bx, bz) => (az > -3) === (bz > -3) };
    const r = rig({ sess: session({ wall: false, ground }) });
    const spot = worldToScreen({ x: 0, y: 0, z: -10 }, r.walk.camera, W, H);
    r.tp.setToy({ x: spot.x, y: spot.y, touched: false });
    r.tp.tick();
    expect(r.tp.routing).toBe(false);
    expect(r.stick).toEqual([]);
  });

  it('a finger leading the cat wins over the toy', () => {
    const r = rig({ sess: session({ wall: false }) });
    const spot = worldToScreen({ x: 8, y: 0, z: -8 }, r.walk.camera, W, H);
    r.fire('touchstart', [[1, 960, 100]]);
    r.advance(TAP_MS + 20);
    r.tp.setToy({ x: spot.x, y: spot.y, touched: false });
    r.tp.tick();
    expect(r.tp.routing).toBe(false);
    expect(r.tp.leading).toBe(true);
  });
});

// 2026-12-27, from a Board: every finger on the glass threw, because the walk was handed the session's camera and a session has none. The
// stand-in player and walk above hid it, so here the walk is the build's own (boardWalk) round the game's real player.
describe('Board touch: the walk the game really hands over', () => {
  function real() {
    const camera = cam();
    const player = createPlayer(camera, null, { headless: true });
    const cat = new THREE.Group();
    cat.userData = {};
    player.setAvatar(cat, 4);
    player.enable();
    const sess = Object.assign(session({ wall: false }), { cat });
    let now = 0;
    const listeners = {};
    const getWalk = boardWalk({ getSession: () => sess, player, camera, act: () => {} });
    const tp = createTouchPlay({
      root: { addEventListener: (t, fn) => { (listeners[t] ||= []).push(fn); } }, wrap: { contains: () => true, classList: { contains: () => false } },
      getWalk, onZoom: () => {}, size: () => ({ w: W, h: H }), flipped: () => false, now: () => now, raf: () => 1, caf: () => {}, joystickZone: () => false,
    });
    const fire = (type, x, y) => { for (const fn of listeners[type] || []) fn({ type, changedTouches: [{ identifier: 1, clientX: x, clientY: y, target: { closest: () => null } }], preventDefault() {}, stopPropagation() {} }); };
    const frames = (n) => { for (let i = 0; i < n; i++) { now += 33; tp.tick(); player.update(0.033, [], sess.areaData.bounds, []); } };
    return { player, cat, getWalk, fire, frames, camera };
  }

  it('there is no walk to steer until the walk is under way', () => {
    const r = real();
    expect(r.getWalk()).toBeNull();
    r.player.setTouchEngaged(true);
    expect(r.getWalk()?.camera).toBe(r.camera);
    expect(boardWalk({})).toBeNull();
  });

  it('a held finger walks the real cat toward it', () => {
    const r = real();
    r.player.setTouchEngaged(true);
    r.player.update(0.033, [], null, []);
    const from = r.cat.position.clone();
    r.fire('touchstart', 960, 80);
    r.frames(40);
    r.fire('touchend', 960, 80);
    expect(r.cat.position.distanceTo(from)).toBeGreaterThan(1);
  });

  it('a tap walks the real cat to the spot, whichever way the camera looks', () => {
    for (const yaw of [0, 1.6, -2.4]) {
      const r = real();
      r.player.setTouchEngaged(true);
      r.player.setViewYaw(yaw);
      r.player.update(0.033, [], null, []);
      r.camera.updateMatrixWorld(true);
      const spot = screenToGround(1200, 700, W, H, r.camera);
      r.fire('touchstart', 1200, 700);
      r.fire('touchend', 1200, 700);
      let near = Infinity;
      for (let i = 0; i < 90; i++) { r.frames(1); near = Math.min(near, Math.hypot(r.cat.position.x - spot.x, r.cat.position.z - spot.z)); }
      expect(near, `camera turned ${yaw}`).toBeLessThan(0.6);
    }
  });
});
