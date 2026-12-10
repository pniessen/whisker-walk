// The wet shake as a wave (cat motion): head and ears first, the spine and
// shoulders a beat later, the tail last and widest. Look only: the shake's
// length and `amount` envelope stay as waterstate.js and avatar.js make them.
// Every joint ends at rest exactly where the shake ends (progress 1).

const FREQ = 30; // rad/s: the beat the shake has always had
// start: the share of the shake before the joint joins; lag: radians behind the head's beat.
export const SHAKE_JOINTS = {
  head: { start: 0, lag: 0, amp: 0.3 },
  ear: { start: 0, lag: -0.8, amp: 0.4 },
  body: { start: 0.1, lag: 0.9, amp: 0.05 },
  tail: { start: 0.2, lag: 1.8, amp: 0.3 },
};
export const TAIL_WIDEN = 0.12; // each tail link swings this much wider than the one before

// 0..1 envelope of one joint. p is the shake's progress (cat.userData.shakeP,
// set where `amount` is); with none, the shared amount stands in.
export function shakeEnv(/** @type {number | undefined} */ p, /** @type {number} */ amount, /** @type {number} */ start) {
  if (!(amount > 0)) return 0;
  if (p === undefined) return amount;
  const q = (p - start) / (1 - start);
  return q > 0 && q < 1 ? Math.sin(Math.PI * q) ** 0.6 : 0;
}

export function shakeJoint(/** @type {keyof typeof SHAKE_JOINTS} */ k, /** @type {number} */ t, /** @type {number} */ amount, /** @type {number | undefined} */ p, link = 0) {
  const j = SHAKE_JOINTS[k];
  return Math.sin(t * FREQ - j.lag - link * 0.7) * j.amp * (1 + TAIL_WIDEN * link) * shakeEnv(p, amount, j.start) + 0; // + 0: never -0
}
