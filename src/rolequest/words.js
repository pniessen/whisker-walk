// The words of the role quests (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.1: the medicine cat). Our own
// words, short, one toast each, for a young reader. Every role word is rankWord(id) (the set in use says it) and the group's name is
// clanName(), so no line names the series: the family's own wording, where it needs one, goes in the sealed vault (seriesvault.js).
// Lazy, with the role quests' chunk. The ids are built here, so the scan that wants a literal id at every phrase( call
// (test/clanphrases.test.js) does not apply (phrase() under another name, as rolelines.js does); test/rolequest.words.test.js checks each.
import { addPhrases, phrase as lineFor } from '../clanphrases.js';
import { rankWord, RANK_KEYS } from '../wordset.js';
import { clanName } from '../clanhomes.js';

const a = (/** @type {string} */ word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const role = () => rankWord(RANK_KEYS.medicine);
const elder = () => rankWord(RANK_KEYS.elder);
const young = () => rankWord(RANK_KEYS.kit);
const queen = () => rankWord(RANK_KEYS.queen);
const deputy = () => rankWord(RANK_KEYS.deputy);
const warrior = () => rankWord(RANK_KEYS.warrior);
const leader = () => rankWord(RANK_KEYS.leader);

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
  // the elder's quest (section 5.2): the camp's old cat asks, three deeds, her ceremony, her duty (a story) and what the clan says
  'rq.el.ask.0': (/** @type {string} */ who) => `${who}: Would you sit with me? Be still beside me, and the young ones will come to hear the old stories.`,
  'rq.el.ask.1': (/** @type {string} */ who) => `${who}: The young ones must know the old paths. Walk out to the far spot, and let ${a(rankWord(RANK_KEYS.apprentice))} follow you there.`,
  'rq.el.ask.2': (/** @type {string} */ who) => `${who}: We are hungry, and our paws are old. Creep up on a mouse, and bring it to us.`,
  'rq.el.done.0': 'The little ones loved the old stories!',
  'rq.el.done.1': 'The old path is safe in a young cat\'s memory now.',
  'rq.el.done.2': (/** @type {string} */ who) => `${who}: A mouse for the old cats! Thank you. We are lucky to have you.`,
  'rq.el.gather': (/** @type {string} */ lead, /** @type {string} */ clan) => `${lead}: Cats of ${clan}, gather round the rock!`,
  'rq.el.named': (/** @type {string} */ lead, /** @type {string} */ name, /** @type {string} */ clan) => `${lead}: ${name} has served ${clan} well. From today, ${name} is our ${elder()}, and the ${young()}s will hear the old stories.`,
  'rq.el.namedUnnamed': (/** @type {string} */ lead, /** @type {string} */ clan) => `${lead}: This cat has served ${clan} well. From today, you are ${a(elder())} of our home!`,
  'rq.el.ready': (/** @type {string} */ lead) => `${lead}: ${a(elder()).replace(/^a/, 'A')} keeps every story safe. Who will show the way?`,
  'rq.el.mentor': (/** @type {string} */ who, /** @type {string} */ name) => `${who}: Welcome, ${name}. Come and sit with me.`,
  'rq.el.mentorUnnamed': (/** @type {string} */ who) => `${who}: Welcome, ${elder()}. Come and sit with me.`,
  'rq.el.cheerUnnamed': () => `Everyone: ${elder()}! ${elder()}! ${elder()}!`,
  'rq.el.award': () => `You are ${a(elder())}!`,
  'rq.el.hello': (/** @type {string} */ who) => `${who}: Good day, ${elder()}.`,
  'rq.el.guest': (/** @type {string} */ who) => `${who}: ${a(elder()).replace(/^a/, 'A')} is welcome here.`,
  'rq.el.duty.ask': (/** @type {string} */ who) => `${who}: Would you tell us a story, ${elder()}?`,
  'rq.el.share': (/** @type {string} */ who) => `${who}: Here, ${elder()}. A nice fresh mouse, just for you.`,
  // the stories a duty tells: eight, one a walk
  'rq.el.story.0': (/** @type {string} */ clan) => `Long ago, ${clan} had a winter so cold that the river sat still. We kept warm by sharing.`,
  'rq.el.story.1': (/** @type {string} */ clan) => `Once a little ${young()} followed a firefly to the edge of ${clan} and found the way home by purring.`,
  'rq.el.story.2': (/** @type {string} */ clan) => `The oldest tree in ${clan} remembers every cat who ever napped beneath it.`,
  'rq.el.story.3': () => 'When I was young I raced my own shadow. I never did win.',
  'rq.el.story.4': () => 'A brave cat is not one who is never scared. A brave cat goes on anyway.',
  'rq.el.story.5': (/** @type {string} */ clan) => `On the night of the great storm, every cat in ${clan} huddled together, and the wind went away.`,
  'rq.el.story.6': () => `A ${young()} once asked the moon why it follows us. The moon said it was lonely, so we wave.`,
  'rq.el.story.7': () => 'The best catch is the one you share.',
  // the queen's quest (section 5.3): the camp's old cat asks, three deeds, her ceremony, her duty (minding the kits) and what the clan says
  'rq.qu.ask.0': (/** @type {string} */ who) => `${who}: One of our ${young()}s has wandered off! Look along the far path, and lead it safely home.`,
  'rq.qu.ask.1': (/** @type {string} */ who) => `${who}: The little ones need a soft nest. Bring three bundles of moss from the soft patch, one at a time.`,
  'rq.qu.ask.2': (/** @type {string} */ who) => `${who}: The ${young()}s are playing hide and seek, and they hide too well! Find them both, and lead them home.`,
  'rq.qu.done.0': 'The little wanderer is safe at home!',
  'rq.qu.done.1': 'The nest is soft and warm now.',
  'rq.qu.done.2': (/** @type {string} */ who) => `${who}: Both safe and sound. You have a gift with the little ones.`,
  'rq.qu.gather': (/** @type {string} */ lead, /** @type {string} */ clan) => `${lead}: Cats of ${clan}, gather round the rock!`,
  'rq.qu.named': (/** @type {string} */ lead, /** @type {string} */ name) => `${lead}: ${name} will keep our ${young()}s safe and warm. From today, ${name} is our ${queen()}!`,
  'rq.qu.namedUnnamed': (/** @type {string} */ lead) => `${lead}: This cat will keep our ${young()}s safe and warm. From today, you are ${a(queen())} of our home!`,
  'rq.qu.ready': (/** @type {string} */ lead) => `${lead}: ${a(queen()).replace(/^a/, 'A')} loves every little one. Who will show the way?`,
  'rq.qu.mentor': (/** @type {string} */ who, /** @type {string} */ name) => `${who}: Welcome, ${name}. The little ones are waiting for you.`,
  'rq.qu.mentorUnnamed': (/** @type {string} */ who) => `${who}: Welcome, ${queen()}. The little ones are waiting for you.`,
  'rq.qu.cheerUnnamed': () => `Everyone: ${queen()}! ${queen()}! ${queen()}!`,
  'rq.qu.award': () => `You are ${a(queen())}!`,
  'rq.qu.hello': (/** @type {string} */ who) => `${who}: Hello, ${queen()}!`,
  'rq.qu.guest': (/** @type {string} */ who) => `${who}: ${a(queen()).replace(/^a/, 'A')} is welcome here.`,
  'rq.qu.duty.ask': (/** @type {string} */ who) => `${who}: The little ones want some sunshine. Would you take them for a walk, ${queen()}?`,
  'rq.qu.duty.done': 'The little ones are tired and happy. Thank you!',
  // the deputy's quest (section 5.4): the clan's leader asks, three deeds, her ceremony, her duty (sending a patrol) and what the clan says
  'rq.de.ask.0': (/** @type {string} */ who) => `${who}: Our border needs a firm paw. Walk to the three posts on the edge of our land, and leave your scent at each.`,
  'rq.de.ask.1': (/** @type {string} */ who) => `${who}: ${a(deputy()).replace(/^a/, 'A')} leads, and does not walk alone. Take two ${warrior()}s round the three posts, and bring them home.`,
  'rq.de.ask.2': (/** @type {string} */ who) => `${who}: A stranger is on our land! No fight. Run at it, and see it back over the border.`,
  'rq.de.done.0': 'All three posts smell of you now!',
  'rq.de.done.1': 'Both cats followed you all the way home.',
  'rq.de.done.2': (/** @type {string} */ who) => `${who}: The stranger is gone, and nobody was hurt. Well done.`,
  'rq.de.gather': (/** @type {string} */ lead, /** @type {string} */ clan) => `${lead}: Cats of ${clan}, gather round the rock!`,
  'rq.de.named': (/** @type {string} */ lead, /** @type {string} */ name, /** @type {string} */ clan) => `${lead}: ${clan} needs a strong ${deputy()}. From today, ${name} is our ${deputy()}!`,
  'rq.de.namedUnnamed': (/** @type {string} */ lead, /** @type {string} */ clan) => `${lead}: ${clan} needs a strong ${deputy()}. From today, you are ${a(deputy())} of our home!`,
  'rq.de.ready': (/** @type {string} */ lead) => `${lead}: ${a(deputy()).replace(/^a/, 'A')} walks beside the ${rankWord(RANK_KEYS.leader)}. Who will show the way?`,
  'rq.de.mentor': (/** @type {string} */ who, /** @type {string} */ name) => `${who}: Well done, ${name}. Walk with me.`,
  'rq.de.mentorUnnamed': (/** @type {string} */ who) => `${who}: Well done, ${deputy()}. Walk with me.`,
  'rq.de.cheerUnnamed': () => `Everyone: ${deputy()}! ${deputy()}! ${deputy()}!`,
  'rq.de.award': () => `You are ${a(deputy())}!`,
  'rq.de.hello': (/** @type {string} */ who) => `${who}: ${deputy()}!`,
  'rq.de.guest': (/** @type {string} */ who) => `${who}: ${a(deputy()).replace(/^a/, 'A')} is welcome here.`,
  'rq.de.duty.ask': (/** @type {string} */ who) => `${who}: Tell us where you need us today, ${deputy()}. Walk to one of the border posts.`,
  'rq.de.duty.done': 'Your two are back, and found something good!',
  'rq.de.duty.more': 'A sharp eye finds more. A second find!',
  // the leader's quest (section 5.5): the clan's old leader asks, three deeds, her ceremony (the old leader comes down, she goes up), her duty and what the clan says
  'rq.le.ask.0': (/** @type {string} */ who) => `${who}: ${a(leader()).replace(/^a/, 'A')} speaks to everyone. Go to the foot of the rock, and call. Everyone will come.`,
  'rq.le.ask.1': (/** @type {string} */ who) => `${who}: ${a(leader()).replace(/^a/, 'A')} keeps the peace. Walk to our border, and touch noses with the ${leader()} of our neighbours.`,
  'rq.le.ask.2': (/** @type {string} */ who) => `${who}: The ${leader()}s of the neighbouring lands meet on the island in the Pines. Lead three of our cats over the bridge to it.`,
  'rq.le.done.0': 'Everyone came to hear you!',
  'rq.le.done.1': 'Peace on the border. Your neighbours will remember it.',
  'rq.le.done.2': (/** @type {string} */ who) => `${who}: Three of ours, safe on the island. A fine ${leader()} leads the way.`,
  'rq.le.meow': 'Meow to call everyone, or wait here a moment.',
  'rq.le.gathered': 'Everyone has come and sat round you.',
  'rq.le.peace': (/** @type {string} */ who) => `${who}: Peace between our two lands. Thank you for coming.`,
  'rq.le.gathering': 'The cats of every land gather round the tall rock.',
  'rq.le.gather': (/** @type {string} */ lead, /** @type {string} */ clan) => `${lead}: Cats of ${clan}, gather round the rock!`,
  'rq.le.named': (/** @type {string} */ lead, /** @type {string} */ name, /** @type {string} */ clan) => `${lead}: ${clan}, here is your new ${leader()}: ${name}!`,
  'rq.le.namedUnnamed': (/** @type {string} */ lead, /** @type {string} */ clan) => `${lead}: ${clan}, here is your new ${leader()}: this cat!`,
  'rq.le.ready': (/** @type {string} */ lead) => `${lead}: I have led you a long time. Now another will lead. I will sit with the old and wise.`,
  'rq.le.mentor': (/** @type {string} */ who, /** @type {string} */ name) => `${who}: Come, ${name}. The rock is yours now.`,
  'rq.le.mentorUnnamed': (/** @type {string} */ who) => `${who}: Come, ${leader()}. The rock is yours now.`,
  'rq.le.cheerUnnamed': () => `Everyone: ${leader()}! ${leader()}! ${leader()}!`,
  'rq.le.award': () => `You are ${a(leader())}!`,
  'rq.le.hello': (/** @type {string} */ who) => `${who}: Good day, ${leader()}.`,
  'rq.le.guest': (/** @type {string} */ who) => `${who}: ${a(leader()).replace(/^a/, 'A')} is welcome here.`,
  'rq.le.duty.ask': (/** @type {string} */ who) => `${who}: Everyone is ready for you to speak, ${leader()}. Call us from the rock.`,
  'rq.le.duty.done': 'Your two are back, and found something good!',
});

/** The ceremony's lines, in the apprentice ceremony's beats (promotion.js `words`); `kind` is the quest's line family ('med', 'el' or 'qu'). @param {string} territory @param {{ mentor: string, name: string | null }} who @param {'med' | 'el' | 'qu' | 'de' | 'le'} [kind] */
export function ceremonyWords(territory, { mentor, name }, kind = 'med') {
  const lead = `${clanName(territory)} ${rankWord(RANK_KEYS.leader)}`;
  const clan = clanName(territory);
  const k = `rq.${kind}.`;
  const cheer = name ? lineFor('rq.med.cheer', name) : lineFor(`${k}cheerUnnamed`);
  return Object.freeze({
    gather: lineFor(`${k}gather`, lead, clan),
    ready: lineFor(`${k}ready`, lead),
    named: name ? lineFor(`${k}named`, lead, name, clan) : lineFor(`${k}namedUnnamed`, lead, clan),
    mentor: name ? lineFor(`${k}mentor`, mentor, name) : lineFor(`${k}mentorUnnamed`, mentor),
    touch: lineFor('rq.med.touch', mentor),
    cheer,
    begin: lineFor('rq.med.begin', lead),
    skip: lineFor('rq.skip'),
  });
}

/** One of the eight stories a duty tells, picked by the walk's seed. @param {string} place @param {number} seed */
export const storyFor = (place, seed) => lineFor(`rq.el.story.${Math.abs(Math.floor(seed)) % 8}`, clanName(place));

export { lineFor };
