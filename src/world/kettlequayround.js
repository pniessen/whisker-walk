// Kettle Quay: THE ROUND OF DOORS, pure (spec section 5). Six plates; any four make a round; a taken plate stays taken for this walk (no timer, no fail, nothing saved). One shared counter: either cat's plate counts
// (the walk's two cats share one life, so one round). The fourth plate lights the ferry deck, once; later plates still feed her and change nothing more. No THREE, no DOM, no clock.
import { FOLK, ROUND_OF } from './kettlequayfolkdata.js';

export function createRound() {
  /** @type {string[]} */ const order = [];
  let done = false;
  return {
    has: (/** @type {string} */ id) => order.includes(id),
    /** Takes plate `id` if it is a real, untaken plate: { ok, count, justDone } (justDone is true once only, on the plate that makes the round). */
    take(/** @type {string} */ id) {
      if (!FOLK.some((f) => f.id === id) || order.includes(id)) return { ok: false, count: order.length, justDone: false };
      order.push(id);
      const justDone = !done && order.length >= ROUND_OF;
      if (justDone) done = true;
      return { ok: true, count: order.length, justDone };
    },
    get count() { return order.length; },
    get done() { return done; },
    get taken() { return [...order]; },
  };
}
