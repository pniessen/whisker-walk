// =============================================================================
// THE GREAT WALL: THE BEACON RELAY, A PURE FUNCTION OF ONE START TIME (slice 2; the pattern is Lantern Night's showAt, world/snowshow.js). No THREE, no clock, no random number.
// relayAt(k, lit) takes the seconds since the last beacon was lit and how many are lit (1 to 3) and answers what the wall looks like: the beacon's flare, the lamps of the stretch
// toward the next tower (one after another, 0.9 s apart, the Snowville gap), and, after the THIRD beacon, the finale: the lamps of the whole wall from the west end to the east,
// the six far towers one by one into the haze, a bell chime once, and the sky warming to gold. Two cats who start from the same time see the same relay at any frame rate.
// Reduced motion is the caller's: it asks with a k past the end, which holds the END state. A NaN or negative k means "not started". Every number is finite for any input.
// =============================================================================

export const RELAY = Object.freeze({ secs: 20, flareUp: 0.8, lampFirst: 0.8, lampGap: 0.9, lampsPerStretch: 7, columns: 26, finaleAt: 7.5, columnGap: 0.22, farFirst: 13.2, farGap: 1, farTowers: 6, warmSecs: 2, finaleWarmSecs: 6 });
/** How warm the sky is after n beacons (0 to 3), then at the end of the finale. */
export const SKY_AFTER = Object.freeze([0, 0.25, 0.5, 0.75]);
export const SKY_FINALE = 1;

const clamp01 = (/** @type {number} */ v) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const smooth = (/** @type {number} */ t) => { const k = clamp01(t); return k * k * (3 - 2 * k); };
const zeros = (/** @type {number} */ n) => /** @type {number[]} */ (Array(n).fill(0));

/**
 * relayAt(k, lit) -> { active, k, lit, flare, stretch: [7 lamp glows 0..1], wall: [26 lamp glows], far: [6 glows], warm: 0..1, chime }
 * `stretch` is the lamps from the beacon just lit toward the next tower; `wall` and `far` are the finale's and stay 0 unless lit is 3. `chime` is true from the finale's bell on.
 * @param {number} kRaw @param {number} litRaw
 */
export function relayAt(kRaw, litRaw) {
  const lit = Number.isFinite(litRaw) ? Math.min(3, Math.max(0, Math.floor(litRaw))) : 0;
  const k = Number.isFinite(kRaw) ? kRaw : -1;
  const started = k >= 0 && lit > 0;
  const finale = lit >= 3;
  const kk = Math.min(Math.max(k, -1), RELAY.secs + 1);
  if (!started) return { active: false, k: kk, lit, flare: 0, stretch: zeros(RELAY.lampsPerStretch), wall: zeros(RELAY.columns), far: zeros(RELAY.farTowers), warm: SKY_AFTER[Math.max(0, lit - 1)], chime: false };
  const flareUp = smooth(k / RELAY.flareUp);
  const flare = flareUp * (0.75 + 0.25 * (1 - smooth((k - RELAY.flareUp) / 1.6))); // from nothing up to 1, then settling to a steady 0.75
  const stretch = [];
  for (let i = 0; i < RELAY.lampsPerStretch; i++) stretch.push(smooth((k - RELAY.lampFirst - i * RELAY.lampGap) / 0.8));
  const wall = [];
  for (let i = 0; i < RELAY.columns; i++) wall.push(finale ? smooth((k - RELAY.finaleAt - i * RELAY.columnGap) / 0.8) : 0);
  const far = [];
  for (let i = 0; i < RELAY.farTowers; i++) far.push(finale ? smooth((k - RELAY.farFirst - i * RELAY.farGap) / 1.2) : 0);
  const from = SKY_AFTER[lit - 1], to = SKY_AFTER[lit];
  let warm = from + (to - from) * smooth(k / RELAY.warmSecs);
  if (finale) warm = to + (SKY_FINALE - to) * smooth((k - RELAY.finaleAt) / RELAY.finaleWarmSecs);
  return { active: k <= RELAY.secs, k: kk, lit, flare, stretch, wall, far, warm, chime: finale && k >= RELAY.finaleAt };
}

/** The k that holds the end state (reduced motion: nothing moves, everything is as it ends). */
export const RELAY_END = RELAY.secs + 1;
