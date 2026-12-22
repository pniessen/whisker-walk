import { phrase } from './clanphrases.js';

// The names of the landscape map's regions (?landscape=1; docs/superpowers/specs/2026-12-21-landscape-map-design.md). A lazy file: it joins
// the phrase table when the grouped "All places" list imports it, so start-up does not carry it. Short, warm, plain, and no clan, place or
// series word, so both word sets read the same.
export const REGION_LINES = Object.freeze({
  'region.name.home': 'Around Home',
  'region.name.farm': 'Farm Country',
  'region.name.snow': 'Snow and Ice',
  'region.name.mountains': 'Mountains and Forests',
  'region.name.drylands': 'The Dry Lands',
  'region.name.jungle': 'Jungle and Rivers',
  'region.name.coast': 'Coast and Islands',
  'region.name.sky': 'The Sky',
  'region.name.other': 'More places',
  'region.open': (/** @type {number} */ n, /** @type {number} */ of) => `${n} of ${of} open`,
});

/** A region's name through the phrase table (each id spelled out, so the phrase scan can see it used). 'other' is the catch-all group. */
export function regionName(/** @type {string} */ id) {
  switch (id) {
    case 'home': return phrase('region.name.home');
    case 'farm': return phrase('region.name.farm');
    case 'snow': return phrase('region.name.snow');
    case 'mountains': return phrase('region.name.mountains');
    case 'drylands': return phrase('region.name.drylands');
    case 'jungle': return phrase('region.name.jungle');
    case 'coast': return phrase('region.name.coast');
    case 'sky': return phrase('region.name.sky');
    case 'other': return phrase('region.name.other');
    default: return '';
  }
}
