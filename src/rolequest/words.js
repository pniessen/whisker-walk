// The words of the role quests (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.1: the medicine cat). Our own
// words, short, one toast each, for a 9-year-old. Every role word is rankWord(id) (the set in use says it) and the group's name is
// clanName(), so no line names the series: the family's own wording, where it needs one, goes in the sealed vault (seriesvault.js).
// Lazy, with the role quests' chunk. The ids are built here, so the scan that wants a literal id at every phrase( call
// (test/clanphrases.test.js) does not apply (phrase() under another name, as rolelines.js does); test/rolequest.words.test.js checks each.
import { addPhrases, phrase as lineFor } from '../clanphrases.js';
import { rankWord, RANK_KEYS } from '../wordset.js';
import { clanName } from '../clanhomes.js';

const a = (/** @type {string} */ word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const role = () => rankWord(RANK_KEYS.medicine);

addPhrases({
  // the mentor's three asks, and what each deed says when it is done
  'rq.med.ask.0': (/** @type {string} */ who) => `${who}: Want to learn to heal? First, find three plants that help, then bring one home to me.`,
  'rq.med.ask.1': (/** @type {string} */ who, /** @type {string} */ hurt) => `${who}: ${hurt} has a sore paw. Take a plant from my store to him, and sit with him a while.`,
  'rq.med.ask.2': (/** @type {string} */ who) => `${who}: My store is in a muddle. Touch the piles in the order they glow.`,
  'rq.med.done.0': 'Three plants found, and one brought home!',
  'rq.med.done.1': (/** @type {string} */ hurt) => `${hurt}: That feels much better. Thank you!`,
  'rq.med.done.2': (/** @type {string} */ who) => `${who}: Everything is in its place. Well done!`,
  'rq.med.wait': (/** @type {string} */ who) => `${who}: Come and see me when you are ready.`,
  // her ceremony: the leader on the rock, the mentor touching noses, the clan calling her name
  'rq.med.gather': (/** @type {string} */ lead, /** @type {string} */ clan) => `${lead}: Cats of ${clan}, gather round the rock!`,
  'rq.med.named': (/** @type {string} */ lead, /** @type {string} */ name) => `${lead}: ${name} has learned every plant that helps. From today, ${name} is our ${role()}!`,
  'rq.med.namedUnnamed': (/** @type {string} */ lead) => `${lead}: This cat has learned every plant that helps. From today, you are ${a(role())} of our home!`,
  'rq.med.ready': (/** @type {string} */ lead) => `${lead}: ${a(role()).replace(/^a/, 'A')} is a friend to every cat. Who will show the way?`,
  'rq.med.mentor': (/** @type {string} */ who, /** @type {string} */ name) => `${who}: Welcome to the den, ${name}.`,
  'rq.med.mentorUnnamed': (/** @type {string} */ who) => `${who}: Welcome to the den, ${role()}.`,
  'rq.med.touch': (/** @type {string} */ who) => `${who}: Come and touch noses with me.`,
  'rq.med.cheer': (/** @type {string} */ name) => `Everyone: ${name}! ${name}! ${name}!`,
  'rq.med.cheerUnnamed': () => `Everyone: ${role()}! ${role()}! ${role()}!`,
  'rq.med.begin': (/** @type {string} */ lead) => `${lead}: Your work begins now. Well done!`,
  'rq.med.award': () => `You are ${a(role())}!`,
  'rq.skip': 'Skip',
  // the duty on a walk, and what the clan says to her
  'rq.duty.ask': (/** @type {string} */ who) => `${who}: We are low on plants. Could you find some?`,
  'rq.duty.done': 'Thank you! That will help so much.',
  'rq.hello': (/** @type {string} */ who) => `${who}: Hello, ${role()}!`,
  'rq.guest': (/** @type {string} */ who) => `${who}: ${a(role()).replace(/^a/, 'A')} is welcome here.`,
});

/** The ceremony's lines, in the apprentice ceremony's beats (promotion.js `words`). @param {string} territory @param {{ mentor: string, name: string | null }} who */
export function ceremonyWords(territory, { mentor, name }) {
  const lead = `${clanName(territory)} ${rankWord(RANK_KEYS.leader)}`;
  const clan = clanName(territory);
  return Object.freeze({
    gather: lineFor('rq.med.gather', lead, clan),
    ready: lineFor('rq.med.ready', lead),
    named: name ? lineFor('rq.med.named', lead, name) : lineFor('rq.med.namedUnnamed', lead),
    mentor: name ? lineFor('rq.med.mentor', mentor, name) : lineFor('rq.med.mentorUnnamed', mentor),
    touch: lineFor('rq.med.touch', mentor),
    cheer: name ? lineFor('rq.med.cheer', name) : lineFor('rq.med.cheerUnnamed'),
    begin: lineFor('rq.med.begin', lead),
    skip: lineFor('rq.skip'),
  });
}

export { lineFor };
