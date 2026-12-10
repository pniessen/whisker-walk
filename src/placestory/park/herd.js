// Day 4 (fledgling day): a fledgling is on the lawn, hopping toward the open path, and the hen chinks from the bush. Herd it: it
// hops away from a cat that comes near (prey's notice rule, turned from "to cover" to "away from her"), bent toward the bush. Come
// at it from the open side, walking softly, and it hops toward the bush; rush, and it flutters a short way in a random direction,
// nothing worse. After three minutes without progress its parent lands between it and the open side. Two fledglings, one after
// the other. It never hops into the pond, the fountain, the oak or the bench, or out of the Park.
import { softly } from './rules.js';
import { BUSHES, FLEDGE, KEEP_OUT, BOUNDS } from './spots.js';
import { NO_MARKS } from './stage.js';

/** @typedef {import('./stage.js').Ctx} Ctx */
export const NOTICE_R = 5; // she is this near: it hops
export const HOP = 1; // metres of a hop when she is soft
export const FLUTTER = 2.2; // metres of a flutter when she rushes
export const COVER_R = 1.2; // this near the bush: it is under it
export const HELP_S = 180; // no progress this long: the parent helps
export const PROGRESS = 0.5; // metres nearer the bush that count as progress
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Whether a fledgling may hop onto (x, z): in the Park and out of the round things. */
export const allowed = (/** @type {number} */ x, /** @type {number} */ z) => x > BOUNDS.minX && x < BOUNDS.maxX && z > BOUNDS.minZ && z < BOUNDS.maxZ
  && KEEP_OUT.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r);

/**
 * Where a hop of `len` from `at` goes, bent from `dir` (a unit vector) by the smallest turn that is allowed; null if none is.
 * @param {{ x: number, z: number }} at @param {{ x: number, z: number }} dir @param {number} len
 */
export function hopTo(at, dir, len) {
  const base = Math.atan2(dir.z, dir.x);
  for (let i = 0; i <= 12; i++) {
    for (const s of i ? [1, -1] : [1]) {
      const a = base + s * i * (Math.PI / 12);
      const x = at.x + Math.cos(a) * len, z = at.z + Math.sin(a) * len;
      if (allowed(x, z)) return { x, z };
    }
  }
  return null;
}

/** @param {Ctx} c */
export function createHerd(c) {
  const { S, host } = c;
  let n = 0; // which fledgling
  let f = S.fledges[0], pos = { ...FLEDGE[0].from }, pause = 0, best = Infinity, idle = 0, help = false, chinkT = 4, safe = false;
  const bush = () => BUSHES[FLEDGE[n].bush];
  const put = (/** @type {number} */ x, /** @type {number} */ z) => { pos = { x, z }; f.place({ x, y: S.y(pos), z }); };
  function begin(/** @type {number} */ i) {
    n = i; f = S.fledges[i]; pos = { ...FLEDGE[i].from }; pause = 0; best = dist(pos, bush()); idle = 0; help = false; safe = false;
    f.group.visible = true;
    put(pos.x, pos.z);
    S.rest.set(f, 'peck');
    S.sparkle({ x: pos.x, y: 0.4, z: pos.z });
    S.voice.chink(0);
  }
  const mark = [{ x: 0, z: 0, h: 0.5 }]; // (asked every frame: made once)
  begin(0);
  S.fledges[1].group.visible = false;
  return {
    get index() { return n; },
    get position() { return pos; },
    targets: () => {
      if (safe) return NO_MARKS;
      mark[0].x = pos.x; mark[0].z = pos.z;
      return mark;
    },
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ p, /** @type {number} */ sp) {
      pause = Math.max(0, pause - dt);
      chinkT -= dt;
      if (chinkT <= 0 && !safe) { chinkT = 5; S.voice.chink(dist(p, bush()) * 0.6); } // the goal call, from the bush
      if (safe) return;
      const d = dist(p, pos), b = bush(), toB = dist(pos, b);
      if (toB <= COVER_R) { // under the bush
        safe = true;
        const spot = { x: b.x - 0.7, y: S.y(b), z: b.z + 0.3 };
        f.fly(spot, 0.6, 0.3);
        S.rest.set(f, 'peck');
        S.voice.chink(d);
        if (n === 0) S.later(1.4, () => begin(1)); else S.later(1.4, () => c.complete());
        return;
      }
      if (toB < best - PROGRESS) { best = toB; idle = 0; } else idle += dt;
      if (idle >= HELP_S && !help) { // a parent lands between it and the open side: silent help
        help = true;
        const away = { x: (pos.x - b.x) / (toB || 1), z: (pos.z - b.z) / (toB || 1) };
        S.hen.fly({ x: pos.x + away.x * 1.8, y: S.y(pos), z: pos.z + away.z * 1.8 }, 1, 0.8);
        S.rest.set(S.hen, 'peck');
      }
      if (pause > 0 || f.flying) return;
      const toward = { x: (b.x - pos.x) / (toB || 1), z: (b.z - pos.z) / (toB || 1) };
      if (help) { // the parent's push: it goes toward the bush by itself
        const to = hopTo(pos, toward, HOP);
        if (to) { f.fly({ x: to.x, y: S.y(to), z: to.z }, 0.45, 0.3); f.face(b); pos = to; }
        pause = 1.3;
        return;
      }
      if (d >= NOTICE_R) return;
      const soft = softly(sp, c.stalking());
      let dir, len;
      if (soft) { // away from her, bent toward the bush
        const away = { x: (pos.x - p.x) / (d || 1), z: (pos.z - p.z) / (d || 1) };
        const x = away.x + toward.x * 0.9, z = away.z + toward.z * 0.9, m = Math.hypot(x, z) || 1;
        dir = { x: x / m, z: z / m }; len = HOP;
      } else { // a flutter in any direction
        const a = host.rng() * Math.PI * 2;
        dir = { x: Math.cos(a), z: Math.sin(a) }; len = FLUTTER;
        c.scare();
        f.flap();
      }
      const to = hopTo(pos, dir, len);
      if (to) { f.fly({ x: to.x, y: S.y(to), z: to.z }, soft ? 0.45 : 0.7, soft ? 0.3 : 0.8); pos = to; }
      pause = soft ? 0.8 : 1.4;
    },
  };
}
