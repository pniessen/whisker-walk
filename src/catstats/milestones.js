// Skills as milestones on the stats (spec 5): the stat and star a skill opens at. Starting levels, tuned later.
// Data only in step 1: nothing gates on these yet (hasSkill still reads state.skills).
import { costTo, STAR_MIN } from './stats.js';

/** @type {Readonly<Record<string, Readonly<{ stat: string, level: number }>>>} */
export const MILESTONES = Object.freeze({
  'spring-paws': { stat: 'agility', level: 2 },
  'long-leap': { stat: 'agility', level: 3 },
  'tightrope-tail': { stat: 'agility', level: 3 },
  'sure-claws': { stat: 'agility', level: 4 },
  'fence-runner': { stat: 'agility', level: 5 },
  'long-zoomies': { stat: 'speed', level: 3 },
  'sea-legs': { stat: 'courage', level: 3 },
  'big-swat': { stat: 'courage', level: 4 },
  'twitchy-nose': { stat: 'senses', level: 2 },
  'whisker-sense': { stat: 'senses', level: 3 },
  'night-eyes': { stat: 'senses', level: 4 },
  charmer: { stat: 'heart', level: 2 },
  'far-call': { stat: 'heart', level: 3 },
  'gift-paws': { stat: 'heart', level: 4 },
});

// How far a stat is along the climb to a skill's star, 0 to 1: the share of the last star's growth she has done.
/** @param {number} stars @param {number} level @returns {number} */
export function levelProgress(stars, level) {
  const from = costTo(level - 1);
  const span = costTo(level) - from;
  return Math.min(1, Math.max(0, (costTo(stars) - from) / span));
}

// The nearest milestone for the card: a trial that is ready first, otherwise the not-yet-held skill with the
// smallest growth still to do. Null when every skill is held or already reached by the stars (its old counter
// still decides in step 1).
/** @typedef {{ id: string, name: string, stat: string, level: number, ready: boolean, progress: number }} Milestone */
/** @param {Record<string, number>} stars @param {readonly string[]} held @param {(id: string) => boolean} trialIsReady @param {(id: string) => string} nameOf @returns {Milestone | null} */
export function nearestMilestone(stars, held, trialIsReady, nameOf) {
  /** @type {Milestone | null} */
  let best = null;
  let bestGap = Infinity;
  for (const [id, m] of Object.entries(MILESTONES)) {
    if (held.includes(id)) continue;
    if (trialIsReady(id)) return { id, name: nameOf(id), stat: m.stat, level: m.level, ready: true, progress: 1 };
    const have = stars[m.stat] ?? STAR_MIN;
    const gap = costTo(m.level) - costTo(have);
    if (gap > 0 && gap < bestGap) { bestGap = gap; best = { id, name: nameOf(id), stat: m.stat, level: m.level, ready: false, progress: levelProgress(have, m.level) }; }
  }
  return best;
}
