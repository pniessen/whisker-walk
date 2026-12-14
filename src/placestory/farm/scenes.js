// Gaffer's Round-up: the Farm's two cut scenes (cutscenes design, slice 3). Data only: validated by test/farm.contract.test.js, played by
// src/scenes/player.js behind ?scenes=1 (and the round-up's own ?roundup=1). Camera moves and captions only: no one walks yet.
// Camera stops come from spots.js (GATE, GAP, STACK, GAFFER).
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.farm.open.a': 'The hens are out of their run.',
  'scene.farm.open.b': 'Gaffer is too old to run after them.',
  'scene.farm.open.c': 'Four hens to herd home, and one on the hay stack.',
  'scene.farm.end.a': 'All the hens are home.',
  'scene.farm.end.b': 'Gaffer wags his tail. The round-up is done.',
});
addPhrases(LINES);


/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'farm-open',
    place: 'farm',
    story: 'farm',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.0, cam: { x: -3, y: 9, z: 6, lookX: -16, lookY: 0.4, lookZ: -6 }, caption: () => phrase('scene.farm.open.a') },
      { at: 3.0, dur: 3.0, cam: { x: -23, y: 3.6, z: 4, lookX: -17, lookY: 0.6, lookZ: -3 }, caption: () => phrase('scene.farm.open.b') },
      { at: 6.0, dur: 3.0, cam: { x: 9.5, y: 5.2, z: 1.5, lookX: 3.2, lookY: 1.2, lookZ: -9.95 }, caption: () => phrase('scene.farm.open.c') },
    ],
    end: {},
  },
  {
    id: 'farm-end',
    place: 'farm',
    story: 'farm',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.5, cam: { x: -5, y: 6.5, z: -5, lookX: -14, lookY: 0.8, lookZ: -7 }, caption: () => phrase('scene.farm.end.a') },
      { at: 3.5, dur: 3.5, cam: { x: -6, y: 3.5, z: 9.5, lookX: -13.7, lookY: 0.6, lookZ: 13.2 }, caption: () => phrase('scene.farm.end.b') },
    ],
    end: {},
  },
];
