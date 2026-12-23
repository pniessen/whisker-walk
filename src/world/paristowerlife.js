// The Zinc Quays: the iron tower's life (the drawing is paristower.js, the numbers paristowerplan.js). Added to the place's life like the wild animals
// (parislifewild.js): it fetches the tower as she walks into the garden (its own lazy chunk, loadParisTower), draws it one short step a frame (never a long
// frame), hides the far card in the same frame the real tower shows (never both), and then runs the things to do there:
//   the lift basket (E at a stop): a counterweight basket rides lawn -> first platform -> second platform -> lawn, the easy way down;
//   six E spots, each answering with something seen and an existing sound (the telescope swings, a pigeon hops aside, the brush dabs,
//   the loose rivet rings and wobbles, the paper bird glides down over the lawn, and the sit-and-look: the camera slowly takes in the town).
// Nothing here is a lamp or self-lit (spec section 4): the movers are the tower's own lit material. No save, no story beat: all of it is for looking.
import * as THREE from 'three';
import * as T from './paristowerplan.js';
import { loadParisTower } from './parisstages.js';
import { phrase } from '../clanphrases.js';

/** The E spots' prompt lines (src/placestory/paris/words.js, fetched with the tower), each read with its id spelled out (test/clanphrases.test.js). */
export const SPOT_PROMPTS = Object.freeze(/** @type {Record<string, () => string>} */ ({ telescope: () => phrase('paris.prompt.towerTelescope'), pigeons: () => phrase('paris.prompt.towerPigeons'), paint: () => phrase('paris.prompt.towerPaint'), rivet: () => phrase('paris.prompt.towerRivet'), bird: () => phrase('paris.prompt.towerBird'), look: () => phrase('paris.prompt.towerLook') }));
/** Where the basket goes from each stop: up, up, then all the way down. */
export const LIFT_NEXT = Object.freeze([1, 2, 0]);
const FLOOR_NEAR = 1; // she is on a spot's floor when her feet are within this of it
const LOOK = Object.freeze({ turn: 0.11, still: 0.035, back: 5.2, up: 2.1, ease: 1.6, longest: 45 }); // the sit-and-look's camera: radians a second, metres behind and over her

/** @typedef {{ x: number, y?: number, z: number }} At */
/** The E spot she stands at, or null: within its reach across, and on its floor. */
export function towerSpotAt(/** @type {At | null | undefined} */ pos) {
  if (!pos) return null;
  return T.TOWER_SPOTS.find((s) => Math.hypot(pos.x - s.x, pos.z - s.z) <= s.reach && Math.abs((pos.y ?? 0) - s.y) < FLOOR_NEAR) ?? null;
}
/** The index of the lift stop she stands at, or -1. */
export function liftStopAt(/** @type {At | null | undefined} */ pos) {
  if (!pos) return -1;
  return T.LIFT.stops.findIndex((s) => Math.hypot(pos.x - s.x, pos.z - s.z) <= T.LIFT.reach && Math.abs((pos.y ?? 0) - s.y) < FLOOR_NEAR);
}
/** The stops a ride passes, from `a` to `b`, never jumping a floor (down from the top goes by the first platform). */
export function liftRoute(/** @type {number} */ a, /** @type {number} */ b) {
  const out = [a];
  for (let k = a; k !== b; ) out.push((k += b > k ? 1 : -1));
  return out.map((k) => T.LIFT.stops[k]);
}
/** A point along a route: `d` metres from its start. -> { x, y, z, done } */
export function alongRoute(/** @type {readonly { x: number, y: number, z: number }[]} */ route, /** @type {number} */ d) {
  let left = Math.max(0, d);
  for (let k = 0; k < route.length - 1; k++) {
    const a = route[k], b = route[k + 1], len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (left <= len) { const f = len > 0 ? left / len : 1; return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, done: false }; }
    left -= len;
  }
  const e = route[route.length - 1];
  return { x: e.x, y: e.y, z: e.z, done: true };
}

/** @typedef {{ perchY: number, halt?: () => void, inputActive?: boolean }} RidePlayer */
/** @typedef {{ cat: THREE.Object3D, perched?: unknown, perchHold?: unknown, idleTime?: number, ground?: { y: (x: number, z: number) => number, focus?: (y: number, x: number, z: number) => void } | null }} RideSession */
/** @typedef {{ bell?: () => void, peep?: (v?: number) => void, creak?: (v?: number) => void, tick?: (v?: number) => void, chime?: () => void, findChime?: () => void }} Sounds */
/** @typedef {{ update: (...args: unknown[]) => void, dispose: () => void, promptAt?: (pos: THREE.Vector3) => string | null, interact?: () => unknown, lift?: (cat: At) => unknown } & Record<string, unknown>} Life */
/** Adds the tower to the place's life. Returns the same life, grown. @template {{ dispose: () => void }} L */
export function addTower(/** @type {L} */ given, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, name?: string } | null, audio?: Sounds | null, player?: RidePlayer | null }} */ ctx) {
  const life = /** @type {Life} */ (/** @type {unknown} */ (given));
  const scene = ctx?.scene, still = !!ctx?.reducedMotion, sound = ctx?.audio ?? null, player = ctx?.player ?? null;
  /** @type {import('./paristower.js').DrawnTower | null} */ let drawn = null;
  /** @type {Generator<unknown, import('./paristower.js').DrawnTower> | null} */ let steps = null;
  let asked = false, gone = false, T0 = 0;
  /** @type {{ id: string, at: number } | null} */ let near = null; // the spot she was last offered
  /** @type {Record<string, number>} */ const did = {}; // when each spot last answered (its clock)
  let dabs = 0;
  // the basket: where it is (along its last route), and the ride or call under way
  let basketAt = 0;
  /** @type {{ route: ReturnType<typeof liftRoute>, d: number, to: number, carry: boolean, then?: { route: ReturnType<typeof liftRoute>, to: number } } | null} */ let ride = null;
  const seat = { x: 0, z: 0, y: 0 };
  // the sit-and-look
  /** @type {{ x: number, z: number, a: number, t: number } | null} */ let look = null;
  let lookW = 0;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), lookAt = new THREE.Vector3();

  function fetchTower() {
    asked = true;
    loadParisTower().then((m) => { if (!gone && scene) steps = m.towerSteps(scene, { low: !!ctx?.tier?.bare || ctx?.tier?.name === 'low' }); }).catch(() => { asked = false; });
  }
  function shown(/** @type {import('./paristower.js').DrawnTower} */ d) {
    drawn = d;
    const far = scene?.getObjectByName('parisb:tower');
    if (far) far.visible = false; // the far form goes in the frame the real one comes: never both
    placeMovers();
  }
  function placeMovers() {
    if (!drawn) return;
    const P = drawn.parts, S = (/** @type {string} */ id) => T.TOWER_SPOTS.find((s) => s.id === id) ?? T.TOWER_SPOTS[0];
    const sc = S('telescope'), pg = S('pigeons'), pt = S('paint'), rv = S('rivet'), bd = S('bird');
    P.scope.position.set(sc.x + 0.5, sc.y + 1.05, sc.z); P.scope.rotation.y = Math.PI / 2; // looking out east over the town
    P.pigeons.forEach((p, k) => { p.position.set(pg.x - 0.7, pg.y, pg.z + (k ? 0.45 : -0.35)); p.rotation.y = k ? 2.2 : 1.1; });
    P.brush.position.set(pt.x + 0.3, pt.y + 0.36, pt.z - 0.7); P.brush.rotation.y = 0.4;
    P.dab.position.set(pt.x + 0.2, pt.y + 0.75, T.TOWER.z - T.TOWER.p1.outer + 0.06); P.dab.scale.setScalar(0.01);
    P.rivet.position.set(T.TOWER.x + 9.05, rv.y + 0.55, rv.z); P.rivet.rotation.set(0, Math.PI / 2, 0);
    P.bird.position.set(bd.x - 0.6, bd.y + 0.05, bd.z);
    placeBasket(T.LIFT.stops[basketAt]);
  }
  function placeBasket(/** @type {{ x: number, y: number, z: number }} */ p) {
    if (!drawn) return;
    const lo = T.LIFT.stops[0], hi = T.LIFT.stops[T.LIFT.stops.length - 1];
    drawn.parts.basket.position.set(p.x, p.y + 0.02, p.z);
    const f = (p.y - lo.y) / (hi.y - lo.y); // the weight goes down as the basket goes up
    drawn.parts.weight.position.set(lo.x + (hi.x - lo.x) * (1 - f) + 2.4, lo.y + (hi.y - lo.y) * (1 - f) + 0.4, lo.z + (hi.z - lo.z) * (1 - f));
  }

  /** Her seat in the basket, once a frame while it carries her (the skateboard's way, src/skate/boardlive.js seatCat). */
  function seatCat(/** @type {RideSession | undefined} */ s, /** @type {{ x: number, y: number, z: number }} */ p) {
    if (!s?.cat || !player) return;
    const gy = s.ground?.y(p.x, p.z) ?? 0;
    seat.x = p.x; seat.z = p.z; seat.y = Math.max(0.05, p.y + 0.1 - gy);
    s.perched = seat; s.perchHold = seat; s.idleTime = 0;
    player.perchY = seat.y; player.halt?.();
    s.cat.position.set(p.x, gy + seat.y, p.z);
  }
  function rideEnds(/** @type {RideSession | undefined} */ s, /** @type {number} */ to) {
    const p = T.LIFT.stops[to];
    if (!s?.cat || !player) return;
    s.ground?.focus?.(p.y, p.x, p.z); // her floor is the stop's floor now (a stacked ground reads the floor under her)
    if (s.perched === seat) { s.perched = null; s.perchHold = null; player.perchY = 0; }
    s.cat.position.set(p.x, p.y, p.z);
  }
  function stepRide(/** @type {number} */ dt, /** @type {RideSession | undefined} */ s) {
    if (!ride) return;
    ride.d += T.LIFT.speed * Math.min(dt, 0.1);
    const p = alongRoute(ride.route, ride.d);
    placeBasket(p);
    if (ride.carry) seatCat(s, p);
    if (!p.done) return;
    basketAt = ride.to;
    if (ride.carry) { rideEnds(s, ride.to); sound?.creak?.(0.5); }
    // a call ends where she waits: then the ride itself, if she is still in reach of the stop
    const next = ride.then, here = s?.cat?.position;
    ride = null;
    if (next && here && liftStopAt(here) === basketAt) ride = { route: next.route, d: 0, to: next.to, carry: true };
  }
  function startLift(/** @type {number} */ from) {
    const to = LIFT_NEXT[from];
    const go = { route: liftRoute(from, to), to };
    sound?.creak?.(0.7);
    if (basketAt === from) ride = { ...go, d: 0, carry: true };
    else ride = { route: liftRoute(basketAt, from), d: 0, to: from, carry: false, then: go }; // it comes for her first
  }

  function answer(/** @type {string} */ id) {
    did[id] = T0;
    if (id === 'telescope') sound?.creak?.(0.6);
    else if (id === 'pigeons') sound?.peep?.(0.5);
    else if (id === 'paint') { dabs = Math.min(3, dabs + 1); sound?.tick?.(0.7); }
    else if (id === 'rivet') sound?.bell?.();
    else if (id === 'bird') sound?.chime?.();
    else if (id === 'look') { sound?.findChime?.(); return; }
  }
  /** The movers' clocks: each spot's answer plays out over a few seconds, then settles back (reduced motion: shorter, smaller). */
  function tickMovers() {
    if (!drawn) return;
    const P = drawn.parts, since = (/** @type {string} */ id) => (did[id] === undefined ? Infinity : T0 - did[id]), k = still ? 0.4 : 1;
    const ts = since('telescope');
    P.scope.rotation.y = Math.PI / 2 + (ts < 4 ? Math.sin(ts * 1.6) * 0.7 * k * (1 - ts / 4) : 0);
    P.scope.rotation.x = ts < 4 ? -0.15 * Math.sin(ts * 0.8) * k : 0;
    const tp = since('pigeons'), pg = T.TOWER_SPOTS.find((s) => s.id === 'pigeons') ?? T.TOWER_SPOTS[0];
    const hop = Math.min(1, tp / 0.6);
    P.pigeons[1].position.set(pg.x - 0.7 + (tp < 6 ? 0.5 * hop : 0.5 * Math.max(0, 1 - (tp - 6) / 2)), pg.y + (tp < 0.6 && !still ? Math.sin(hop * Math.PI) * 0.25 : 0), pg.z + 0.45 + (tp < 8 ? 0.3 * hop : 0));
    P.pigeons.forEach((p, n) => p.scale.set(1, still ? 1 : 1 + 0.03 * Math.sin(T0 * 1.3 + n * 2), 1)); // asleep: only breathing
    const tb = since('paint');
    P.brush.position.z = (T.TOWER_SPOTS.find((s) => s.id === 'paint') ?? T.TOWER_SPOTS[0]).z - 0.7 - (tb < 1.2 ? Math.sin((tb / 1.2) * Math.PI * 3) ** 2 * 0.25 * k : 0);
    P.brush.position.y = T.TOWER.p1.y + 0.36 + (tb < 1.2 ? 0.35 : 0);
    P.dab.scale.setScalar(dabs === 0 ? 0.01 : Math.min(dabs / 3, (dabs - 1) / 3 + Math.min(1, tb / 0.8) / 3));
    const tr = since('rivet');
    P.rivet.rotation.z = tr < 3 ? Math.sin(tr * 14) * 0.35 * k * (1 - tr / 3) : 0;
    tickBird(since('bird'));
  }
  function tickBird(/** @type {number} */ tb) {
    if (!drawn) return;
    const b = drawn.parts.bird, home = T.TOWER_SPOTS.find((s) => s.id === 'bird') ?? T.TOWER_SPOTS[0];
    const FLY = 9, BACK = 14; // seconds: it glides down over the lawn, then a new one is folded and waiting
    if (tb >= BACK || still) { b.visible = true; b.position.set(home.x - 0.6, home.y + 0.05, home.z); b.rotation.set(0, 0, 0); return; }
    if (tb >= FLY) { b.visible = false; return; }
    const f = tb / FLY, a = f * Math.PI * 2.2;
    b.visible = true;
    b.position.set(home.x - 0.6 - 30 * f + Math.sin(a) * 4 * f, home.y + 0.05 - (home.y - 0.6) * (f * f * 0.3 + f * 0.7), home.z - 26 * f + Math.cos(a) * 4 * f);
    b.rotation.set(0.2 * Math.sin(a * 2), -Math.PI / 4 + a * 0.2, 0.3 * Math.sin(a));
  }

  /** The sit-and-look: she sits on the rug, the camera slowly turns round her and takes in the town. Any move of hers ends it. */
  function stepLook(/** @type {number} */ dt, /** @type {THREE.Vector3 | undefined} */ cat, /** @type {THREE.Camera | undefined} */ camera) {
    if (look && cat && (Math.hypot(cat.x - look.x, cat.z - look.z) > 0.6 || player?.inputActive || look.t > LOOK.longest)) look = null;
    if (look) { look.t += dt; look.a += dt * (still ? LOOK.still : LOOK.turn); }
    lookW += ((look ? 1 : 0) - lookW) * Math.min(1, dt * LOOK.ease);
    if (lookW < 0.002 && !look) { lookW = 0; return; }
    if (!camera || !cat || !look && lookW === 0) return;
    const a = look?.a ?? 0, dx = Math.sin(a), dz = Math.cos(a);
    camPos.set(cat.x - dx * LOOK.back, cat.y + LOOK.up, cat.z - dz * LOOK.back);
    camLook.set(cat.x + dx * 40, cat.y - 9, cat.z + dz * 40); // out and down over the roofs
    lookAt.set(cat.x, cat.y + 0.4, cat.z).lerp(camLook, lookW);
    camera.position.lerp(camPos, lookW);
    camera.lookAt(lookAt);
  }

  const base = life.update, baseDispose = life.dispose, basePrompt = life.promptAt, baseInteract = life.interact, baseLift = life.lift;
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {THREE.Vector3 | undefined} */ catPos, /** @type {THREE.Camera | undefined} */ camera, /** @type {RideSession | undefined} */ session, /** @type {unknown[]} */ ...rest) {
    base(dt, t, catPos, camera, session, ...rest);
    T0 += Math.min(dt, 0.1);
    if (!asked && catPos && catPos.x < T.TOWER_FETCH_X) fetchTower();
    if (steps) { const r = steps.next(); if (r.done) { steps = null; shown(r.value); } }
    if (!drawn) return;
    if (camera) { const far = Math.hypot(camera.position.x - T.TOWER.x, camera.position.z - T.TOWER.z) > 90; for (const m of drawn.fine) m.visible = !far; }
    stepRide(dt, session);
    tickMovers();
    stepLook(dt, catPos, camera);
  }
  Object.assign(life, {
    update,
    promptAt(/** @type {THREE.Vector3} */ pos) {
      const s = drawn && !ride && !look ? towerSpotAt(pos) : null;
      near = s ? { id: s.id, at: T0 } : null;
      return s ? SPOT_PROMPTS[s.id]() : basePrompt?.(pos) ?? null;
    },
    interact() {
      if (!near || !drawn) return baseInteract?.();
      const id = near.id;
      answer(id);
      if (id === 'look') { const s = T.TOWER_SPOTS.find((p) => p.id === 'look') ?? T.TOWER_SPOTS[0]; look = { x: s.x, z: s.z, a: Math.atan2(s.x - T.TOWER.x, s.z - T.TOWER.z), t: 0 }; }
      return id;
    },
    lift(/** @type {At} */ cat) {
      const k = drawn && !ride ? liftStopAt(cat) : -1;
      if (k < 0) return baseLift?.(cat) ?? null;
      return { line: phrase(LIFT_NEXT[k] > k ? 'paris.prompt.towerLiftUp' : 'paris.prompt.towerLiftDown'), then: () => startLift(k) };
    },
    /** For the tests and the picture tools: what is drawn and doing what. */
    tower: () => ({ drawn: !!drawn, drawing: !!steps, basketAt, riding: !!ride?.carry, looking: !!look, info: drawn?.info ?? null, did: { ...did } }),
    dispose() {
      gone = true;
      steps?.return(/** @type {never} */ (undefined)); steps = null;
      drawn?.dispose(); drawn = null;
      baseDispose();
    },
  });
  return life;
}
