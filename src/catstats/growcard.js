// The end-of-walk card's growth lines (spec 8): "💨 Speed grew: you've been racing!", and a small celebration for a
// new star. Only here: nothing is said during a walk. In the walk's lazy chunk.
import { escapeHtml } from '../escapehtml.js';
import { phrase } from '../clanphrases.js';
import { takeGrowth } from './grow.js';
import { STAR_MAX } from './stats.js';
import { STAT_NAMES, STAT_EMOJI, CARD_WORDS } from './words.js';
import './growwords.js';
import './growcard.css';

// Each line under its own literal id (test/clanphrases.test.js reads them).
/** @type {Readonly<Record<string, () => string>>} */
export const SAY = Object.freeze({
  racing: () => phrase('catstats.did.racing'),
  dashing: () => phrase('catstats.did.dashing'),
  running: () => phrase('catstats.did.running'),
  balancing: () => phrase('catstats.did.balancing'),
  leaping: () => phrase('catstats.did.leaping'),
  climbing: () => phrase('catstats.did.climbing'),
  hopping: () => phrase('catstats.did.hopping'),
  playing: () => phrase('catstats.did.playing'),
  stalking: () => phrase('catstats.did.stalking'),
  sneaking: () => phrase('catstats.did.sneaking'),
  creeping: () => phrase('catstats.did.creeping'),
  noticing: () => phrase('catstats.did.noticing'),
  sniffing: () => phrase('catstats.did.sniffing'),
  brave: () => phrase('catstats.did.brave'),
  friends: () => phrase('catstats.did.friends'),
  kind: () => phrase('catstats.did.kind'),
  helping: () => phrase('catstats.did.helping'),
  story: () => phrase('catstats.did.story'),
  trial: () => phrase('catstats.did.trial'),
});

// What each award type, errand kind and the trial reads as. Place jobs and story chapters go by their names' endings.
/** @type {Readonly<Record<string, string>>} */
const DOING = Object.freeze({
  race: 'racing', tag: 'dashing', rally: 'dashing', play: 'playing',
  cross: 'balancing', leap: 'leaping', perch: 'climbing', fairgame: 'playing',
  hop: 'hopping', hunt: 'stalking', stalk: 'stalking',
  mischief: 'sneaking', sits: 'sneaking', treat: 'sneaking', teamtreat: 'sneaking',
  sniff: 'sniffing',
  patrol: 'brave', intruder: 'brave', border: 'brave', boatride: 'brave', brave: 'brave',
  friend: 'friends', boop: 'friends', duet: 'friends', groom: 'friends',
  nappile: 'friends', duogoal: 'friends',
  pet: 'kind', moment: 'kind', gift: 'kind', lend: 'helping', quest: 'helping',
  critter: 'noticing', collectible: 'noticing', scenic: 'noticing', photo: 'noticing',
  secret: 'noticing', treasure: 'noticing', legend: 'noticing', reefchest: 'noticing',
  housewing: 'noticing', trial: 'trial',
});
// When it is not known (a walk picked up again after the thing that grew it).
/** @type {Readonly<Record<string, string>>} */
const BY_STAT = Object.freeze({ speed: 'running', agility: 'climbing', stealth: 'creeping', senses: 'sniffing', courage: 'brave', heart: 'kind' });

/** @param {string} stat @param {string | null} doing @returns {string} a key of SAY */
export function doingKey(stat, doing) {
  if (doing && Object.hasOwn(DOING, doing)) return DOING[doing];
  if (doing?.endsWith('find')) return 'noticing';
  if (doing?.endsWith('job')) return 'helping';
  if (doing && /(story|relay|lab|wreck|forge|deep)$/.test(doing)) return 'story';
  return BY_STAT[stat];
}

const nameOf = (/** @type {string} */ s) => STAT_NAMES[/** @type {keyof typeof STAT_NAMES} */ (s)];

// The card's piece for what this walk grew ('' when nothing did). Reading it ends the walk's watch.
/** @param {import('../types/save.js').State} state @returns {string} */
export function growthCardHtml(state) {
  const { grew, stars } = takeGrowth(state);
  const starHtml = stars.map((s) => `<div class="grow-star"><b>${escapeHtml(phrase('catstats.star', nameOf(s.stat)))}</b>`
    + `<span class="grow-stars" role="img" aria-label="${escapeHtml(CARD_WORDS.starsAria(nameOf(s.stat), s.stars))}">${escapeHtml('★'.repeat(s.stars) + '☆'.repeat(STAR_MAX - s.stars))}</span></div>`).join('');
  const lines = grew.map((g) => `<div class="best-line grow-line">${escapeHtml(phrase('catstats.grew', STAT_EMOJI[/** @type {keyof typeof STAT_EMOJI} */ (g.stat)], nameOf(g.stat), SAY[doingKey(g.stat, g.doing)]()))}</div>`).join('');
  return starHtml + lines;
}
