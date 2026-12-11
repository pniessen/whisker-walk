// The skateboard with two cats (design 2026-12-10, review focus 4). Co-walk: a partner who skates sends `seat: 'skate'`, and this device draws her board and riding pose
// (src/skate/boardguests.js) at the speed she moves. Couch play: cat two hops on the other board with her own X and rides it with her own stick (boardsecond.js), at the
// same time as cat one. Two cats on two boards never push each other, and no board goes through the other cat. And the wrapper over the Fairground's rides keeps their getters. The real built Neighborhood, the
// real remote cats and the real couch rig with fake pads.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { rig, pad, set, reset, newSession, createRemoteCats, PAD_BUTTONS, SECOND_ID, THREE, DT } from './helpers/couchrig.js';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true, measureText: 10 });
const { build } = await import('../src/world/neighborhood.js');
const { withSkate, setSkate } = await import('../src/skateflag.js');
const { createBoardLive } = await import('../src/skate/boardlive.js');
const { DECK_TOP } = await import('../src/skate/boardmesh.js');
const { SKATE_SPOTS } = await import('../src/skate/spots.js');
const { SKATE_LINES } = await import('../src/skate/words.js');
const { liftForState } = await import('../src/remotecats.js');

const SPOTS = SKATE_SPOTS.neighborhood;
let live = null;
afterEach(() => { live?.dispose(); live = null; reset(); setSkate(null); });
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function solo() {
  const session = newSession('neighborhood');
  const area = build(session.scene);
  session.areaData = { ...session.areaData, ...area };
  const player = { perchY: 0, pace: 3.5, inputActive: false, dir: { x: 0, z: 0 }, inputDirection() { return this.dir; }, halt() {} };
  live = createBoardLive(session, { scene: session.scene, areaData: area, areaId: 'neighborhood', player, reducedMotion: false });
  live.install();
  const t = { now: 100 };
  const tick = () => {
    t.now += DT;
    session.fair.update(DT, t.now, { cat: session.cat, player, session });
    session.remotes.update(DT, t.now, null, session.fair);
    session.fair.late(DT, t.now, { cat: session.cat, player, session });
  };
  return { session, player, area, t, tick };
}

describe('co-walk', () => {
  /** A partner standing at (x, z). */
  function partner(r, x, z, extra = {}) {
    r.session.remotes.upsert({ playerId: 'p2', breed: 'siamese', petName: 'Bo' });
    r.session.remotes.applyState({ id: 'p2', pos: [x, z], yaw: 0, pose: 'follow', speed: 0, ...extra }, r.t.now);
    r.tick();
  }
  /** Hop on the first board and push +z for a while; how near she came to (x, z). */
  function rideAt(r, x, z) {
    const board = live.boards[0];
    r.session.cat.position.set(board.x, 0, board.z - 1);
    r.session.cat.rotation.y = Math.PI;
    live.promptAt(r.session.cat.position);
    live.interact();
    for (let i = 0; i < 60 && !live.riding; i++) r.tick();
    r.player.inputActive = true;
    r.player.dir = { x: 0, z: 1 };
    let d = Infinity;
    for (let i = 0; i < 120; i++) { r.tick(); d = Math.min(d, flat(r.session.cat.position, { x, z })); }
    return d;
  }

  it('she does not ride through a partner ahead', () => {
    const r = solo();
    const { x, z } = live.boards[0];
    partner(r, x, z + 4);
    expect(rideAt(r, x, z + 4)).toBeGreaterThan(0.6);
  });

  it('a partner not yet placed, or high overhead, is not in the way', () => {
    for (const extra of [null, { h: 12 }]) {
      const r = solo();
      const { x, z } = live.boards[0];
      if (extra) partner(r, x, z + 4, extra);
      else r.session.remotes.upsert({ playerId: 'p2', breed: 'siamese', petName: 'Bo' }).group.position.set(x, 0, z + 4);
      expect(rideAt(r, x, z + 4)).toBeLessThan(0.3);
      live.dispose();
      live = null;
    }
  });

  it('a hop-off does not set her down inside a partner', () => {
    const r = solo();
    const { x, z, heading } = live.boards[0];
    const clear = live.offSpot({ x, z, heading });
    partner(r, clear.x, clear.z);
    expect(flat(live.offSpot({ x, z, heading }), clear)).toBeGreaterThan(0.6);
  });

  it('what she sends while she rides names the skateboard and her height on the deck', () => {
    const r = solo();
    const board = live.boards[0];
    r.session.cat.position.set(board.x, 0, board.z - 1);
    live.promptAt(r.session.cat.position);
    live.interact();
    for (let i = 0; i < 60; i++) r.tick();
    expect(liftForState(r.player.perchY, r.session.fair.riding)).toEqual({ h: DECK_TOP, seat: 'skate' });
  });

  it('a partner sees her riding at her speed: the board under her, the riding pose, and the board left where she gets off', () => {
    const r = solo();
    const board = live.boards[0];
    r.session.remotes.upsert({ playerId: 'p2', breed: 'siamese', petName: 'Bo' });
    const send = (x, z, seat) => r.session.remotes.applyState({ id: 'p2', pos: [x, z], yaw: Math.PI, pose: 'follow', speed: 0, ...(seat ? { h: DECK_TOP, seat } : {}) }, r.t.now);
    const guest = () => r.session.remotes.list[0].group;
    const v = 5;
    let z = board.z;
    send(board.x, z, null);
    r.tick();
    for (let i = 0; i < 60; i++) {
      if (i % 8 === 0) send(board.x, z, 'skate');
      z += v * DT;
      r.tick();
    }
    expect(typeof guest().userData.rideDo).toBe('function');
    expect(board.by).toBe('p2');
    expect(flat(board.mesh.group.position, guest().position)).toBeLessThan(0.05);
    expect(guest().position.z - board.z).toBeGreaterThan(v * 0.5); // she has gone on, at about her pace
    expect(guest().position.y).toBeCloseTo(DECK_TOP, 2);
    // her board is not offered to us while she is on it
    r.session.cat.position.copy(guest().position);
    expect(live.promptAt(r.session.cat.position)).toBe(null);
    const at = guest().position.clone();
    send(at.x, at.z, null);
    for (let i = 0; i < 20; i++) r.tick();
    expect(board.by).toBe(null);
    expect(guest().userData.rideDo).toBeUndefined();
    expect(flat(board, at)).toBeLessThan(0.5);
    expect(live.promptAt({ x: board.x, y: 0, z: board.z })).toBe(SKATE_LINES['skate.on']);
  });

  it('a partner met mid-ride, with no board near, gets one of her own and it goes when she leaves', () => {
    const r = solo();
    r.session.remotes.upsert({ playerId: 'p2', breed: 'siamese', petName: 'Bo' });
    const count = () => r.session.scene.children.length;
    r.session.remotes.applyState({ id: 'p2', pos: [0, -2], yaw: 0, pose: 'follow', speed: 0, h: DECK_TOP, seat: 'skate' }, r.t.now);
    const before = count();
    r.tick();
    expect(count()).toBe(before + 1);
    expect(live.boards.every((b) => !b.by)).toBe(true);
    r.session.remotes.remove('p2');
    r.tick();
    expect(count()).toBe(before - 1); // her board, and her cat
  });
});

/** Cat one and cat two on one screen in the Neighborhood, the skateboard's life beside it. */
async function couch() {
  setSkate(true);
  const r = rig();
  const s = r.session;
  const area = build(s.scene);
  s.areaData = { ...s.areaData, ...area };
  s.areaLife = withSkate({ update() {}, dispose() {} }, { areaId: 'neighborhood', areaData: s.areaData, scene: s.scene, player: r.player, ground: s.ground });
  await s.areaLife.skateReady;
  r.cat.position.set(SPOTS[0].x, 0, SPOTS[0].z - 1);
  s.areaLife.update(DT, 0, r.cat.position, r.camera, s);
  live = s.areaLife.skate;
  const press = (...list) => { set(r, ...list); };
  const T = { now: 0 };
  const tick = (n = 1) => {
    for (let i = 0; i < n; i++) {
      T.now += DT;
      s.areaLife.update(DT, T.now, r.cat.position, r.camera, s);
      r.tick(1);
      s.fair.late(DT, T.now, { cat: r.cat, player: r.player, session: s });
    }
  };
  press(pad(0, [PAD_BUTTONS.X]), pad(1)); tick(2);
  press(pad(0), pad(1)); tick(2);
  press(pad(0), pad(1, [PAD_BUTTONS.A])); tick(2);
  press(pad(0), pad(1)); tick(2);
  for (let i = 0; i < 40; i++) { await new Promise((ok) => { setTimeout(ok, 5); }); }
  const body = r.h.mover.body;
  const tap = (button) => { press(pad(0), pad(1, [button])); tick(2); press(pad(0), pad(1)); tick(2); };
  const stick = (x, y) => press(pad(0), pad(1, [], [x, y, 0, 0]));
  const hopTwoOn = () => {
    body.position.set(SPOTS[1].x, 0, SPOTS[1].z - 1);
    tick(2);
    tap(PAD_BUTTONS.X);
    tick(40);
  };
  const hopOneOn = () => {
    r.cat.position.set(SPOTS[0].x, 0, SPOTS[0].z - 1);
    expect(live.promptAt(r.cat.position)).toBe(SKATE_LINES['skate.on']);
    live.interact();
    tick(40);
  };
  return { r, s, body, tick, tap, stick, hopOneOn, hopTwoOn };
}

describe('couch play: two kids at once', () => {
  it('cat two hops on the other board with X, rides it with her stick, does a trick and hops off', async () => {
    const c = await couch();
    c.hopOneOn();
    c.hopTwoOn();
    const rider = live.second();
    expect(live.riding).toBe(true);
    expect(rider.riding()).toBe(true);
    expect(live.boards.map((b) => b.by)).toEqual(['one', 'two']);
    expect(c.body.position.y).toBeCloseTo(DECK_TOP, 3);
    const two = () => c.r.h.mover.body.position;
    const from = two().clone();
    c.stick(0, -1);
    c.tick(60);
    expect(flat(two(), from)).toBeGreaterThan(3);
    const drawn = c.s.remotes.list.find((e) => e.playerId === SECOND_ID);
    expect(typeof drawn.group.userData.rideDo).toBe('function');
    expect(flat(drawn.group.position, two())).toBeLessThan(0.05);
    expect(flat(live.boards[1].mesh.group.position, two())).toBeLessThan(0.2);
    c.stick(0, 0);
    c.tap(PAD_BUTTONS.A); // the ollie
    c.tick(4);
    expect(two().y).toBeGreaterThan(DECK_TOP + 0.05);
    c.tick(40);
    c.tap(PAD_BUTTONS.X); // hop off
    c.tick(60);
    expect(rider.riding()).toBe(false);
    expect(live.boards[1].by).toBe(null);
    expect(c.r.h.mover.player.perchY).toBe(0);
    expect(drawn.group.userData.rideDo).toBeUndefined();
    expect(live.riding).toBe(true); // cat one rides on
  });

  /** Rides on for `n` frames; how near the rider came to `other`. */
  const nearest = (c, rider, other, n) => {
    let d = Infinity;
    for (let i = 0; i < n; i++) { c.tick(); d = Math.min(d, flat(rider, other)); }
    return d;
  };

  it('cat two does not ride through cat one, and never pushes her; she is not blocked by herself', async () => {
    const c = await couch();
    const one = c.r.cat.position;
    const two = c.r.h.mover.body.position;
    c.hopTwoOn();
    c.stick(0, -1);
    c.tick(15);
    const from = two.clone();
    c.tick(5);
    expect(live.second().over).toBe(true); // her own cat among the co-walkers is not in her way
    expect(flat(two, from)).toBeGreaterThan(0.1);
    const way = two.clone().sub(from).setY(0).normalize();
    one.copy(two).addScaledVector(way, 2.5).setY(0);
    const wait = one.clone();
    expect(nearest(c, two, one, 120)).toBeGreaterThan(0.6);
    expect(flat(one, wait)).toBeLessThan(0.01);
    c.stick(0, 0);
    c.tick(40);
    expect(flat(two, one)).toBeGreaterThan(0.6); // nor is she set down inside her
  });

  it('cat one does not ride through cat two standing ahead', async () => {
    const c = await couch();
    const one = c.r.cat.position;
    const two = c.r.h.mover.body.position;
    c.hopOneOn();
    c.r.player.setTouchMove({ x: 0, z: -1, mag: 1 });
    c.tick(15);
    const from = one.clone();
    c.tick(5);
    const way = one.clone().sub(from).setY(0).normalize();
    two.copy(one).addScaledVector(way, 2.5).setY(0);
    const wait = two.clone();
    expect(nearest(c, one, two, 120)).toBeGreaterThan(0.6);
    expect(flat(two, wait)).toBeLessThan(0.01);
  });

  it('cat two hopping off is not set down inside cat one', async () => {
    const c = await couch();
    const one = c.r.cat.position;
    const two = c.r.h.mover.body.position;
    c.hopTwoOn();
    const { x, z, heading } = live.boards[1];
    one.set(x + Math.sin(heading + Math.PI / 2) * 0.7, 0, z + Math.cos(heading + Math.PI / 2) * 0.7); // where she would step to
    c.tick(2);
    c.tap(PAD_BUTTONS.X);
    c.tick(60);
    expect(live.second().riding()).toBe(false);
    expect(flat(two, one)).toBeGreaterThan(0.6);
  });

  it('two cats on two boards cross each other\'s path and neither is moved by it', async () => {
    const ride = async (/** @type {boolean} */ both) => {
      const c = await couch();
      c.hopOneOn();
      if (both) {
        c.hopTwoOn();
        const rider = live.second(c.r);
        expect(rider.over).toBe(true);
      }
      c.r.player.setTouchMove({ x: 0, z: -1, mag: 1 });
      const path = [];
      for (let i = 0; i < 45; i++) { c.tick(); path.push([live.state?.x, live.state?.z]); }
      live.dispose();
      live = null;
      reset();
      return path;
    };
    expect(await ride(true)).toEqual(await ride(false));
  });

  it('cat one\'s board is not offered to cat two, and a walk that ends puts both down', async () => {
    const c = await couch();
    c.hopOneOn();
    c.hopTwoOn();
    const rider = live.second(c.r);
    expect(live.boards[0].by).toBe('one');
    c.tap(PAD_BUTTONS.X);
    c.tick(60);
    expect(rider.over).toBe(false);
    expect(rider.sources[0].promptAt({ x: live.state.x, y: 0, z: live.state.z })).toBe(null);
    c.tick(2); // (that probe was an asking of its own: the walk's next frame asks again for where she stands)
    c.tap(PAD_BUTTONS.X);
    c.tick(40);
    expect(rider.over).toBe(true);
    c.s.areaLife.dispose();
    live = null;
    expect(c.r.player.perchY).toBe(0);
    expect(c.r.h.mover.player.perchY).toBe(0);
    expect(c.s.fair).toBeUndefined();
  });
});

describe('over the Fairground\'s rides', () => {
  it('the fair\'s getters still answer, its own seat is what a partner is sent, and the walk gets its fair back', () => {
    const session = newSession('neighborhood');
    const area = build(session.scene);
    let seat = null;
    let hopping = false;
    const fair = { update() {}, late() {}, jump: () => false, get riding() { return seat; }, get hopping() { return hopping; } };
    session.fair = fair;
    const player = { perchY: 0, inputActive: false, inputDirection: () => ({ x: 0, z: 0 }), halt() {} };
    live = createBoardLive(session, { scene: session.scene, areaData: area, areaId: 'neighborhood', player });
    live.install();
    expect(session.fair.riding).toBe(null);
    seat = { id: 'mgr-horse-3', rideId: 'mgr' };
    hopping = true;
    expect(session.fair.riding).toBe(seat);
    expect(session.fair.hopping).toBe(true);
    live.dispose();
    live = null;
    expect(session.fair).toBe(fair);
  });
});
