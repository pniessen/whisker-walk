// Mochi's follower (docs/superpowers/specs/2026-12-06-new-arcs-design.md, 4.2 and 5.1). Pure: no THREE, no DOM, no dice.
//
// She walks the CAT'S OWN TRACK. The cat leaves a crumb every CRUMB_M metres (x, y, z and a tag: 'walk', 'hop' for a perch,
// 'swim'); she heads for the oldest crumb she has not reached and keeps about GAP_M of track behind the cat. She can only be
// where the cat has just been, so there is no path-finding. A crumb with a tag she has not learned is where she stops (the
// lesson's "can't"). She has no collider against the cat and nothing here ever moves the cat.
//
// She cannot be lost: more than CATCH_M from the cat, or out of view for LOST_S, she is put a few metres back along the
// track, out of view, as if she had found her own way round (`relocated` in the step's result).

export const GAP_M = 1.8; // the track she keeps behind the cat (the design asks 1.5 to 2.5)
export const UP_GAP_M = 0.9; // beside the cat, when they are both up on something
export const CRUMB_M = 0.4; // a crumb every this far
export const KEEP_M = 30; // of track kept behind the cat
export const CATCH_M = 25; // further than this from the cat: put back (when out of view)
export const LOST_S = 8; // this long out of view: put back
export const HARD_M = 60; // further than this she is put back even in view (a teleport of the cat)
export const WALK_SPEED = 2.4; // m/s at the gap; faster the further behind, to MAX_SPEED
export const MAX_SPEED = 8; // (a kitten at a sprint: faster than the cat's own zoom, so a running cat does not leave her)
export const BACK_M = [6, 5, 4, 3]; // where a put-back may place her, along the track behind the cat, farthest first
const SKIP_NEAR_M = 6; // a blocked run she may walk straight past (a bench), else she waits to be put back
const SKIP_AFTER_S = 12; // blocked this long with the cat on the ground again: she goes round

/** @typedef {{ id: number, x: number, y: number, z: number, tag: string }} Crumb */
/** @typedef {{ crumbs: Crumb[], n: number, len: number }} Track */
/** @typedef {{ x: number, y: number, z: number, heading: number, next: number, blocked: string | null, blockedS: number, outS: number, moving: boolean, speed: number }} Follower */

const dist2 = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @returns {Track} */
export const createTrack = () => ({ crumbs: [], n: 0, len: 0 });

// The cat is at (x, y, z) with this tag. A crumb is added when she has gone CRUMB_M from the last, or when the tag changes
// (a hop up on the spot). Returns the crumb added, or null.
/** @param {Track} track @param {{ x: number, y: number, z: number }} p @param {string} tag @returns {Crumb | null} */
export function record(track, p, tag) {
  const last = track.crumbs[track.crumbs.length - 1];
  if (last && last.tag === tag && dist2(last, p) < CRUMB_M) return null;
  const c = { id: track.n++, x: p.x, y: p.y, z: p.z, tag };
  if (last) track.len += dist2(last, c);
  track.crumbs.push(c);
  while (track.len > KEEP_M && track.crumbs.length > 2) { // the oldest crumbs go, and their length with them
    track.len -= dist2(track.crumbs[0], track.crumbs[1]);
    track.crumbs.shift();
  }
  return c;
}

const at = (/** @type {Track} */ track, /** @type {number} */ id) => { const first = track.crumbs[0]; return first && id >= first.id && id - first.id < track.crumbs.length ? track.crumbs[id - first.id] : null; };

// The track she would have to walk from where she is to the cat: to her next crumb, along the crumbs, to the cat.
/** @param {Track} track @param {Follower} f @param {{ x: number, z: number }} cat */
export function gapOf(track, f, cat) {
  const next = at(track, f.next);
  if (!next) return dist2(f, cat);
  let gap = dist2(f, next);
  for (let i = next.id; i < track.n - 1; i++) { const a = at(track, i); const b = at(track, i + 1); if (a && b) gap += dist2(a, b); }
  const newest = track.crumbs[track.crumbs.length - 1];
  return gap + (newest ? dist2(newest, cat) : 0);
}

// She starts (or is greeted) at (x, y, z): from now on she follows crumbs the cat lays from about GAP_M behind her, never the old ones.
/** @param {Track} track @param {{ x: number, y: number, z: number }} p @param {{ x: number, z: number }} cat @returns {Follower} */
export function createFollower(track, p, cat) {
  let next = track.n;
  let back = 0;
  for (let i = track.n - 1; i >= 0; i--) {
    const c = at(track, i);
    if (!c) break;
    if (c.tag !== 'walk') { next = i + 1; break; } // (never behind a hop: that is for the lesson to meet)
    back += i < track.n - 1 && at(track, i + 1) ? dist2(c, /** @type {Crumb} */ (at(track, i + 1))) : dist2(c, cat);
    next = i;
    if (back >= GAP_M) break;
  }
  return { x: p.x, y: p.y, z: p.z, heading: Math.atan2(cat.x - p.x, cat.z - p.z), next, blocked: null, blockedS: 0, outS: 0, moving: false, speed: 0 };
}

// The point along the track `d` metres behind the cat, or null when the track is not that long (or crosses what she cannot walk).
/** @param {Track} track @param {number} d @param {{ x: number, z: number }} cat @param {Set<string>} can */
export function behind(track, d, cat, can) {
  let left = d;
  let from = /** @type {{ x: number, y: number, z: number }} */ (cat);
  for (let i = track.n - 1; i >= 0; i--) {
    const c = at(track, i);
    if (!c) return null;
    if (c.tag !== 'walk' && !can.has(c.tag)) return null;
    const seg = dist2(from, c);
    if (seg >= left) { const k = seg > 0 ? left / seg : 0; return { x: from.x + (c.x - from.x) * k, y: from.y + (c.y - from.y) * k, z: from.z + (c.z - from.z) * k }; }
    left -= seg;
    from = c;
  }
  return null;
}

/**
 * One frame. `o.can` is the set of tags beyond 'walk' she has learned; `o.hold` keeps her where she stands (a beat of hers is
 * playing); `o.inView(x, y, z)` says whether the camera sees a spot (omitted: always in view, so she is never put back
 * except past HARD_M). The cat's own `tag` is the one it is laying now.
 * @param {Follower} f @param {Track} track @param {number} dt @param {{ x: number, y: number, z: number }} cat @param {string} tag
 * @param {{ can: Set<string>, hold?: boolean, inView?: (x: number, y: number, z: number) => boolean }} o
 * @returns {{ moving: boolean, relocated: boolean, blocked: string | null, ground: number }} (`ground`: metres she walked)
 */
export function step(f, track, dt, cat, tag, o) {
  const out = { moving: false, relocated: false, blocked: /** @type {string | null} */ (null), ground: 0 };
  const first = track.crumbs[0];
  if (first && f.next < first.id) f.next = first.id; // the crumbs she wanted are gone: she is a long way behind (put back below)
  const seen = o.inView ? o.inView(f.x, f.y, f.z) : true;
  f.outS = seen ? 0 : f.outS + dt;
  const far = dist2(f, cat);
  if ((far > CATCH_M && !seen) || f.outS >= LOST_S || far > HARD_M) {
    for (const d of BACK_M) {
      const p = behind(track, d, cat, o.can);
      if (p && !(o.inView?.(p.x, p.y, p.z))) { f.x = p.x; f.y = p.y; f.z = p.z; out.relocated = true; break; }
    }
    if (out.relocated) { f.next = track.n; f.blocked = null; f.blockedS = 0; f.outS = 0; f.moving = false; f.speed = 0; out.blocked = null; return out; }
  }
  let target = at(track, f.next);
  // a run she cannot walk: she waits at its foot
  if (target && target.tag !== 'walk' && !o.can.has(target.tag)) {
    f.blocked = target.tag; f.blockedS += dt; f.moving = false; f.speed = 0;
    out.blocked = f.blocked;
    if (tag === 'walk' && !o.hold && (f.blockedS > SKIP_AFTER_S || dist2(f, cat) > SKIP_NEAR_M)) { // the cat is down and away: round it
      let i = f.next;
      while (at(track, i) && (/** @type {Crumb} */ (at(track, i))).tag !== 'walk') i++;
      const round = at(track, i);
      if (round && dist2(f, round) <= SKIP_NEAR_M) { f.next = i; f.blocked = null; f.blockedS = 0; out.blocked = null; target = round; } else return out;
    } else return out;
  } else { f.blocked = null; f.blockedS = 0; }
  if (o.hold) { f.moving = false; f.speed = 0; return out; }
  // a run ahead that she cannot walk: she goes on to its foot however close the cat is (that is where the lesson meets her)
  let wall = false;
  for (let i = f.next; i < track.n && !wall; i++) { const c = at(track, i); wall = !!c && c.tag !== 'walk' && !o.can.has(c.tag); }
  const stop = tag !== 'walk' && o.can.has(tag) ? UP_GAP_M : GAP_M; // (the cat is up on a hop she has learned: she comes up beside her)
  const gap = wall || Math.abs(f.y - cat.y) > 0.1 ? stop + 1 : gapOf(track, f, cat); // (not yet up beside her, or still up when she is down: go on)
  if (gap <= stop) { f.moving = false; f.speed = 0; return out; }
  f.speed = wall ? WALK_SPEED : Math.min(MAX_SPEED, WALK_SPEED + (gap - stop) * 1.2);
  let move = f.speed * dt;
  while (move > 0) {
    target = at(track, f.next);
    if (target && target.tag !== 'walk' && !o.can.has(target.tag)) break; // (the next frame waits at its foot)
    const aim = target ?? cat; // (past the newest crumb she heads for the cat, and stops GAP_M short of it)
    const d = dist2(f, aim);
    const room = target ? d : d - stop;
    if (room <= 1e-6) { if (target) { f.next++; continue; } break; }
    f.heading = Math.atan2(aim.x - f.x, aim.z - f.z);
    const m = Math.min(move, room);
    const k = d > 0 ? m / d : 0;
    f.x += (aim.x - f.x) * k; f.z += (aim.z - f.z) * k; f.y += (aim.y - f.y) * k;
    out.ground += m; move -= m;
    if (target && m >= d - 1e-9) f.next++;
    else if (!target) break;
  }
  out.moving = out.ground > 0;
  f.moving = out.moving;
  return out;
}
