import { readFileSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import { precacheManifest, stampServiceWorker } from './scripts/precache.mjs';
import { HEAVY_TESTS, HeavyFirst } from './test/heavy.js';
import { cloudProblem } from './ios/refresh-lib.mjs';

// The iOS app (ios/) bundles its own copy of the game: `npm run build:ios`
// builds with this mode into ios/web, which the Xcode project copies into the
// app. It uses a relative base because the app serves the files from its own
// URL scheme, not from /whisker-walk/.
export const IOS_MODE = 'ios';
export const IOS_OUT_DIR = 'ios/web';

// The app does not need the offline service worker (src/swpolicy.js never
// registers it in the app).
const IOS_PRUNE = ['sw.js', '.vite'];

// The private family edition (docs/superpowers/specs/2026-11-22-family-home-design.md) is a separate
// build of the same game: `npm run build:family` builds with this mode into dist-family/, with a relative
// base (it is opened from a folder or a private host, never /whisker-walk/) and `__PRIVATE_FAMILY__`
// true. Every other mode defines it false, so the public bundle drops everything behind it.
export const FAMILY_MODE = 'family';
export const FAMILY_OUT_DIR = 'dist-family';

// The Board console build (trial): `npm run build:board` builds into dist-board/ with a relative base (the
// console serves the app from its bundle root) and no service worker; `npm run pack:board` zips it for the
// console with web-pack. Only this mode loads src/board/ (the Board SDK), so other builds are unchanged.
export const BOARD_MODE = 'board';
export const BOARD_OUT_DIR = 'dist-board';
// The Board build of the private family edition (both at once): `npm run build:board-family`, into dist-board-family/.
// Only with the private submodule checked out does it hold the family's house (docs/family-private.md).
export const BOARD_FAMILY_MODE = 'board-family';
export const BOARD_FAMILY_OUT_DIR = 'dist-board-family';
const isBoard = (mode) => mode === BOARD_MODE || mode === BOARD_FAMILY_MODE;
const isFamily = (mode) => mode === FAMILY_MODE || mode === BOARD_FAMILY_MODE;

// Lists every file under assets/ for the service worker (website build only),
// and ships sw.js stamped with the same build id so every deploy installs a
// new worker. Vite copies public/ into the out dir before the bundle is
// written (renderStart), so this emitted sw.js replaces the plain copy.
function precacheList() {
  let publicDir;
  return {
    name: 'precache-list',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle(_, bundle) {
      const manifest = precacheManifest(Object.keys(bundle));
      this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify(manifest) });
      const sw = readFileSync(join(publicDir, 'sw.js'), 'utf8');
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: stampServiceWorker(sw, manifest.build) });
    },
  };
}

// The page's Content-Security-Policy is the <meta> in index.html (docs/csp.md). Two things in it cannot be
// written down in the source file, so the build fixes them up: the sha256 of the inline boot-splash script
// (so editing that script cannot leave a stale hash that silently blocks it), and the Supabase origin, which
// is only known from VITE_SUPABASE_URL at build time (https for fetch, wss for realtime). The family build
// never makes a cloud client (src/net.js): it gets the https origin alone, for the play and speed reports
// (src/logsend.js, docs/csp.md "The family build"), and no wss. The iOS app serves the page from
// whiskerwalk://app/ (ios/WhiskerWalk/AppScheme.swift): 'self' should already match that, and the origin is
// named as well so a WebKit that reads 'self' strictly for a custom scheme cannot blank the app.
export const IOS_ORIGIN = 'whiskerwalk://app';
export function applyCsp(html, { mode = '', env = {} } = {}) {
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  return html.replace(/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/, (_, a, policy, c) => {
    let out = policy.replace(/(script-src [^;]*?)(?: 'sha256-[^']*')+/, `$1 ${inline.join(' ')}`);
    const cloud = String(env.VITE_SUPABASE_URL || '').trim();
    if (cloud) {
      const u = new URL(cloud); // a malformed URL fails the build here, not silently in the player's browser
      const realtime = isFamily(mode) ? '' : ` ${u.protocol === 'http:' ? 'ws:' : 'wss:'}//${u.host}`; // family: reports only
      out = out.replace(/(connect-src [^;]*)/, `$1 ${u.origin}${realtime}`);
    }
    if (mode === IOS_MODE) out = out.replace(/'self'/g, `'self' ${IOS_ORIGIN}`);
    return a + out + c;
  });
}

// The Board build's splash says so from the first frame: one more line under the save-filled edition line
// (a separate element, so showEditionTitle in src/ui/homebase.js, which takes the first .splash-edition, never
// touches it). It reuses .splash-edition's look and the TV scaling in src/tv/tv.css. Other modes get the page unchanged.
export const BOARD_SPLASH_LINE = 'Board edition';
export function applyBoardSplash(html, { mode = '' } = {}) {
  if (!isBoard(mode)) return html;
  return html.replace('<div class="splash-edition"></div>', `<div class="splash-edition"></div>\n          <div class="splash-board splash-edition" style="opacity:0.85">${BOARD_SPLASH_LINE}</div>`);
}

function cspPolicy(mode) {
  let env = {};
  const stamp = buildStamp();
  return {
    name: 'csp-policy', // the page's build-time edits: the build stamp and the Board splash line too
    configResolved(config) {
      env = config.env;
    },
    transformIndexHtml: { order: 'post', handler: (html) => applyCsp(applyBoardSplash(applyBuildStamp(html, stamp), { mode }), { mode, env }) },
  };
}

// The public Board build must carry the cloud settings (like the iOS refresh): without them the Menu has no
// "My cat" tile and a cloud save code cannot be entered. board-family leaves the cloud out on purpose.
export function boardCloudProblem(mode, env) {
  return mode === BOARD_MODE ? cloudProblem(env) : null;
}

function boardCloudGuard(mode) {
  return {
    name: 'board-cloud-guard',
    configResolved(config) {
      const problem = config.command === 'build' ? boardCloudProblem(mode, config.env) : null;
      if (problem) throw new Error(`Board build refused: ${problem}. Copy .env.local into the repo root, then run npm run build:board again.`);
    },
  };
}

function iosPrune(outDir = IOS_OUT_DIR, name = 'ios-prune') {
  return {
    name,
    closeBundle() {
      for (const file of IOS_PRUNE) rmSync(join(outDir, file), { force: true, recursive: true });
    },
  };
}

// Which build is a child on? Short commit sha (+ if the tree has uncommitted
// changes) and the UTC build date, shown in Game settings. Computed once at
// config time, so it is the same for `vite`, `vite build` and `--mode ios`; a
// shallow CI checkout still has HEAD. Without git (or outside a repo) the
// build must not fail, so it falls back to 'dev'. It goes into the page, never
// into the code (no `define`): a chunk holding it would be renamed by every
// deploy, and so would every chunk that imports that one.
export function buildStamp(now = new Date()) {
  let sha = 'dev';
  try {
    const run = (cmd) => execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    sha = run('git rev-parse --short HEAD') || 'dev';
    if (sha !== 'dev' && run('git status --porcelain')) sha += '+';
  } catch {
    /* no git: keep whatever we have */
  }
  return `${sha} · ${now.toISOString().slice(0, 10)}`;
}

// src/buildstamp.js reads this <meta> from the page at run time.
export function applyBuildStamp(html, stamp) {
  return html.replace('</head>', `  <meta name="build-stamp" content="${stamp}" />\n  </head>`);
}

// "The Dad Show" signs (src/world/dadshow.js): on unless features/editions.json turns the `dadShowSigns` line off for the edition built.
export function dadShowSigns(mode) {
  const { entries } = JSON.parse(readFileSync(new URL('./features/editions.json', import.meta.url), 'utf8'));
  const status = entries.find((e) => e.id === 'dadShowSigns').status;
  const editions = mode === IOS_MODE ? ['ios'] : isBoard(mode) || isFamily(mode) ? [...(isBoard(mode) ? ['board'] : []), ...(isFamily(mode) ? ['family'] : [])] : ['web'];
  return editions.every((e) => status[e] === 'on');
}

// GitHub Pages serves the app from /whisker-walk/, so production builds need
// that base path; dev stays at / so localhost play is unaffected.
export default defineConfig(({ command, mode }) => ({
  define: {__PRIVATE_FAMILY__: JSON.stringify(isFamily(mode)), __BOARD__: JSON.stringify(isBoard(mode)), __DAD_SHOW_SIGNS__: JSON.stringify(dadShowSigns(mode)) },
  base: mode === IOS_MODE || isFamily(mode) || isBoard(mode) ? './' : command === 'build' ? '/whisker-walk/' : '/',
  // The manifest is how scripts/buildjson.mjs and the tests tell start-up from places.
  build: {
    manifest: true,
    ...(mode === IOS_MODE && { outDir: IOS_OUT_DIR, emptyOutDir: true }),
    ...(mode === FAMILY_MODE && { outDir: FAMILY_OUT_DIR, emptyOutDir: true }),
    ...(mode === BOARD_MODE && { outDir: BOARD_OUT_DIR, emptyOutDir: true }),
    ...(mode === BOARD_FAMILY_MODE && { outDir: BOARD_FAMILY_OUT_DIR, emptyOutDir: true }),
  },
  // The app and the family build do not use the offline service worker (the family build is private
  // and never precached).
  plugins: [cspPolicy(mode), ...(mode === BOARD_MODE ? [boardCloudGuard(mode)] : []), ...(mode === IOS_MODE ? [iosPrune()] : mode === FAMILY_MODE ? [iosPrune(FAMILY_OUT_DIR, 'family-prune')] : mode === BOARD_MODE ? [iosPrune(BOARD_OUT_DIR, 'board-prune')] : mode === BOARD_FAMILY_MODE ? [iosPrune(BOARD_FAMILY_OUT_DIR, 'board-family-prune')] : [precacheList()])],
  test: {
    // Without this a bare `npm test` also collects the copies of tests inside
    // .worktrees/ and .claude/worktrees/. The private family submodule's own tests (src/family/private/test) run too where it
    // is checked out; elsewhere (CI, a public clone) the pattern finds nothing.
    dir: '.',
    include: ['test/**/*.test.js', 'src/family/private/test/**/*.test.js'],
    // The tests that pin the family's game install the family's set first (test/setup/familywords.js).
    // Every place's job rows and words are in before a test starts (test/setup/jobrows.js).
    // Each file waits for its background imports before its environment goes (test/setup/settleimports.js).
    setupFiles: ['./test/setup/familywords.js', './test/setup/jobrows.js', './test/setup/settleimports.js'],
    // Vitest's default is 5000ms per test, and the visual pass outgrew it.
    // Two files now do real work rather than arithmetic:
    //
    //   textures.test.js  (~24s) derives normal maps by Sobel over eight
    //                     256x256 tiles and checks the seam wrap by
    //                     translation equivariance, which re-derives a tile
    //                     per shift;
    //   mergeprops.test.js (~21s) builds whole areas and merges them, several
    //                     times over, because the properties worth pinning
    //                     (decal counts, caster homogeneity, triangle
    //                     identity) only exist on a fully built world.
    //
    // Individually most cases still finish well inside 5s, but vitest runs
    // files in parallel, so under load the heavy ones would intermittently
    // trip the limit — the failure reads "Test timed out in 5000ms" on a test
    // that passes fine alone. That is a false negative, and a suite that fails
    // at random is one people stop believing.
    //
    // 30s is chosen to be far above the slowest real case (~24s for the whole
    // textures FILE, so a wide margin per TEST) while still being short enough
    // that a genuine hang — an await that never settles, an infinite loop —
    // fails the run rather than hanging CI indefinitely. It is a guard against
    // hangs, not a budget for slow tests.
    testTimeout: 30000,
    // The heaviest files start first (test/heavy.js says why), and
    // `npm run test:quick` (WW_TEST_QUICK=1) leaves them out; `npm test`
    // always runs every file. The exclude list repeats vitest's default.
    sequence: { sequencer: HeavyFirst },
    // Off unless `--coverage` is given (scripts/testdiet.mjs does); docs/test-diet.md.
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      reporter: ['text-summary', 'json-summary'],
      reportsDirectory: './coverage',
      reportOnFailure: true,
    },
    ...(process.env.WW_TEST_QUICK && {
      exclude: ['**/node_modules/**', '**/.git/**', ...HEAVY_TESTS.map((f) => `**/${f}`)],
    }),
  },
}));
