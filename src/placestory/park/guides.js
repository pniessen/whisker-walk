// Ever after: on every Park walk the blackbirds are the Park's guide. When something worth having is near (a golden mouse, a find
// of outfit), the cock lifts from near her, settles by it, waits and sings. No arrow, no words. He goes home when she is by it, or
// has gone, or he has waited long enough.
/** @typedef {import('./stage.js').Ctx} Ctx */
/** @typedef {{ x: number, z: number }} Pt */
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
export const REACH_R = 20; // something this near: he shows her
export const GIVE_UP_S = 50;
export const ARRIVE_R = 4;
export const COOLDOWN_S = 40;
export const SING_EVERY = 6;

/**
 * The nearest thing worth having near her: an unfound golden mouse, or the day's find (the twinkling outfit spot).
 * @param {import('../../types/placestory.js').StorySession & { goldMice?: { list?: { x: number, z: number, id: string }[] }, find?: { spot?: Pt, taken?: boolean } | null }} session
 * @param {Pt} p @returns {Pt | null}
 */
export function worthHaving(session, p) {
  /** @type {Pt | null} */ let best = null;
  let bd = REACH_R;
  const consider = (/** @type {Pt | undefined} */ q) => { if (q && dist(p, q) < bd) { bd = dist(p, q); best = { x: q.x, z: q.z }; } };
  for (const m of session.goldMice?.list ?? []) consider(m);
  if (session.find && !session.find.taken) consider(session.find.spot);
  return best;
}

/** @param {Ctx} c */
export function createGuides(c) {
  const { S, host } = c;
  const session = /** @type {Parameters<typeof worthHaving>[0]} */ (host.session);
  let task = /** @type {{ at: Pt, t: number, sing: number } | null} */ (null), cool = 8, look = 0;
  return {
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ p) {
      cool = Math.max(0, cool - dt);
      if (!task) {
        look -= dt;
        if (cool > 0 || look > 0) return;
        look = 1.5;
        const at = worthHaving(session, p);
        if (!at) return;
        // he lifts from near her and settles at it, high enough to be seen
        task = { at, t: 0, sing: 1 };
        const from = { x: p.x + 1.2, y: p.y + 0.6, z: p.z - 0.4 };
        S.cock.fly({ x: from.x, y: from.y + 0.8, z: from.z }, 1.2, 0.6);
        S.later(1.3, () => { if (task) { S.cock.fly({ x: at.x + 0.6, y: 1.3, z: at.z + 0.3 }, 2.2, 1.2); S.rest.set(S.cock, 'sing'); } });
        return;
      }
      task.t += dt;
      task.sing -= dt;
      if (task.sing <= 0 && !S.cock.flying) { task.sing = SING_EVERY; S.voice.song(dist(p, task.at)); }
      if (dist(p, task.at) < ARRIVE_R || dist(p, task.at) > REACH_R * 1.6 || task.t > GIVE_UP_S) {
        task = null;
        cool = COOLDOWN_S;
        S.send(S.cock, 3);
      }
    },
    get task() { return task; },
    dispose() { task = null; },
  };
}
