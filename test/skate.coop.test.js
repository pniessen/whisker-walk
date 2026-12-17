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
const { CAT_LOOK_Y } = await import('../src/cat/model.js');
const { liftForState } = await import('../src/remotecats.js');
const { createClanFight } = await import('../src/game/clanfight.js');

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

  it.each([
    ['disconnects', (r) => r.session.remotes.remove('p2')],
    ['is hidden', (r) => { r.session.remotes.list[0].group.visible = false; }],
    ['drops off mid-ollie', (r, x, z) => r.session.remotes.applyState({ id: 'p2', pos: [x, z], yaw: Math.PI, pose: 'follow', speed: 0 }, r.t.now)],
  ])('a partner who %s off the hard ground leaves the board at the last spot it could roll', (_, drop) => {
    const r = solo();
    const board = live.boards[0];
    const spot = { x: board.x, z: board.z };
    const { rideable } = live.world;
    r.session.remotes.upsert({ playerId: 'p2', breed: 'siamese', petName: 'Bo' });
    const guest = () => r.session.remotes.list[0].group;
    const send = (x, z, h) => r.session.remotes.applyState({ id: 'p2', pos: [x, z], yaw: Math.PI, pose: 'follow', speed: 0, h, seat: 'skate' }, r.t.now);
    const off = [1, -1, 2, -2, 3, -3, 4, -4].map((d) => spot.x + d).find((x) => !rideable(x, spot.z + 2));
    expect(off).toBeDefined();
    let last = null;
    for (let i = 0; i < 120; i++) { // along the pavement, then in the air out over the edge
      const x = i < 40 ? spot.x : off;
      if (i % 8 === 0) send(x, spot.z + Math.min(2, i / 20), i < 40 ? DECK_TOP : DECK_TOP + 0.4);
      r.tick();
      const p = guest().position;
      if (rideable(p.x, p.z)) last = { x: p.x, z: p.z };
    }
    expect(rideable(guest().position.x, guest().position.z)).toBe(false);
    expect(flat(last, spot)).toBeGreaterThan(0.5);
    drop(r, off, spot.z + 2);
    for (let i = 0; i < 20; i++) r.tick();
    expect(board.by).toBe(null);
    expect(flat(board, last)).toBeLessThan(1e-6);
    expect(flat(board.mesh.group.position, board)).toBeLessThan(1e-6);
    // and it is a board that still rolls
    r.session.cat.position.set(board.x, 0, board.z);
    live.promptAt(r.session.cat.position);
    live.interact();
    for (let i = 0; i < 60; i++) r.tick();
    const { heading } = live.state;
    Object.assign(r.player, { inputActive: true, dir: { x: Math.sin(heading), z: Math.cos(heading) } });
    for (let i = 0; i < 30; i++) r.tick();
    expect(live.riding).toBe(true);
    expect(flat(live.state, board)).toBeGreaterThan(0.3);
  });

  it('a partner who was never on hard ground puts the board back where it was taken from', () => {
    const r = solo();
    const board = live.boards[0];
    const was = { x: board.x, z: board.z, heading: board.heading };
    const x = [0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2].map((d) => was.x + d).find((v) => !live.world.rideable(v, was.z));
    expect(x).toBeDefined();
    r.session.remotes.upsert({ playerId: 'p2', breed: 'siamese', petName: 'Bo' });
    r.session.remotes.applyState({ id: 'p2', pos: [x, was.z], yaw: 0, pose: 'follow', speed: 0, h: DECK_TOP, seat: 'skate' }, r.t.now);
    r.session.remotes.list[0].group.position.set(x, 0, was.z); // already there when first drawn
    r.tick();
    expect(board.by).toBe('p2');
    r.session.remotes.remove('p2');
    r.tick();
    expect({ x: board.x, z: board.z, heading: board.heading }).toEqual(was);
    expect(flat(board.mesh.group.position, was)).toBeLessThan(1e-6);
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
async function couch(opts) {
  setSkate(true);
  const r = rig(opts);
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

describe('every way off for cat two, and for a partner\'s drawn board', () => {
  const both = async () => {
    const c = await couch();
    c.hopOneOn();
    c.hopTwoOn();
    c.stick(0, -1);
    c.tick(20);
    const rider = live.second();
    const drawn = c.s.remotes.list.find((e) => e.playerId === SECOND_ID).group;
    expect(rider.riding()).toBe(true);
    expect(typeof drawn.userData.rideDo).toBe('function');
    drawn.rotation.z = 0.1; // leaning in a carve
    return { c, rider, drawn };
  };
  const gone = ({ c, rider, drawn }) => {
    expect(rider.riding()).toBe(false);
    expect(drawn.userData.rideDo).toBeUndefined();
    expect(drawn.rotation.z).toBe(0);
    expect(c.r.h.mover.player.perchY).toBe(0);
  };
  const late = (c) => c.s.fair.late(DT, 0, { cat: c.r.cat, player: c.r.player, session: c.s });

  it.each([
    ['her own fight (the sheet is up; the walk\'s session has no fight of its own)', 'clanFight', { uiShowing: 'fight', update() {} }],
    ['cat one\'s fight', 'fight', {}],
  ])('%s puts cat two down before the frame is drawn', async (_name, key, value) => {
    const b = await both();
    const before = b.c.s[key];
    b.c.s[key] = value;
    late(b.c);
    gone(b);
    expect(live.boards[1].by).toBe(null);
    b.c.s[key] = before;
  });

  it('a challenge pill alone leaves her riding', async () => {
    const b = await both();
    const before = b.c.s.clanFight;
    b.c.s.clanFight = { uiShowing: 'challenge', update() {} };
    late(b.c);
    expect(b.rider.riding()).toBe(true);
    b.c.s.clanFight = before;
  });

  it.each(['chasing', 'walkingOn'])('%s sets cat two down', async (key) => {
    const b = await both();
    b.c.s[key] = {};
    b.rider.carry(DT, b.c.body, b.c.r.h.mover.player);
    gone(b);
    delete b.c.s[key];
  });

  it('cat two leaving takes the pose and the lean with her', async () => {
    const b = await both();
    b.rider.release();
    gone(b);
  });

  it('the walk ending takes both cats\' pose and lean', async () => {
    const b = await both();
    b.c.s.areaLife.dispose();
    live = null;
    gone(b);
    expect(b.c.r.cat.userData.rideDo).toBeUndefined();
    expect(b.c.s.rideTilt).toBe(null);
  });

  it('a walk that ends while a partner rides takes their pose and lean away', () => {
    const r = solo();
    r.session.remotes.upsert({ playerId: 'p2', breed: 'siamese', petName: 'Bo' });
    r.session.remotes.applyState({ id: 'p2', pos: [0, -2], yaw: 0, pose: 'follow', speed: 0, h: DECK_TOP, seat: 'skate' }, r.t.now);
    r.tick();
    const g = r.session.remotes.list[0].group;
    expect(typeof g.userData.rideDo).toBe('function');
    g.rotation.z = 0.1;
    live.dispose();
    live = null;
    expect(g.userData.rideDo).toBeUndefined();
    expect(g.rotation.z).toBe(0);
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

describe('couch play: cat one rides, cat two stays in the picture', () => {
  const seen = (c, o) => { const p = new THREE.Vector3(o.x, o.y + 0.3, o.z).project(c.r.camera); return Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z <= 1; };
  /** Cat one on a board, cat two beside her, then 3 s of pushing the stick: every frame's picture. */
  async function rideAway({ opts, push, ride = 180 } = {}) {
    const c = await couch(opts);
    const one = c.r.cat.position;
    const two = c.body.position;
    c.hopOneOn();
    two.set(one.x + 1.6, 0, one.z);
    c.tick(2);
    const start = two.clone();
    const lost = [];
    c.r.player.setTouchMove({ x: 0, z: -1, mag: 1 });
    if (push) c.stick(push[0], push[1]);
    let far = 0;
    for (let i = 0; i < ride; i++) {
      c.r.camera.updateMatrixWorld(true);
      c.tick();
      c.r.camera.updateMatrixWorld(true);
      far = Math.max(far, flat(one, SPOTS[0]));
      if (live.riding && !(seen(c, one) && seen(c, two))) lost.push(i);
    }
    return { c, one, two, start, lost, far };
  }

  it('both cats stay in frame, and cat two comes along', async () => {
    const { two, start, lost, far, one } = await rideAway();
    expect(far).toBeGreaterThan(12); // a real ride
    expect(lost).toEqual([]);
    expect(flat(two, start)).toBeGreaterThan(5);
    expect(flat(one, two)).toBeLessThan(20);
  });

  it('the shared camera looks at the middle of the two, not at cat one', async () => {
    const { c, one, two } = await rideAway();
    expect(live.riding).toBe(true);
    const mid = one.clone().add(two).multiplyScalar(0.5);
    const p = new THREE.Vector3(mid.x, mid.y + CAT_LOOK_Y, mid.z).project(c.r.camera);
    expect(Math.hypot(p.x, p.y)).toBeLessThan(0.02);
  });

  it('cat two pushing the other way is still not left out of the picture', async () => {
    const { lost, far } = await rideAway({ push: [0, 1] });
    expect(far).toBeGreaterThan(12);
    expect(lost).toEqual([]);
  });

  it('with reduced motion both stay in frame too', async () => {
    const { lost, far } = await rideAway({ opts: { sessionExtra: { reducedMotion: true } } });
    expect(far).toBeGreaterThan(12);
    expect(lost).toEqual([]);
  });

  it('on the split screen the board still frames cat one, and cat two is not drawn along', async () => {
    const { c, two, start } = await rideAway({ opts: { ctxExtra: { split: () => true } } });
    expect(flat(two, start)).toBeLessThan(0.05);
    expect(c.r.camera.position.distanceTo(c.r.cat.position)).toBeLessThan(10);
  });
});

// A rival walking up to a cat, over the REAL clan fight (fake intruder and pill).
describe('couch play: no fight on a skateboard', () => {
  async function rivalCouch() {
    const cur = { visit: 7, clan: 'moor', member: { name: 'Mossjaw', id: 'moor-2' }, pos: { x: 500, z: 500 }, state: 'walking' };
    const ui = {
      showChallenge: () => {}, showFight: () => {}, hide: () => {},
      key: (k) => { if (k === 'e') cf.startFight(); else cf.backOff(); return true; },
    };
    const cf = createClanFight({
      intruders: {
        current: () => ({ ...cur, pos: { ...cur.pos } }), hold: () => { cur.state = 'held'; }, release: () => { cur.state = 'walking'; },
        flee: () => { cur.state = 'fleeing'; }, stage() {}, isFled: () => false,
      },
      ui, audio: { hiss() {}, pounceWhoosh() {}, landThump() {} }, fx: { burst() {}, slash() {} }, hud: { toast() {} }, log: { awardOnce: () => 0 },
      areaId: 'neighborhood', walkStamp: 'w1', playerId: 'me', playerSpecial: null, reducedMotion: false, now: () => 1000, isGround: () => true,
      player: { inWater: false, halt() {} }, runSpeed: 3, clanHome: true, picks: ['neighborhood'], ownedMoves: () => [], onWon() {}, onLost() {},
    });
    const c = await couch({ clanFight: cf });
    const drawn = () => c.s.remotes.list.find((e) => e.playerId === SECOND_ID).group;
    const two = () => c.r.h.mover.body.position;
    /** The rival walks up 2 m from `at`. */
    const walkUp = (at) => { cur.pos = { x: at.x + 2, z: at.z }; };
    const boardLeft = () => {
      const rider = live.second();
      expect(rider.riding()).toBe(false);
      expect(drawn().userData.rideDo).toBeUndefined();
      expect(drawn().rotation.z).toBe(0);
      expect(c.r.h.mover.player.perchY).toBe(0);
      expect(live.boards[1].by).toBe(null);
      expect(rider.sources[0].promptAt({ x: live.boards[1].x, y: 0, z: live.boards[1].z })).toBe(SKATE_LINES['skate.on']);
    };
    return { ...c, cf, walkUp, drawn, boardLeft, two };
  }

  it('cat two\'s fight: no rival challenges it while it rides; off the board, the fight starts and the board is left', async () => {
    const c = await rivalCouch();
    c.hopTwoOn();
    c.walkUp(c.two());
    c.tick(10);
    expect(c.cf.uiShowing).toBe(null);
    expect(live.second().riding()).toBe(true);
    c.tap(PAD_BUTTONS.X); // the button still means "Hop off"
    c.tick(60);
    c.walkUp(c.two());
    c.tick(5);
    expect(c.cf.uiShowing).toBe('challenge');
    expect(c.r.h.fights.fighter).toBe(1);
    c.tap(PAD_BUTTONS.X);
    c.tick(30);
    expect(c.cf.uiShowing).toBe('fight');
    expect(c.r.h.fights.stage.fight).toBeTruthy();
    c.boardLeft();
  });

  it('cat one\'s fight: cat two gets off its board and the board is left rideable', async () => {
    const c = await rivalCouch();
    c.hopTwoOn();
    c.walkUp(c.r.cat.position);
    c.tick(5);
    expect(c.cf.uiShowing).toBe('challenge');
    expect(c.r.h.fights.fighter).toBe(0);
    expect(live.second().riding()).toBe(true); // an unanswered challenge leaves it riding
    c.cf.startFight();
    c.tick(30);
    expect(c.cf.uiShowing).toBe('fight');
    expect(c.s.fight).toBeTruthy();
    c.boardLeft();
  });
});
