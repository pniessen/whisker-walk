// Job movers (pure): the rules for a creature the player must FOLLOW, LEAD or
// HUNT. No THREE, no DOM, no Math.random, no Date.now. Each mover has
// init() -> state and step(state, cat, dt) -> a NEW state (the old one is never
// written). `cat` is { x, z, running, stalking, pounced, interacted }: the
// booleans come from the live layer (`running` follows the game's own rule).
// A creature never teleports: every move is at most speed * dt.
// Lazy jobs chunk only.

// A long frame (a hitch, a tab resume) counts as at most this long.
export const MAX_DT = 0.1;
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

// Move (x,z) toward (tx,tz) by at most `most` metres.
function toward(x, z, tx, tz, most) {
  const d = dist(x, z, tx, tz);
  if (d <= most || d === 0) return { x: tx, z: tz, arrived: true };
  const k = most / d;
  return { x: x + (tx - x) * k, z: z + (tz - z) * k, arrived: false };
}

export const FOLLOW = Object.freeze({ HIDE_FOR: 3, HIDE_SPEED: 2, LOST_AFTER: 6, ARRIVE: 0.05 });
export const LEAD = Object.freeze({ HOME: 1.5 });
export const FLEE = Object.freeze({ SPEED: 3, POUNCE: 1.2, STALK: 0.8, ARRIVE: 0.05 });

// A path point may carry `stop: seconds`: the creature halts there that long (looking back at the cat) before it goes on.
// state = { x, z, i, mode: 'go'|'wait'|'hide', hideLeft, hideTo, started, beyond, lost, done, stopLeft }
export function followMover({ path, wake = 4.5, lag = 9, speed = 1.6, hides = [] }) {
  const last = path.length - 1;
  return {
    init() {
      return { x: path[0].x, z: path[0].z, i: Math.min(1, last), mode: 'wait', hideLeft: 0, hideTo: null, started: false, beyond: 0, lost: false, done: last <= 0 };
    },
    step(s, cat, dt) {
      dt = Math.min(dt, MAX_DT);
      if (s.done) return { ...s };
      const n = { ...s };
      const d = dist(s.x, s.z, cat.x, cat.z);
      if (s.mode === 'hide') {
        if (s.hideTo) {
          const m = toward(s.x, s.z, s.hideTo.x, s.hideTo.z, speed * FOLLOW.HIDE_SPEED * dt);
          n.x = m.x; n.z = m.z;
          if (m.arrived) n.hideTo = null;
        } else {
          n.hideLeft = Math.max(0, s.hideLeft - dt);
          if (n.hideLeft <= 0) { n.mode = 'wait'; n.started = false; n.beyond = 0; }
        }
        return n;
      }
      if (cat.running && d <= wake) {
        // a rush: run to the nearest hide and keep still there
        let best = /** @type {{ x: number, z: number } | null} */ (null), bd = Infinity;
        for (const h of hides) { const hd = dist(s.x, s.z, h.x, h.z); if (hd < bd) { bd = hd; best = h; } }
        if (best) { n.mode = 'hide'; n.hideTo = { x: best.x, z: best.z }; n.hideLeft = FOLLOW.HIDE_FOR; n.beyond = 0; return n; }
        n.mode = 'wait';
        return n;
      }
      if (s.stopLeft > 0) { n.stopLeft = Math.max(0, s.stopLeft - dt); n.mode = 'wait'; return n; } // a stop on the way
      const reach = s.started ? lag : wake;
      if (d <= reach) {
        const tgt = path[s.i];
        const m = toward(s.x, s.z, tgt.x, tgt.z, speed * dt);
        n.x = m.x; n.z = m.z; n.mode = 'go'; n.started = true; n.beyond = 0;
        if (m.arrived) {
          if (s.i >= last) n.done = true; else { n.i = s.i + 1; if (tgt.stop > 0) n.stopLeft = tgt.stop; }
        }
      } else {
        n.mode = 'wait';
        if (s.started && d > lag) {
          n.beyond = s.beyond + dt;
          if (n.beyond > FOLLOW.LOST_AFTER) n.lost = true;
        }
      }
      return n;
    },
  };
}

// state = { x, z, mode: 'follow'|'stop'|'call'|'wait', done, crumbs? }
// `trail: true` makes the creature follow the way the cat actually walked (her footprints, one every 0.6 m) instead of cutting straight across to her, so a
// river she crossed by a log is crossed by the log; `wet(x, z) -> true` is a place the creature will not step into (it waits, calling, until she comes back).
export const CRUMB_EVERY = 0.6;
const CRUMB_MAX = 400;
export function leadMover({ start, home, near = 2.5, far = 6, call = 10, speed = 1.8, trail = false, wet = /** @type {((x: number, z: number) => boolean) | null} */ (null) }) {
  return {
    init() { return { x: start.x, z: start.z, mode: 'wait', done: false, ...(trail ? { crumbs: [] } : {}) }; },
    step(s, cat, dt) {
      dt = Math.min(dt, MAX_DT);
      if (s.done) return { ...s };
      const n = { ...s };
      const d = dist(s.x, s.z, cat.x, cat.z);
      if (trail) {
        const last = s.crumbs[s.crumbs.length - 1];
        // never a footprint in water (she may swim: Sea Legs); it would stay at the head of the queue and strand the creature at the bank
        if ((!last || dist(last.x, last.z, cat.x, cat.z) >= CRUMB_EVERY) && !(wet && wet(cat.x, cat.z))) n.crumbs = [...s.crumbs, { x: cat.x, z: cat.z }].slice(-CRUMB_MAX);
        else n.crumbs = s.crumbs;
      }
      if (dist(s.x, s.z, home.x, home.z) <= LEAD.HOME && d <= far) { n.done = true; n.mode = 'wait'; return n; }
      if (d > call) { n.mode = 'call'; return n; }
      if (d > far) { n.mode = 'wait'; return n; }
      if (cat.running) { n.mode = 'stop'; return n; }
      if (d > near) {
        // its goal: the next footprint of hers it has not reached, or her (the footprints are 0.6 m apart and always dry)
        let goal = { x: cat.x, z: cat.z };
        let most = Math.min(speed * dt, d - near);
        if (trail) {
          let i = 0;
          while (i < n.crumbs.length - 1 && (dist(s.x, s.z, n.crumbs[i].x, n.crumbs[i].z) < 0.35 || (wet && wet(n.crumbs[i].x, n.crumbs[i].z)))) i++; // reached, or (somehow) wet: on to the next
          if (n.crumbs.length && !(wet && wet(n.crumbs[i].x, n.crumbs[i].z)) && dist(s.x, s.z, n.crumbs[i].x, n.crumbs[i].z) >= 0.35) goal = n.crumbs[i];
          if (i > 0) n.crumbs = n.crumbs.slice(i);
          most = Math.min(speed * dt, dist(s.x, s.z, goal.x, goal.z));
        }
        const m = toward(s.x, s.z, goal.x, goal.z, most);
        if (wet && wet(m.x, m.z)) {
          // the next footprint lies across water (she swam over and came back by the log): drop the queue, so the next dry footprint near her is the goal
          if (trail && n.crumbs.includes(goal)) n.crumbs = [];
          n.mode = 'call'; return n;
        }
        n.x = m.x; n.z = m.z; n.mode = 'follow';
      } else n.mode = 'wait';
      return n;
    },
  };
}

// state = { x, z, i, mode: 'idle'|'bolt'|'caught', caught }
export function fleeMover({ spots, spook = 3, speed = FLEE.SPEED }) {
  return {
    init() { return { x: spots[0].x, z: spots[0].z, i: 0, mode: 'idle', caught: false }; },
    step(s, cat, dt) {
      dt = Math.min(dt, MAX_DT);
      if (s.caught) return { ...s };
      const n = { ...s };
      const d = dist(s.x, s.z, cat.x, cat.z);
      if (cat.pounced && d <= FLEE.POUNCE) { n.caught = true; n.mode = 'caught'; return n; }
      if (cat.stalking && cat.interacted && d <= FLEE.STALK) { n.caught = true; n.mode = 'caught'; return n; }
      let bolt = s.mode === 'bolt';
      if (!bolt && ((!cat.stalking && d <= spook) || (cat.pounced && d > FLEE.POUNCE))) {
        bolt = true;
        n.i = (s.i + 1) % spots.length; // the next spot, cycling; never off the list
      }
      if (bolt) {
        const t = spots[n.i];
        const m = toward(s.x, s.z, t.x, t.z, speed * dt);
        n.x = m.x; n.z = m.z;
        n.mode = m.arrived ? 'idle' : 'bolt';
      }
      return n;
    },
  };
}
