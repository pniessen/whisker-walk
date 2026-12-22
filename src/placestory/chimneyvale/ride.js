// THE BALLOON RIDE on a walk (spec sections 4.1 step 5 and 6.1): the waiting basket, once its three lines are tied, floats up to 5 m on its tether loop (a 14 x 7 m oval above the field), one slow lap of about 50 s at under 1 m/s,
// and lowers over 4 s. The boarding, seat, camera and clean-up are the ride kit's (src/world/ridekit.js, K1); this is the one thing it is told about the balloon: its path, its seat (a drawn lift above the ground), a level
// camera with its own FIXED pitch (a little over level, never a look down: no shared camera change), and "Come down" instead of a hop: a press starts a controlled 4 s lowering and the kit sets her on the open ground
// only when the basket is down. Nobody steers; the stick may nudge the speed. No jumping out in mid-air: the jump button is taken while she rides. Nothing is saved. No random number and no clock (the caller's dt).
// Reduced motion: the lap stays, the bob holds still and the top height is capped at 2 m.
import { phrase } from '../../clanphrases.js';
import { posAt, pathLength, createPathRide } from '../../world/pathride.js';
import { createPathRider } from '../../world/ridekit.js';
import { LIFT, SPEC, REACH, ovalFor, spotsFor, liftAt } from './beats.js';

/** @typedef {import('../../world/ridekit.js').Pt} Pt */
const IDLE_MPS = 1.2; // the empty basket drifts back to its step at this pace (a lap's worth at most)
const EYE_BACK = 5.0, EYE_UP = 2.3, LOOK_AHEAD = 8, LOOK_UP = 0.35; // the ride camera: behind the basket, a little above its floor, looking level (a hair up: about 1.5 degrees)

/**
 * @param {{ ground: (x: number, z: number) => number, player?: import('../../world/ridekit.js').Rider | null, reducedMotion?: boolean, ring: number, say: (line: string) => void, onRisen?: () => void, onDown?: (finished: boolean) => void }} ctx
 */
export function createBalloonRide(ctx) {
  const { ground, reducedMotion = false } = ctx;
  const path = ovalFor(ctx.ring), L = pathLength(path, true), spots = spotsFor(ctx.ring);
  let phase = /** @type {'rest' | 'rise' | 'float' | 'lower'} */ ('rest'), t = 0, lift = /** @type {number} */ (LIFT.REST), from = /** @type {number} */ (LIFT.TOP), dist = 0, ready = false, landed = false, risen = false;
  const at = createPathRide(path, SPEC, 0);
  const start = { ...at, v: 0 };
  const away = (/** @type {{ s: number }} */ r) => r.s > 1e-6 && r.s < L - 1e-6;

  const view = (/** @type {Pt} */ eye, /** @type {Pt} */ look) => {
    const r = rider.ride, fx = Math.sin(r.heading), fz = Math.cos(r.heading), y = ground(r.x, r.z) + lift;
    eye.x = r.x - fx * EYE_BACK; eye.z = r.z - fz * EYE_BACK; eye.y = y + EYE_UP;
    look.x = r.x + fx * LOOK_AHEAD; look.z = r.z + fz * LOOK_AHEAD; look.y = eye.y + LOOK_UP;
  };
  function startLower() {
    if (phase !== 'rise' && phase !== 'float') return;
    from = lift; phase = 'lower'; t = 0;
  }
  const rider = createPathRider({ ground, player: ctx.player, reducedMotion }, {
    seatId: 'chimneyvale-balloon',
    path, spec: SPEC, start,
    frame: { camEase: 2.2, view },
    seat: (r) => ({ x: r.x, z: r.z, y: lift, yaw: r.heading + Math.PI, pose: 'requestPet' }),
    canBoard: (r, cat) => ready && phase === 'rest' && !away(r) && Math.hypot(cat.x - r.x, cat.z - r.z) <= REACH.board && Math.abs(cat.y - ground(cat.x, cat.z)) < 0.6,
    setOff: (r) => ({ ...r, v: SPEC.vMin }),
    idle(r, dt) { // the empty basket: at rest on its step, or drifting back to it after she stepped out
      if (!away(r)) return r.v ? { ...r, v: 0 } : r;
      const s = Math.min(L, r.s + IDLE_MPS * dt);
      if (s >= L - 1e-6) return { ...r, ...posAt(path, 0, 0, true), s: 0, v: 0 };
      return { ...r, ...posAt(path, s, 0, true), s, v: 0.001 };
    },
    arrived: () => landed,
    hopWait: () => (phase === 'lower' && !landed ? phrase('chimneyvale.story.coming') : null),
    spots: { hop: spots, end: spots },
    lines: { board: () => phrase('chimneyvale.prompt.board'), off: () => phrase('chimneyvale.prompt.off') },
    say: ctx.say,
    onOff: (finished) => { ctx.onDown?.(finished); },
  });

  /** Each frame: the lift. */
  function tick(/** @type {number} */ dt) {
    if (rider.riding && phase === 'rest') { phase = 'rise'; t = 0; dist = 0; landed = false; risen = false; }
    if (!rider.riding && phase !== 'rest') { phase = 'rest'; t = 0; lift = LIFT.REST; landed = false; } // she is out (set down, or the walk ended)
    if (phase === 'rise') {
      t += dt; lift = liftAt('rise', t, reducedMotion);
      if (t >= LIFT.RISE_S && !risen) { risen = true; phase = 'float'; t = 0; ctx.onRisen?.(); }
    } else if (phase === 'float') {
      dist += Math.max(0, rider.ride.v) * dt;
      lift = liftAt('float', t, reducedMotion);
      if (dist >= L) startLower(); // the lap is done
    } else if (phase === 'lower') {
      t += dt;
      const u = Math.min(1, t / LIFT.LOWER_S), e = u * u * (3 - 2 * u);
      lift = Math.max(LIFT.REST, LIFT.REST + (from - LIFT.REST) * (1 - e));
      if (t >= LIFT.LOWER_S) { lift = LIFT.REST; landed = true; }
    }
  }

  return {
    rider,
    spots,
    get phase() { return phase; },
    get lift() { return lift; },
    get lapLength() { return L; },
    get ready() { return ready; },
    set ready(v) { ready = !!v; },
    get landed() { return landed; },
    /** True the whole time she is in the basket: the story takes the jump button (no jumping out in mid-air). */
    get riding() { return rider.riding; },
    promptAt: (/** @type {Pt} */ cat) => rider.promptAt(cat),
    /** The press: "Come down" starts the lowering first, then the kit waits for the basket to be down before it sets her out. */
    interact() { if (rider.riding) startLower(); return rider.interact(); },
    frame(/** @type {number} */ dt, /** @type {import('three').Camera | null | undefined} */ camera, /** @type {import('../../world/ridekit.js').Session | null | undefined} */ session) {
      tick(dt);
      rider.frame(dt, camera, session);
    },
    dispose() { rider.dispose(); },
  };
}
