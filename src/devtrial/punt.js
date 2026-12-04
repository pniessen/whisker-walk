// TRIAL ONLY (docs/trials/punt.md): the Docks punt. Dev server with ?punt=1; main.js reaches it behind import.meta.env.DEV, so no build has it.
// Not for merging: plain English strings, no word tables, no saved data, no co-walk.
//
// The ride is the seal ride's pattern (world/reefsealride.js): wrap the walk's session.fair, hold session.perched / perchHold on a seat record, set
// player.perchY above 0 (which switches the water and collider passes off), carry the camera by the cat's own movement.
// ONE BUTTON: the action button boards; aboard and moored, it goes where she is LOOKING (across, to the barge, or ashore). The paw button hops ashore.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';

export const PUNT = Object.freeze({ speed: 1.4, seatY: 0.32, reach: 2.3 });
export const DRIFT = Object.freeze({ speed: 0.8, from: 21.8, to: 37, every: 22, catchR: 0.9 });
// The steps stand at x 28.3: the one stretch free of the dressing's moored boats on BOTH banks (docksdressing.js BOATS: 23..27, 29.7..33.3, 33.6..36.8).
export const STEPS_X = 28.3;
// punt: where the boat lies; land: the dry spot she is set down on (none at the barge: she stays aboard)
export const MOORINGS = Object.freeze({
  north: Object.freeze({ name: 'the north steps', x: STEPS_X, z: 2.2, land: Object.freeze({ x: STEPS_X, z: 4.7 }), along: 'z' }),
  south: Object.freeze({ name: 'the south steps', x: STEPS_X, z: -2.2, land: Object.freeze({ x: STEPS_X, z: -4.7 }), along: 'z' }),
  barge: Object.freeze({ name: 'the old barge', x: 20.2, z: 0, land: null, along: 'x' }),
});
/** @typedef {keyof typeof MOORINGS} Mooring */

// The points the punt passes through. To or from the barge it runs mid-canal first, clear of the red boat moored at x 25.
/** @param {Mooring} from @param {Mooring} to @returns {{ x: number, z: number }[]} */
export function route(from, to) {
  const mid = from === 'barge' || to === 'barge' ? [{ x: STEPS_X, z: 0 }] : [];
  return [...mid, { x: MOORINGS[to].x, z: MOORINGS[to].z }];
}

// What the button would do for a rider moored at `at` who looks along (fx, fz): another mooring or 'ashore', whichever lies nearest her view.
/** @param {Mooring} at @param {number} fx @param {number} fz @returns {Mooring | 'ashore'} */
export function pickTarget(at, fx, fz) {
  const here = MOORINGS[at];
  let best = /** @type {Mooring | 'ashore'} */ ('ashore'), score = -Infinity;
  const ask = (/** @type {Mooring | 'ashore'} */ id, /** @type {number} */ dx, /** @type {number} */ dz) => {
    const s = (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1);
    if (s > score) { score = s; best = id; }
  };
  for (const id of /** @type {Mooring[]} */ (Object.keys(MOORINGS))) if (id !== at) ask(id, MOORINGS[id].x - here.x, MOORINGS[id].z - here.z);
  if (here.land) ask('ashore', here.land.x - here.x, here.land.z - here.z);
  return best;
}

function box(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), litMaterial(color));
  m.position.set(x, y, z);
  return m;
}

export function buildPunt() { // long axis +z
  const g = new THREE.Group();
  g.add(box(1.0, 0.1, 2.4, 0x7a5a3a, 0, 0.09, 0));
  for (const s of [-1, 1]) {
    g.add(box(0.1, 0.22, 2.4, 0x8a3a30, s * 0.55, 0.19, 0));
    g.add(box(1.0, 0.22, 0.1, 0x8a3a30, 0, 0.19, s * 1.15));
  }
  g.add(box(0.9, 0.08, 0.3, 0xb08a5a, 0, 0.2, 0.7));
  return g;
}

export function buildSteps() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) g.add(box(1.8, 0.12, 0.28, 0x9a958a, STEPS_X, 0.38 - i * 0.12, s * (3.9 - i * 0.28)));
    for (const dx of [-1, 1]) g.add(box(0.16, 0.9, 0.16, 0x5a4030, STEPS_X + dx, 0.45, s * 3.75));
  }
  return g;
}

// One punt for one walk. update() runs from session.fair.update, after player.update.
export function createPunt({ session, player, camera, say = (/** @type {string} */ _t) => {} }) {
  const boat = buildPunt(), steps = buildSteps(), bundle = box(0.5, 0.25, 0.4, 0x3a6ac0, 0, 0.12, 0);
  session.scene.add(boat, steps, bundle);
  let at = /** @type {Mooring} */ ('north'), to = /** @type {Mooring | null} */ (null), aboard = false, legs = /** @type {{ x: number, z: number }[]} */ ([]);
  let lastLand = /** @type {{ x: number, z: number }} */ (MOORINGS.north.land);
  let want = /** @type {'board' | 'go' | 'ashore' | null} */ (null), offered = /** @type {{ kind: 'board' | 'go' | 'ashore', target?: Mooring } | null} */ (null), target = /** @type {Mooring | null} */ (null);
  let clock = 0, caught = 0, got = false, cycle = -1;
  const seat = { x: 0, z: 0, y: PUNT.seatY, yaw: 0, pose: 'requestPet', ride: false };
  const origFair = session.fair, origLife = session.areaLife;
  const park = () => { const m = MOORINGS[at]; boat.position.set(m.x, 0, m.z); boat.rotation.y = m.along === 'x' ? Math.PI / 2 : 0; };
  park();

  const hold = () => {
    const cat = session.cat;
    seat.x = boat.position.x; seat.z = boat.position.z;
    session.perched = seat; session.perchHold = seat;
    player.perchY = PUNT.seatY;
    cat.position.set(seat.x, PUNT.seatY, seat.z);
    cat.rotation.y = seat.yaw;
    session.idleTime = 0;
  };
  const face = (/** @type {number} */ dx, /** @type {number} */ dz) => { seat.yaw = Math.atan2(dx, dz) + Math.PI; };
  const letGo = () => {
    aboard = false; to = null;
    if (session.perched === seat) session.perched = null;
    if (session.perchHold === seat) session.perchHold = null;
    if (session.fair?.riding?.id === 'docks-punt') session.fair.riding = null;
    player.perchY = 0;
    player.halt?.();
  };
  const ashore = () => {
    const spot = /** @type {{ x: number, z: number }} */ (MOORINGS[at].land ?? lastLand);
    letGo();
    session.cat.position.set(spot.x, 0, spot.z);
    session.cat.rotation.y = Math.atan2(spot.x - boat.position.x, spot.z - boat.position.z) + Math.PI;
  };
  const board = () => {
    aboard = true;
    lastLand = MOORINGS[at].land ?? lastLand;
    player.halt?.();
    if (session.fair) session.fair.riding = { id: 'docks-punt' };
    const f = player.forward();
    face(f.x, f.z);
    hold();
  };
  const carryCamera = (/** @type {THREE.Vector3} */ from) => { camera?.position.add(session.cat.position.clone().sub(from)); };

  const step = (/** @type {number} */ dt) => {
    clock += dt;
    const lap = Math.floor(clock / DRIFT.every), bx = DRIFT.from + (clock - lap * DRIFT.every) * DRIFT.speed;
    if (lap !== cycle) { cycle = lap; got = false; }
    bundle.visible = !got && bx < DRIFT.to;
    bundle.position.set(bx, 0.12 + Math.sin(clock * 3) * 0.02, 0);
    if (aboard && session.perched !== seat) { ashore(); return; } // something else took her off the seat: never into the water
    const before = session.cat.position.clone();
    const press = want; want = null;
    if (press === 'board' && !aboard && !session.perched) { board(); carryCamera(before); return; }
    if (press === 'ashore' && aboard && !to && MOORINGS[at].land) { ashore(); carryCamera(before); return; }
    if (press === 'go' && aboard && !to && target) { to = target; legs = route(at, to); }
    if (!aboard) return;
    if (to) {
      let go = PUNT.speed * dt; // one steady speed, round the corner too
      while (legs.length) {
        const dx = legs[0].x - boat.position.x, dz = legs[0].z - boat.position.z, d = Math.hypot(dx, dz);
        if (d > 1e-6) { face(dx, dz); boat.rotation.y = Math.atan2(dx, dz); }
        if (d > go) { boat.position.x += (dx / d) * go; boat.position.z += (dz / d) * go; break; }
        boat.position.x = legs[0].x; boat.position.z = legs[0].z; go -= d; legs.shift();
      }
      if (!legs.length) { at = to; to = null; lastLand = MOORINGS[at].land ?? lastLand; park(); }
      if (bundle.visible && Math.hypot(bundle.position.x - boat.position.x, bundle.position.z - boat.position.z) < DRIFT.catchR) { got = true; caught++; say('Got it!'); }
    } else {
      const f = player.forward(), pick = pickTarget(at, f.x, f.z);
      if (pick === 'ashore') face(lastLand.x - boat.position.x, lastLand.z - boat.position.z);
      else face(MOORINGS[pick].x - boat.position.x, MOORINGS[pick].z - boat.position.z);
    }
    hold();
    carryCamera(before);
  };

  session.fair = {
    ...origFair,
    update(dt, t, c) { origFair?.update?.(dt, t, c); step(dt > 0 ? Math.min(dt, 0.25) : 0); },
    late(dt, t, c) { origFair?.late?.(dt, t, c); if (aboard) session.perchHold = seat; },
    // the paw button: hop ashore at a step; swallowed mid-glide and at the barge (a plain jump would drop her in the canal)
    jump(c) { if (!aboard) return origFair?.jump?.(c) ?? false; if (!to && want !== 'go' && MOORINGS[at].land) want = 'ashore'; return true; },
    pawKind(...a) { return aboard ? 'none' : (origFair?.pawKind?.(...a) ?? null); },
    groundSpot() { return aboard ? { x: lastLand.x, z: lastLand.z } : (origFair?.groundSpot?.() ?? null); },
  };

  const life = {
    ...origLife,
    promptAt(catPos) {
      offered = null;
      let line = /** @type {string | null} */ (null);
      if (!aboard) {
        const m = MOORINGS[at];
        if (!session.perched && m.land && (Math.hypot(catPos.x - m.land.x, catPos.z - m.land.z) < PUNT.reach || Math.hypot(catPos.x - m.x, catPos.z - m.z) < 1.8)) { offered = { kind: 'board' }; line = 'E — climb into the punt'; }
      } else if (!to) {
        const f = player.forward(), pick = pickTarget(at, f.x, f.z);
        if (pick === 'ashore') { offered = { kind: 'ashore' }; line = 'E — hop ashore'; }
        else { offered = { kind: 'go', target: pick }; line = `E — push off to ${MOORINGS[pick].name}`; }
      }
      return line ?? origLife?.promptAt?.(catPos) ?? null;
    },
    interact() {
      const o = offered; offered = null;
      if (!o) { origLife?.interact?.(); return; }
      want = o.kind;
      if (o.kind === 'go') target = o.target ?? null;
    },
  };
  session.areaLife = life;

  return {
    boat, bundle, steps, seat, camera,
    get state() { return { at, to, aboard, caught, boat: { x: boat.position.x, z: boat.position.z }, bundle: { x: bundle.position.x, shown: bundle.visible }, clock }; },
    step,
  };
}

// main.js: put a punt on every Docks walk.
export function install({ sessionStore, player, camera, hud }) {
  let seen = null;
  // areaId is written onto the session late in the walk's start, so look once a frame rather than at sessionStore.set
  const look = () => {
    requestAnimationFrame(look);
    const session = sessionStore.get();
    if (!session || session === seen || !session.areaId) return;
    seen = session;
    if (session.areaId === 'docks') window['__punt'] = createPunt({ session, player, camera, say: (t) => hud.toast(t) });
  };
  look();
}
