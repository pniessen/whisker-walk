// The ceremony's lines (ceremony.js; lazy with the five chapters). Short, one toast each, for a young reader. Group, rank and camp
// words come from the set in use. "Riverbringer" is the story's own title, the same in both sets.
import { addPhrases, phrase } from '../../clanphrases.js';
import { words, rankWord, RANK_KEYS } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const group = () => words().CLAN_SUFFIX.toLowerCase();
const a = (/** @type {string} */ word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;

addPhrases({
  'longdry.cer.gather': (/** @type {string} */ who, /** @type {string} */ clan) => `${who}: Cats of ${clan}, come close. The water is back!`,
  'longdry.cer.deeds': (/** @type {string} */ who) => `${who}: You helped every ${group()} and found out what was wrong.`,
  'longdry.cer.seasoned': (/** @type {string} */ who) => `${who}: You set out ${a(rankWord(RANK_KEYS.warrior))}, and you brought home the water.`,
  'longdry.cer.promoted': (/** @type {string} */ who, /** @type {string} */ name, /** @type {string} */ clan) => `${who}: ${name}, you are ${a(rankWord(RANK_KEYS.warrior))} of ${clan} now!`,
  'longdry.cer.promotedUnnamed': (/** @type {string} */ who, /** @type {string} */ clan) => `${who}: You are ${a(rankWord(RANK_KEYS.warrior))} of ${clan} now!`,
  'longdry.cer.named': (/** @type {string} */ who, /** @type {string} */ name) => `${who}: ${name}, from today we call you Riverbringer!`,
  'longdry.cer.unnamed': (/** @type {string} */ who) => `${who}: From today we call you Riverbringer!`,
  'longdry.cer.cheer': 'Everyone: Riverbringer! Riverbringer!',
  'longdry.cer.stick': 'A beaver-gnawed stick is yours to keep. Your journal remembers it.',
  'longdry.cer.step': 'E — step up to the tall rock',
  'longdry.cer.listen': 'E — listen',
  'longdry.cer.wait': () => `Your ${group()} is waiting at ${phrase('map.camp', '').trim()}. Follow the pale blue spots.`,
  'longdry.cer.award': 'Long Dry: home again',
  'longdry.cer.now': 'Stand by the tall rock and listen.',
});

const leader = (/** @type {string} */ territory) => `${clanName(territory)} ${rankWord(RANK_KEYS.leader)}`;

export const ceremonyWords = () => ({
  gather: (/** @type {string} */ territory) => phrase('longdry.cer.gather', leader(territory), clanName(territory)),
  deeds: (/** @type {string} */ territory) => phrase('longdry.cer.deeds', leader(territory)),
  seasoned: (/** @type {string} */ territory) => phrase('longdry.cer.seasoned', leader(territory)),
  promoted: (/** @type {string} */ territory, /** @type {string | null} */ name) => (name ? phrase('longdry.cer.promoted', leader(territory), name, clanName(territory)) : phrase('longdry.cer.promotedUnnamed', leader(territory), clanName(territory))),
  named: (/** @type {string} */ territory, /** @type {string | null} */ name) => (name ? phrase('longdry.cer.named', leader(territory), name) : phrase('longdry.cer.unnamed', leader(territory))),
  cheer: () => phrase('longdry.cer.cheer'),
  stick: () => phrase('longdry.cer.stick'),
  step: () => phrase('longdry.cer.step'),
  listen: () => phrase('longdry.cer.listen'),
  wait: () => phrase('longdry.cer.wait'),
  award: () => phrase('longdry.cer.award'),
  now: () => phrase('longdry.cer.now'),
});
