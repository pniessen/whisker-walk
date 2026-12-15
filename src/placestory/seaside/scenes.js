// The Driftwood Raft: the Seaside's cut scene (cutscenes design, slice 4b). Data only: validated by test/seaside.contract.test.js,
// played by src/scenes/player.js behind ?scenes=1. Camera moves and captions only: the planks and the sand do not move in a scene yet.
// There is no ending scene: the story (slice 1) has no finish yet, so its end is not a camera-ready moment (cutscenes design, section 3.3).
// Camera stops come from layout.js (RAFT, SANDBAR, PLANKS) and are checked in tools/verify/cutscenes-s4b.html.
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.seaside.open.a': 'Out past the pier, something glints on a sandbar.',
  'scene.seaside.open.b': 'An old raft lies half buried on the south beach.',
  'scene.seaside.open.c': 'Three driftwood planks wait at the tide line.',
});
addPhrases(LINES);

/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'seaside-open',
    place: 'seaside',
    story: 'seaside',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 3.5, cam: { x: 20.5, y: 3.2, z: -32.5, lookX: 52, lookY: 0.5, lookZ: -14 }, caption: () => phrase('scene.seaside.open.a') },
      { at: 3.5, dur: 3.5, cam: { x: 17, y: 4.5, z: -22, lookX: 23.5, lookY: 0, lookZ: -30.5 }, caption: () => phrase('scene.seaside.open.b') },
      { at: 7.0, dur: 3.0, cam: { x: 15, y: 4.5, z: 5, lookX: 23.6, lookY: 0, lookZ: 11 }, caption: () => phrase('scene.seaside.open.c') },
    ],
    end: {},
  },
];
