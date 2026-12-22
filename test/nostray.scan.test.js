import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// A stray `sed -i -e` copy full of merge markers once landed on main (nextjobwords.js-e, 12-21).
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 })
  .split('\0').filter((f) => f && existsSync(join(root, f)));
const backup = /(\.[a-z]+-e|\.orig|\.rej|\.bak|~)$/i;
const marker = /^(<{7}|>{7}) /m;
const text = /\.(m?js|ts|json|md|html|css|yml|sh|swift|sql|txt)(-e)?$/i;

describe('no leftovers from editing or merging', () => {
  it('tracks no backup or reject files', () => {
    expect(tracked.filter((f) => backup.test(f))).toEqual([]);
  });
  it('has no merge conflict markers in any tracked text file', () => {
    expect(tracked.filter((f) => text.test(f) && marker.test(readFileSync(join(root, f), 'utf8')))).toEqual([]);
  });
});
