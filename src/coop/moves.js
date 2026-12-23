// How the two cats are moved by this chunk: where one lands beside the other, turns, hops, the hop to a friend, the idle
// trot, the tow behind a skateboard, and the pads' per-frame work. Lifted out of start() (src/coop/index.js).
import { coop } from '../coopseam.js';
import { orbitFor } from './padsplit.js';
import { phrase } from '../clanphrases.js';
import { pounceArc, isWalkableAt } from '../player.js';
import { applyDeadZone } from '../gamepadinput.js';
/** @typedef {import('../types/coop.js').CoopKit} CoopKit */

const HOP_COOLDOWN = 0.8; // seconds between cat two's hops: a press in the air does not start another
const START_APART = 1.6; // metres: where cat two appears, to cat one's right
const TIGHT_FOLLOW = Object.freeze({ far: 1.9, stop: 1.2 }); // follow-when-idle in a tight place (metres)
const TOW = Object.freeze({ keep: 4, speed: 10 }); // cat two behind a skateboard: the metres it may trail, and how fast it is drawn up (m/s)
const STICK = (/** @type {import('../types/coop.js').PadSnapshot | undefined} */ pad) => (pad ? applyDeadZone(pad.axes?.[0] || 0, pad.axes?.[1] || 0).mag : 0);

export function createMoves(/** @type {CoopKit} */ kit) {
  const { ctx, state, w, hub, heading, splitCtl, fights, rides, follows, trotting, prev, settings } = kit;
  const follow = settings.follow; // the Settings switch for follow-when-idle

  function release() {
    if (w.heldOne) { ctx.player?.setInputYaw(null); w.heldOne = false; }
    if (w.heldTwo) { w.mover?.player.setInputYaw(null); w.heldTwo = false; }
  }

  // A spot a cat can stand beside the friend at (x, z): clear ground, and on the friend's own level where the ground is raised (never inside a cave's rock or up on a ledge over it).
  const landsAt = (/** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('../types/coop.js').XZ} */ from, /** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(s.areaData, x, z) && (s.ground.flat || (s.ground.sameLevel(from.x, from.z, x, z) && s.ground.canStep(from.x, from.z, x, z)));

  /** Where cat two stands beside cat one: to its right when that is clear, else the nearest clear ring spot round it. */
  function spotBeside(/** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('../types/coop.js').XZ} */ p) {
    const right = { x: p.x + Math.cos(heading.target) * START_APART, z: p.z - Math.sin(heading.target) * START_APART };
    if (landsAt(s, p, right.x, right.z)) return right;
    for (const radius of [START_APART, 2.4, 3.2, 4.4]) {
      for (let i = 0; i < 8; i++) {
        const a = heading.target + (i * Math.PI) / 4;
        const x = p.x + Math.sin(a) * radius, z = p.z + Math.cos(a) * radius;
        if (landsAt(s, p, x, z)) return { x, z };
      }
    }
    return s.ground.flat ? right : { x: p.x, z: p.z }; // on a perch with no room beside it (a bin top, a stack): on its own spot, never on the level below
  }

  function turn(/** @type {number} */ dir) {
    const yawNow = heading.yaw;
    if (ctx.player.inputActive && !w.heldOne) { ctx.player.setInputYaw(yawNow); w.heldOne = true; }
    if (w.mover?.player.inputActive && !w.heldTwo) { w.mover.player.setInputYaw(yawNow); w.heldTwo = true; }
    heading.turn(dir);
  }

  // X on cat two's pad: the walk's own finds (src/coop/finds.js), told in its own words.
  function interact() {
    if (!w.finds || !w.cur) return;
    if (w.acts?.first() && w.acts.press()) return; // a story's own line, or the way up to one of its things
    if (w.areaOffer && w.seat) { w.seat.interact(); return; } // the seat's own offer (a seal, Dot's seat): it hears the press
    if (w.acts?.take(w.finds.reach(w.cur, /** @type {NonNullable<typeof w.mover>} */ (w.mover), /** @type {NonNullable<typeof w.mover>} */ (w.mover).body))) return; // whatever else cat one's button would do here
    const r = w.finds.interact(w.cur, /** @type {NonNullable<typeof w.mover>} */ (w.mover), /** @type {NonNullable<typeof w.mover>} */ (w.mover).body);
    if (r?.kind === 'sniff') ctx.toast?.(phrase(r.found ? 'coop.sniffed' : 'coop.nosniff'));
  }

  function hop() {
    if (w.mover && w.cur && rides.jump(w.cur, w.mover)) return; // a ride seat in reach: the jump boards it, hops on or gets off
    if (w.clock < w.hopAt || !w.mover || w.carried) return; // (carried: a seal or Dot's seat has it; the area's own press sets it down)
    if (w.mover.player.canFloat) return; // under the sea A is the kick (setKick), as for cat one: no pounce hop there
    w.hopAt = w.clock + HOP_COOLDOWN;
    if (w.acts?.jump()) return; // a story's use of the button, or a perch: up, along or down
    if (w.acts) w.acts.slots.pounceTime = 0.3; // (a story or a job that asks for a pounce hears this one)
    w.mover.player.pounce(/** @type {Parameters<typeof w.mover.player.pounce>[0]} */ (pounceArc(ctx.getState?.() ?? {}, { reducedMotion: !!/** @type {NonNullable<typeof w.cur>} */ (w.cur).reducedMotion })));
    w.hopT = 0.35;
  }

  // Hop to my friend: the cat lands beside the other one, wherever it stood (the way past a wall).
  function hopFriend(/** @type {number} */ slot) {
    const s = w.cur;
    if (!s || !w.mover) return;
    const me = slot === 0 ? s.cat : w.mover.body;
    const friend = slot === 0 ? w.mover.body : s.cat;
    if (slot === 1 && (rides.busy || w.carried)) return; // on a ride she stays on it
    if (s.traversal?.busy) return; // a crossing or a leap is cat one alone: a hop would land on the plank or in the yard under it
    let spot = /** @type {{ x: number, z: number } | null} */ (null);
    for (const radius of [1.3, 2.2, 3.2, 4.4]) {
      for (let i = 0; i < 8 && !spot; i++) {
        const a = heading.target + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 4) + Math.PI; // behind the friend first, then round
        const x = friend.position.x + Math.sin(a) * radius, z = friend.position.z + Math.cos(a) * radius;
        if (landsAt(s, friend.position, x, z)) spot = { x, z };
      }
      if (spot) break;
    }
    if (!spot && !s.ground.flat && !s.ground.sameLevel(me.position.x, me.position.z, friend.position.x, friend.position.z)) spot = { x: friend.position.x, z: friend.position.z }; // no room on the perch of the friend: on its own spot, same level by being there
    if (!spot) return; // nowhere clear beside the friend: stay put
    me.position.set(spot.x, s.ground.y(spot.x, spot.z), spot.z);
    if (slot === 1 && w.acts) w.acts.perched = null;
    (slot === 0 ? prev.a : prev.b).set(spot.x, spot.z);
    follows[slot].reset(); trotting[slot] = false;
    w.markers?.puff(spot.x, me.position.y, spot.z, !!s.reducedMotion);
    ctx.voice?.(1.1);
  }

  /** Cat one is on a skateboard and the two share one picture (?skate=1; the split screen gives each cat its own). */
  const boarding = (/** @type {import('../types/coop.js').CoopSession} */ s) => !!coop.shared && s.fair?.riding?.id === 'skate';
  /** ... and the board is on the move (over 1 m/s since the last frame). A cat one who only stands on it calls nobody. */
  const rolling = (/** @type {number} */ dt, /** @type {import('../types/coop.js').CoopSession} */ s) => boarding(s) && Math.hypot(s.cat.position.x - prev.a.x, s.cat.position.z - prev.a.y) > dt;

  // The board outruns any trot, and no leash can hold it mid-ride: cat two is drawn along behind, so both stay in the picture. What it cannot cross, it hops past. True when it moved.
  function keepUp(/** @type {number} */ dt, /** @type {import('../types/coop.js').CoopSession} */ s, /** @type {number} */ wide) {
    if (!rolling(dt, s) || !w.mover || w.carried || rides.busy) return false;
    const a = s.cat.position, b = w.mover.body.position;
    const gap = Math.hypot(a.x - b.x, a.z - b.z);
    const keep = Math.min(wide, TOW.keep); // (well inside the picture whichever way the ride heads, and where a building pulls the camera in)
    if (gap <= keep) return false;
    const k = Math.min(gap - keep, TOW.speed * dt) / gap;
    const x = b.x + (a.x - b.x) * k, z = b.z + (a.z - b.z) * k;
    if (landsAt(s, b, x, z)) b.set(x, b.y + s.ground.y(x, z) - s.ground.y(b.x, b.z), z);
    else hopFriend(1);
    return true;
  }

  /** Trot cat `slot` toward its friend, or give its stick back. */
  const stuck = [{ t: 0, x: 0, z: 0 }, { t: 0, x: 0, z: 0 }]; // a trotting cat that gets nowhere (a cave's wall, a cliff) hops to its friend instead of staying outside
  function trot(/** @type {number} */ slot, /** @type {boolean} */ on, /** @type {import('../types/coop.js').XYZ} */ from, /** @type {import('../types/coop.js').XYZ} */ to, /** @type {number} */ stick, dt = 0) {
    const pl = slot === 0 ? ctx.player : /** @type {NonNullable<typeof w.mover>} */ (w.mover).player;
    if (on) {
      const k = stuck[slot];
      if (!trotting[slot] || Math.hypot(from.x - k.x, from.z - k.z) > 0.4) { k.x = from.x; k.z = from.z; k.t = 0; }
      else if ((k.t += dt) > 1.5) {
        k.t = 0; pl.setTouchMove(null); trotting[slot] = false;
        const g = /** @type {NonNullable<typeof w.cur>} */ (w.cur).ground;
        if (slot === 0 && !g.flat && g.y(to.x, to.z) < g.y(from.x, from.z) - 0.5) follows[0].reset(); // cat one is never called down off a roof or a ledge by its idle trot: only a press of its own hop does that
        else hopFriend(slot);
        return;
      }
      const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1;
      // the world way to the friend, turned back into the stick's screen space
      const c = Math.cos(heading.yaw), sn = Math.sin(heading.yaw);
      const wx = dx / d, wz = dz / d;
      pl.setTouchMove({ x: (wx * c - wz * sn) * 0.8, z: (wx * sn + wz * c) * 0.8, mag: 0.8 });
      trotting[slot] = true;
    } else if (trotting[slot]) { if (!(stick > 0)) pl.setTouchMove(null); trotting[slot] = false; } // a stick that is pushed already has the cat
  }

  // The frame's pad work while two cats walk: the split mapping, cat two's stick and buttons, the shared heading, and follow-when-idle.
  function drive(/** @type {number} */ dt, /** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('../types/coop.js').PadSnapshot[]} */ pads, /** @type {ReturnType<CoopKit['hub']['step']>['two']} */ pad2, /** @type {boolean} */ playing) {
    if (!state.joined || !w.mover) { state.following = [false, false]; return; }
    const sc = splitCtl.step(coop.splitRes);
    if (sc.changed) {
      if (sc.ctl === 'split') w.mover.player.setCameraZoom(ctx.player.cameraZoomStep ?? 1, { instant: true }); // cat two's camera starts at cat one's zoom
      else { // merged: the shared heading starts from where cat one's camera was and eases to a quarter; held sticks keep their world direction through it
        if (ctx.player.inputActive && !w.heldOne) { ctx.player.setInputYaw(ctx.player.viewYaw()); w.heldOne = true; }
        if (w.mover.player.inputActive && !w.heldTwo) { w.mover.player.setInputYaw(w.mover.player.viewYaw()); w.heldTwo = true; }
        heading.yaw = ctx.player.viewYaw(); heading.square(heading.yaw);
      }
    }
    if (pad2) {
      const orb = orbitFor(splitCtl.ctl, pad2);
      if (orb) w.mover.player.addOrbit(orb.dx, orb.dy);
      if (pad2.move !== undefined) w.mover.player.setTouchMove(pad2.move);
      if (pad2.kick !== undefined) w.mover.player.setKick(pad2.kick); // the Reef's kick: A held (does nothing where nothing floats)
      for (const a of pad2.actions) {
        if ((a === 'interact' || a === 'meow') && fights.answer(a)) continue; // the pill is cat two's: its Square and Circle answer it
        if (w.seat?.press?.(a)) continue; // on a skateboard A, Circle and Triangle are its tricks
        if (a === 'pounce') hop();
        else if (a === 'meow') { ctx.voice?.(1.26); w.finds?.meow(/** @type {NonNullable<typeof w.cur>} */ (w.cur), w.mover.body); w.acts?.meow(); }
        else if (a === 'interact') interact();
        else if (a === 'camera') ctx.act?.('camera');
      }
    }
    heading.step(dt, !!s.reducedMotion);
    if (splitCtl.ctl !== 'split') { // in the split mapping each camera keeps its own yaw (the orbit)
      ctx.player.setViewYaw(heading.yaw);
      w.mover.player.setViewYaw(heading.yaw);
    }
    if (w.heldOne && !ctx.player.inputActive) { ctx.player.setInputYaw(null); w.heldOne = false; }
    if (w.heldTwo && !w.mover.player.inputActive) { w.mover.player.setInputYaw(null); w.heldTwo = false; }
    state.yaw = heading.target;
    // Follow when idle: a cat whose stick has rested for 3 s trots to a friend farther than 8 m (any stick ends it).
    // Not while the picture is split: each player has a half and a camera of their own there, and neither cat is walked off by itself (the owner, 2026-12-22).
    const each = splitCtl.ctl === 'split' || !!coop.splitRes?.active;
    const on = !each && follow && playing && !s.cameraMode && !rides.busy && !s.fair?.riding && !s.fair?.hopping && !s.traversal?.busy; // a cat on a ride or a crossing, or its friend, is not called away: cat two waits at the start
    const sticks = [STICK(hub.padOf(0, pads)), STICK(hub.padOf(1, pads))];
    const seat0 = state.seats[0] && !state.seats[0].lost;
    const reach = w.tight ? TIGHT_FOLLOW : null; // a tight place holds the pair as close as they stand: the idle cat comes along at once, or the walking one is pinned
    const lv = !s.ground.flat && !s.ground.sameLevel(s.cat.position.x, s.cat.position.z, w.mover.body.position.x, w.mover.body.position.z); // a friend on another floor (a stair round a tower, a ledge above) is far however close it stands on the map
    const apart = lv ? Math.max(state.apart, 99) : state.apart;
    const goA = follows[0].step(dt, { stick: sticks[0], apart, on: on && seat0, ...reach });
    const after = !each && follow && playing && !s.cameraMode && rolling(dt, s); // cat one skates off: cat two comes after it, as after a walking friend
    const goB = follows[1].step(dt, { stick: sticks[1], apart, on: (on || after) && !w.carried && !w.acts?.perched, ...reach }); // (a stick that trots would steer her board)
    if (goA || trotting[0]) trot(0, goA, s.cat.position, w.mover.body.position, sticks[0], dt);
    if (goB || trotting[1]) trot(1, goB, w.mover.body.position, s.cat.position, sticks[1], dt);
    state.following = [goA, goB];
  }

  return { release, spotBeside, turn, interact, hop, hopFriend, boarding, keepUp, drive };
}
