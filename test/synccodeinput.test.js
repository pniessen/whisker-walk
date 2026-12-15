import { describe, expect, it } from 'vitest';
import { readSource } from './helpers/readsrc.js';

// The code boxes (Load cat, the hop code, Add a friend by code) share .sync-code-input.
// A finger needs 44 px (docs/phone-hud-proposal.md), and under 16px iOS Safari zooms on focus.
const css = readSource('src/style.css');

describe('the code boxes', () => {
  it('are at least 44 px tall, with 16px text', () => {
    const rule = /\n\.sync-code-input \{([^}]*)\}/.exec(css);
    expect(rule).not.toBeNull();
    expect(rule[1]).toMatch(/min-height:\s*44px/);
    expect(rule[1]).toMatch(/font-size:\s*16px/);
  });

  it('are never wider than their row', () => {
    expect(css).toMatch(/\n\.sync-code-input \{[^}]*max-width: 100%[^}]*box-sizing: border-box/);
  });
});
