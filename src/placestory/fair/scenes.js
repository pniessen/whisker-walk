// The Ginger Show-off: the Fairground's two cut scenes (cutscenes design, slice 4a). Data only: validated by test/placestoryfair.contract.test.js,
// played by src/scenes/player.js behind ?scenes=1. Camera moves and captions only: no one walks in a scene yet.
// Camera stops are framed against layout.js (MGR, HOME, PAD, BAND, ROOF) and checked in tools/verify/cutscenes-s4a.html.
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.fair.open.a': 'A ginger cat at the fair wants a show against you.',
  'scene.fair.open.b': 'Two tricks decide it: Ding! and the horse hop. He goes first.',
  'scene.fair.open.c': 'Ding! is the bell: run at it and pounce on the pad.',
  'scene.fair.end.a': 'The show is won, and the ginger cat is your friend.',
  'scene.fair.end.b': 'From now on he gives you a leg up to the bandstand roof.',
});
addPhrases(LINES);


/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'fair-open',
    place: 'fair',
    story: 'fair',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.0, cam: { x: -10, y: 7, z: 12, lookX: 0, lookY: 1.8, lookZ: 0 }, caption: () => phrase('scene.fair.open.a') },
      { at: 3.0, dur: 3.0, cam: { x: 11, y: 2.2, z: 5.5, lookX: 6.9, lookY: 1.1, lookZ: 2.4 }, caption: () => phrase('scene.fair.open.b') },
      { at: 6.0, dur: 3.0, cam: { x: -2.5, y: 3.4, z: 15.5, lookX: 4.65, lookY: 0.6, lookZ: 21.5 }, caption: () => phrase('scene.fair.open.c') },
    ],
    end: {},
  },
  {
    id: 'fair-end',
    place: 'fair',
    story: 'fair',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.5, cam: { x: 13, y: 3.2, z: 4.5, lookX: 5, lookY: 1.6, lookZ: 0 }, caption: () => phrase('scene.fair.end.a') },
      { at: 3.5, dur: 4.5, cam: { x: -15, y: 6.5, z: 26, lookX: -25, lookY: 3.0, lookZ: 35 }, caption: () => phrase('scene.fair.end.b') },
    ],
    end: {},
  },
];
