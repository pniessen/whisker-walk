// The packed Board bundle keeps what the console's installer checks (web-pack, `no_sdk` and the white-screen check):
// some .js or .html names a Board SDK global, and the entry page uses bundle-relative URLs, never "/assets/...".
// Builds the Board mode into a temp folder (about a second), so the real config is what is tested.
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { build } from 'vite';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BOARD_MODE } from '../vite.config.js';

const SDK_MARKERS = ['window.BoardSDK', 'window.Harness', 'window.__board', 'window.boardTouch']; // web-pack's list (pack.mjs)
let out = '';
const files = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : [join(dir, n)]));

beforeAll(async () => {
  out = mkdtempSync(join(tmpdir(), 'ww-board-'));
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co'); vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key'); // the public Board build refuses to build without the cloud settings (vite.config.js)
  await build({ mode: BOARD_MODE, logLevel: 'silent', build: { outDir: out, emptyOutDir: true, reportCompressedSize: false } });
}, 120000);
afterAll(() => { vi.unstubAllEnvs(); if (out) rmSync(out, { recursive: true, force: true }); });

describe('packed Board bundle', () => {
  it('still names the Board SDK in some script (else the install fails with no_sdk)', () => {
    const js = files(out).filter((f) => /\.(js|html|htm)$/.test(f));
    expect(js.some((f) => { const t = readFileSync(f, 'utf8'); return SDK_MARKERS.some((m) => t.includes(m)); })).toBe(true);
  });
  it('the entry page loads its assets by relative paths', () => {
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    expect([...html.matchAll(/\b(?:src|href)\s*=\s*["'](\/[^"']*)["']/gi)].map((m) => m[1])).toEqual([]);
    expect(html).toMatch(/(?:src|href)="\.\/assets\//);
  });
  it('no stylesheet points at a root-absolute asset either', () => {
    for (const f of files(out).filter((x) => x.endsWith('.css'))) expect(readFileSync(f, 'utf8')).not.toMatch(/url\(\s*["']?\/(?!\/)/);
  });
}, 60000);
