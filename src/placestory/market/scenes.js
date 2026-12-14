// Market story scenes: "A Button for a Key" opening and ending.
// Data only: validated by test, executed by src/scenes/player.js.

import { addPhrases, phrase } from '../../clanphrases.js';

// The captions: the phrase table's lines for these scenes. They join the table when this chunk arrives (addPhrases), so the
// start-up download does not carry them (cutscenes design, section 4.3). Same text in both word sets: none has a series word.
export const LINES = Object.freeze({
  'scene.market.open.a': 'A busy little square.',
  'scene.market.open.b': 'A boy is waiting for his toy boat.',
  'scene.market.open.c': 'He has lost the key. Maybe the stalls can help.',
  'scene.market.end.a': 'The boy jumps for joy.',
  'scene.market.end.b': 'The little boat sails, flag up.',
});
addPhrases(LINES);


/** @type {import('../../types/placestory.d.ts').Scene[]} */
export const SCENES = [
  {
    id: 'market-open',
    place: 'market',
    story: 'market',
    when: 'open',
    bit: 0,
    skipTo: 'end',
    cast: {
      cat: { from: 'copy' },
      boy: { from: 'story', handle: 'boy' },
      boat: { from: 'story', handle: 'boat' },
    },
    shots: [
      {
        at: 0,
        dur: 3.0,
        cam: { x: 0.5, y: 4.2, z: 9.0, lookX: 3.8, lookY: 0.9, lookZ: 1.0 },
        action: { kind: 'sound', id: 'tick' },
        caption: () => phrase('scene.market.open.a'),
      },
      {
        at: 3.0,
        dur: 3.0,
        cam: { x: 6.4, y: 1.7, z: 3.6, lookX: 4.5, lookY: 0.8, lookZ: 1.2 },
        action: [
          { kind: 'face', who: 'boy', at: 'boat' },
          { kind: 'pose', who: 'boy', name: 'stand' },
        ],
        caption: () => phrase('scene.market.open.b'),
      },
      {
        at: 6.0,
        dur: 2.5,
        cam: { x: 5.6, y: 1.5, z: 3.0, lookX: 4.75, lookY: 0.5, lookZ: 1.55 },
        action: { kind: 'move', prop: 'boat', path: [
          { x: 4.75, z: 1.55 },
          { x: 4.9, z: 1.5 },
          { x: 4.75, z: 1.55 },
        ], arc: 0.04 },
      },
      {
        at: 8.5,
        dur: 2.5,
        cam: { x: 1.5, y: 1.4, z: 5.2, lookX: 4.3, lookY: 0.9, lookZ: 0.9 },
        action: [
          { kind: 'walk', who: 'cat', to: { x: 3.0, z: 2.4 }, speed: 1.4 },
          { kind: 'face', who: 'boy', at: 'cat' },
          { kind: 'sound', id: 'trill' },
        ],
        caption: () => phrase('scene.market.open.c'),
      },
    ],
    end: {
      cat: { x: 3.0, z: 2.4, yaw: -0.8 },
      boy: { x: 4.35, z: 0.9, yaw: 0.9 },
      boat: { x: 4.75, z: 1.55, yaw: 0.9 },
    },
  },
  {
    id: 'market-end',
    place: 'market',
    story: 'market',
    when: 'end',
    bit: 1,
    skipTo: 'end',
    cast: {
      cat: { from: 'copy' },
      boy: { from: 'story', handle: 'boy' },
      boat: { from: 'story', handle: 'boat' },
    },
    shots: [
      {
        at: 0,
        dur: 2.5,
        cam: { x: 6.0, y: 1.6, z: 3.4, lookX: 4.4, lookY: 0.9, lookZ: 1.0 },
        action: [
          { kind: 'face', who: 'boy', at: 'cat' },
          { kind: 'pose', who: 'boy', name: 'wave' },
          { kind: 'sound', id: 'trill' },
        ],
        caption: () => phrase('scene.market.end.a'),
      },
      {
        at: 2.5,
        dur: 3.5,
        cam: { x: 0.0, y: 3.4, z: 5.6, lookX: 0.0, lookY: 0.9, lookZ: 0.0 },
        action: { kind: 'move', prop: 'boat', path: { ring: { cx: 0, cz: 0, r: 2.2, from: 0.6, to: 6.9 } }, arc: 0.012 },
        caption: () => phrase('scene.market.end.b'),
      },
      {
        at: 6.0,
        dur: 2.0,
        cam: { x: 2.5, y: 1.3, z: 3.6, lookX: 4.35, lookY: 1.0, lookZ: 0.9 },
        action: [
          { kind: 'pose', who: 'boy', name: 'wave' },
          { kind: 'look', who: 'cat', at: 'boy' },
        ],
      },
    ],
    end: {
      cat: { x: 3.0, z: 2.4, yaw: -0.8 },
      boy: { x: 4.35, z: 0.9, yaw: 0.9 },
      boat: { ring: { cx: 0, cz: 0, r: 2.2, at: 6.9 } },
    },
  },
];
