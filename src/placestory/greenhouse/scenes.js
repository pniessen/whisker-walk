// The Moonflower: the Greenhouse's two cut scenes (cutscenes design, slice 4b). Data only: validated by test/greenhouse.contract.test.js,
// played by src/scenes/player.js behind ?scenes=1 (and the bonus story's own ?teasel=1). Camera moves and captions only: Teasel does
// not move in a scene yet. Camera stops come from spots.js (BUD, START, CAN_AT) and are checked in tools/verify/cutscenes-s4b.html.
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.greenhouse.open.a': 'A hedgehog named Teasel waits by a bud that has never opened.',
  'scene.greenhouse.open.b': 'The bud has stayed shut all year, and Teasel is hoping.',
  'scene.greenhouse.open.c': 'Four days of small jobs, and then the flower may open.',
  'scene.greenhouse.end.a': 'At last the Moonflower opens in the greenhouse.',
  'scene.greenhouse.end.b': 'Teasel sits beside it, and she is your friend now.',
});
addPhrases(LINES);

/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'greenhouse-open',
    place: 'greenhouse',
    story: 'greenhouse',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.0, cam: { x: 9, y: 6, z: 40, lookX: -3, lookY: 1, lookZ: 22 }, caption: () => phrase('scene.greenhouse.open.a') },
      { at: 4.0, dur: 3.5, cam: { x: 0.5, y: 2.2, z: 28, lookX: -3.9, lookY: 0.8, lookZ: 22.4 }, caption: () => phrase('scene.greenhouse.open.b') },
      { at: 7.5, dur: 3.0, cam: { x: 3, y: 2.5, z: 26, lookX: -1, lookY: 0.6, lookZ: 25.4 }, caption: () => phrase('scene.greenhouse.open.c') },
    ],
    end: {},
  },
  {
    id: 'greenhouse-end',
    place: 'greenhouse',
    story: 'greenhouse',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.0, cam: { x: -1, y: 2.2, z: 27, lookX: -3.9, lookY: 1, lookZ: 22.4 }, caption: () => phrase('scene.greenhouse.end.a') },
      { at: 4.0, dur: 4.0, cam: { x: 3, y: 2, z: 25, lookX: -3.9, lookY: 0.6, lookZ: 22.4 }, caption: () => phrase('scene.greenhouse.end.b') },
    ],
    end: {},
  },
];
