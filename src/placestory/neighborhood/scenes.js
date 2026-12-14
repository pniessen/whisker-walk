// The Odd Sock Mystery: the Neighbourhood's two cut scenes (cutscenes design, slice 4a). Data only: validated by test/sockstory.test.js,
// played by src/scenes/player.js behind ?scenes=1. Camera moves and captions only: no one walks in a scene yet.
// Camera stops are framed against layout.js (POSTS, LINE_Y, WOMAN, PORCH, NEST) and checked in tools/verify/cutscenes-s4a.html.
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.neighborhood.open.a': 'Socks keep vanishing from the washing line.',
  'scene.neighborhood.open.b': 'The woman has looked everywhere for them.',
  'scene.neighborhood.open.c': 'Something small is dragging them off. Who could it be?',
  'scene.neighborhood.end.a': 'The woman has her socks back. Thank you, detective.',
  'scene.neighborhood.end.b': 'The thief was a little mouse, and it lives under the porch now as your friend.',
});
addPhrases(LINES);


/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'neighborhood-open',
    place: 'neighborhood',
    story: 'neighborhood',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.0, cam: { x: 19.5, y: 3.3, z: -0.5, lookX: 24, lookY: 1.0, lookZ: -5 }, caption: () => phrase('scene.neighborhood.open.a') },
      { at: 3.0, dur: 3.0, cam: { x: 31, y: 2.0, z: -1.5, lookX: 24.5, lookY: 1.0, lookZ: -5 }, caption: () => phrase('scene.neighborhood.open.b') },
      { at: 6.0, dur: 3.5, cam: { x: 17, y: 3.2, z: -15, lookX: 22, lookY: 0.5, lookZ: -10.5 }, caption: () => phrase('scene.neighborhood.open.c') },
    ],
    end: {},
  },
  {
    id: 'neighborhood-end',
    place: 'neighborhood',
    story: 'neighborhood',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.5, cam: { x: 31, y: 1.7, z: -2.2, lookX: 27.4, lookY: 1.1, lookZ: -5.4 }, caption: () => phrase('scene.neighborhood.end.a') },
      { at: 3.5, dur: 4.5, cam: { x: 35, y: 2.6, z: -7.5, lookX: 31, lookY: 0.5, lookZ: -11.4 }, caption: () => phrase('scene.neighborhood.end.b') },
    ],
    end: {},
  },
];
