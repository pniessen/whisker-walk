// The Magpie's Stash: the Rooftops' two cut scenes (cutscenes design, slice 4b). Data only: validated by test/roofs.contract.test.js,
// played by src/scenes/player.js behind ?scenes=1. Camera moves and captions only: the magpie does not fly in a scene yet.
// Camera stops are framed against spots.js (NEST, LANTERN, TOWER_PERCH) and checked in tools/verify/cutscenes-s4b.html.
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.roofs.open.a': 'The pigeons’ bell has gone missing.',
  'scene.roofs.open.b': 'A magpie has taken it up to her nest on the lantern roof.',
  'scene.roofs.open.c': 'A bright scrap of foil, or a long leap, may lure her away.',
  'scene.roofs.end.a': 'The bell is home, and the pigeons can ring it again.',
  'scene.roofs.end.b': 'The little weathercock is back on top of the tower.',
});
addPhrases(LINES);

/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'roofs-open',
    place: 'roofs',
    story: 'roofs',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.0, cam: { x: -4, y: 22, z: 24, lookX: -20, lookY: 11, lookZ: -34 }, caption: () => phrase('scene.roofs.open.a') },
      { at: 4.0, dur: 4.0, cam: { x: -6, y: 19, z: -14, lookX: -18.2, lookY: 12.6, lookZ: -33.4 }, caption: () => phrase('scene.roofs.open.b') },
      { at: 8.0, dur: 4.0, cam: { x: -12, y: 13.4, z: -26, lookX: -19, lookY: 13.2, lookZ: -33 }, caption: () => phrase('scene.roofs.open.c') },
    ],
    end: {},
  },
  {
    id: 'roofs-end',
    place: 'roofs',
    story: 'roofs',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.5, cam: { x: 14, y: 13, z: 2, lookX: 25.2, lookY: 15, lookZ: -17 }, caption: () => phrase('scene.roofs.end.a') },
      { at: 4.5, dur: 4.5, cam: { x: 30, y: 20, z: -4, lookX: 25.2, lookY: 17.6, lookZ: -17 }, caption: () => phrase('scene.roofs.end.b') },
    ],
    end: {},
  },
];
