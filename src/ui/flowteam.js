// The ?flow=1 tag-team (two kids, one foe): either one's right answer wins the round, and one's wrong guess never
// takes the other's chance away (never partner against partner). It is a filter in front of fight.js, whose rules do
// not change: a wrong guess is held here, and only when both have guessed wrong does it reach the fight. Speed never
// counts: a right answer wins whenever it comes inside the window. Pure: no page, no clock.
import { MOVES, CLUES, COUNTER } from '../fight.js';
import { FIGHT_MOVES } from '../fightmoves.js';

/** Which move the clue on screen belongs to, or null. */
export const moveOf = (/** @type {{ icon: string } | null | undefined} */ clue) => (clue ? MOVES.find((m) => CLUES[/** @type {keyof typeof CLUES} */ (m)].icon === clue.icon) ?? null : null);

/** Does this answer (a button, or a special's id) beat that move? */
export function beats(/** @type {string} */ answer, /** @type {string} */ move) {
  const special = FIGHT_MOVES.find((m) => m.id === answer);
  if (special) return special.answers === 'any' || special.answers === move;
  return COUNTER[/** @type {keyof typeof COUNTER} */ (move)] === answer;
}

export function createTeam() {
  const wrong = /** @type {Set<string>} */ (new Set()); // who has guessed wrong this clue
  return {
    reset() { wrong.clear(); },
    has(/** @type {string} */ who) { return wrong.has(who); },
    /** 'play' (hand it to the fight), 'hold' (a first wrong guess), or 'ignore' (that one has had a go). */
    judge(/** @type {string} */ who, /** @type {string} */ answer, /** @type {string | null} */ move) {
      if (wrong.has(who)) return 'ignore';
      if (!move || beats(answer, move)) return 'play';
      wrong.add(who);
      return wrong.size >= 2 ? 'play' : 'hold';
    },
  };
}
