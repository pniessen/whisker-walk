// A save the loader rewrites (an older one, or one a sanitiser mended) is written back at once, during createProgression.
// That write used to reach `api.onSaved` before `api` existed: the save was on disk, but the page logged "could not write
// save", lit the error badge, and told a grown-up the device's save had failed (found by the bigger shop's check, 2026-12-23).
import { describe, it, expect, vi } from 'vitest';
import { createProgression } from '../src/progression.js';
import { memoryStorage } from './helpers/storage.js';
import { buildSeedSave } from '../scripts/soak/save.mjs';

describe('a save rewritten on load', () => {
  it('is written without a false "could not write save"', () => {
    const storage = memoryStorage({}, { removeItem: true });
    storage.setItem('whisker-walk-save', JSON.stringify({ ...buildSeedSave({ place: 'neighborhood', cat: 'tabby' }), points: 120, lifetimePoints: 120 }));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const p = createProgression(/** @type {any} */ (storage));
    const failed = warn.mock.calls.filter((c) => String(c[0]).includes('could not write save'));
    warn.mockRestore();
    expect(failed).toEqual([]);
    expect(p.saveWriteFailed).toBe(false);
    expect(JSON.parse(storage.getItem('whisker-walk-save') || '{}').points).toBe(120);
  });
  it('still tells the loading screen about later writes', () => {
    const storage = memoryStorage({}, { removeItem: true });
    const p = createProgression(/** @type {any} */ (storage));
    const seen = [];
    p.onSaved = (s) => seen.push(s.points);
    p.addPoints?.(5) ?? p.save?.();
    expect(seen.length).toBeGreaterThan(0);
  });
});
