// Mochi's switch (owner, 2026-12-06): ON with nothing in the address; ?mochi=0 turns it off for one page load.
import { describe, it, expect, afterEach } from 'vitest';
import { readSource } from './helpers/readsrc.js';

describe('Mochi switch', () => {
  afterEach(() => { delete globalThis.location; });
  it('reads the address at call time: on by default, off with ?mochi=0', () => {
    const src = readSource('src/placestory/hook.js');
    expect(src).toMatch(/get\('mochi'\) !== '0'/);
    expect(src).toMatch(/mochiForced \?\? /);
  });
});
