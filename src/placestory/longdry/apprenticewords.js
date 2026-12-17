// The apprentice ceremony's lines (promotion.js; lazy with the five chapters). Our own words, short, one toast each, for a young reader.
// Group, rank and camp words come from the set in use, so no line here names the series. A made cat's name ending follows her rank
// ("Birchkit" is called "Birchpaw"), so the old and the new name are both said; where the name stays (a ready-made cat, a set whose
// cats keep one name) the leader names the rank instead.
import { addPhrases, phrase } from '../../clanphrases.js';
import { rankWord, RANK_KEYS } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const a = (/** @type {string} */ word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const young = () => rankWord(RANK_KEYS.apprentice);

addPhrases({
  'longdry.app.gather': (/** @type {string} */ who, /** @type {string} */ clan) => `${who}: Cats of ${clan}, gather round the rock!`,
  'longdry.app.ready': (/** @type {string} */ who, /** @type {string} */ name) => `${who}: ${name} has grown strong and brave. It is time to train!`,
  'longdry.app.readyUnnamed': (/** @type {string} */ who) => `${who}: This young cat has grown strong and brave. It is time to train!`,
  'longdry.app.renamed': (/** @type {string} */ who, /** @type {string} */ old, /** @type {string} */ name) => `${who}: From today, ${old} will be called ${name}!`,
  'longdry.app.same': (/** @type {string} */ who, /** @type {string} */ name, /** @type {string} */ clan) => `${who}: From today, ${name} is ${a(young())} of ${clan}!`,
  'longdry.app.sameUnnamed': (/** @type {string} */ who, /** @type {string} */ clan) => `${who}: From today, you are ${a(young())} of ${clan}!`,
  'longdry.app.mentor': (/** @type {string} */ who, /** @type {string} */ mentor, /** @type {string} */ name) => `${who}: ${mentor}, you showed the way. Will you teach ${name}?`,
  'longdry.app.mentorUnnamed': (/** @type {string} */ who, /** @type {string} */ mentor) => `${who}: ${mentor}, you showed the way. Will you teach our new ${young()}?`,
  'longdry.app.touch': (/** @type {string} */ mentor) => `${mentor}: I will! Come and touch noses with me.`,
  'longdry.app.cheer': (/** @type {string} */ name) => `Everyone: ${name}! ${name}! ${name}!`,
  'longdry.app.cheerUnnamed': () => `Everyone: Welcome, ${young()}! Welcome, ${young()}!`,
  'longdry.app.begin': (/** @type {string} */ who) => `${who}: Your training begins now. Well done!`,
  'longdry.app.skip': 'Skip',
});

const leader = (/** @type {string} */ territory) => `${clanName(territory)} ${rankWord(RANK_KEYS.leader)}`;

/** @param {string} territory @param {{ mentor: string, before: string | null, name: string | null }} who `before`: her name until today; `name`: her name now; both null for a cat with no name given */
export const apprenticeWords = (territory, { mentor, before, name }) => {
  const lead = leader(territory), clan = clanName(territory);
  return Object.freeze({
    gather: phrase('longdry.app.gather', lead, clan),
    ready: name ? phrase('longdry.app.ready', lead, before ?? name) : phrase('longdry.app.readyUnnamed', lead),
    named: !name ? phrase('longdry.app.sameUnnamed', lead, clan)
      : before && before !== name ? phrase('longdry.app.renamed', lead, before, name) : phrase('longdry.app.same', lead, name, clan),
    mentor: name ? phrase('longdry.app.mentor', lead, mentor, name) : phrase('longdry.app.mentorUnnamed', lead, mentor),
    touch: phrase('longdry.app.touch', mentor),
    cheer: name ? phrase('longdry.app.cheer', name) : phrase('longdry.app.cheerUnnamed'),
    begin: phrase('longdry.app.begin', lead),
    skip: phrase('longdry.app.skip'),
  });
};
