// The ridden punt, the seal ride's pattern (world/reefsealride.js): hold session.perched on a seat record, keep player.perchY above 0
// (which switches the water and collider passes off), carry the camera by the cat's own movement. The story's own prompt, interact
// and jump drive it; session.fair is wrapped only for what a mid-walk note and the paw button read. She is never dropped in the water:
// whatever ends a ride sets her down on the last steps she stood at.
import { MOORINGS, PUNT, R as REACH } from './layout.js';
import { newPunt, pushOff, stepPunt, pickTarget } from './rules.js';
import { createRideLeap } from '../../game/rideleap.js';

/** @typedef {import('./rules.js').Mooring} Mooring */
/** @typedef {{ perchY: number, halt?(): void, forward(): { x: number, z: number }, viewYaw?(): number, setViewYaw?(v: number): void }} Rider */
/** @typedef {{ riding?: { id?: string } | null, late?: (...a: unknown[]) => unknown, pawKind?: (...a: unknown[]) => unknown, groundSpot?: () => unknown }} Fair */
/** @typedef {{ cat: import('three').Object3D, perched?: object | null, perchHold?: object | null, idleTime?: number, leaping?: boolean, climbT?: number, leapArc?: { dx: number, dy: number, dz: number } | null, reducedMotion?: boolean, fair?: Fair | null }} Sess */
const RIDE_ID = 'docks-punt';
const WATER = 0; // the punt floats at the canal's own level

/** @param {{ session: Sess, player: Rider, camera?: import('three').Camera | null, boat: import('three').Object3D, ground: { y(x: number, z: number): number }, hers(): boolean, aim(at: Mooring): number | null, find(): void, sound(name: string): void }} ctx */
export function createRide(ctx) {
  const { session, player, camera, boat } = ctx;
  let p = newPunt('north');
  let aboard = false;
  let lastLand = /** @type {Mooring} */ ('north');
  const seat = { x: 0, z: 0, y: PUNT.seatY, yaw: 0, pose: 'requestPet', ride: false };
  const origFair = session.fair ?? null;
  const leap = createRideLeap({ floor: (x, z) => ctx.ground.y(x, z) });
  const who = { cat: session.cat, player, session };

  const landOf = () => /** @type {{ x: number, z: number }} */ (MOORINGS[lastLand].land);
  const face = (/** @type {number} */ dx, /** @type {number} */ dz) => { seat.yaw = Math.atan2(dx, dz) + Math.PI; };
  function place() {
    boat.position.set(p.x, WATER, p.z);
    boat.rotation.y = p.to ? Math.atan2(p.dx, p.dz) : MOORINGS[p.at].along === 'x' ? Math.PI / 2 : 0;
    boat.userData = { at: p.at, to: p.to, aboard };
  }
  function hold() {
    seat.x = p.x; seat.z = p.z;
    session.perched = seat; session.perchHold = seat;
    player.perchY = PUNT.seatY;
    session.cat.position.set(p.x, PUNT.seatY, p.z);
    session.cat.rotation.y = seat.yaw;
    session.idleTime = 0;
  }
  // the camera goes where she goes
  function carry(/** @type {() => void} */ move) {
    const c = session.cat.position, x = c.x, y = c.y, z = c.z;
    move();
    if (camera) camera.position.set(camera.position.x + c.x - x, camera.position.y + c.y - y, camera.position.z + c.z - z);
  }
  const turnView = () => { const yaw = ctx.aim(p.at); if (yaw !== null) player.setViewYaw?.(yaw); };

  /** @param {boolean} [jumpDown] false: the walk or the story ends, or something else has taken her off the seat: at once */
  function ashore(jumpDown = true) {
    if (!jumpDown) leap.finish();
    if (!aboard) return;
    aboard = false;
    // set down mid-crossing: the punt goes on to where it was bound
    if (p.to) p = newPunt(p.to);
    if (MOORINGS[p.at].land) lastLand = p.at;
    const spot = landOf();
    if (session.perched === seat) session.perched = null;
    if (session.perchHold === seat) session.perchHold = null;
    if (session.fair?.riding?.id === RIDE_ID) session.fair.riding = null;
    session.cat.rotation.y = Math.atan2(spot.x - p.x, spot.z - p.z) + Math.PI;
    const down = { x: spot.x, y: ctx.ground.y(spot.x, spot.z), z: spot.z };
    // a jump to the steps (game/rideleap.js); the camera is the player's own while she is in the air
    if (jumpDown) leap.begin(who, { to: () => down }, true);
    else carry(() => { player.perchY = 0; player.halt?.(); session.cat.position.set(down.x, down.y, down.z); });
    place();
  }
  // she leaps in (game/rideleap.js); the punt is hers to push off once she has landed
  function board() {
    lastLand = p.at;
    face(0, -Math.sign(p.z));
    const at = { x: p.x, y: PUNT.seatY, z: p.z };
    leap.begin(who, { to: () => at, land: () => {
      aboard = true;
      if (session.fair) session.fair.riding = { id: RIDE_ID };
      carry(hold);
      turnView();
      place();
      ctx.sound('creak');
    } });
  }

  // What the action button does here, or null.
  /** @returns {{ line: string, run(): void } | null} */
  function action(/** @type {{ x: number, z: number }} */ at) {
    if (leap.on) return null;
    if (!aboard) {
      const m = MOORINGS[p.at];
      if (p.to || !m.land || session.perched || session.leaping) return null;
      const near = Math.hypot(at.x - m.land.x, at.z - m.land.z) < REACH.step || Math.hypot(at.x - m.x, at.z - m.z) < 1.8;
      return near ? { line: 'E — climb into the punt', run: board } : null;
    }
    if (p.to) return null;
    const f = player.forward(), pick = pickTarget(p.at, f.x, f.z, ctx.hers());
    if (pick === 'ashore') return { line: 'E — hop ashore', run: () => ashore() };
    if (pick === 'find') return { line: 'E — see what washed up', run: ctx.find };
    return { line: `E — push off to ${MOORINGS[pick].name}`, run: () => { pushOff(p, pick); ctx.sound('splash'); place(); } };
  }

  /** @type {Fair} */
  const wrapped = {
    ...origFair,
    late: (...a) => { origFair?.late?.(...a); if (aboard) session.perchHold = seat; },
    pawKind: (...a) => (leap.on ? 'none' : aboard ? (!p.to && MOORINGS[p.at].land ? 'down' : 'none') : origFair?.pawKind?.(...a) ?? null),
    groundSpot: () => (aboard || leap.on ? { ...landOf() } : origFair?.groundSpot?.() ?? null),
  };
  session.fair = wrapped;
  place();

  return {
    get aboard() { return aboard; },
    get punt() { return p; },
    action,
    ashore,
    // the paw button: hop ashore at a step; swallowed mid-crossing and at the barge (a plain jump would drop her in the canal)
    jump() {
      if (leap.on) return true;
      if (!aboard) return false;
      if (!p.to && MOORINGS[p.at].land) ashore();
      return true;
    },
    // lie at these steps (only while she is not aboard)
    moor(/** @type {Mooring} */ at) { if (aboard || leap.boarding) return; p = newPunt(at); lastLand = at; place(); },
    turnView,
    step(/** @type {number} */ dt) {
      if (aboard && session.perched !== seat) { ashore(false); return; } // something else took her off the seat
      leap.step(dt);
      const arrived = stepPunt(p, dt);
      if (aboard) {
        if (p.to) face(p.dx, p.dz);
        carry(hold);
        if (arrived) {
          if (MOORINGS[p.at].land) { lastLand = p.at; face(0, -Math.sign(p.z)); } else face(-1, 0);
          carry(hold);
          turnView();
          ctx.sound('thump');
        }
      }
      place();
    },
    dispose() {
      ashore(false);
      if (session.fair === wrapped) session.fair = origFair;
    },
  };
}
