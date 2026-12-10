// A fingerprint of every id set the save sanitizer accepts, per SAVE_FORMAT (test/fixtures/save-keys.json "idSets").
// An older build drops an id it does not know and can push that smaller save over the cloud one; only a higher
// format stops it (docs/save-format.md). So a changed id set without a new format entry fails here.
// A new entry is written by: node scripts/saveids.mjs --write (it never overwrites one).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SAVE_FORMAT } from '../src/saveformat.js';
import { acceptedIdSets, fingerprint } from './helpers/saveids.js';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/save-keys.json', import.meta.url), 'utf8'));
const now = acceptedIdSets();
const HOW = 'raise SAVE_FORMAT in src/saveformat.js, add its key list to test/fixtures/save-keys.json, then run node scripts/saveids.mjs --write (docs/save-format.md). Never edit an older entry';
const changes = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])].flatMap((set) => {
  const had = before[set] ?? [], has = after[set] ?? [];
  const added = has.filter((id) => !had.includes(id)), gone = had.filter((id) => !has.includes(id));
  return added.length || gone.length ? [`${set}:${added.length ? ` added ${added.join(', ')}` : ''}${gone.length ? ` removed ${gone.join(', ')}` : ''}`] : [];
});

describe('the ids a save may hold, per format', () => {
  const entry = fixture.idSets?.[SAVE_FORMAT];
  it('SAVE_FORMAT has its fingerprint', () => {
    expect(entry, `no accepted-id fingerprint for format ${SAVE_FORMAT}: node scripts/saveids.mjs --write`).toBeTruthy();
  });
  it('the accepted id sets are the ones recorded for SAVE_FORMAT: a new id needs a format step', () => {
    expect(changes(entry.sets, now), `the sanitizer's accepted ids changed since format ${SAVE_FORMAT}: ${HOW}`).toEqual([]);
    expect(fingerprint(now)).toBe(entry.fingerprint);
  });
  it('every recorded entry still matches its own fingerprint', () => {
    for (const [format, e] of Object.entries(fixture.idSets)) expect(fingerprint(e.sets), `format ${format}'s id lists were edited: ${HOW}`).toBe(e.fingerprint);
  });
  it('no set is empty (an empty one would pin nothing)', () => {
    expect(Object.keys(now).filter((k) => now[k].length === 0)).toEqual([]);
  });
  it('names the set and the ids that changed', () => {
    expect(changes({ a: ['x', 'y'] }, { a: ['x', 'z'], b: ['q'] })).toEqual(['a: added z removed y', 'b: added q']);
  });
});
