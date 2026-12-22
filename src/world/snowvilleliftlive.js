// =============================================================================
// THE CHAIRLIFT ON A WALK (cat ski area, slice 2; ?skihill=1). Eight chairs hang on one cable loop (snowvilleliftplan.js) and go round all day. Stand near the red mat and the lift slows so the next
// empty chair comes round and WAITS at the bottom: there is nothing to time. "Ride the lift" (E, or the action button) and she hops onto it and sits. The ride is world/pathride.js's open run on the up
// line through the ride kit (ridekit.js): a steady 1.8 m/s, no steering, easing down for the last metres; about 27 seconds; at the top the chair sets her down on the summit flat by herself. On the chair
// the action button is "Back to the lodge": a short fade, then she is on the base path by the lodge porch (never a jump down from height). A walk that ends mid-ride puts her down at the base. The
// hill is walkable, so the lift is a treat and never the only way up or down. CO-WALK: `session.fair.riding = { id: 'snow-chair' }` (a partner sees her seated: a chair is drawn under her from the
// seat record, her height from it); the same-screen second cat sits beside her on the wide chair (coop/seatpillion.js). Reduced motion: the lift only moves to bring a chair round or to carry her; no
// sway. Nothing is saved. Draws no random number and reads no clock of its own (the walk's seconds).
// =============================================================================
import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { createPathRider } from './ridekit.js';
import { createFade } from '../placestory/house/fade.js';
import { snowvilleMaterials, createFindGlow } from './snowvilleparts.js';
import { hillY } from './snowvillehillplan.js';
import { chairGeometry } from './snowvilleliftparts.js';
import * as L from './snowvilleliftplan.js';
import './snowvilleliftwords.js';

/** @typedef {import('./pathride.js').PathRide} Ride */
/** @typedef {{ x: number, y?: number, z: number }} Pos */

const say = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: true });
const away = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const smooth = (/** @type {number} */ t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (v < lo ? lo : v > hi ? hi : v);
export const LIFT_GLOW_SECONDS = 1.1;
export const FADE_HALF = 0.3; // seconds to the darkest moment of "Back to the lodge"

/** Her place on the chair (a little to the left of its middle) at `r`, and how high above the snow. */
export function seatOn(/** @type {Ride} */ r) {
  return { x: r.x - L.SEAT_SIDE, z: r.z, y: L.seatAbove(r.s), yaw: r.heading + Math.PI, pose: 'requestPet' };
}

/** @param {{ scene: THREE.Object3D, reducedMotion?: boolean, player?: import('./ridekit.js').Rider | null }} ctx */
export function createLiftLive(ctx) {
  const { scene, reducedMotion = false } = ctx;
  const M = snowvilleMaterials();
  const geo = chairGeometry();
  const chairs = new THREE.InstancedMesh(geo, M.paint, L.CHAIRS);
  chairs.name = 'snowville:lift-chairs';
  chairs.frustumCulled = false;
  chairs.castShadow = false;
  Object.assign(chairs.userData, { noContactShadow: true, noMerge: true, noCast: true });
  const partner = new THREE.Mesh(geo, M.paint); // under a partner who rides on her own device (seat 'snow-chair')
  partner.name = 'snowville:lift-chair-partner';
  partner.visible = false;
  partner.castShadow = false;
  Object.assign(partner.userData, { noContactShadow: true, noMerge: true, noCast: true });
  const glow = createFindGlow();
  scene.add(chairs, partner, glow);
  const fade = createFade();

  // the loop: u is where chair 0 is round it; one chair at a time waits at the bottom station
  let u = 0, speed = 0, clock = 0;
  let waiting = true, waitIdx = 0, rideIdx = 0, rode = false, near = false, fading = false;
  let glowLeft = 0, glowSpent = 0;
  let want = /** @type {'home' | null} */ (null);
  const mat = L.MAT;

  const view = (/** @type {{ x: number, y: number, z: number }} */ eye, /** @type {{ x: number, y: number, z: number }} */ look) => { // from the side and a little ahead: she is seen sitting, the village behind her
    const r = rider.ride, y = hillY(r.x, r.z) + L.seatAbove(r.s);
    eye.x = r.x - 4.6; eye.y = y + 1.5; eye.z = r.z - 2.4;
    look.x = r.x - 0.6; look.y = y + 0.5; look.z = r.z - 0.2;
  };
  const low = (/** @type {Pos} */ c) => (c.y ?? hillY(c.x, c.z)) - hillY(c.x, c.z) < 0.7;
  const rider = createPathRider({ ground: hillY, player: ctx.player, reducedMotion }, {
    seatId: 'snow-chair',
    path: L.UP_PATH, spec: /** @type {import('./pathride.js').PathSpec} */ (/** @type {unknown} */ (L.SPEC)),
    start: { ...L.START },
    frame: { camEase: 2.2, view },
    seat: seatOn,
    canBoard: (_r, cat) => waiting && low(cat) && (away(cat, mat) <= L.BOARD_REACH || away(cat, { x: L.LIFT.xUp, z: L.LIFT.zBot }) <= L.BOARD_REACH),
    setOff: () => { waiting = false; rideIdx = waitIdx; rode = true; return { ...L.START, v: L.SPEED }; },
    offer: (_r, cat) => (!waiting && low(cat) && away(cat, mat) <= L.COMING_REACH ? { line: phrase('snowville.lift.coming'), act: coming } : null),
    idle,
    arrived: (r) => r.s >= L.LIFT_LEN - 1e-6,
    spots: { hop: L.TOP_SPOTS, end: L.TOP_SPOTS },
    lines: { board: () => phrase('snowville.lift.board'), off: () => phrase('snowville.lift.off') },
    pushOff: 0.6,
    onOff: (finished) => { if (finished) say('snowville-lift-top', phrase('snowville.lift.top')); },
  });
  // a walk that ends while she is on the chair is saved at the base, by the lodge
  const groundSpot = rider.hooks.groundSpot;
  rider.hooks.groundSpot = (...a) => (rider.riding ? { x: L.HOME_SPOTS[0].x, z: L.HOME_SPOTS[0].z } : groundSpot(...a));

  // a second cat riding with her is set down on the next spot of the same set (never on top of her: coop/seatpillion.js)
  const setDown = rider.hooks.setDown;
  rider.hooks.setDown = () => {
    const at = setDown();
    const set = [L.TOP_SPOTS, L.HOME_SPOTS].find((s) => s.includes(/** @type {(typeof L.TOP_SPOTS)[number]} */ (at)));
    return set ? set[(set.indexOf(/** @type {(typeof L.TOP_SPOTS)[number]} */ (at)) + 1) % set.length] : at;
  };

  function coming() {
    say('snowville-lift-coming', phrase('snowville.lift.coming.said'));
    glow.position.set(mat.x, hillY(mat.x, mat.z) + 1.0, mat.z);
    glow.scale.setScalar(reducedMotion ? 1 : 0.4);
    glow.visible = true; glowLeft = LIFT_GLOW_SECONDS; glowSpent = 0;
  }

  /** What the empty lift does each frame: round and round, slowing so a chair waits at the mat while she is near; she is here, so a chair stops for her. */
  function idle(/** @type {Ride} */ r, /** @type {number} */ dt) {
    if (rode) { u = r.s - rideIdx * L.CHAIR_GAP; rode = false; waiting = false; speed = 0; } // her chair goes on round, empty, from where she left it
    if (waiting) {
      if (near || reducedMotion) return r.s === 0 && r.v === 0 ? r : { ...L.START };
      waiting = false; // she has gone off: the lift goes round again
    }
    const nx = L.nextChair(u);
    let target = near || !reducedMotion ? L.SPEED : 0;
    if (near) target = Math.min(target, Math.max(0.25, Math.sqrt(2 * L.STOP_DECEL * nx.d)));
    speed += clamp(target - speed, -2 * dt, 1.2 * dt);
    const move = speed * dt;
    if (near && nx.d <= move + 0.002) { u += nx.d; speed = 0; waiting = true; waitIdx = nx.i; return { ...L.START }; } // the chair is at the mat, and waits
    u += move;
    return r;
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), euler = new THREE.Euler(), yAxis = new THREE.Vector3(0, 1, 0);
  function draw() {
    for (let i = 0; i < L.CHAIRS; i++) {
      const p = L.loopPoint(u + i * L.CHAIR_GAP);
      const sway = reducedMotion || (rider.riding && i === rideIdx) ? 0 : Math.sin(clock * 1.3 + i * 1.9) * 0.025 * Math.min(1, speed / L.SPEED + 0.3);
      pos.set(p.x, hillY(p.x, p.z) + p.above - L.HANG, p.z);
      q.setFromAxisAngle(yAxis, p.heading - Math.PI);
      if (sway) q.multiply(new THREE.Quaternion().setFromEuler(euler.set(0, 0, sway)));
      chairs.setMatrixAt(i, m4.compose(pos, q, one));
    }
    chairs.instanceMatrix.needsUpdate = true;
  }

  /** @param {import('./ridekit.js').Session | null | undefined} session */
  function placePartner(session) {
    let on = /** @type {THREE.Object3D | null} */ (null);
    const list = /** @type {{ seatId?: string, group?: THREE.Object3D }[] | undefined} */ (/** @type {{ remotes?: { list?: unknown } } | null | undefined} */ (session)?.remotes?.list);
    if (list) for (let i = 0; i < list.length; i++) { const r = list[i]; if (r?.seatId === 'snow-chair' && r.group && r.group.visible !== false) { on = r.group; break; } }
    partner.visible = !!on;
    if (!on) return;
    const yaw = on.rotation.y;
    partner.position.set(on.position.x + Math.cos(yaw) * L.SEAT_SIDE, on.position.y, on.position.z - Math.sin(yaw) * L.SEAT_SIDE); // (she sits to the left of the chair's middle)
    partner.rotation.set(0, yaw, 0);
  }

  // the chairs from the start: chair 0 waits at the bottom
  draw();

  return {
    rider,
    chairs,
    state: { get u() { return u; }, get waiting() { return waiting; }, get waitIdx() { return waitIdx; }, get rideIdx() { return rideIdx; }, get fading() { return fading; }, get glowing() { return glowLeft > 0; }, get speed() { return speed; } },
    get riding() { return rider.riding; },
    /** @param {Pos | null | undefined} p */
    promptAt(p) {
      want = null;
      if (!p || fading) return null;
      if (rider.riding) { want = 'home'; return phrase('snowville.lift.off'); }
      return rider.promptAt(/** @type {{ x: number, y: number, z: number }} */ ({ x: p.x, y: p.y ?? hillY(p.x, p.z), z: p.z }));
    },
    interact() {
      if (want === 'home') { want = null; fading = true; fade.start(FADE_HALF); return 'home'; } // the fade is the answer; she is set down in the middle of it
      return rider.interact();
    },
    /** The area life's frame. @param {number} dt @param {number} _t @param {Pos | null | undefined} catPos @param {import('three').Camera | null} [camera] @param {import('./ridekit.js').Session | null} [session] */
    frame(dt, _t, catPos, camera = null, session = null) {
      const d = dt > 0 ? dt : 0;
      clock += d;
      near = !!catPos && !rider.riding && away(catPos, mat) < L.NEAR_MAT;
      rider.frame(d, camera, session);
      if (rider.riding) {
        const r = rider.ride;
        u = r.s - rideIdx * L.CHAIR_GAP; // the loop is carried by her chair
        if (r.s > L.LIFT_LEN - L.SLOW_ZONE) rider.ride = { ...r, v: L.SPEED + (L.ARRIVE_SPEED - L.SPEED) * smooth((r.s - (L.LIFT_LEN - L.SLOW_ZONE)) / L.SLOW_ZONE) }; // easing in to the top
      }
      if (fading && fade.update(d) === 'middle') { if (rider.setHome(L.HOME_SPOTS[0])) say('snowville-lift-home', phrase('snowville.lift.home')); }
      if (fading && !fade.active) fading = false;
      draw();
      placePartner(session);
      if (glowLeft > 0) {
        glowLeft -= d; glowSpent += d;
        if (glowLeft <= 0) glow.visible = false;
        else if (!reducedMotion) glow.scale.setScalar(0.4 + 1.1 * Math.min(1, glowSpent / 0.5) * (glowLeft / LIFT_GLOW_SECONDS + 0.2));
      }
    },
    dispose() {
      fade.dispose();
      if (rider.riding) rider.setHome(L.HOME_SPOTS[0]); // a walk that ends on the chair sets her down at the base, not in the air
      rider.dispose();
      scene.remove(chairs, partner, glow);
      chairs.dispose();
      geo.dispose();
      glow.geometry.dispose();
    },
  };
}
