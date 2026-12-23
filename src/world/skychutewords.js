// Skyreach's parachute lines (off with ?skychute=0): the prompts on the third cloud and the five toys, and what the drift says. The same plain lines in both word sets.
// A lazy file, imported by skychutestage.js only, so never start-up. "E — " is dropped on a phone and read as the pad's own button on a game pad (game/hud.js padFix).
// Every line is a fixed string: no player text reaches them.
import { addPhrases, phrase } from '../clanphrases.js';

export const SKYCHUTE_LINES = Object.freeze({
  'skychute.up': 'E — Ride the swirly updraft up to the high cloud',
  'skychute.down': 'E — Float back down to the island',
  'skychute.rack.paw': 'E — Put on the paw-print parachute',
  'skychute.rack.rainbow': 'E — Put on the rainbow parachute',
  'skychute.rack.bee': 'E — Put on the bumble-bee parachute',
  'skychute.step': 'E — Jump! (or hop)',
  'skychute.step.pack': 'Pick a parachute from the rack first',
  'skychute.corner': 'E — Curl up and look at the view',
  'skychute.arrive': 'The highest cloud! Pick a parachute from the rack.',
  'skychute.worn': 'All buckled up! Walk to the soft step and jump.',
  'skychute.pop': 'Pop! Steer with the stick. Press E to swoop.',
  'skychute.view': 'You can see both islands from up here.',
  'skychute.land.0': 'Right in the middle! A big puff of petals!',
  'skychute.land.1': 'A soft landing on the cushion!',
  'skychute.land.2': 'Bump! Onto the cushion.',
  'skychute.land.off': 'A soft landing in the grass.',
  'skychute.rings': 'All six cloud rings!',
  'toy.vane': 'E — Turn the weathervane',
  'toy.pipe': 'E — Blow bubbles',
  'toy.drum': 'Step on a cloud drum to bounce',
  'toy.harp': 'Walk along the wind harp to play it',
  'toy.pinwheels': 'Run past the pinwheels',
});

addPhrases(SKYCHUTE_LINES);

// The prompts the offer (skychuteoffer.js) and the toys name by key, each read through phrase() by its own literal id (test/clanphrases.test.js checks every id is read).
const PROMPTS = Object.freeze(/** @type {Record<string, () => string>} */ ({
  'skychute.up': () => phrase('skychute.up'), 'skychute.down': () => phrase('skychute.down'), 'skychute.step': () => phrase('skychute.step'), 'skychute.step.pack': () => phrase('skychute.step.pack'),
  'skychute.rack.paw': () => phrase('skychute.rack.paw'), 'skychute.rack.rainbow': () => phrase('skychute.rack.rainbow'), 'skychute.rack.bee': () => phrase('skychute.rack.bee'), 'skychute.corner': () => phrase('skychute.corner'),
  'toy.vane': () => phrase('toy.vane'), 'toy.pipe': () => phrase('toy.pipe'), 'toy.drum': () => phrase('toy.drum'), 'toy.harp': () => phrase('toy.harp'), 'toy.pinwheels': () => phrase('toy.pinwheels'),
}));
/** @param {string} key @returns {string | null} */
export const promptLine = (key) => PROMPTS[key]?.() ?? null;
/** @param {number} c the target circle landed in (0 the middle), or -1 off it */
export const landLine = (c) => (c === 0 ? phrase('skychute.land.0') : c === 1 ? phrase('skychute.land.1') : c === 2 ? phrase('skychute.land.2') : phrase('skychute.land.off'));
