// The leg-up, once he is her friend: she sits on one of three chalk marks round the bandstand, he walks to it and
// crouches, a jump takes her onto his back, and from his back a jump reaches the roof, from the mark under the rosette
// only. The roof is no perch of the walk's own, so nothing else can reach it.
import * as L from './layout.js';
import { climbArc } from '../../climbarc.js';
import { pounceArc } from '../../player.js';

/** @typedef {import('./types.js').At} At */
/** @typedef {import('./types.js').Spot} Spot */
/** @typedef {import('./types.js').Perch} Perch */

const SIT_S = 0.8; // s still on a chalk mark before he comes
const STILL = 0.15; // m/s: slower than this she is sitting
const flat = (/** @type {Spot} */ a, /** @type {Spot} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {import('./types.js').Ctx} c @param {ReturnType<typeof import('./tricks.js').createTricks>} tricks */
export function createLegUp(c, tricks) {
  const { host, session, player, rival, crowd, voice } = c;
  let up = -1, still = 0, leading = false;
  let was = /** @type {Spot | null} */ (null);
  const backs = L.MARKS.map((m) => /** @type {Perch} */ ({ x: m.crouch.x, z: m.crouch.z, y: L.BACK_Y, kind: 'prop', pose: 'perch', storyBack: true }));
  const roofPerch = /** @type {Perch} */ ({ x: L.ROOF.x, z: L.ROOF.z, y: L.ROOF.y, kind: 'roof', storyRoof: true });

  const markUnder = (/** @type {Spot} */ p) => L.MARKS.findIndex((m) => flat(p, m.mark) < L.R.mark);
  const along = (/** @type {number} */ i) => ({ x: L.MARKS[i].crouch.x + Math.sin(L.MARKS[i].yaw), z: L.MARKS[i].crouch.z + Math.cos(L.MARKS[i].yaw) });
  const crouched = () => up >= 0 && !rival.busy && flat(rival.position, L.MARKS[up].crouch) < 0.15;
  const onBack = () => backs.includes(/** @type {Perch} */ (session.perched));

  function callTo(/** @type {number} */ i) {
    up = i;
    still = 0;
    leading = false;
    voice(0.7, 1.1);
    rival.do(...tricks.getDown(), rival.walk(L.MARKS[i].crouch, 3.2), rival.hold('follow', 0.35, along(i)));
  }
  /** Up (or down) as a jump is drawn: the move itself is made at once. */
  function drawn(/** @type {import('three').Vector3} */ from, /** @type {number | null} */ apex) {
    if (host.reducedMotion) return;
    const arc = climbArc(from, session.cat.position, pounceArc(host.progression.state, { reducedMotion: false }));
    if (apex !== null) { arc.apex = apex; arc.dur = 0.6; }
    player.startClimb?.(arc);
    session.climbT = arc.dur;
  }
  function climbTo(/** @type {Perch} */ perch) {
    const from = session.cat.position.clone();
    session.perched = perch;
    session.perchHold = player.inputActive ? perch : null; // (jumped with the stick held: it holds her until let go)
    player.perchY = perch.y;
    player.halt?.();
    session.cat.position.set(perch.x, host.ground.y(perch.x, perch.z) + perch.y, perch.z);
    drawn(from, null);
    voice(0.8, 1.2);
  }
  /** From this side the roof is out of reach: up, and down again on her mark. */
  function drop(/** @type {number} */ i) {
    const from = session.cat.position.clone();
    session.perched = null;
    player.perchY = 0;
    player.halt?.();
    const { x, z } = L.MARKS[i].mark;
    session.cat.position.set(x, host.ground.y(x, z), z);
    drawn(from, 1.7);
    still = 0;
    voice(0.6, 0.9);
  }
  /** What the jump button does by him now: 'back' onto his back, 'roof', 'drop', or null. */
  function what() {
    if (!c.friend()) return null;
    if (onBack()) return up === L.ROSETTE_MARK ? 'roof' : 'drop';
    return !session.perched && crouched() && flat(session.cat.position, L.MARKS[up].crouch) < L.R.back ? 'back' : null;
  }

  return {
    get onRoof() { return session.perched === roofPerch; },
    /** The mark he is at or coming to, as the way he faces while he waits there; else null. */
    get facing() { return up >= 0 ? along(up) : null; },
    what,
    jump() {
      const w = what();
      if (w === 'back') climbTo(backs[up]);
      else if (w === 'roof') climbTo(roofPerch);
      else if (w === 'drop') drop(up);
      return w !== null;
    },
    /** 'E — ...' while she stands on a mark he is not at. */
    act(/** @type {At} */ p) {
      const on = c.friend() && !session.perched ? markUnder(p) : -1;
      return on >= 0 && up !== on ? { text: 'E — sit on the chalk mark', run: () => callTo(on) } : null;
    },
    lead(/** @type {boolean} */ on) {
      leading = on;
      up = -1;
    },
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {boolean} */ demo) {
      const speed = was && dt > 0 ? flat(p, was) / dt : Infinity;
      was = { x: p.x, z: p.z };
      if (!c.friend()) return;
      const on = session.perched ? -1 : markUnder(p);
      still = on >= 0 && speed < STILL ? still + dt : 0;
      if (still > SIT_S && up !== on) callTo(on);
      if (up >= 0) {
        if (!onBack() && session.perched !== roofPerch && flat(p, L.MARKS[up].crouch) > 4) up = -1;
        return;
      }
      // her friend comes along when she is by the bandstand, and goes back to the ride when she is long gone
      if (rival.busy || crowd.count || demo) return;
      const far = flat(p, L.BAND);
      const there = flat(rival.position, L.BAND) < 6;
      if (leading && far < 12) leading = false;
      if (!there && far < 16) rival.do(...tricks.getDown(), rival.walk(L.BAND_WAIT, 3));
      else if (there && far > 26 && !leading) tricks.goHome(3);
    },
    /** Nothing of it stays open (a second cat on this screen). */
    shut() {
      up = -1;
      if (onBack()) { session.perched = null; player.perchY = 0; }
    },
  };
}
