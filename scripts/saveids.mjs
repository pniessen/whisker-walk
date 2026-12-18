#!/usr/bin/env node
// Records the accepted-id fingerprint of the current SAVE_FORMAT in test/fixtures/save-keys.json (test/saveids.test.js
// holds the game to it; docs/save-format.md). It only ever ADDS a missing entry, never overwrites one.
//   node scripts/saveids.mjs --write
import { readFileSync, writeFileSync } from 'node:fs';
import { SAVE_FORMAT } from '../src/saveformat.js';
import { acceptedIdSets, fingerprint } from '../test/helpers/saveids.js';

const FILE = new URL('../test/fixtures/save-keys.json', import.meta.url);
const fixture = JSON.parse(readFileSync(FILE, 'utf8'));
if (fixture.idSets?.[SAVE_FORMAT]) {
  console.log(`format ${SAVE_FORMAT} already has its fingerprint; an entry is never rewritten (a changed id set needs a new format)`);
} else if (!process.argv.includes('--write')) {
  console.log(`format ${SAVE_FORMAT} has no fingerprint yet: node scripts/saveids.mjs --write`);
} else {
  const sets = acceptedIdSets();
  (fixture.idSets ??= {})[SAVE_FORMAT] = { fingerprint: fingerprint(sets), sets };
  writeFileSync(FILE, `${JSON.stringify(fixture, null, 1)}\n`);
  console.log(`recorded format ${SAVE_FORMAT}`);
}
