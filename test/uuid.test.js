import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { newUuid } from '../src/uuid.js';

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('newUuid: an id on any page, secure or not', () => {
  it('uses the platform randomUUID where the page has it', () => {
    expect(newUuid({ randomUUID: () => 'from-the-platform' })).toBe('from-the-platform');
  });

  it('makes a version 4 id from getRandomValues on a plain-http page (no randomUUID there)', () => {
    let calls = 0;
    const insecure = { getRandomValues: (a) => { calls++; for (let i = 0; i < a.length; i++) a[i] = (i * 37 + 11) & 255; return a; } };
    const id = newUuid(insecure);
    expect(id).toMatch(V4);
    expect(calls).toBe(1);
  });

  it('still makes one with no crypto at all, and never the same twice', () => {
    const ids = new Set(Array.from({ length: 200 }, () => newUuid(null)));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(id).toMatch(V4);
    expect(newUuid()).toMatch(V4); // the real platform
  });

  it('is what the game uses for every id and secret: no file calls crypto.randomUUID directly', () => {
    for (const f of ['src/catkey.js', 'src/cloud.js', 'src/game/cloudsync.js']) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/crypto\.randomUUID\(\)/);
    }
  });
});
