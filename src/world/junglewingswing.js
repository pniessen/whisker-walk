// =============================================================================
// THE VINE SWING ON A WALK (owner's play test, 2026-12-10). Stand by it: "Swing". She hops onto the plank seat and sits while it swings gently to and fro along the canopy walk, with the
// camera held where it would be over a still seat. The action button ("Hop off") or the jump button hops her down onto the open ground behind the seat; a push of the stick takes her off
// too, as from any perch (climbing.js stickTakesOff). Under reduced motion it only rocks a little. A walk that ends while she swings sets her down first.
//
// HOW IT HOOKS IN (the sled's way, world/snowvillesledlive.js): on its first frame it swaps the walk's `session.fair` for a copy with its own update, late, jump, pawKind, canBoard and
// groundSpot, and puts the old one back at the end. It never sets `fair.riding`, so a co-op partner is not held back (the partner sees her seated by her height, remotecats.js).
// Nothing is saved. No random number and no clock of its own.
// =============================================================================
import { phrase } from '../clanphrases.js';
import { createRideLeap } from '../game/rideleap.js';
import * as P from './jungleplan.js';
import * as W from './junglewingplan.js';
import { swingMesh } from './junglewingparts.js';

export const SWING_RIDE = Object.freeze({ reach: 2.0, angle: 0.12, calm: 0.02, build: 3, settle: 1.6, give: 4 }); // metres; radians; seconds to full swing, to fall still; the camera's catch-up rate

/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {{ perchY?: number, halt?: () => void, inputActive?: boolean }} SwingPlayer */
/** @typedef {{ update?: (dt: number, t: number, args: SwingArgs) => void, late?: (dt: number, t: number, args: SwingArgs) => void, jump?: (a: unknown) => boolean, pawKind?: (...a: unknown[]) => string | null, canBoard?: (...a: unknown[]) => boolean, groundSpot?: () => unknown, riding?: unknown, hopOff?: unknown }} FairHook */
/** @typedef {{ cat?: import('three').Object3D, perched?: unknown, perchHold?: unknown, leaping?: boolean, climbT?: number, idleTime?: number, reducedMotion?: boolean, fair?: FairHook | null }} SwingSession */
/** @typedef {{ cat: import('three').Object3D, player: SwingPlayer, session: SwingSession }} SwingArgs */

// the way it swings (along the walkway) and the open ground she hops down to, behind the seat
const along = Math.hypot(W.WALK.b.x - W.WALK.a.x, W.WALK.b.z - W.WALK.a.z);
const NX = (W.WALK.b.x - W.WALK.a.x) / along;
const NZ = (W.WALK.b.z - W.WALK.a.z) / along;
export const SWING_DOWN = Object.freeze({ x: W.SWING.x - NX, z: W.SWING.z - NZ });
const YAW = Math.atan2(NX, NZ) + Math.PI; // she faces the way it swings first

export function createSwing(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean }} */ { scene, reducedMotion = false }) {
  const mesh = swingMesh();
  scene.add(mesh);
  const len = W.swingLength();
  const pivotY = W.swingPivotY();
  const rate = Math.sqrt(9.8 / len); // a pendulum of this length
  const gy = P.jungleY;
  const rest = { x: W.SWING.x, y: gy(W.SWING.x, W.SWING.z) + W.SWING.seat, z: W.SWING.z };
  const down = { x: SWING_DOWN.x, y: gy(SWING_DOWN.x, SWING_DOWN.z), z: SWING_DOWN.z };
  const seat = { x: rest.x, z: rest.z, y: W.SWING.seat, pose: 'perch' };
  const leap = createRideLeap({ floor: gy, reducedMotion });
  /** @type {SwingArgs | null} */ let who = null;
  /** @type {SwingSession | null} */ let hooked = null;
  /** @type {FairHook | null | undefined} */ let orig = null;
  let riding = false;
  let want = false;
  let time = 0;
  let amp = 0;
  let angle = 0;
  let camera = /** @type {import('three').Camera | null | undefined} */ (null);
  const slack = { x: 0, y: 0, z: 0 }; // how far the follow camera's cat is from the still seat: taken back off the camera

  const near = (/** @type {Pt} */ p) => Math.hypot(p.x - W.SWING.x, p.z - W.SWING.z) <= SWING_RIDE.reach && Math.abs((p.y ?? gy(p.x, p.z)) - gy(p.x, p.z)) < 0.5;
  // only cat one, on the ground and free (a couch partner asks with its own place: no offer)
  function open(/** @type {Pt} */ p) {
    const s = hooked;
    const c = s?.cat?.position;
    return !!c && !riding && !leap.on && !s?.perched && !s?.leaping && !s?.fair?.riding && Math.hypot(p.x - c.x, p.z - c.z) < 0.05 && near(p);
  }

  function swingTo() {
    mesh.rotation.set(0, 0, 0);
    mesh.rotateY(Math.atan2(NX, NZ));
    mesh.rotateX(-angle);
    const out = Math.sin(angle) * len;
    seat.x = rest.x + NX * out;
    seat.z = rest.z + NZ * out;
    seat.y = pivotY - Math.cos(angle) * len - gy(seat.x, seat.z);
  }

  function sit(/** @type {SwingArgs} */ { cat, player, session }) {
    session.perched = seat;
    player.perchY = seat.y;
    cat.position.set(seat.x, gy(seat.x, seat.z) + seat.y, seat.z);
    cat.rotation.set(0, YAW, 0);
    session.idleTime = 0;
  }

  const release = () => {
    riding = false;
    if (hooked?.fair) hooked.fair.hopOff = null;
  };

  const hopOff = {
    line: '',
    interact() {
      if (!riding || !who) return null;
      const { cat, player, session } = who;
      release();
      session.perched = null;
      session.perchHold = null;
      leap.begin({ cat, player, session }, { to: () => down }, true);
      return 'off';
    },
  };

  function board(/** @type {SwingArgs} */ args) {
    leap.begin(args, { to: () => rest, land: () => {
      riding = true;
      time = 0;
      sit(args);
      args.session.perchHold = args.player.inputActive ? seat : null; // a stick still held does not take her straight off (climbing.js)
      hopOff.line = phrase('jungle.swing.off');
      if (args.session.fair) args.session.fair.hopOff = hopOff;
    } });
  }

  const hooks = {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {SwingArgs} */ args) {
      orig?.update?.(dt, t, args);
      who = args;
      const { cat, session } = args;
      const d = dt > 0 ? dt : 0;
      leap.step(d);
      if (want && open(cat.position)) board(args);
      want = false;
      if (riding && session.perched !== seat) release(); // the stick, or something else, took her off
      if (riding) amp = (reducedMotion ? SWING_RIDE.calm : SWING_RIDE.angle) * Math.min(1, (time + d) / SWING_RIDE.build);
      else amp *= Math.exp(-d / SWING_RIDE.settle); // the empty seat falls still
      // where the follow camera saw her this frame, before the seat moves on
      if (riding) { slack.x = cat.position.x - rest.x; slack.y = cat.position.y - rest.y; slack.z = cat.position.z - rest.z; }
      else { const k = Math.exp(-d * SWING_RIDE.give); slack.x *= k; slack.y *= k; slack.z *= k; }
      time += d;
      angle = amp * Math.sin(rate * time);
      swingTo();
      if (riding) sit(args);
    },
    late(/** @type {number} */ dt, /** @type {number} */ t, /** @type {SwingArgs} */ args) {
      orig?.late?.(dt, t, args);
      if (camera) { camera.position.x -= slack.x; camera.position.y -= slack.y; camera.position.z -= slack.z; }
    },
    jump(/** @type {unknown} */ a) {
      if (leap.on) return true;
      if (riding) { hopOff.interact(); return true; }
      return orig?.jump?.(a) ?? false;
    },
    pawKind(/** @type {unknown[]} */ ...a) { return riding ? 'down' : leap.on ? 'none' : (orig?.pawKind?.(...a) ?? null); },
    canBoard(/** @type {unknown[]} */ ...a) { return riding || leap.on ? false : (orig?.canBoard?.(...a) ?? false); },
    groundSpot() {
      if (leap.on) return { x: leap.spot.x, z: leap.spot.z };
      return riding ? { x: down.x, z: down.z } : (orig?.groundSpot?.() ?? null); // a walk that ends mid-swing is saved on open ground
    },
  };

  function install(/** @type {SwingSession} */ session) {
    if (hooked || !session.fair) return;
    hooked = session;
    orig = session.fair;
    session.fair = { ...orig, ...hooks };
  }

  return {
    get riding() { return riding; },
    get angle() { return angle; },
    promptAt(/** @type {Pt | null | undefined} */ p) { return p && open(p) ? phrase('jungle.swing.on') : null; },
    interact() {
      const p = hooked?.cat?.position;
      if (!p || !open(p)) return null;
      want = true;
      return 'swing';
    },
    /** The area life's own frame: the walk's session and camera. */
    frame(/** @type {import('three').Camera | null | undefined} */ cam, /** @type {SwingSession | null | undefined} */ session) {
      camera = cam ?? camera;
      if (session) install(session);
    },
    dispose() {
      hopOff.interact();
      leap.finish(); // no walk is left to land her in: straight to the ground
      release();
      if (hooked && orig && hooked.fair?.update === hooks.update) hooked.fair = orig;
      hooked = null;
      who = null;
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
