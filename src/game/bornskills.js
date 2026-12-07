// The skills a cat starts a walk with from her stars are written down quietly, with no card each: after the update, on
// a new player's first walk, and for a cat added later. Only what she reaches by playing gets its own card
// (walk.js celebrateNewSkills). A child who had played before the stats had effects is told once, on one card.
import { SKILLS, unlockedSkills } from '../skills.js';
import { isConverted, CENTURY } from '../catstats/held.js';
import { BORN_WORDS } from '../catstats/words.js';
import { takeKeptFor } from '../skillwrites.js';
import { walkedId } from '../catstats/held.js';

/** @typedef {import('../types/save.js').State} State */

const NAMES = new Map(SKILLS.map((s) => [s.id, s.name]));

// True when she had walked before the conversion and has finished no walk since, read off what is saved already:
// the mark's day, and streak.last, the day of the last finished walk.
/** @param {State} state @returns {boolean} */
export function firstWalkSinceUpdate(state) {
  const since = state.catStatsSince;
  if (!since || !isConverted(since)) return false;
  const day = `${Number(since.slice(0, 4)) - CENTURY}${since.slice(4)}`;
  return Object.values(state.walks).some((n) => n > 0) && (state.streak.last ?? '') < day;
}

/** @param {readonly string[]} names @returns {string} "A", "A and B", "A, B and C" */
const listOf = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join(''));

// At a walk's start, before anything can be earned in it.
/** @param {{ state: State, recordSkillUnlocks(ids: unknown): string[] }} progression @param {{ show(card: object): void }} celebration @returns {void} */
export function settleBornSkills(progression, celebration) {
  const tell = firstWalkSinceUpdate(progression.state);
  // what this load's step 0 wrote for her (skillwrites.js keepEarnedSkills), and anything that was still new to her record
  const wrote = new Set([...takeKeptFor(progression.state, walkedId(progression.state)), ...progression.recordSkillUnlocks(unlockedSkills(progression.state))]);
  const added = SKILLS.filter((s) => wrote.has(s.id)).map((s) => s.id);
  if (!tell || added.length === 0) return;
  celebration.show({ kicker: BORN_WORDS.kicker, name: BORN_WORDS.name, effect: BORN_WORDS.effect(listOf(added.map((id) => NAMES.get(id) ?? id))) });
}
