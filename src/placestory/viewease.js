// The story step's gentle turn (story-findable, 2026-12-23): when a step opens and its card has closed, her look eases round toward the goal
// for TURN_S and stays there TURN_HOLD, once a step. It lets go at once when the player moves the look or walks: the player always leads.
// Only the look (player.setViewYaw) turns, never the cat; one turn per look (each half of a split screen turns its own cat's).

export const TURN_S = 1.2; // seconds of easing round
export const TURN_HOLD = 0.8; // seconds it stays on the goal
const NEAR_ENOUGH = 0.3; // radians: a goal this near the middle of the view needs no turn
const WALKED = 0.12; // metres her paws may move before the turn lets go (she walks: she leads)
const OWN_LOOK = 0.002; // radians: a look the turn did not set (the stick, a drag) lets it go

/** @typedef {{ viewYaw(): number, setViewYaw(v: number): void }} Look */
/** @typedef {{ x: number, z: number }} XZ */

/** The look's yaw that faces `goal` from `from` (the camera behind her, looking past her at it: player.js). */
export const yawToward = (/** @type {XZ} */ from, /** @type {XZ} */ goal) => Math.atan2(from.x - goal.x, from.z - goal.z);
const wrap = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (/** @type {number} */ t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/**
 * The turns for a step that has just come into view: her look's, and in a split screen cat two's own too (each half turns for its own cat).
 * None with reduced motion, none while two cats share one picture (the turn would pull the other cat's view), none with no look to turn.
 * @param {Look | null | undefined} look cat one's player
 * @param {XZ} paws where cat one stands
 * @param {{ reduced: boolean, two: boolean, split: boolean, second?: (() => Look | null) | null, secondAt?: (() => XZ | null) | null }} o
 * @returns {{ turn: ReturnType<typeof viewTurn>, at: () => XZ | null }[]}
 */
export function stepTurns(look, paws, o) {
  if (o.reduced || !look || typeof look.setViewYaw !== 'function' || (o.two && !o.split)) return [];
  const out = [{ turn: viewTurn(look, paws), at: () => /** @type {XZ | null} */ (null) }]; // (null: cat one's paws, which the caller has each frame)
  const two = o.two ? o.second?.() : null, at2 = o.secondAt?.();
  if (two && at2) out.push({ turn: viewTurn(two, { x: at2.x, z: at2.z }), at: () => o.secondAt?.() ?? null });
  return out;
}

/**
 * One turn of one look. update() each frame, before the camera is placed: 'turning' while it runs, then 'done' (it reached the goal
 * and stayed), 'cut' (the player took the look or walked) or 'none' (the goal was already in the middle of her view).
 * @param {Look} look
 * @param {XZ} from where her paws are as it starts
 */
export function viewTurn(look, from) {
  const y0 = look.viewYaw(), x0 = from.x, z0 = from.z;
  let t = 0, set = y0;
  /** @type {'turning' | 'done' | 'cut' | 'none'} */ let state = 'turning';
  return {
    get state() { return state; },
    /** @param {number} dt @param {XZ} paws @param {XZ | null | undefined} goal */
    update(dt, paws, goal) {
      if (state !== 'turning') return state;
      if (!goal) { state = 'cut'; return state; }
      if (Math.hypot(paws.x - x0, paws.z - z0) > WALKED || Math.abs(wrap(look.viewYaw() - set)) > OWN_LOOK) { state = 'cut'; return state; }
      const want = wrap(yawToward(paws, goal) - y0);
      if (t === 0 && Math.abs(want) < NEAR_ENOUGH) { state = 'none'; return state; }
      t += dt;
      set = y0 + want * ease(t / TURN_S);
      look.setViewYaw(set);
      if (t >= TURN_S + TURN_HOLD) state = 'done';
      return state;
    },
  };
}
