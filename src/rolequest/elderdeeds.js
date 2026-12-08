// The elder's three deeds (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.2), and the story her duty tells. Same shape as
// deeds.js: each deed is a small machine the controller (index.js) drives once a frame; update(dt, cat) says 'done' when it is over, and nothing
// can fail her (leaving only starts a moment over; a mouse that bolts comes back). The camp's own kits and apprentice are put out of the way for
// the length of a deed that uses their places, and put back on dispose (createCampHide). No text between a deed's opening and its end. Lazy.
import { createActor, createCampHide } from '../placestory/longdry/actors.js';
import { leadMover } from '../jobs/movers.js';
import { buildCritter } from '../critters.js';
import { RANK_SCALE } from '../clancast.js';
import { campLayout } from '../world/camplayout.js';
import { isWalkableAt } from '../player.js';
import { elderSeat, sitSpot, kitSpots, apprenticeStart, pathEnd, preySpot, castMember } from './anchors.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./deeds.js').Deed} Deed */
/** @typedef {import('./deeds.js').Tools} Tools */

export const HEAR_S = 4; // seconds sitting still beside the elder while the kits sit round her
export const SIT_R = 2.6; // metres from her sitting spot: further off, the hearing starts over
const STILL_MS = 0.45;
export const SPOOK_R = 4, NEAR_R = 1.4, POUNCE_R = 1.8, GENTLE = 1.4, FLEE_SPEED = 4, FLEE_FAR = 3.5, HIDE_S = 2;
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** @type {Deed} */
const NOTHING = Object.freeze({ update: () => 'done', target: () => null, dispose() {} });

/** A cast cat as an actor, in the clan's own coat. @param {StoryHost} host @param {string} name @param {NonNullable<ReturnType<typeof castMember>>} m @param {Pt} at @param {number} yaw @param {string} pose */
function actorOf(host, name, m, at, yaw, pose) {
  return createActor(host, { name, coat: /** @type {never} */ (m.style), scale: /** @type {Record<string, number>} */ (RANK_SCALE)[m.rank] ?? 0.85, x: at.x, z: at.z, yaw, pose });
}

// ---- deed 1 (and the duty): the old stories -------------------------------------------------------------------------
// Sit by the elder's seat, still; the two kits come and sit round her; after four seconds the story is told.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function storiesDeed(host, place, tools) {
  const me = sitSpot(place), seat = elderSeat(place), spots = kitSpots(place);
  const layout = campLayout(place);
  const kits = [2, 3].map((slot) => castMember(place, slot));
  if (!me || !seat || !layout || spots.length < 2 || kits.some((k) => !k)) return NOTHING;
  const camp = createCampHide(host.session, (c) => /** @type {{ slot?: number }} */ (c).slot === 2 || /** @type {{ slot?: number }} */ (c).slot === 3);
  /** @type {ReturnType<typeof actorOf>[]} */ let who = [];
  let heard = 0, was = /** @type {Pt | null} */ (null), arrived = 0;
  return {
    update(dt, cat) {
      const d = dist(cat, me);
      if (!who.length) {
        if (d >= 1.8) return null;
        camp.hide();
        who = layout.seats.kits.slice(0, 2).map((/** @type {Pt} */ s, /** @type {number} */ i) => actorOf(host, `rq:young${i}`, /** @type {never} */ (kits[i]), s, Math.atan2(seat.x - s.x, seat.z - s.z) + Math.PI, 'follow'));
      }
      arrived = who.reduce((n, a, i) => (a.walkTo(spots[i], 1.3, dt) ? n + 1 : n), 0);
      for (const a of who) { if (arrived === 2) { a.face(seat); a.rest('perch'); } a.animate(dt); }
      const slow = was ? dist(was, cat) / Math.max(dt, 1e-3) < STILL_MS : true;
      was = { x: cat.x, z: cat.z };
      heard = d < SIT_R ? (arrived === 2 && slow ? heard + dt : heard) : 0;
      if (heard < HEAR_S) return null;
      tools.sparkle(me); tools.chime();
      return 'done';
    },
    target: () => (who.length ? null : me),
    dispose() { for (const a of who) a.group.removeFromParent(); who = []; camp.restore(); },
  };
}

// ---- deed 2: the old path ---------------------------------------------------------------------------------------------
// An apprentice follows her from camp to the scenic spot (the lead mover, on her own footprints so a bridge is crossed by the bridge).
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function pathDeed(host, place, tools) {
  const start = apprenticeStart(place), end = pathEnd(place), member = castMember(place, 7);
  if (!start || !end || !member) return NOTHING;
  const camp = createCampHide(host.session, (c) => /** @type {{ slot?: number }} */ (c).slot === 7);
  camp.hide();
  const who = actorOf(host, 'rq:follower', member, start, 0, 'perch');
  const mover = leadMover({ start, home: end, near: 2.5, far: 6, call: 10, speed: 1.8, trail: true, wet: (x, z) => !isWalkableAt(/** @type {never} */ (host.areaData), x, z) });
  let s = mover.init(), after = 0;
  return {
    update(dt, cat) {
      who.animate(dt);
      if (s.done) {
        if (after === 0) { who.rest('perch'); tools.sparkle(end); tools.chime(); }
        after += dt;
        return after > 1.4 ? 'done' : null;
      }
      s = mover.step(s, { x: cat.x, z: cat.z, running: false, stalking: false, pounced: false, interacted: false }, dt);
      who.walkTo({ x: s.x, z: s.z }, 4, dt);
      if (dist(s, end) < 4 && dist(cat, end) < 4) s = { ...s, done: true }; // (the apprentice stops short of her, so "there" is: both within a few metres of the spot)
      return null;
    },
    target: () => (s.mode === 'wait' || s.mode === 'call') && !s.done && dist(s, end) > 3 ? { x: s.x, z: s.z } : end,
    dispose() { who.group.removeFromParent(); camp.restore(); },
  };
}

// ---- deed 3: fresh-kill for the elders -------------------------------------------------------------------------------
// A mouse sits at the stalk errand's place: creep up (slow, or a stalk) or pounce from near; rushing sends it off, and it comes back. Then the
// mouse is in her mouth, and she brings it to the elders' seat.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function freshKillDeed(host, place, tools) {
  const spot = preySpot(place), to = sitSpot(place);
  if (!spot || !to) return NOTHING;
  const home = spot.at;
  const prey = host.add(buildCritter(spot.prey, { x: home.x, z: home.z }));
  prey.name = 'rq:prey';
  prey.traverse((o) => { o.castShadow = false; o.userData.noCast = true; });
  const put = (/** @type {number} */ x, /** @type {number} */ z) => prey.position.set(x, host.ground.y(x, z), z);
  const face = (/** @type {Pt} */ p) => { prey.rotation.y = Math.atan2(prey.position.x - p.x, prey.position.z - p.z); };
  put(home.x, home.z);
  const session = /** @type {{ pounceTime?: number }} */ (host.session);
  const player = () => /** @type {{ stalking?: boolean } | undefined} */ (host.walk?.player);
  /** @type {'sit' | 'bolt' | 'hide' | 'back' | 'carry'} */ let mode = 'sit';
  let run = home, hid = 0, last = /** @type {Pt | null} */ (null), pounced = session.pounceTime ?? 0;
  const cover = (/** @type {Pt} */ cat) => {
    let best = home, far = -1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const p = { x: home.x + Math.cos(a) * FLEE_FAR, z: home.z + Math.sin(a) * FLEE_FAR };
      const open = [0.5, 1].every((k) => isWalkableAt(/** @type {never} */ (host.areaData), home.x + (p.x - home.x) * k, home.z + (p.z - home.z) * k));
      if (open && dist(p, cat) > far) { best = p; far = dist(p, cat); }
    }
    return best;
  };
  const move = (/** @type {number} */ dt) => {
    const d = dist(run, prey.position);
    const k = d > 0 ? Math.min(1, (FLEE_SPEED * dt) / d) : 1;
    face({ x: prey.position.x * 2 - run.x, z: prey.position.z * 2 - run.z });
    put(prey.position.x + (run.x - prey.position.x) * k, prey.position.z + (run.z - prey.position.z) * k);
    return k === 1;
  };
  return {
    update(dt, cat) {
      if (mode === 'carry') {
        if (dist(cat, to) >= 2) return null;
        tools.mouth(false); tools.sparkle(to); tools.chime();
        return 'done';
      }
      const speed = last && dt > 0 ? dist(last, cat) / dt : 0;
      last = { x: cat.x, z: cat.z };
      const pt = session.pounceTime ?? 0;
      const jumped = pt > 0 && pounced <= 0;
      pounced = pt;
      const d = dist(cat, prey.position);
      const soft = !!player()?.stalking || speed <= GENTLE;
      if (mode === 'sit') {
        face(cat);
        if ((jumped && d <= POUNCE_R) || (soft && d <= NEAR_R)) {
          mode = 'carry'; prey.visible = false; tools.mouth(true, 'mouse'); tools.sparkle(prey.position); tools.chime();
        } else if (d < SPOOK_R && (jumped || !soft)) { mode = 'bolt'; run = cover(cat); }
      } else if (mode === 'bolt') { if (move(dt)) { mode = 'hide'; hid = 0; } }
      else if (mode === 'hide') { hid += dt; face(cat); if (hid >= HIDE_S && dist(cat, home) > SPOOK_R) { mode = 'back'; run = home; } }
      else if (move(dt)) mode = 'sit';
      return null;
    },
    target: () => (mode === 'carry' ? to : { x: prey.position.x, z: prey.position.z }),
    dispose() { tools.mouth(false); prey.removeFromParent(); },
  };
}


