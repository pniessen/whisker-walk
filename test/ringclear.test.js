import { describe, it, expect } from 'vitest';
import { ringBox } from '../src/ui/guidebubble.js';
import { readSource } from './helpers/readsrc.js';

// The photo ring (hints.js 'photo') sat over the meow button above it. Geometry measured in headless Chrome
// at 390x844: meow 318,634 56x56 with its word to y 698; photo 318,700 56x56 with its word to y 764.
describe('a ring never covers a neighbouring button', () => {
  const meow = { left: 318, right: 374, top: 634, bottom: 704, solid: { left: 318, right: 374, top: 634, bottom: 698 } };
  const page = { width: 390, height: 844 };
  it('the photo ring stops below the meow button and its word, grown or not', () => {
    for (const pad of [7, 16]) {
      const b = ringBox({ left: 318, top: 700, width: 56, height: 64 }, page, pad, [meow]);
      expect(b.top).toBeGreaterThan(698);
    }
  });
  it('a ring with nothing beside it is unchanged', () => {
    const b = ringBox({ left: 100, top: 300, width: 56, height: 56 }, page, 7, []);
    expect([b.left, b.top, b.width, b.height]).toEqual([93, 293, 70, 70]);
  });
  it('placeRing hands every neighbour\'s real button-and-word box to ringBox', () => {
    const src = readSource('src/ui/guidebubble.js');
    expect(src).toMatch(/solid: \{ left: o\.left/);
    expect(src).toMatch(/ringBox\(r, /);
  });
});
