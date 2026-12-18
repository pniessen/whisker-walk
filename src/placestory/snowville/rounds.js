// The five days of Pocket and the Snow, one stage each. Pocket only hops between fixed points (spots.js), so she can never go into the pond
// or off the map; nothing chases anyone; a rush only makes her stay down a little longer. All of them wait for ever.
//   0 THE BURROW: stand still beside it; Pocket peeks, then bolts, leaving prints.   1 THE POND: follow the prints; sit near her ears.
//   2 THE SNOWMAN: hop up the drift; she hops down beside her.   3 THE FOX CUB: walk softly to Pocket with the cub following.
//   4 HER TURN: sit still at the Great Fir's foot; they look for her, and find her.
import { softly, MOVING } from './rules.js';
import { BURROW, EARS_POND, EARS_SNOWMAN, DRIFT, HIDE_CUB, CUB_HOME, FIR, SIT_PAIR, PRINTS } from './spots.js';

/** @typedef {{ x: number, y?: number, z: number }} At */
export const NEAR_R = 3.2; // near Pocket's ears (the burrow's own find uses 2)
export const STILL_S = 1.2; // standing still this long beside the burrow
export const SIT_S = 1.5; // sitting near the ears this long
export const HIDE_S = 10; // her turn: this long still at the fir
export const FOUND_SOON_S = 5; // her turn, moving about: found this soon
export const SHY_S = 4; // a rush: Pocket stays down this long
export const CUB_HELP_S = 120; // day 4: this long without progress and the cub wanders to Pocket by itself
export const CUB_FOLLOW_M = 3; // the cub keeps this far behind her
export const CUB_SPEED = 2.1; // metres a second
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @typedef {import('./index.js').Ctx} Ctx */

/** @param {Ctx} c @param {At} ears  Pocket's ears over a drift, and the rush that sends her down */
function earsStage(c, ears, onFound = () => {}) {
  const { S } = c;
  let hidden = 0, still = 0, found = false;
  S.pocket.show(true); S.pocket.place(ears, S.SINK.ears); S.pocket.face(c.cat.position);
  return {
    get hidden() { return hidden > 0; },
    get found() { return found; },
    targets: () => [{ x: ears.x, z: ears.z, h: 0.9 }],
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {number} */ sp) {
      if (found) return;
      const d = dist(p, ears);
      if (hidden > 0) { hidden -= dt; if (hidden <= 0) { S.pocket.lower(S.SINK.ears); S.pocket.face(p); } return; }
      if (d < 7 && !softly(sp, c.stalking())) { // running at her: ears down, back up a little later (the same spot)
        c.scare(); hidden = SHY_S; still = 0; S.pocket.lower(S.SINK.down); return;
      }
      if (d <= NEAR_R && sp <= MOVING) still += dt; else if (d > NEAR_R) still = 0;
      S.pocket.face(p);
      if (still >= SIT_S) { found = true; S.pocket.lower(S.SINK.up); S.sparkle({ x: ears.x, y: 0.8, z: ears.z }); onFound(); }
    },
  };
}

/** @param {Ctx} c */
export function createBurrow(c) {
  const { S } = c;
  let still = 0, state = /** @type {'wait' | 'peek' | 'gone'} */ ('wait');
  S.pocket.show(true); S.pocket.place(BURROW, S.SINK.down);
  return {
    get state() { return state; },
    targets: () => [{ x: BURROW.x, z: BURROW.z, h: 0.6 }],
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {number} */ sp) {
      if (state !== 'wait') return;
      const d = dist(p, BURROW);
      if (d <= NEAR_R && sp <= MOVING) still += dt; else still = 0; // moving: she stays down, then peeks again
      if (still < STILL_S) return;
      state = 'peek';
      S.pocket.face(p); S.pocket.lower(S.SINK.up);
      S.later(1.6, () => { // she bolts: a hop out along the prints, then gone
        S.pocket.hop(PRINTS[1], 0.5, 0.4);
        S.later(0.7, () => { S.pocket.show(false); state = 'gone'; c.complete(); });
      });
    },
  };
}

/** @param {Ctx} c */
export const createPond = (c) => earsStage(c, EARS_POND, () => c.S.later(1.4, () => c.complete()));

/** @param {Ctx} c */
export function createSnowman(c) {
  const { S } = c;
  let state = /** @type {'wait' | 'down'} */ ('wait');
  S.pocket.show(true); S.pocket.place(EARS_SNOWMAN, S.SINK.ears); S.pocket.face(c.cat.position);
  return {
    targets: () => [{ x: DRIFT.x, z: DRIFT.z, h: DRIFT.h + 0.4 }],
    update(/** @type {number} */ _dt, /** @type {At} */ p, /** @type {number} */ _sp) {
      if (state !== 'wait') return;
      if (dist(p, DRIFT) > DRIFT.r + 1.2 || (p.y ?? 0) - S.y(p) < 0.5) return; // a hop up the drift: a missed hop is tried again
      state = 'down';
      S.pocket.hop({ x: p.x + 1.1, z: p.z + 0.4 }, 0.7, 0.5);
      S.sparkle({ x: p.x, y: 0.8, z: p.z });
      S.later(1.6, () => c.complete());
    },
  };
}

/** @param {Ctx} c */
export function createCub(c) {
  const { S } = c;
  let idle = 0, together = 0, yapped = 0, met = false;
  const k = { x: CUB_HOME.x, z: CUB_HOME.z };
  S.pocket.show(true); S.pocket.place(HIDE_CUB, S.SINK.ears);
  S.cub.show(true); S.cub.place(k);
  const walkTo = (/** @type {{ x: number, z: number }} */ to, /** @type {number} */ dt) => {
    const d = dist(k, to);
    if (d < 0.05) return;
    const m = Math.min(d, CUB_SPEED * dt);
    k.x += ((to.x - k.x) / d) * m; k.z += ((to.z - k.z) / d) * m;
    S.cub.place(k); S.cub.face(to);
  };
  return {
    get cub() { return k; },
    get met() { return met; },
    targets: () => [{ x: HIDE_CUB.x, z: HIDE_CUB.z, h: 0.9 }],
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {number} */ sp) {
      if (met) return;
      idle += dt; yapped = Math.max(0, yapped - dt);
      const soft = softly(sp, c.stalking());
      const dCat = dist(p, k);
      if (!soft && dCat < 8) { if (!yapped) { yapped = 4; c.scare(); } } // a rush: the cub yaps once and sits; Pocket waits
      else if (idle >= CUB_HELP_S) walkTo({ x: HIDE_CUB.x + 3, z: HIDE_CUB.z }, dt); // the silent help
      else if (dCat > CUB_FOLLOW_M) walkTo(p, dt); // follows, a little behind her
      S.pocket.face(p);
      const near = dist(p, HIDE_CUB) <= NEAR_R + 0.6 && dist(k, HIDE_CUB) <= 5.5 && soft;
      together = near ? together + dt : 0;
      if (together >= 2) { // Pocket peeks at the cub, they stay a moment
        met = true;
        S.pocket.lower(S.SINK.up); S.cub.face(HIDE_CUB); S.sparkle({ x: HIDE_CUB.x, y: 0.8, z: HIDE_CUB.z });
        S.later(2.2, () => c.complete());
      }
    },
  };
}

/** @param {Ctx} c */
export function createHerTurn(c) {
  const { S } = c;
  let inZone = 0, still = 0, moved = false, found = false, shown = 0;
  S.pocket.show(true); S.pocket.place(SIT_PAIR.pocket);
  S.cub.show(true); S.cub.place(SIT_PAIR.cub);
  return {
    get found() { return found; },
    targets: () => [{ x: FIR.x, z: FIR.z, h: 0.8 }],
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {number} */ sp) {
      if (found) return;
      const d = dist(p, FIR);
      if (d <= NEAR_R - 0.6) { inZone += dt; if (sp <= MOVING) still += dt; else moved = true; } // moving: they find her sooner; the same ending
      const k = Math.min(1, inZone / (moved ? FOUND_SOON_S : HIDE_S));
      // they look about, and come a little nearer the longer she hides
      shown = k * k;
      const to = { x: FIR.x - 3 + (1 - shown) * (SIT_PAIR.pocket.x - FIR.x + 3), z: FIR.z + 3 + (1 - shown) * (SIT_PAIR.pocket.z - FIR.z - 3) };
      S.pocket.place(to); S.pocket.face(FIR); S.cub.place({ x: to.x + 1.7, z: to.z + 1 }); S.cub.face(FIR);
      if (inZone >= (moved ? FOUND_SOON_S : HIDE_S)) {
        found = true;
        S.pocket.hop({ x: p.x - 1.2, z: p.z + 0.6 }, 0.6, 0.4); S.cub.hop({ x: p.x + 1.2, z: p.z + 0.8 }, 0.7, 0.3);
        S.sparkle({ x: p.x, y: 0.9, z: p.z }); S.sparkle({ x: p.x, y: 0.9, z: p.z }, 0xffd0e0, 8);
        S.later(1.6, () => c.complete());
      }
    },
  };
}
