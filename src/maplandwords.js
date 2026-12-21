import { phrase } from './clanphrases.js';

// The words of the bigger map's lands (2-D world tier, the land plates, the walkable map's Lands list). A lazy file: it joins the phrase
// table when a map chunk imports it, so start-up does not carry it. They name no clan or series word.
export const LAND_LINES = Object.freeze({
  'land.name.homeLand': 'Home Land',
  'land.name.wilds': 'The Wilds',
  'land.name.coldNorth': 'The Cold North',
  'land.name.sky': 'The Sky',
  'land.name.sunlands': 'The Sunlands',
  'land.name.eastSea': 'The East Sea',
  'land.name.atlas': 'World Tour',
  'land.empty': 'No places here yet',
  'land.some': (/** @type {number} */ n) => (n === 1 ? '1 place here' : `${n} places here`),
  'wwm.lands': 'Lands',
  'wwm.lands.title': 'All lands',
});

/** A land's name through the phrase table (each id spelled out, so the phrase scan can see it used). */
export function landName(/** @type {string} */ key) {
  switch (key) {
    case 'homeLand': return phrase('land.name.homeLand');
    case 'wilds': return phrase('land.name.wilds');
    case 'coldNorth': return phrase('land.name.coldNorth');
    case 'sky': return phrase('land.name.sky');
    case 'sunlands': return phrase('land.name.sunlands');
    case 'eastSea': return phrase('land.name.eastSea');
    case 'atlas': return phrase('land.name.atlas');
    default: return '';
  }
}
