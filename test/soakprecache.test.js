import { describe, it, expect, beforeAll } from 'vitest';
import { realBuild } from './helpers/realbuild.js';
import { precacheManifest } from '../scripts/precache.mjs';

describe('the soak seam stays out of the service-worker precache', () => {
  it('by name: assets/soakseam-*.js is dropped, everything else under assets/ stays', () => {
    const m = precacheManifest(['assets/index-a.js', 'assets/soakseam-D84j5OdC.js', 'assets/reef-b.js', 'index.html', 'sw.js']);
    expect(m.files).toEqual(['assets/index-a.js', 'assets/reef-b.js']);
    expect(JSON.stringify(m)).not.toContain('soakseam');
  });
});

describe('the real website build', () => {
  let b;
  beforeAll(async () => { b = await realBuild('production'); }, 600_000);

  it('still builds the seam as its own lazy chunk, but precache.json does not list it', () => {
    const seam = b.chunks.find((c) => /^assets\/soakseam-.*\.js$/.test(c.fileName));
    expect(seam, 'the soak seam chunk').toBeTruthy();
    const entry = Object.values(b.manifest).find((e) => e.src === 'src/soakseam.js' || e.file === seam.fileName);
    expect(entry?.isDynamicEntry).toBe(true);
    const pre = JSON.parse(String(b.files.get('precache.json').source));
    expect(pre.files.length).toBeGreaterThan(10);
    expect(pre.files.some((f) => f.includes('soakseam'))).toBe(false);
    expect(pre.files).toContain(pre.files.find((f) => /^assets\/index-/.test(f)));
  });
});
