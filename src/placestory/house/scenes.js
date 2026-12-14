// Drawings from Strange Corners: the Old House's two cut scenes (cutscenes design, slice 4a). Data only: validated by test/house.contract.test.js,
// played by src/scenes/player.js behind ?scenes=1. Camera moves and captions only: Old Thimble does not move in a scene yet.
// Camera stops are framed against spots.js (CAT_AT, CORNERS, DOORS) and checked in tools/verify/cutscenes-s4a.html.
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.house.open.a': 'A child’s drawing shows part of the old house.',
  'scene.house.open.b': 'Each corner in the drawing is a real place in the house.',
  'scene.house.open.c': 'Find where the artist sat, face the same way, and meow.',
  'scene.house.end.a': 'The drawings are found, and the corners are shown.',
  'scene.house.end.b': 'The little artist’s friend was Old Thimble, the old house cat.',
});
addPhrases(LINES);


/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'house-open',
    place: 'house',
    story: 'house',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.0, cam: { x: 2.8, y: 2.1, z: 9.5, lookX: 0, lookY: 0.9, lookZ: -2 }, caption: () => phrase('scene.house.open.a') },
      { at: 3.0, dur: 3.0, cam: { x: -5.5, y: 2.2, z: 6.5, lookX: -9.6, lookY: 0.9, lookZ: 4.8 }, caption: () => phrase('scene.house.open.b') },
      { at: 6.0, dur: 3.0, cam: { x: 2.8, y: 1.4, z: 6, lookX: 2.8, lookY: 0.4, lookZ: 3.2 }, caption: () => phrase('scene.house.open.c') },
    ],
    end: {},
  },
  {
    id: 'house-end',
    place: 'house',
    story: 'house',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.0, cam: { x: -4.0, y: 2.4, z: 7.5, lookX: -9.5, lookY: 1.0, lookZ: 4.8 }, caption: () => phrase('scene.house.end.a') },
      { at: 4.0, dur: 4.0, cam: { x: 0.6, y: 1.5, z: 7.2, lookX: 2.8, lookY: 0.5, lookZ: 3.2 }, caption: () => phrase('scene.house.end.b') },
    ],
    end: {},
  },
];
