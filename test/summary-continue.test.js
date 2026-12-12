import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';

// A long first-walk summary scrolls inside its panel (.screen-panel has
// max-height and overflow-y: auto), and Continue used to sit at the end of
// that scroll, below the fold. It must stay stuck to the panel's bottom.
describe('summary Continue stays in view', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  const rule = /\.summary-card \.primary \{([^}]*)\}/.exec(css)?.[1] ?? '';
  it('is sticky near the bottom of the scrolling panel', () => {
    expect(rule).toMatch(/position:\s*sticky/);
    expect(rule).toMatch(/bottom:\s*\d+px/);
  });
  it('the panel it sticks in does scroll, and walk.js puts the button inside it', () => {
    expect(css).toMatch(/\.screen-panel \{[^}]*overflow-y:\s*auto/);
    const walk = readSource('src/game/walk.js');
    expect(walk.indexOf('btn-summary-continue')).toBeGreaterThan(walk.indexOf('screen-panel summary-panel'));
  });
});
