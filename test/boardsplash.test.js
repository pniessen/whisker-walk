// The Board build's boot splash names the edition from the first frame; every other build's page is untouched.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { applyBoardSplash, BOARD_SPLASH_LINE, BOARD_MODE, BOARD_FAMILY_MODE, IOS_MODE, FAMILY_MODE } from '../vite.config.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

describe('Board splash line', () => {
  it('the Board modes add the line after the save-filled edition line', () => {
    for (const mode of [BOARD_MODE, BOARD_FAMILY_MODE]) {
      const out = applyBoardSplash(html, { mode });
      expect(out).toContain(`>${BOARD_SPLASH_LINE}</div>`);
      expect(out.indexOf('<div class="splash-edition"></div>')).toBeLessThan(out.indexOf(BOARD_SPLASH_LINE));
    }
    expect(BOARD_SPLASH_LINE).toBe('Board edition');
  });
  it('web, iOS, family and dev pages are byte-for-byte unchanged', () => {
    for (const mode of ['', 'production', 'development', IOS_MODE, FAMILY_MODE]) {
      expect(applyBoardSplash(html, { mode })).toBe(html);
    }
  });
});
