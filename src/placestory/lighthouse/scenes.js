// Pebble on Gull Rock: the Lighthouse's two cut scenes (cutscenes design, slice 4b). Data only: validated by test/lighthouse.contract.test.js,
// played by src/scenes/player.js behind ?scenes=1. Camera moves and captions only: the rope and Pebble do not move in a scene yet.
// Camera stops come from spots.js (NEAR_POST, FAR_POST, PEBBLE_AT, PORCH, BLANKET_AT) and are checked in tools/verify/cutscenes-s4b.html.
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.lighthouse.open.a': 'Pebble, Biscuit’s kitten, is out on Gull Rock.',
  'scene.lighthouse.open.b': 'The keeper’s old basket line has snapped across the gap.',
  'scene.lighthouse.open.c': 'One rope reaches the rock. Can you hook it up?',
  'scene.lighthouse.end.a': 'Pebble is home, snug in the basket with her blanket.',
  'scene.lighthouse.end.b': 'The rope held all the way, and Pebble came home.',
});
addPhrases(LINES);

/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'lighthouse-open',
    place: 'lighthouse',
    story: 'lighthouse',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.0, cam: { x: -30, y: 16, z: -18, lookX: -42, lookY: 4, lookZ: -31 }, caption: () => phrase('scene.lighthouse.open.a') },
      { at: 4.0, dur: 4.0, cam: { x: -32, y: 9, z: -20, lookX: -42, lookY: 1.5, lookZ: -31.4 }, caption: () => phrase('scene.lighthouse.open.b') },
      { at: 8.0, dur: 3.0, cam: { x: -30, y: 9, z: -26, lookX: -46, lookY: 4, lookZ: -29.4 }, caption: () => phrase('scene.lighthouse.open.c') },
    ],
    end: {},
  },
  {
    id: 'lighthouse-end',
    place: 'lighthouse',
    story: 'lighthouse',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.0, cam: { x: -14, y: 8, z: 4, lookX: -30, lookY: 1, lookZ: -6 }, caption: () => phrase('scene.lighthouse.end.a') },
      { at: 4.0, dur: 4.0, cam: { x: -20, y: 7, z: 0, lookX: -27, lookY: 0, lookZ: -7 }, caption: () => phrase('scene.lighthouse.end.b') },
    ],
    end: {},
  },
];
