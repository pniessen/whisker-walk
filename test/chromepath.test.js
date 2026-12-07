import { describe, it, expect } from 'vitest';
import { pickChrome, APP_CHROME, SHELL_CHROME } from '../scripts/chromepath.mjs';

describe('pickChrome: which Chrome the picture scripts start', () => {
  it('takes $WW_CHROME first', () => {
    expect(pickChrome({ WW_CHROME: '/x/chrome' }, () => true)).toBe('/x/chrome');
  });
  it('prefers the headless shell when it is there (no Dock icon on a Mac)', () => {
    expect(pickChrome({}, (p) => p === SHELL_CHROME)).toBe(SHELL_CHROME);
  });
  it('falls back to the installed Google Chrome', () => {
    expect(pickChrome({}, () => false)).toBe(APP_CHROME);
  });
});
