import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import config, { applyBuildStamp, buildStamp } from '../vite.config.js';
import { BUILD_STAMP } from '../src/buildstamp.js';
import { precacheManifest, stampServiceWorker } from '../scripts/precache.mjs';

// sw.js is a classic script, so the pure decisions are read out of the real
// file between its markers rather than mirrored. The worker's events are
// covered by test/swprecache.test.js.
const src = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const block = src.split('// prune:start')[1].split('// prune:end')[0];
const { KEEP_BUILDS, precacheUrls, buildsToDrop, assetsToPrune, htmlAssetUrls } = new Function(
  `${block}; return { KEEP_BUILDS, precacheUrls, buildsToDrop, assetsToPrune, htmlAssetUrls };`
)();

const SCOPE = 'https://x.test/whisker-walk/';
const a = (n) => `${SCOPE}assets/f${n}-abc.js`;

describe('service worker pruning', () => {
  it('keeps at least two builds, so a page open across a deploy still has its files', () => {
    expect(KEEP_BUILDS).toBeGreaterThanOrEqual(2);
  });
  it('drops only /assets/ files outside the kept builds', () => {
    expect(assetsToPrune([a(1), a(2), a(3)], [a(2)])).toEqual([a(1), a(3)]);
    expect(assetsToPrune([a(1), a(2)], [a(1), a(2)])).toEqual([]);
  });
  it('never touches shell, pictures, sounds or build lists', () => {
    const keep = [SCOPE, `${SCOPE}index.html`, `${SCOPE}places/a.png`, `${SCOPE}sounds/x.mp3`, `${SCOPE}__builds/abc`];
    expect(assetsToPrune([...keep, a(1)], [])).toEqual([a(1)]);
  });
  it('drops the oldest build lists beyond the cap, in order', () => {
    expect(buildsToDrop(['b1', 'b2', 'b3', 'b4', 'b5'], 3)).toEqual(['b1', 'b2']);
    expect(buildsToDrop(['b1', 'b2'], 3)).toEqual([]);
    expect(buildsToDrop([], 3)).toEqual([]);
  });
  it('turns a list into absolute asset URLs, ignoring anything outside assets/', () => {
    expect(precacheUrls({ build: 'x', files: ['assets/a.js', 'index.html', '../sw.js', 'assets/b.css'] }, SCOPE)).toEqual([
      `${SCOPE}assets/a.js`,
      `${SCOPE}assets/b.css`,
    ]);
  });
  it('a malformed list gives no URLs', () => {
    for (const bad of [null, undefined, 'x', 42, {}, { files: 'assets/a.js' }, { files: [1, null, {}] }]) {
      expect(precacheUrls(bad, SCOPE)).toEqual([]);
    }
  });
});

describe('the files a cached page names', () => {
  // The markup Vite writes into dist/index.html for the start-up files.
  const VITE = `<!doctype html>
<html lang="en">
  <head>
    <link rel="icon" href="/whisker-walk/icon.svg">
    <link rel="manifest" href="/whisker-walk/manifest.webmanifest">
    <script type="module" crossorigin src="/whisker-walk/assets/index-BukdHk_-.js"></script>
    <link rel="modulepreload" crossorigin href="/whisker-walk/assets/ground-ZvVVexJe.js">
    <link rel="stylesheet" crossorigin href="/whisker-walk/assets/index-CSy_qVW7.css">
  </head>
  <body><a href="https://example.com/assets/x.js">x</a></body>
</html>`;
  it("finds the entry script, every modulepreload and the stylesheet, as absolute URLs", () => {
    expect(htmlAssetUrls(VITE, SCOPE)).toEqual([
      `${SCOPE}assets/index-BukdHk_-.js`,
      `${SCOPE}assets/ground-ZvVVexJe.js`,
      `${SCOPE}assets/index-CSy_qVW7.css`,
    ]);
  });
  it('resolves relative paths against the page and ignores anything outside assets/ or off this site', () => {
    expect(htmlAssetUrls(`<script src='./assets/a.js'></script><img src="places/p.png"><link href="//cdn.test/assets/b.css">`, `${SCOPE}index.html`)).toEqual([
      `${SCOPE}assets/a.js`,
    ]);
  });
  it('a page that is not text, or names nothing, gives no URLs', () => {
    for (const bad of [null, undefined, 42, {}, '', 'not html', '<a href="http://[bad">x</a>']) expect(htmlAssetUrls(bad, SCOPE)).toEqual([]);
  });
});

describe('the shipped sw.js carries its build', () => {
  it('stamps the build id from precache.json and keeps the worker otherwise unchanged', () => {
    const { build } = precacheManifest(['assets/a.js']);
    const out = stampServiceWorker(src, build);
    expect(out).toContain(build);
    expect(out.endsWith(src)).toBe(true);
  });
  it('two different file lists give different sw.js bytes', () => {
    const one = stampServiceWorker(src, precacheManifest(['assets/a-1.js']).build);
    const two = stampServiceWorker(src, precacheManifest(['assets/a-2.js']).build);
    expect(one).not.toEqual(two);
  });
});

describe('build stamp', () => {
  it('is sha and UTC date', () => {
    expect(buildStamp(new Date('2026-11-11T23:59:00Z'))).toMatch(/^([0-9a-f]{7,}\+?|dev) · 2026-11-11$/);
  });
  it("is 'dev' without a built page", () => {
    expect(BUILD_STAMP).toBe('dev');
  });
  it('is read from the page the build writes', async () => {
    const html = applyBuildStamp('<head>\n  </head>', 'abc1234+ · 2026-11-11');
    const content = html.match(/<meta name="build-stamp" content="([^"]*)" \/>\n  <\/head>/)?.[1];
    const querySelector = (q) => (q === 'meta[name="build-stamp"]' ? { getAttribute: () => content } : null);
    vi.stubGlobal('document', { querySelector });
    try {
      vi.resetModules();
      expect((await import('../src/buildstamp.js')).BUILD_STAMP).toBe('abc1234+ · 2026-11-11');
    } finally {
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });
  // A stamp in a chunk renames it, and every chunk that imports it, on every deploy.
  it('is never compiled into a chunk', () => {
    for (const mode of ['production', 'ios', 'family', 'board', 'board-family']) {
      const { define, plugins } = config({ command: 'build', mode });
      const page = plugins.find((p) => p.name === 'csp-policy').transformIndexHtml.handler('<head></head>');
      expect(page).toContain(`content="${buildStamp()}"`);
      expect(Object.keys(define).join()).not.toMatch(/STAMP/);
      expect(Object.values(define).join()).not.toContain(new Date().toISOString().slice(0, 10));
    }
    const root = new URL('../src/', import.meta.url);
    const code = readdirSync(root, { recursive: true }).filter((f) => /\.[jt]s$/.test(String(f)));
    expect(code.filter((f) => readFileSync(new URL(String(f), root), 'utf8').includes('__BUILD_STAMP__'))).toEqual([]);
  });
});
