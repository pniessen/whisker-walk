import { describe, it, expect } from 'vitest';
import { staleTouches, STALE_MS } from '../src/board/stuck.js';

const live = (...pairs) => new Map(pairs.map(([id, since]) => [id, { since }]));

describe('Board stuck touches', () => {
  it('ends nothing while the glass still shows a finger', () => {
    expect(staleTouches(live([1, 0]), 5000, 5000 - STALE_MS + 1)).toEqual([]);
  });

  it('ends a held finger once the glass has been empty long enough (the system menu took it)', () => {
    expect(staleTouches(live([1, 0], [2, 100]), 5000, 5000 - STALE_MS)).toEqual([1, 2]);
  });

  it('never ends a touch that has only just started: the page can hear of it before the feed does', () => {
    expect(staleTouches(live([7, 4900]), 5000, -Infinity)).toEqual([]);
    expect(staleTouches(live([7, 4700]), 5000, -Infinity)).toEqual([7]);
  });

  it('ends nothing when the game holds no finger', () => {
    expect(staleTouches(new Map(), 5000, -Infinity)).toEqual([]);
  });

  // Owner report (Gorge): the joystick dropped while held. A feed that sends nothing while a finger is held still is
  // not an empty glass; only a frame that shows no finger is.
  it('never ends a touch on a quiet feed, only after the feed has shown an empty glass', () => {
    expect(staleTouches(live([1, 0]), 5000, 1000, STALE_MS, false)).toEqual([]);
    expect(staleTouches(live([1, 0]), 5000, 1000, STALE_MS, true)).toEqual([1]);
  });
});
