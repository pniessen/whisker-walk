// "Where Does the Supper Go?": the Docks' two cut scenes (cutscenes design, slice 3). Data only: validated by test/docks.contract.test.js,
// played by src/scenes/player.js behind ?scenes=1. Camera moves and captions only: the cat stands still and no one walks yet.
// Camera stops come from layout.js (PLATE, OLD, ROWBOAT, STEPS_X; the canal is |z| <= 3.5).
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.docks.open.a': 'Scraps are left on a plate by the last stall.',
  'scene.docks.open.b': 'A thin grey cat takes a piece and slips away.',
  'scene.docks.open.c': 'Where does the supper go?',
  'scene.docks.end.a': 'The supper is fished out of the canal.',
  'scene.docks.end.b': 'Three cats share it by the old boat. The punt is hers.',
});
addPhrases(LINES);


/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'docks-open',
    place: 'docks',
    story: 'docks',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.0, cam: { x: 18, y: 6.5, z: -17, lookX: 22.3, lookY: 0.5, lookZ: -10.9 }, caption: () => phrase('scene.docks.open.a') },
      { at: 3.0, dur: 3.0, cam: { x: 6, y: 4.5, z: -12, lookX: 2.5, lookY: 0.4, lookZ: -5 }, caption: () => phrase('scene.docks.open.b') },
      { at: 6.0, dur: 3.0, cam: { x: 27, y: 3.6, z: 2.2, lookX: 33.5, lookY: 0.6, lookZ: 7.6 }, caption: () => phrase('scene.docks.open.c') },
    ],
    end: {},
  },
  {
    id: 'docks-end',
    place: 'docks',
    story: 'docks',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.5, cam: { x: 24, y: 4.2, z: -7.5, lookX: 28.3, lookY: 0.4, lookZ: 0 }, caption: () => phrase('scene.docks.end.a') },
      { at: 3.5, dur: 3.5, cam: { x: 36, y: 6.5, z: 13, lookX: 33.6, lookY: 0.4, lookZ: 7.6 }, caption: () => phrase('scene.docks.end.b') },
    ],
    end: {},
  },
];
