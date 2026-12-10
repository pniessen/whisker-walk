// The clan cats' movement (split out of clancats.js, review F): the kits' hops,
// the roamers' legs, the patrol buddy and the walk home. Behaviour is unchanged;
// createClanMoves(ctx) closes over the walk's ground and the cats' list. Imports
// are leaves only, as clancats.js's are (a structural test pins both files).
import { animateCat } from './cat/animator.js';
import { CAST_RANKS } from './clancast.js';
import { RANK_KEYS } from './wordset.js';
import { isTrespassing } from './rivalclans.js';

const K = RANK_KEYS;
const ROAM_SPEED = 1.2;
const ROAM_MIN = 2;
const ROAM_MAX = 6;          // clancast.js ROAM_RADIUS: a leg's target is never further from home
const LEG_GIVE_UP = 8;       // seconds: an unreachable target ends the leg
const KIT_HOP_TIME = 0.5;    // seconds for one hop between kit seats
const KIT_HOP_HEIGHT = 0.12;
const KIT_HOP_BOW = 0.3;     // sideways bow of a hop, metres
export const DEPUTY_LOOK = 0.6;     // radians either side of the camp's centre
export const DEPUTY_LOOK_RATE = 0.25;

// Patrol together (Task 6).
export const BUDDY_TIME = 60;     // seconds: the longest walk-along
export const PATROL_MIN = 30;     // seconds together before a patrol pays
export const BUDDY_GIVE_UP = 12;  // metres: left this far behind, it gives up
export const BUDDY_EDGE = 4;      // metres from the map's bounds: the border
const BUDDY_SIDE = 1.2;           // metres to the target's right
const BUDDY_MAX_SPEED = 4;        // m/s: it matches the target's pace up to this
const BUDDY_SETTLE = 0.05;        // metres: close enough to its spot to stand
const BUDDY_BLOCK_MEMORY = 1;    // seconds: a 'far' end this soon after the ground stopped it is 'terrain'
const BYE_HOLD = 1.5;             // seconds of goodbye (requestPet, facing the target)
export const MARK_TIME = 1;              // seconds of stretch beside a mark
const HOME_SPEED = 2;             // m/s back along its trail
const TRAIL_STEP = 1;             // metres between trail points
const TRAIL_MAX = 600;
const SKIRT_TURN = Math.PI / 12;  // 15 degrees per try when skirting an obstacle
const SKIRT_STEPS = 12;           // up to straight back along the way it came
const HOME_SKIRT_MAX = 20;        // seconds of skirting before it gives up for now
const HOME_RETRIES = 3;           // tries for home, each after a leg of wandering

export const nearEdge = (/** @type {import('./types/nia15d').Spot} */ p, /** @type {import('./types/nia15d').Box | null | undefined} */ b) => !!b
  && (p.x - b.minX < BUDDY_EDGE || b.maxX - p.x < BUDDY_EDGE || p.z - b.minZ < BUDDY_EDGE || b.maxZ - p.z < BUDDY_EDGE);

// Why a walk-along ends now, or null. 'time' after BUDDY_TIME; 'camp' when the
// target is inside the camp disc; 'edge' within BUDDY_EDGE of the bounds;
// 'far' when the target is more than BUDDY_GIVE_UP away (flat distance).
// 'camp' and 'edge' are armed only once the target has been outside them
// (buddy.armed, set in update), so a patrol started at the camp or by the
// border does not end the instant it begins.
export function buddyEnded(/** @type {{ buddy?: import('./types/nia15d').ClanBuddy | null, group: { position: import('./types/nia15d').Spot } } | null | undefined} */ cat, { areaId, bounds } = /** @type {{ areaId?: string | null, bounds?: { minX: number, maxX: number, minZ: number, maxZ: number } | null }} */ ({})) {
  const b = cat?.buddy;
  if (!b) return null;
  if (b.seconds >= BUDDY_TIME) return 'time';
  const tp = b.target.position;
  if (b.armed?.camp && isTrespassing(areaId, tp.x, tp.z)) return 'camp';
  if (b.armed?.edge && nearEdge(tp, bounds)) return 'edge';
  const p = cat.group.position;
  if (Math.hypot(tp.x - p.x, tp.z - p.z) > BUDDY_GIVE_UP) return 'far';
  return null;
}

// The how-manyth cat of its rank this slot is (0 for the first elder, 1 for
// the second): the seat order in campLayout follows slot order.
export const rankIndex = (/** @type {number} */ slot, /** @type {string} */ rank) => CAST_RANKS.slice(0, slot).filter((r) => r === rank).length;

// The yaw that turns a cat (nose at -z) to look from (x, z) toward (tx, tz).
export const yawToward = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI;

// The walk home (split out to keep createClanMoves short): ctx as there, plus
// endLeg. Returns { updateHomeward }.
function createHomeward(/** @type {{ G: import('./types/nia15d').ClanGround | null, okStep: import('./types/nia15d').StepCheck, bounds?: import('./types/nia15d').Box | null, endLeg: (c: import('./types/nia15d').ClanMover) => void }} */ { G, okStep, bounds, endLeg }) {
  // Back along the trail, newest point first, then to its home spot. Trail
  // points are places it stood (1 m apart), so on flat ground retracing them
  // needs no check (on raised ground each step is checked like the last leg).
  // The last leg, from where its first patrol began to home, was never walked
  // as such, so it is stepped on clan ground like the buddy (each axis alone
  // if the straight step is rejected; only a step that gets closer counts, so
  // it can never slide back and forth). When no step gets closer it skirts
  // the obstacle (skirtStep below) for up to HOME_SKIRT_MAX seconds; if that
  // fails too it goes back to wandering where it stands and tries for home
  // again after its next leg, HOME_RETRIES tries in all. Never a jump, and
  // never a draw beyond the legs' own.
  function updateHomeward(/** @type {import('./types/nia15d').ClanMover} */ c, /** @type {number} */ dt, /** @type {number} */ t) {
    const p = c.group.position;
    const trail = c.trail ?? [];
    const last = !trail.length;
    const to = last ? c.home : trail[trail.length - 1];
    const dx = to.x - p.x;
    const dz = to.z - p.z;
    const d = Math.hypot(dx, dz);
    const step = HOME_SPEED * dt;
    // On raised ground (G) a trail step is checked too: the straight line
    // between two places it stood can still cut over a rim.
    const checked = last || G;
    if (d <= Math.max(step, 0.05) && (!checked || okStep(p.x, p.z, to.x, to.z))) {
      p.x = to.x;
      p.z = to.z;
      if (G) p.y = G.y(p.x, p.z);
      if (!last) {
        trail.pop();
        if (G) c.skirt = null;
      } else {
        c.trail = null;
        c.skirt = null;
        c.lost = false;
        c.homeTries = 0;
        endLeg(c);
      }
    } else if (d > 0) {
      const s1 = Math.min(step, d);
      const nx = p.x + (dx / d) * s1;
      const nz = p.z + (dz / d) * s1;
      let next = /** @type {number[] | null} */ ([nx, nz]);
      if (checked) {
        // Only a step that is on clan ground AND brings it closer to home.
        const closer = /** @param {number[]} p */ ([x, z]) => okStep(p.x, p.z, x, z) && Math.hypot(to.x - x, to.z - z) < d - 1e-4;
        next = c.skirt ? null : [[nx, nz], [nx, p.z], [p.x, nz]].find(closer) ?? null;
        if (!next) next = skirtStep(c, dx / d, dz / d, s1, dt);
      }
      if (!next) {
        c.trail = null;
        c.skirt = null;
        endLeg(c);
        c.homeTries = (c.homeTries ?? 0) + 1;
        c.lost = c.homeTries < HOME_RETRIES;
      } else {
        c.group.rotation.y = yawToward(p.x, p.z, next[0], next[1]);
        p.x = next[0];
        p.z = next[1];
        if (G) p.y = G.y(p.x, p.z);
      }
    }
    animateCat(c.group, 'follow', t, HOME_SPEED);
  }

  // A step round whatever stands between a homeward cat and home: the goal
  // direction (ux, uz) turned by the smallest multiple of SKIRT_TURN that
  // clan ground (and the bounds) allows, always turning to the same side once
  // a side is chosen, so it hugs a bank or a path's edge until the way home
  // opens. Null when nothing is open or after HOME_SKIRT_MAX seconds.
  function skirtStep(/** @type {import('./types/nia15d').ClanMover} */ c, /** @type {number} */ ux, /** @type {number} */ uz, /** @type {number} */ len, /** @type {number} */ dt) {
    const p = c.group.position;
    const open = (/** @type {number} */ a) => {
      const ca = Math.cos(a), sa = Math.sin(a);
      const x = p.x + (ux * ca - uz * sa) * len;
      const z = p.z + (ux * sa + uz * ca) * len;
      const inside = !bounds || (x > bounds.minX + 0.5 && x < bounds.maxX - 0.5 && z > bounds.minZ + 0.5 && z < bounds.maxZ - 0.5);
      return inside && okStep(p.x, p.z, x, z) ? [x, z] : null;
    };
    if (!c.skirt) {
      for (let k = 1; k <= SKIRT_STEPS && !c.skirt; k++) {
        if (open(k * SKIRT_TURN)) c.skirt = { side: 1, t: 0 };
        else if (open(-k * SKIRT_TURN)) c.skirt = { side: -1, t: 0 };
      }
      if (!c.skirt) return null;
    }
    /** @type {{ side: number, t: number }} */ (c.skirt).t += Number.isFinite(dt) && dt > 0 ? dt : 0;
    if (/** @type {{ side: number, t: number }} */ (c.skirt).t > HOME_SKIRT_MAX) return null;
    for (let k = 0; k <= SKIRT_STEPS; k++) {
      const q = open(/** @type {{ side: number, t: number }} */ (c.skirt).side * k * SKIRT_TURN);
      if (q) return q;
    }
    return null;
  }

  return { updateHomeward };
}

// ctx: { G (ground with height, or null), ok, okStep, list, kitSeats, bounds,
// areaId, reducedMotion, onBuddyEnd }. Returns the per-cat movers.
export function createClanMoves(/** @type {{ G: import('./types/nia15d').ClanGround | null, ok: (x: number, z: number) => boolean, okStep: import('./types/nia15d').StepCheck, list: object[], kitSeats: import('./types/nia15d').Spot[], bounds?: import('./types/nia15d').Box | null, areaId?: string | null, reducedMotion?: boolean, onBuddyEnd: (c: import('./types/nia15d').ClanMover, reason: string, seconds: number) => void }} */ { G, ok, okStep, list, kitSeats, bounds, areaId, reducedMotion, onBuddyEnd }) {
  // A led cat's stride, held to clan ground: a step the ground refuses is
  // tried along each axis alone, then not taken (the buddy's rule). `p` is the
  // leader's spot (a plain { x, z }, in place), (px, pz) where it stood.
  const holdStep = (/** @type {unknown} */ c, /** @type {import('./types/nia15d').Spot} */ p, /** @type {number} */ px, /** @type {number} */ pz) => {
    if (okStep(px, pz, p.x, p.z)) return p;
    if (okStep(px, pz, p.x, pz)) { p.z = pz; return p; }
    if (okStep(px, pz, px, p.z)) { p.x = px; return p; }
    p.x = px;
    p.z = pz;
    return p;
  };

  // The neighbouring kit seat: 0<->1 and 2<->3, so a LOW camp (kits 0 and 1)
  // hops between the same two seats a HIGH one does.
  const neighbourSeat = (/** @type {number} */ i) => kitSeats[i ^ 1] ?? kitSeats[i];

  function face(/** @type {import('./types/nia15d').ClanMover} */ cat, /** @type {import('./types/nia15d').Spot} */ fromPos) {
    const p = cat.group.position;
    cat.group.rotation.y = yawToward(p.x, p.z, fromPos.x, fromPos.z);
  }

  function hold(/** @type {import('./types/nia15d').ClanMover} */ cat, /** @type {number} */ secs, /** @type {import('./types/nia15d').Spot | null | undefined} */ fromPos) {
    // A kit caught mid-hop lands where it is first, with the draw a hop's end
    // makes anyway, so the hold never leaves it hanging in the air.
    if (cat.state === 'hop') {
      const hp = cat.group.position;
      hp.y = G ? G.y(hp.x, hp.z) : 0; // on the ground under it (Gorge part 1, R4)
      cat.state = 'post';
      cat.timer = 2 + cat.wanderRng() * 2;
    }
    if (cat.state !== 'greet') cat.resume = cat.state;
    cat.state = 'greet';
    cat.hold = secs;
    if (fromPos) face(cat, fromPos);
  }

  function postPose(/** @type {import('./types/nia15d').ClanMover} */ cat) {
    if (cat.rank === K.leader) return 'requestPet';
    if (cat.rank === K.elder) return 'nap';
    if (cat.rank === K.kit) return reducedMotion ? 'requestPet' : 'pounce';
    return 'follow'; // the deputy, standing, looking out
  }

  function updateKit(/** @type {import('./types/nia15d').ClanMover} */ c, /** @type {number} */ dt, /** @type {number} */ t) {
    if (reducedMotion) {
      animateCat(c.group, 'requestPet', t, 0);
      return;
    }
    const p = c.group.position;
    if (c.state === 'hop') {
      c.hopT = Math.min(1, c.hopT + dt / KIT_HOP_TIME);
      // A sideways bow of the path, so two kits swapping seats pass on
      // opposite sides instead of through each other.
      const dx = /** @type {import('./types/nia15d').Spot} */ (c.hopTo).x - /** @type {import('./types/nia15d').Spot} */ (c.hopFrom).x;
      const dz = /** @type {import('./types/nia15d').Spot} */ (c.hopTo).z - /** @type {import('./types/nia15d').Spot} */ (c.hopFrom).z;
      const dl = Math.hypot(dx, dz) || 1;
      const bow = Math.sin(Math.PI * c.hopT) * KIT_HOP_BOW;
      p.x = /** @type {import('./types/nia15d').Spot} */ (c.hopFrom).x + dx * c.hopT - (dz / dl) * bow;
      p.z = /** @type {import('./types/nia15d').Spot} */ (c.hopFrom).z + dz * c.hopT + (dx / dl) * bow;
      p.y = G ? G.y(p.x, p.z) + Math.sin(Math.PI * c.hopT) * KIT_HOP_HEIGHT : Math.sin(Math.PI * c.hopT) * KIT_HOP_HEIGHT;
      animateCat(c.group, 'pounce', t, ROAM_SPEED);
      if (c.hopT >= 1) {
        p.set(/** @type {import('./types/nia15d').Spot} */ (c.hopTo).x, G ? G.y(/** @type {import('./types/nia15d').Spot} */ (c.hopTo).x, /** @type {import('./types/nia15d').Spot} */ (c.hopTo).z) : 0, /** @type {import('./types/nia15d').Spot} */ (c.hopTo).z);
        c.state = 'post';
        c.timer = 2 + c.wanderRng() * 2;
      }
      return;
    }
    c.timer -= dt;
    if (c.timer <= 0) {
      // Kits trade places with their pair partner (0<->1, 2<->3). A seat is
      // never shared: if the partner sits on the target seat the two swap,
      // hopping past each other on opposite sides; if the partner is still
      // hopping, wait a beat. No random draw here, so streams are untouched.
      const ti = c.at ^ 1;
      const partner = /** @type {import('./types/nia15d').ClanMover[]} */ (list).find((o) => o !== c && o.kitSeat >= 0 && o.kitSeat === (c.kitSeat ^ 1));
      if (!kitSeats[ti]) { c.timer = 2; return animateCat(c.group, 'pounce', t, 0); }
      if (partner && partner.at === ti && partner.state !== 'post') {
        c.timer = 0.5;
        return animateCat(c.group, 'pounce', t, 0);
      }
      const swap = partner && partner.at === ti;
      const startHop = (/** @type {import('./types/nia15d').ClanMover} */ k, /** @type {import('./types/nia15d').Spot} */ to) => {
        const kp = k.group.position;
        k.hopFrom = { x: kp.x, z: kp.z };
        k.hopTo = { x: to.x, z: to.z };
        k.hopT = 0;
        k.state = 'hop';
        k.group.rotation.y = yawToward(kp.x, kp.z, to.x, to.z);
      };
      const fromAt = c.at;
      startHop(c, kitSeats[ti]);
      c.at = ti;
      if (swap) { startHop(partner, kitSeats[fromAt]); partner.at = fromAt; }
    }
    animateCat(c.group, 'pounce', t, 0);
  }

  function updateRoamer(/** @type {import('./types/nia15d').ClanMover} */ c, /** @type {number} */ dt, /** @type {number} */ t) {
    const p = c.group.position;
    c.timer -= dt;
    if (c.state === 'wander' && c.target) {
      const dx = /** @type {import('./types/nia15d').Spot} */ (c.target).x - p.x;
      const dz = /** @type {import('./types/nia15d').Spot} */ (c.target).z - p.z;
      const d = Math.hypot(dx, dz);
      const step = ROAM_SPEED * dt;
      if (d < 0.3 || c.timer <= 0) {
        endLeg(c);
      } else {
        const nx = p.x + (dx / d) * Math.min(step, d);
        const nz = p.z + (dz / d) * Math.min(step, d);
        if (!okStep(p.x, p.z, nx, nz)) {
          endLeg(c);
        } else {
          p.x = nx;
          p.z = nz;
          if (G) p.y = G.y(nx, nz);
          c.group.rotation.y = Math.atan2(dx, dz) + Math.PI;
          animateCat(c.group, 'follow', t, ROAM_SPEED);
          return;
        }
      }
    } else if (c.timer <= 0 && c.lost && c.lostLeg) {
      // Its last try for home gave up, and it has wandered a leg since (which
      // may have taken it round the obstacle): it tries for home again.
      c.lost = false;
      c.lostLeg = false;
      c.state = 'home';
      c.trail = [];
    } else if (c.timer <= 0) {
      // A new leg: a target 2-6 m from home, from this cat's own stream. One
      // the clan's ground rejects ends the leg before it starts.
      const a = c.wanderRng() * Math.PI * 2;
      const r = ROAM_MIN + c.wanderRng() * (ROAM_MAX - ROAM_MIN);
      const tx = c.home.x + Math.sin(a) * r;
      const tz = c.home.z + Math.cos(a) * r;
      if (ok(tx, tz)) {
        // a lost cat retries home only after a leg it actually walked
        if (c.lost) c.lostLeg = true;
        c.state = 'wander';
        c.target = { x: tx, z: tz };
        c.timer = LEG_GIVE_UP;
      } else {
        endLeg(c);
      }
    }
    animateCat(c.group, c.pose, t, 0);
  }

  // A buddy beside its target: BUDDY_SIDE to the target's right (the target's
  // nose is at its local -z, as every cat's is), closing at up to
  // BUDDY_MAX_SPEED, on clan ground only (see the header).
  function updateBuddy(/** @type {import('./types/nia15d').ClanMover} */ c, /** @type {number} */ dt, /** @type {number} */ t) {
    const b = /** @type {import('./types/nia15d').ClanBuddy} */ (c.buddy);
    if (Number.isFinite(dt) && dt > 0) b.seconds += dt;
    const tp = b.target.position;
    if (!b.armed.camp && !isTrespassing(areaId, tp.x, tp.z)) b.armed.camp = true;
    if (!b.armed.edge && !nearEdge(tp, bounds)) b.armed.edge = true;
    const p = c.group.position;
    if (b.attached && !b.target.parent) {
      // Her cat left the walk (remotecats removes its group from the scene):
      // let go, as at the end of her patrol, with nothing to report.
      endBuddy(c);
      return;
    }
    if (b.mark > 0) {
      b.mark -= dt;
      animateCat(c.group, 'stretch', t, 0);
    } else {
      const yaw = b.target.rotation?.y ?? 0;
      const gx = tp.x + Math.cos(yaw) * BUDDY_SIDE;
      const gz = tp.z - Math.sin(yaw) * BUDDY_SIDE;
      const dx = gx - p.x;
      const dz = gz - p.z;
      const d = Math.hypot(dx, dz);
      let speed = 0;
      if (d > BUDDY_SETTLE && dt > 0) {
        const step = Math.min(d, BUDDY_MAX_SPEED * dt);
        const nx = p.x + (dx / d) * step;
        const nz = p.z + (dz / d) * step;
        let to = /** @type {number[] | null} */ (null);
        if (okStep(p.x, p.z, nx, nz)) to = [nx, nz];
        else {
          // The ground turned the straight step away: remembered, so a 'far'
          // end soon after is told as the water or the path's doing.
          b.blockedAt = b.seconds;
          if (okStep(p.x, p.z, nx, p.z)) to = [nx, p.z];
          else if (okStep(p.x, p.z, p.x, nz)) to = [p.x, nz];
        }
        if (to) {
          const moved = Math.hypot(to[0] - p.x, to[1] - p.z);
          if (moved > 1e-6) c.group.rotation.y = yawToward(p.x, p.z, to[0], to[1]);
          p.x = to[0];
          p.z = to[1];
          if (G) p.y = G.y(p.x, p.z);
          speed = moved / dt;
        }
      }
      if (speed < 0.3) c.group.rotation.y = yaw; // standing beside: looking where she looks
      const last = /** @type {import('./types/nia15d').Spot[]} */ (c.trail)[/** @type {import('./types/nia15d').Spot[]} */ (c.trail).length - 1];
      if (!last || Math.hypot(p.x - last.x, p.z - last.z) >= TRAIL_STEP) {
        if (/** @type {import('./types/nia15d').Spot[]} */ (c.trail).length < TRAIL_MAX) /** @type {import('./types/nia15d').Spot[]} */ (c.trail).push({ x: p.x, z: p.z });
      }
      animateCat(c.group, 'follow', t, speed);
    }
    let reason = buddyEnded(c, { areaId, bounds });
    if (reason === 'far' && b.blockedAt != null && b.seconds - b.blockedAt <= BUDDY_BLOCK_MEMORY) reason = 'terrain';
    if (reason) {
      const remote = b.remote;
      const { seconds } = endBuddy(c);
      if (!remote) onBuddyEnd(c, reason, seconds);
    }
  }

  // Ends a walk-along: a goodbye facing the target, then home. Returns how
  // long it lasted ({ seconds: 0 } for a cat with no buddy: a no-op).
  function endBuddy(/** @type {import('./types/nia15d').ClanMover} */ cat) {
    const b = cat?.buddy;
    if (!b) return { seconds: 0 };
    cat.buddy = null;
    cat.target = null;
    cat.state = 'home';
    hold(cat, BYE_HOLD, b.target.position);
    return { seconds: b.seconds };
  }

  function endLeg(/** @type {import('./types/nia15d').ClanMover} */ c) {
    c.state = 'idle';
    c.target = null;
    c.pose = c.wanderRng() < 0.4 ? 'sniff' : 'follow';
    c.timer = 2 + c.wanderRng() * 4;
  }

  const { updateHomeward } = createHomeward({ G, okStep, bounds, endLeg });

  return { holdStep, hold, postPose, updateKit, updateRoamer, updateBuddy, updateHomeward, endBuddy, endLeg };
}
