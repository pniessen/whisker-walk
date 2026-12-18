// Pocket and the Snow: Snowville's two cut scenes (cutscenes design, slice 4b). Data only: validated by test/snowville.contract.test.js,
// played by src/scenes/player.js behind ?scenes=1. Camera moves and captions only: Pocket and the fox do not move in a scene yet.
// Camera stops come from spots.js (BURROW, EARS_POND, FIR, SIT_PAIR) and are checked in tools/verify/cutscenes-s4b.html.
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.snowville.open.a': 'A shy hare named Pocket has never come out for anyone.',
  'scene.snowville.open.b': 'She knows only one game: hide, and be found.',
  'scene.snowville.open.c': 'Can you find where she is hiding?',
  'scene.snowville.end.a': 'Pocket and the little fox came out to play with you.',
  'scene.snowville.end.b': 'She gave you her Hare’s Scarf to keep.',
});
addPhrases(LINES);

/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'snowville-open',
    place: 'snowville',
    story: 'snowville',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.0, cam: { x: -2, y: 8, z: 4, lookX: -8, lookY: 0.8, lookZ: -26 }, caption: () => phrase('scene.snowville.open.a') },
      { at: 4.0, dur: 3.5, cam: { x: -8, y: 12, z: -10, lookX: -8, lookY: 0.5, lookZ: -26 }, caption: () => phrase('scene.snowville.open.b') },
      { at: 7.5, dur: 3.0, cam: { x: -6, y: 4, z: 6, lookX: -15.2, lookY: 0.4, lookZ: -6.2 }, caption: () => phrase('scene.snowville.open.c') },
    ],
    end: {},
  },
  {
    id: 'snowville-end',
    place: 'snowville',
    story: 'snowville',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.5, cam: { x: -6, y: 9, z: -6, lookX: 6, lookY: 1, lookZ: -30 }, caption: () => phrase('scene.snowville.end.a') },
      { at: 4.5, dur: 3.5, cam: { x: 4, y: 3, z: -9, lookX: 1.5, lookY: 0.8, lookZ: -20 }, caption: () => phrase('scene.snowville.end.b') },
    ],
    end: {},
  },
];
