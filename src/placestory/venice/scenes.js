// The Bell Before Carnival: Venice's two cut scenes (cutscenes design, slice 4b; the design says Venice gets its scenes with its story).
// Data only: validated by test/venice.contract.test.js, played by src/scenes/player.js behind ?scenes=1. Camera moves and captions only:
// the bell, Baffo and the lamps do not move in a scene yet. Camera stops come from layout.js (STORY_BEAT_VIEWS, BELL_HOOK, GLASS_BELL_SPOT)
// and are checked in tools/verify/cutscenes-s4b.html. Italian words in the captions: Baffo and Carnival only (listed in the PR for the owner).
import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.venice.open.a': 'The square is quiet, and the glass bell is gone from its hook.',
  'scene.venice.open.b': 'An old grey cat, Baffo, waits by the empty hook.',
  'scene.venice.open.c': 'Before Carnival, the glassmaker must make a new bell.',
  'scene.venice.end.a': 'The glass bell rings across the lagoon.',
  'scene.venice.end.b': 'The lamps light up at dusk, across the water.',
});
addPhrases(LINES);

/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'venice-open',
    place: 'venice',
    story: 'venice',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.0, cam: { x: -4, y: 8, z: 26, lookX: 8, lookY: 1, lookZ: -4 }, caption: () => phrase('scene.venice.open.a') },
      { at: 4.0, dur: 4.0, cam: { x: 10, y: 2.8, z: -6, lookX: 16.9, lookY: 2, lookZ: -17 }, caption: () => phrase('scene.venice.open.b') },
      { at: 8.0, dur: 3.0, cam: { x: 18, y: 3.5, z: 0, lookX: 26, lookY: 1.2, lookZ: -13 }, caption: () => phrase('scene.venice.open.c') },
    ],
    end: {},
  },
  {
    id: 'venice-end',
    place: 'venice',
    story: 'venice',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {},
    shots: [
      { at: 0, dur: 4.5, cam: { x: 2, y: 4, z: 20, lookX: 20, lookY: 4, lookZ: -20 }, caption: () => phrase('scene.venice.end.a') },
      { at: 4.5, dur: 4.5, cam: { x: 4, y: 4, z: 12, lookX: 5, lookY: 1.5, lookZ: 10 }, caption: () => phrase('scene.venice.end.b') },
    ],
    end: {},
  },
];
