// The Blackbirds' Tree: the Park's two cut scenes (cutscenes design, slice 3). Data only: validated by test/park.contract.test.js, played by
// src/scenes/player.js behind ?scenes=1. Camera moves and captions only: the birds do not fly in a scene yet.
// Camera stops come from spots.js (GATE, OAK, NEST, FAMILY).
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.park.open.a': 'A tall oak stands by the fountain.',
  'scene.park.open.b': 'A pair of blackbirds is building a nest in it.',
  'scene.park.open.c': 'She keeps the nest safe, one day at a time.',
  'scene.park.end.a': 'The little ones make their first flight.',
  'scene.park.end.b': 'The blackbirds are the Park’s guides now.',
});
addPhrases(LINES);


/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'park-open',
    place: 'park',
    story: 'park',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.0, cam: { x: 0, y: 6, z: 52, lookX: 4.5, lookY: 3.2, lookZ: 30 }, caption: () => phrase('scene.park.open.a') },
      { at: 3.0, dur: 3.0, cam: { x: 2, y: 3.8, z: 36, lookX: 4.5, lookY: 3.2, lookZ: 27.3 }, caption: () => phrase('scene.park.open.b') },
      { at: 6.0, dur: 3.0, cam: { x: 0.5, y: 2.8, z: 32, lookX: 4.05, lookY: 2.4, lookZ: 26.5 }, caption: () => phrase('scene.park.open.c') },
    ],
    end: {},
  },
  {
    id: 'park-end',
    place: 'park',
    story: 'park',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.5, cam: { x: -4, y: 3.2, z: 33, lookX: 6.5, lookY: 0.8, lookZ: 25 }, caption: () => phrase('scene.park.end.a') },
      { at: 3.5, dur: 4.0, cam: { x: 4, y: 7, z: 40, lookX: 4.5, lookY: 3, lookZ: 27.3 }, caption: () => phrase('scene.park.end.b') },
    ],
    end: {},
  },
];
