// The trial's clock reads the walked cat's Agility (cat stats spec 7): the course's own seconds up to the star that
// opens the trial, then CLOCK_PER_STAR longer for each star above it. Never shorter. In the lazy trial chunk.
import { converted, walkedId, catStars } from '../catstats/held.js';
import { MILESTONES } from '../catstats/milestones.js';

export const CLOCK_PER_STAR = 0.1;

/** @param {unknown} state @returns {number} the factor on the course's seconds */
export function clockScale(state) {
  if (!converted(state)) return 1;
  const { stat, level } = MILESTONES['long-leap'];
  return 1 + CLOCK_PER_STAR * Math.max(0, catStars(state, walkedId(state), stat) - level);
}
