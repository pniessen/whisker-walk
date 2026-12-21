// Juniper's words, one table for each word set (src/wordset.js seriesMode: 'off' the everyday words, 'on' the family's). Read when
// shown, never kept. Plain and kind: no accents, no jokes about anyone's home.
import { seriesMode } from '../wordset.js';

const OFF = Object.freeze({
  balloon: 'Juniper’s balloon',
  atlas: 'World Tour',
  ask: 'Where shall we float today?',
  later: 'Not now',
  back: 'Back',
  alone: 'The balloon flies when you are playing on your own.',
  skip: 'Skip',
  flying: 'Up and away…',
  homeward: 'Home we go…',
  home: 'Fly home with Juniper',
  arrive: 'Juniper: Here we are. Have a lovely look round!',
  names: Object.freeze(/** @type {Record<string, string>} */ ({
    practice: 'Practice landing',
    terraces: 'Andean Terraces',
    greatwall: 'The Great Wall',
    silverleaf: 'Silverleaf',
    polder: 'Tulip Polder',
    castlehill: 'Castle Hill',
    canallock: 'Canal Lock',
    clockbend: 'Clockbend',
    paris: 'Paris',
  })),
});
const ON = Object.freeze({
  ...OFF,
  ask: 'Where shall the wind take us today?',
  arrive: 'Juniper: Soft landing. Walk gently, and have a good look round!',
});

/** @param {string} [mode] */
export const tourWords = (mode = seriesMode()) => (mode === 'on' ? ON : OFF);
