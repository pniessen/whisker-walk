// What the stars do in play (spec 7 and 15.3): the old breed pace and perks, now read from the walked cat's Speed,
// Senses and Courage. Each of those functions also takes the breed, and never gives less than that breed gave before
// the stars: a made cat's recipe can start below her breed's pace or perk, and no cat may lose anything (spec 10).
// With no stars (a stand-in cat) the answer is the breed's own. Stealth had no breed perk of this kind: one star is
// the game as it was, and more stars only make it easier. Pure.
import { PERSONALITIES } from '../cat/brain.js';
import { breedSpeedOf, speedStarsOf } from './profiles.js';
import { starsOf, STAR_MAX } from './stats.js';
import { statParts } from './held.js';

/** @typedef {{ speed: number, senses: number, courage: number, stealth?: number, agility?: number }} EffectStars */
/** @typedef {EffectStars | null | undefined} Stars */

/** Courage stars at which the dog only barks, a stray's swat does not freeze her and she walks through puddles. */
export const BRAVE_AT = 3;
const EPS = 1e-9;

/** @param {unknown} breed @returns {{ speed: number, special: string } | null} */
const breedOf = (breed) => (typeof breed === 'string' && Object.hasOwn(PERSONALITIES, breed) ? PERSONALITIES[/** @type {keyof typeof PERSONALITIES} */ (breed)] : null);

// The stars that act in a walk, taken once at its start. Speed grows from the higher of her profile and her
// breed's old pace, so growth always shows in her legs.
/** @param {unknown} state @param {string} id @param {unknown} breed @returns {EffectStars} */
export function effectStars(state, id, breed) {
  const one = (/** @type {string} */ stat, floor = 0) => {
    const p = statParts(state, id, stat);
    return starsOf(Math.max(floor, p?.start ?? 1), p?.grow ?? 0);
  };
  const b = breedOf(breed);
  return { speed: one('speed', b ? speedStarsOf(b.speed) : 0), senses: one('senses'), courage: one('courage'), stealth: one('stealth'), agility: one('agility') };
}

// The walking pace (m/s): 2.2 + breed speed x 0.8, with Speed's stars in the breed speed's place.
/** @param {unknown} breed @param {Stars} [stars] @returns {number} */
export function paceFor(breed, stars) {
  const own = breedOf(breed)?.speed ?? 2;
  return 2.2 + Math.max(own, stars ? breedSpeedOf(stars.speed) : 0) * 0.8;
}

// Fearless and Steady cats today; any cat from Courage 3.
/** @param {unknown} breed @param {Stars} [stars] @returns {boolean} */
export function isBrave(breed, stars) {
  const special = breedOf(breed)?.special;
  return special === 'fearless' || special === 'steady' || (stars?.courage ?? 0) >= BRAVE_AT - EPS;
}

// Only the Steady breed walks through puddles by breed; any cat does from Courage 3.
/** @param {unknown} breed @param {Stars} [stars] @returns {boolean} */
export function dryPaws(breed, stars) {
  return breedOf(breed)?.special === 'steady' || (stars?.courage ?? 0) >= BRAVE_AT - EPS;
}

/** The share of a notice distance each Stealth star above the first takes away. */
export const STEALTH_PER_STAR = 0.1;
// How near she can get before little prey notices, as a factor on the game's own distance (1 at one star, 0.6 at five).
// A sleeper's waking time is divided by it.
/** @param {{ stealth?: number } | null} [stars] @returns {number} */
export function noticeScale(stars) {
  return 1 - STEALTH_PER_STAR * (Math.min(STAR_MAX, Math.max(1, stars?.stealth ?? 1)) - 1);
}

// Keen nose as a curve on Senses: the plain value up to 2 stars, the keen value at 3.5 (the Tabby's start), then
// `more` for each further star.
const PLAIN_AT = 2;
const KEEN_AT = 3.5;
/** @param {unknown} breed @param {Stars} stars @param {number} plain @param {number} keen @param {number} more @returns {number} */
function nose(breed, stars, plain, keen, more) {
  const s = stars?.senses ?? 0;
  const curve = s <= KEEN_AT ? plain + (keen - plain) * Math.max(0, (s - PLAIN_AT) / (KEEN_AT - PLAIN_AT)) : keen + (s - KEEN_AT) * more;
  return Math.max(breedOf(breed)?.special === 'keenNose' ? keen : plain, curve);
}

/** How near a find lies before it shows (m). @param {unknown} breed @param {Stars} [stars] @returns {number} */
export const revealRange = (breed, stars) => nose(breed, stars, 7, 14, 1.5);
/** How far a sniff reaches a buried treasure (m). @param {unknown} breed @param {Stars} [stars] @returns {number} */
export const sniffReach = (breed, stars) => nose(breed, stars, 18, 30, 2.5);

/** The extra seconds Senses give a fight's answer, 0 to `full` (the breed's own longer look is fight.js's edge). @param {Stars} stars @param {number} full @returns {number} */
export function sensesLook(stars, full) {
  return full * Math.min(1, Math.max(0, ((stars?.senses ?? 0) - PLAIN_AT) / (KEEN_AT - PLAIN_AT)));
}
