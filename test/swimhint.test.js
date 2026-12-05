// THE WATER HINT (seen on screen, 2026-12-05): a cat without Sea Legs, paddling in the shallows, was told "You can swim!". The line now goes by what the
// walking cat can really do (player.canSwim, set once at the walk's start), in both word sets and on touch and keys.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createPlayer } from '../src/player.js';
import { createTips } from '../src/game/tips.js';
import { line } from '../src/tutorialwords.js';
import { bus } from '../src/events.js';
import { stubCanvasDocument } from './helpers/canvas.js';
import { withOffWords } from './helpers/offwords.js';

stubCanvasDocument({ pointerLock: true });

function shownFor(canSwim, touch) {
  let text = null;
  const tips = createTips({
    player: { canSwim }, progression: { state: { walks: {}, tutorial: { hints: {} } }, countHint() {} }, settings: { get: () => true }, hud: {},
    getIsTouch: () => touch, bubble: { hint: (t) => { text = t; }, update() {} },
  });
  tips.begin({ areaId: 'park' });
  bus.emit('tip', { id: 'swim' });
  const said = text;
  tips.end();
  return said;
}

describe('the water hint', () => {
  it('the player says whether this cat can swim', () => {
    const player = createPlayer(new THREE.PerspectiveCamera(), { addEventListener() {} });
    expect(player.canSwim).toBe(false);
    player.setSwim(true);
    expect(player.canSwim).toBe(true);
  });
  for (const touch of [true, false]) {
    it(`is true for each cat (${touch ? 'touch' : 'keys'})`, () => {
      expect(shownFor(true, touch)).toBe('You can swim! Walk to the bank to climb out.');
      expect(shownFor(false, touch)).toBe('You can paddle here! Deep water needs Sea Legs.');
    });
  }
  it('says the same in the other word set', () => {
    withOffWords(() => expect(line('hint.swim.paddle', { touch: true })).toBe('You can paddle here! Deep water needs Sea Legs.'));
  });
});
