// =============================================================================
// THE GONDOLA RIDE ON A WALK (Venice slice 2). A gondola waits at the south quay's landing. Stand by it: "Ride the gondola". She hops onto the stern, a gondolier poles along the
// fixed route (venicegondolaplan.js), under the two bridges, to the landing by the square, and sets her down there; boarding there takes her back. "Hop off" anywhere puts her
// on the nearest dry bank (under a bridge, as soon as she is out from it) and the empty gondola goes on to its landing. At the other landing: "Call the gondola". The boarding,
// seat, camera and clean-up are the ride kit's (ridekit.js). Nothing is saved. No random number and no clock of its own. Reduced motion: no bob, no stroke, no wake.
// =============================================================================
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { stepPath } from './pathride.js';
import { createPathRider } from './ridekit.js';
import * as G from './venicegondolaplan.js';
import { buildGondola, disposeGondola, DECK_Y, HIP, CROUCH, BOW } from './venicegondolaparts.js';
import './venicegondolawords.js';

/** @typedef {import('./pathride.js').PathRide} Ride */
/** @typedef {{ x: number, y: number, z: number }} Pt */

const say = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: true });
const near = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const target = (/** @type {Ride} */ r) => (r.dir > 0 ? G.ROUTE_LEN : 0);
const atRest = (/** @type {Ride} */ r) => Math.abs(r.s - target(r)) < 1e-6;
const level = () => 0; // the boat, the water and the banks are level: a bridge overhead is not a floor
const GONDOLIER_AT = 0.75, SEAT_AT = 1.45; // metres from the middle, toward the stern

/** Her place on the stern, a little to the left (a second cat sits to her right: coop/seatpillion.js). */
function seatOn(/** @type {Ride} */ r) {
  const b = G.boatAt(r.s), h = b.heading + (r.dir > 0 ? 0 : Math.PI);
  const x = b.x - Math.sin(h) * SEAT_AT + Math.cos(h) * 0.2, z = b.z - Math.cos(h) * SEAT_AT - Math.sin(h) * 0.2;
  return { x, z, y: DECK_Y, yaw: h + Math.PI, pose: 'requestPet' };
}

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean, ground?: { y: (x: number, z: number) => number } | null, player?: import('./ridekit.js').Rider | null }} ctx */
export function createGondolaLive(ctx) {
  const { scene, reducedMotion = false } = ctx;
  const parts = buildGondola();
  scene.add(parts.boat, parts.man, parts.wake);
  let clock = 0;
  let stand = -GONDOLIER_AT; // where the gondolier stands, along the boat

  // a low view from astern, along the route (so it is always over the water), under the bridges' height all the way
  const view = (/** @type {Pt} */ eye, /** @type {Pt} */ look) => {
    const r = rider.ride;
    const back = G.boatAt(r.s - r.dir * 4.4), on = G.boatAt(r.s + r.dir * 3);
    const h = back.heading + (r.dir > 0 ? 0 : Math.PI);
    eye.x = back.x - Math.cos(h) * 0.35; eye.y = 1.22; eye.z = back.z + Math.sin(h) * 0.35;
    look.x = on.x; look.y = 0.6; look.z = on.z;
  };

  const landingNear = (/** @type {Pt} */ cat) => G.LANDINGS.find((l) => near(cat, l.quay) <= G.REACH.quay) ?? null;
  const rider = createPathRider({ ground: level, player: ctx.player, reducedMotion }, {
    seatId: 'venice-gondola',
    path: G.ROUTE, spec: G.SPEC,
    start: { s: 0, v: 0, lat: 0, dir: -1, x: G.ROUTE[0].x, z: G.ROUTE[0].z, heading: 0, stop: null, dwell: 0, lastStop: null }, // at rest at the south landing
    frame: { camEase: 2.4, view },
    seat: seatOn,
    canBoard(r, cat) {
      if (!atRest(r) || cat.y > 0.6) return false;
      const here = G.LANDINGS.find((l) => Math.abs(l.s - r.s) < 1e-6);
      return !!here && (near(cat, here.quay) <= G.REACH.quay || near(cat, seatOn(r)) <= G.REACH.boat || near(cat, G.boatAt(r.s)) <= G.REACH.boat);
    },
    setOff: (r) => ({ ...r, dir: r.s < G.ROUTE_LEN / 2 ? 1 : -1, v: G.SPEC.vMin }),
    offer(r, cat) {
      const here = landingNear(cat);
      if (!here || cat.y > 0.6) return null;
      if (Math.abs(here.s - target(r)) < 1e-6) return atRest(r) ? null : { line: phrase('venice.gondola.coming'), act: () => say('venice-gondola-coming', phrase('venice.gondola.coming')) };
      return { line: phrase('venice.gondola.call'), act: () => { rider.ride = { ...rider.ride, dir: here.s > 0 ? 1 : -1 }; say('venice-gondola-call', phrase('venice.gondola.called')); } };
    },
    idle: (r, dt) => (atRest(r) ? (r.v ? { ...r, v: 0 } : r) : stepPath(r, null, dt, G.SPEC, G.ROUTE)),
    arrived: atRest,
    hopWait: (r) => (G.bridgeGap(seatOn(r).x, seatOn(r).z) < 1 ? phrase('venice.gondola.bridge') : null),
    spots: { hop: G.HOP_SPOTS, end: G.END_SPOTS },
    lines: { board: () => phrase('venice.gondola.board'), off: () => phrase('venice.gondola.off') },
    say: (line) => say('venice-gondola-wait', line),
    pushOff: G.PUSH_OFF,
    under: (x, z) => ctx.ground?.y(x, z) ?? 0, // the bridges are over her, not under her
    onOff: (finished) => { if (finished) say('venice-gondola-land', phrase('venice.gondola.land')); },
  });

  // beside where she was set down, for a second cat riding with her
  const setDown = rider.hooks.setDown;
  rider.hooks.setDown = () => {
    const at = /** @type {(typeof G.HOP_SPOTS)[number] | null} */ (setDown());
    return at && { x: at.x + at.along.x * G.BESIDE, z: at.z + at.along.z * G.BESIDE };
  };

  function draw(/** @type {number} */ dt) {
    const r = rider.ride, b = G.boatAt(r.s);
    const way = b.heading + (r.dir > 0 ? 0 : Math.PI); // the way she is going
    const moving = r.v > 0.05;
    const bob = reducedMotion ? 0 : Math.sin(clock * 1.8) * 0.008;
    parts.boat.position.set(b.x, bob, b.z);
    parts.boat.rotation.y = b.heading;
    // the gondolier walks to the stern, left of the seat
    const to = -r.dir * GONDOLIER_AT;
    stand += Math.sign(to - stand) * Math.min(Math.abs(to - stand), dt * 1.8);
    const x = b.x + Math.sin(b.heading) * stand + Math.cos(way) * 0.17, z = b.z + Math.cos(b.heading) * stand - Math.sin(way) * 0.17;
    const duck = Math.max(0, Math.min(1, 1.8 - G.bridgeGap(x, z))); // down before the arch, up after it
    const stroke = reducedMotion || !moving ? 0 : Math.sin(clock * 2.2);
    parts.man.position.set(x, DECK_Y + bob, z);
    parts.man.rotation.y = way;
    parts.legs.scale.y = 1 - (CROUCH / HIP) * duck;
    parts.body.position.y = HIP - CROUCH * duck;
    parts.body.rotation.x = 0.12 + stroke * 0.14 * (1 - duck) + BOW * duck;
    parts.oar.rotation.set(0.45 + stroke * 0.25 - BOW * duck, 0, -0.55 * (1 - duck) - 1.5 * duck);
    parts.wake.visible = moving && !reducedMotion;
    parts.wake.position.set(b.x, 0, b.z);
    parts.wake.rotation.y = way;
  }
  draw(0);

  return {
    parts,
    rider,
    promptAt: rider.promptAt,
    interact: rider.interact,
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {unknown} */ _catPos, /** @type {import('three').Camera | null} */ camera = null, /** @type {import('./ridekit.js').Session | null} */ session = null) {
      const d = dt > 0 ? dt : 0;
      clock += d;
      rider.frame(d, camera, session);
      draw(d);
    },
    dispose() {
      rider.dispose();
      disposeGondola([parts.boat, parts.man, parts.wake]);
    },
  };
}
