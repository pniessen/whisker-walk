// Job movers (pure): the rules for a creature the player must FOLLOW, LEAD or
// HUNT. No THREE, no DOM, no Math.random, no Date.now. Each mover has
// init() -> state and step(state, cat, dt) -> a NEW state (the old one is never
// written). `cat` is { x, z, speed?, running, stalking, pounced, interacted }: the
// booleans come from the live layer (`running` follows the game's own rule).
// A creature never teleports: every move is at most speed * dt.
// Lazy jobs chunk only.
/** @typedef {import('../types/jobs.js').XZ} XZ */
/** @typedef {import('../types/jobs.js').MoverCat} MoverCat */

// A long frame (a hitch, a tab resume) counts as at most this long.
/** @typedef {{ x: number, z: number, i: number, mode: string, hideLeft: number, hideTo: XZ | null, started: boolean, beyond: number, lost: boolean, done: boolean, stopLeft: number, hides: number, idle: number, calm: boolean }} FollowState */
/** @typedef {{ x: number, z: number, mode: string, done: boolean, started: boolean, v: number, crumbs: XZ[] }} LeadState */
/** @typedef {{ x: number, z: number, i: number, mode: string, caught: boolean }} FleeState */
export const MAX_DT = 0.1;
const dist = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => Math.hypot(ax - bx, az - bz);

// Move (x,z) toward (tx,tz) by at most `most` metres.
function toward(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz, /** @type {number} */ most) {
  const d = dist(x, z, tx, tz);
  if (d <= most || d === 0) return { x: tx, z: tz, arrived: true };
  const k = most / d;
  return { x: x + (tx - x) * k, z: z + (tz - z) * k, arrived: false };
}

// CALM_HIDES / CALM_IDLE: a bird that has hidden twice on one leg, or waited this many seconds without moving on (hiding counts), stops reading a rush as a
// rush until it has flown to its next perch, so a child who holds the arrows (the zoomies charge after 1.5 s) is never stuck (River playtest, 2026-12-10).
export const FOLLOW = Object.freeze({ HIDE_FOR: 3, HIDE_SPEED: 2, LOST_AFTER: 6, ARRIVE: 0.05, CALM_HIDES: 2, CALM_IDLE: 20 });
// A lead follower keeps pace with the cat at ANY speed (the owner's Woods playtest, 2026-12-06: the kitten fell behind a cat at a normal walk). Once it has
// started, it follows up to CATCH_UP metres behind, at CHASE times her current speed plus a little (never slower than its own `speed`, never faster than
// MAX_SPEED); only beyond CATCH_UP does it stand and call (`call` mode) until she comes back. `cat.speed` is her real m/s (live.js); a caller without
// it (a partner's cat, an old test) gets RUN_GUESS while she `running`, else her speed is taken as 0 (the creature's own pace).
export const LEAD = Object.freeze({ HOME: 1.5, CATCH_UP: 18, CHASE: 1.15, EXTRA: 0.3, MAX_SPEED: 9, RUN_GUESS: 5 });
export const FLEE = Object.freeze({ SPEED: 3, POUNCE: 1.2, STALK: 0.8, ARRIVE: 0.05 });

// A path point may carry `stop: seconds`: the creature halts there that long (looking back at the cat) before it goes on.
// state = { x, z, i, mode: 'go'|'wait'|'hide', hideLeft, hideTo, started, beyond, lost, done, stopLeft }
export function followMover(/** @type {{ path: (XZ & { stop?: number })[], wake?: number, lag?: number, speed?: number, hides?: XZ[] }} */ { path, wake = 4.5, lag = 9, speed = 1.6, hides = [] }) {
  const last = path.length - 1;
  return {
    init() {
      return /** @type {FollowState} */ ({ x: path[0].x, z: path[0].z, i: Math.min(1, last), mode: 'wait', hideLeft: 0, hideTo: null, started: false, beyond: 0, lost: false, done: last <= 0, hides: 0, idle: 0, calm: false });
    },
    step(/** @type {FollowState} */ s, /** @type {MoverCat} */ cat, /** @type {number} */ dt) {
      dt = Math.min(dt, MAX_DT);
      if (s.done) return { ...s };
      const n = { ...s };
      const d = dist(s.x, s.z, cat.x, cat.z);
      if (s.mode !== 'go') { n.idle = s.idle + dt; if (n.idle >= FOLLOW.CALM_IDLE) n.calm = true; }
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
      if (cat.running && d <= wake && !s.calm) {
        // a rush: run to the nearest hide and keep still there
        let best = /** @type {{ x: number, z: number } | null} */ (null), bd = Infinity;
        for (const h of hides) { const hd = dist(s.x, s.z, h.x, h.z); if (hd < bd) { bd = hd; best = h; } }
        if (best) { n.mode = 'hide'; n.hideTo = { x: best.x, z: best.z }; n.hideLeft = FOLLOW.HIDE_FOR; n.beyond = 0; n.hides = s.hides + 1; if (n.hides >= FOLLOW.CALM_HIDES) n.calm = true; return n; }
        n.mode = 'wait';
        return n;
      }
      if (s.stopLeft > 0) { n.stopLeft = Math.max(0, s.stopLeft - dt); n.mode = 'wait'; return n; } // a stop on the way
      const reach = s.started ? lag : wake;
      if (d <= reach) {
        const tgt = path[s.i];
        const m = toward(s.x, s.z, tgt.x, tgt.z, speed * dt);
        n.x = m.x; n.z = m.z; n.mode = 'go'; n.started = true; n.beyond = 0; n.idle = 0;
        if (m.arrived) {
          if (s.i >= last) n.done = true; else { n.i = s.i + 1; n.hides = 0; n.calm = false; if (/** @type {number} */ (tgt.stop) > 0) n.stopLeft = /** @type {number} */ (tgt.stop); }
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

// state = { x, z, mode: 'follow'|'call'|'wait', done, started, v (its speed this frame), crumbs? }
// `trail: true` makes the creature follow the way the cat actually walked (her footprints, one every 0.6 m) instead of cutting straight across to her, so a
// river she crossed by a log is crossed by the log; `wet(x, z) -> true` is a place the creature will not step into (it waits, calling, until she comes back).
export const CRUMB_EVERY = 0.6;
const CRUMB_MAX = 400;
export function leadMover(/** @type {{ start: XZ, home: XZ, near?: number, far?: number, call?: number, speed?: number, trail?: boolean, wet?: ((x: number, z: number) => boolean) | null }} */ { start, home, near = 2.5, far = 6, call = 10, speed = 1.8, trail = false, wet = /** @type {((x: number, z: number) => boolean) | null} */ (null) }) {
  return {
    init() { return /** @type {LeadState} */ ({ x: start.x, z: start.z, mode: 'wait', done: false, started: false, v: speed, ...(trail ? { crumbs: [] } : {}) }); },
    step(/** @type {LeadState} */ s, /** @type {MoverCat} */ cat, /** @type {number} */ dt) {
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
      // it takes up the lead when she is first within `far`; after that it chases her up to CATCH_UP metres
      const reach = s.started ? Math.max(far, LEAD.CATCH_UP, call) : far;
      if (d > reach) { n.mode = d > call ? 'call' : 'wait'; return n; }
      if (d <= far) n.started = true;
      const catV = Number.isFinite(cat.speed) ? cat.speed : cat.running ? LEAD.RUN_GUESS : 0;
      const v = Math.min(LEAD.MAX_SPEED, Math.max(speed, /** @type {number} */ (catV) * LEAD.CHASE + LEAD.EXTRA));
      n.v = v;
      const stand = dist(cat.x, cat.z, home.x, home.z) <= LEAD.HOME ? 0.6 : near; // (she stands in the home ring: it comes right up, so it can reach the ring itself)
      if (d > stand) {
        // its goal: the next footprint of hers it has not reached, or her (the footprints are 0.6 m apart and always dry)
        let budget = v * dt;
        if (!trail) {
          const m = toward(s.x, s.z, cat.x, cat.z, Math.min(budget, d - stand));
          if (wet && wet(m.x, m.z)) { n.mode = 'call'; return n; }
          n.x = m.x; n.z = m.z; n.mode = 'follow'; n.started = true;
          return n;
        }
        // along her footprints, using up the whole step (several crumbs in one long frame), never into water
        let x = s.x, z = s.z, moved = false;
        for (let guard = 0; guard < 8 && budget > 1e-9; guard++) {
          let i = 0;
          while (i < n.crumbs.length - 1 && (dist(x, z, n.crumbs[i].x, n.crumbs[i].z) < 0.35 || (wet && wet(n.crumbs[i].x, n.crumbs[i].z)))) i++; // reached, or (somehow) wet: on to the next
          if (i > 0) n.crumbs = n.crumbs.slice(i);
          const c0 = n.crumbs[0];
          const ok = c0 && !(wet && wet(c0.x, c0.z)) && dist(x, z, c0.x, c0.z) >= 0.35;
          const goal = ok ? c0 : { x: cat.x, z: cat.z };
          const gd = dist(x, z, goal.x, goal.z);
          const room = ok ? gd : Math.max(0, dist(x, z, cat.x, cat.z) - stand);
          const m = toward(x, z, goal.x, goal.z, Math.min(budget, room));
          if (wet && wet(m.x, m.z)) {
            // the next footprint lies across water (she swam over and came back by the log): drop the queue, so the next dry footprint near her is the goal
            if (ok) n.crumbs = [];
            n.x = x; n.z = z; n.mode = 'call'; n.started = s.started || moved; return n;
          }
          const step = dist(x, z, m.x, m.z);
          if (step <= 1e-9) break;
          budget -= step; x = m.x; z = m.z; moved = true;
          if (!ok) break;
        }
        n.x = x; n.z = z; n.mode = moved ? 'follow' : 'wait'; if (moved) n.started = true;
      } else n.mode = 'wait';
      return n;
    },
  };
}

// state = { x, z, i, mode: 'idle'|'bolt'|'caught', caught }
export function fleeMover(/** @type {{ spots: XZ[], spook?: number, speed?: number }} */ { spots, spook = 3, speed = FLEE.SPEED }) {
  return {
    init() { return /** @type {FleeState} */ ({ x: spots[0].x, z: spots[0].z, i: 0, mode: 'idle', caught: false }); },
    step(/** @type {FleeState} */ s, /** @type {MoverCat} */ cat, /** @type {number} */ dt) {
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
