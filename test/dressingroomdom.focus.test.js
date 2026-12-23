// A keyboard or pad press re-renders Dress up, and its control is found again (applyFocus in src/ui/dressingroomdom.js):
// the ring must never be left off screen, so the found control is scrolled into view (nearest edge), focus first.
import { describe, it, expect } from 'vitest';
import { applyFocus } from '../src/ui/dressingroomdom.js';

describe('applyFocus', () => {
  it('focuses the twin without the browser\'s jump, then scrolls it to the nearest edge', () => {
    const calls = [];
    const el = { focus: (o) => calls.push(['focus', o]), scrollIntoView: (o) => calls.push(['scroll', o]) };
    const root = { querySelector: (q) => (q === '[data-dr-tint="0"]' ? el : null) };
    applyFocus(root, '[data-dr-tint="0"]', null);
    expect(calls).toEqual([['focus', { preventScroll: true }], ['scroll', { block: 'nearest', inline: 'nearest' }]]);
  });
  it('no twin, or one that is gone: nothing moves', () => {
    const root = { querySelector: () => null };
    expect(() => applyFocus(root, '[data-dr-shop-paint="x"]', null)).not.toThrow();
    expect(() => applyFocus(null, null, null)).not.toThrow();
  });
});
