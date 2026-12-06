import { describe, it, expect } from 'vitest';
import { startsQuiet, pageStartsQuiet } from '../src/devquiet.js';
import { createSettings } from '../src/settings.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
};
const CLAUDE_PANE = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Claude/7.37095.0 Chrome/156.0.807';
const SAFARI = 'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

describe('a development window starts quiet; real play never does', () => {
  it('reads the Claude app\'s browser pane, a driven page, the dev server and ?mute=1 as dev windows', () => {
    expect(startsQuiet({ userAgent: CLAUDE_PANE })).toBe(true);
    expect(startsQuiet({ userAgent: SAFARI, webdriver: true })).toBe(true);
    expect(startsQuiet({ userAgent: SAFARI, devServer: true })).toBe(true);
    expect(startsQuiet({ userAgent: SAFARI, search: '?area=family&mute=1' })).toBe(true);
  });

  it('plays in Safari on an iPad, on a Mac, in the app: no dev sign, no quiet', () => {
    expect(startsQuiet({ userAgent: SAFARI })).toBe(false);
    expect(startsQuiet({ userAgent: SAFARI, search: '?grow=1' })).toBe(false);
    expect(startsQuiet()).toBe(false);
    expect(pageStartsQuiet()).toBe(false); // under the tests: no browser, and the test mode is not the dev server
  });

  it('lets ?sound=1 play even in a dev window', () => {
    expect(startsQuiet({ userAgent: CLAUDE_PANE, search: '?sound=1' })).toBe(false);
    expect(startsQuiet({ devServer: true, search: '?mute=1&sound=1' })).toBe(false);
  });
});

describe('settings in a quiet window', () => {
  it('reads as muted without saving it, until her own first choice takes over and is kept', () => {
    const store = memory();
    const s = createSettings(store, { quiet: true });
    expect(s.get('muted')).toBe(true);
    expect(s.all().muted).toBe(true);
    s.set('volume', 0.5); // another setting: still quiet
    expect(s.get('muted')).toBe(true);
    expect(JSON.parse(store.m.get([...store.m.keys()][0])).muted).toBe(false); // nothing quiet was saved
    s.set('muted', false); // the M key or the Sound switch
    expect(s.get('muted')).toBe(false);
    expect(s.all().muted).toBe(false);
    // the M key flips what it reads: from a quiet start the first press turns sound on
    const t = createSettings(memory(), { quiet: true });
    t.set('muted', !t.get('muted'));
    expect(t.get('muted')).toBe(false);
  });

  it('leaves a normal window alone: the saved choice, as before', () => {
    const store = memory();
    const s = createSettings(store, { quiet: false });
    expect(s.get('muted')).toBe(false);
    s.set('muted', true);
    expect(createSettings(store, { quiet: false }).get('muted')).toBe(true);
    expect(createSettings(store).get('muted')).toBe(true); // the default under the tests: not quiet
  });
});
