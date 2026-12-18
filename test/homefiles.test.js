import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { HOME_FILES, readSource } from './helpers/readsrc.js';

const onDisk = readdirSync('src/ui').filter((f) => /^home.*\.js$/.test(f)).map((f) => f.slice(0, -3));

describe('home screen source files', () => {
  it('HOME_FILES reads every src/ui/home*.js file (and the named extras)', () => {
    for (const f of onDisk) expect(HOME_FILES).toContain(f);
    for (const f of ['homebase', 'homebasestate', 'homebaseclick', 'hometogetherclick', 'homesettingsclick']) expect(HOME_FILES).toContain(f);
  });

  it('every H.name used in the home files is registered by some part (Object.assign(H, { ... }))', () => {
    const src = HOME_FILES.map((f) => readSource(`src/ui/${f}.js`)).join('\n');
    const registered = new Set();
    for (const m of src.matchAll(/Object\.assign\(H, \{([^}]*)\}\)/g)) {
      for (const n of m[1].split(',').map((x) => x.trim()).filter(Boolean)) registered.add(n.split(':')[0].trim());
    }
    expect(registered.size).toBeGreaterThan(40);
    const used = new Set([...src.matchAll(/\bH\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
    const missing = [...used].filter((n) => !registered.has(n));
    expect(missing).toEqual([]);
  });
});
