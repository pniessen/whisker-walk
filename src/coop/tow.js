// Cat two behind cat one's skateboard (couch play). The board outruns any trot and no leash can hold it mid-ride, so cat two is drawn along behind it and
// both stay in the picture; what it cannot cross, it hops past. Comes with src/coop/acts.js, off the couch chunk; moves.js keepUp says when.
const TOW = Object.freeze({ keep: 4, speed: 10 }); // cat two behind a skateboard: the metres it may trail, and how fast it is drawn up (m/s)

/** One frame of it, for the cat at `b` behind the one at `a`. True when it moved. */
export function tow(/** @type {number} */ dt, /** @type {import('../types/coop.js').CoopSession} */ s, /** @type {import('three').Vector3} */ b, /** @type {number} */ wide,
  /** @type {(s: import('../types/coop.js').CoopSession, from: import('three').Vector3, x: number, z: number) => boolean} */ landsAt, /** @type {(slot: number) => void} */ hopFriend) {
  const a = s.cat.position;
  const gap = Math.hypot(a.x - b.x, a.z - b.z);
  const keep = Math.min(wide, TOW.keep); // (well inside the picture whichever way the ride heads, and where a building pulls the camera in)
  if (gap <= keep) return false;
  const k = Math.min(gap - keep, TOW.speed * dt) / gap;
  const x = b.x + (a.x - b.x) * k, z = b.z + (a.z - b.z) * k;
  if (landsAt(s, b, x, z)) b.set(x, b.y + s.ground.y(x, z) - s.ground.y(b.x, b.z), z);
  else hopFriend(1);
  return true;
}
