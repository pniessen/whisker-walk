# The service worker and the offline promise, 2026-12-10

`public/sw.js`, `scripts/precache.mjs` and every dynamic `import(` under `src/`, read and measured on `main` at `31276961c`
(line numbers are at that commit). The build was made without `.env.local`, so a deploy with cloud settings may differ by
a few bytes. The promise under review: "On the website, an offline copy of the game's own files, so it can start without a
connection" (`docs/PRIVACY.md`, "What stays on your device"). Nothing in `public/` or `src/` was changed.

**In short:** every JavaScript and CSS file the build emits is precached, so no lazy chunk is missing from the list. The
weak spot is the moment after a deploy: the new page is saved before the files it needs, and a deploy replaces most files.

## Measured

| What | Files | Bytes | Gzipped |
|---|---|---|---|
| Everything in `dist/` | 407 | 9,401,049 | 4.01 MB |
| Listed in `precache.json` (338 JS, 11 CSS) | 349 | 8,440,674 | 3.18 MB |
| Listed but missing from `dist/` | 0 | 0 | 0 |
| `assets/` files not listed (`soakseam-*.js`, on purpose) | 1 | 1,323 | 0.7 kB |
| Not listed: `places/*.jpg` and `places/thumb/*.webp` | 46 | 793,701 | 0.77 MB |
| Not listed: page, icons, manifest, `sw.js`, `build.json`, `precache.json`, `sounds/manifest.json`, `.vite/` | 11 | | |
| Changed names after a second build with **no source change** (only the build stamp) | 281 of 349 | 7,899,290 | 3.02 MB |

**Storage on the device.** One build is 8.4 MB in the cache. With `KEEP_BUILDS = 3` and the churn above, the worst case is
about **24 MB** (8.44 + 2 × 7.90), plus up to 0.8 MB of place pictures that were shown. As far as the reviewer knows, this
is far below Safari's per-site quota on iPad and iPhone (hundreds of MB at the least). **That was not checked** against
WebKit's current policy (no web search in this run) or on a device. The risk on Safari is eviction rather than quota:
Safari may delete a site's script-written storage, this cache included, after about a week of browser use without a visit.
A game added to the Home Screen is treated differently. `src/savekeep.js` already asks the browser to keep the storage.

## Findings

Severity: **high** the offline promise fails outright; **medium** a real cost or a likely way to a broken offline game;
**low** rare, cosmetic or fail-soft.

| # | Severity | Where | What is wrong | Reproduce | Proposed fix job |
|---|---|---|---|---|---|
| 1 | high | `public/sw.js:244-250`, `:140-142` | A new `index.html` replaces the cached one as soon as it arrives (the navigation `put`, and again `precache`'s `cache.add(INDEX)`), before the new entry chunk is cached. Lose the connection in between and the next offline launch gets a page whose script is not there: a blank screen, although the previous build was complete. | Script below, case C. In a browser: deploy, throttle to Slow 3G, reload, go offline while the entry chunk (1.9 MB, about 620 kB gzipped) is loading, reload. | `sw-shell-after-assets`: store a new shell only once every `/assets/` file it names is cached; until then keep the old one. |
| 2 | medium | `vite.config.js:219` (`define: __BUILD_STAMP__`), `buildStamp()` just above | The stamp (commit and date) is built into the code, so file names change even when sources do not: 281 of 349 files, 3.0 MB gzipped. Each deploy makes each device fetch nearly the whole game again, and until that finishes the new build is only partly offline. `main` often deploys many times a day. The cascade from the stamp to the other names is inferred from the two builds, not traced chunk by chunk. | `npm run build`; copy `dist/precache.json`; add any untracked file (the stamp gets a `+`); `npx vite build --outDir /tmp/x`; compare the two `files` lists. | `sw-stable-chunk-names`: read the stamp from a file no chunk imports (for example `build.json` or a `<meta>` in `index.html`), then measure the churn again. |
| 3 | medium | `public/sw.js:140-148`, `:205-215` | Nothing says when the offline copy is complete. `precache` fetches 349 files, three at a time, after a 500 ms delay; if the app is closed or the browser stops the worker first, the rest waits for the next online page load. A place not yet fetched shows "That place needs the internet the first time" even if it was played offline-ready on the previous build. | Clear site data, open the site once on Slow 3G, close it after 10 s, go offline, try a far place. | `sw-precache-order`: fetch the area and job chunks before stories and cues, and record when a build is complete (to be shown or reported later). |
| 4 | low | `public/sw.js:145-146`, `:164-172` | `SCOPE` is fetched only when missing, while `INDEX` is refreshed each time. If three newer builds are stored without a load of the exact start URL (loads with a query string, or worker updates from a long-open page), the old `SCOPE` page stays, its build's list is dropped, and its lazy chunks are pruned. Offline it starts, but places fail. Needs an unusual sequence. | Script below, case A: the shell is `b1`, its entry is cached, its place chunk is not. | `sw-refresh-scope`: refresh `SCOPE` in `precache` the same way as `INDEX` (do with job 1). |
| 5 | low | `src/jobs/places/registry.js:80` | The cue chunk, the sight cues, the runner and the people kit share one `Promise.all` with the place's recipes. If any one fails, the place deals no job. Quiet (the walk goes on), and retried later. | `?cues=1`, block `cuejob-*.js` in DevTools, walk to a job place. | Already queued as `cue-chunk-fails-soft`; no new job. |
| 6 | low | `src/world/moonlife.js:203`, `:210`; `src/world/lighthousecats.js:131` | These `import()` calls have no failure handler. A failed fetch is an unhandled rejection (recorded as a crash). On the Moon the guide and story flow never appear, and the rings that shut places still loading are not put up (`m.closeRings` is inside the same `then`). Seen by reading; not run. | Block `moonlate-*.js` and walk to the Moon; block `lighthousecues-*.js` with `?cues=1`. | `lazy-catch-moon-lighthouse`: add a failure handler to the three calls and keep the Moon's rings shut without `moonlate`. |
| 7 | low | `scripts/precache.mjs:14`, `public/sw.js:36` | Only `assets/` is precached. Offline, a place never looked at online has no picture on home, Change place or the walkable map (hidden cleanly by `src/ui/placecard.js:31`). Recorded sounds added to `public/sounds/` later would also be missed (the list is empty today). | Load once, go offline, open Change place. | `sw-precache-pictures`: add `places/thumb/*.webp` (164 kB) to the list, and decide about the 630 kB of `.jpg`. |
| 8 | low | `public/sw.js:231-233` | `activate` deletes every cache on the origin except `whisker-v2`, including caches of any other site under the same `github.io` account, and `caches.match` reads across all of them. | Script below, case B. | `sw-own-caches-only`: delete only names starting `whisker-`, and match in `CACHE` only. |

## What a child sees when a lazy file cannot be fetched

Nothing found stops the game with an error screen.

| What fails | What happens |
|---|---|
| A place's pack or its stages (`src/world/areas.js`) | The walk does not start; a toast says the place needs the internet (`src/game/walk.js:390-397`). Through a gate, the pause card of the current walk with the same line. When online, a second try reloads the page. |
| Jobs, errands, cue kit, people kit | The walk starts without a job or errand (`src/game/walkjobs.js:31-35`, `registry.js:80-87`). |
| Place stories, story card, trials | The walk starts without them. |
| Moon later stages | The area stays ringed off with "The path ahead is still waking up" (`src/world/moonlate.js:28-39`). |
| Walkable map | The frame keeps its 🗺️ placeholder (`src/ui/walkmaphook.js`). Not played, so whether the flat list is still reachable there is unchecked. |
| Home sheets (journal, My cat) | "Opening…", then "Couldn't open this just now. Try again." (`src/ui/sheetseam.js`); My cat keeps an empty loading box (`src/ui/homecloudsheets.js`). |
| Beavers, gathering, swim and climb poses, board-style map, holiday decorations, den shop | The extra is missing, or tried again later. |

These matter only when a file is not in the cache (findings 1, 3 and 4). Not tested: whether Safari remembers a failed
`import()` for the life of the page. If it does, the "tried again later" paths work only after a reload.

## Update path (a deploy while an old page is open)

Pages removes the old hashed files at once, so an old page depends on the cache. Pruning keeps the three newest builds
**this device has stored** (not the three newest deploys), and runs only after a worker activation or a page load. A page
left open therefore loses its files only if the same device stores three newer builds meanwhile (another tab reloaded
across deploys), or if its build was never fully cached. The child then sees the rows above, and the reload path
recovers when online.

## Privacy

- `public/sw.js:240-243`: anything that is not a `GET`, and anything from another origin, is left alone. Supabase (REST,
  Realtime, edge functions) and the reports are never read or cached by the worker.
- What is cached is same-origin static files from Pages. No response the worker can store holds a save, a code or a name.
- The cache **key** for a page load is its full URL. No link carrying a room, friend or cat code in its query string was
  found in `src/`, and such query pages are removed by the next prune (`public/sw.js:178-189`).

## Checked and fine

- All 338 JS and 11 CSS files are listed, including every dynamic-import chunk. The only one left out is the soak test hook.
- Every listed file exists in `dist/`.
- The list is made from the bundle itself (`vite.config.js`, `precacheList`), so a new lazy chunk cannot be forgotten.
- `sw.js` is stamped with the build id, so every change of files installs a new worker.
- One failed file does not stop the rest of a precache, and a missing `precache.json` never fails the install.
- A `404` is never cached (`response.ok` in every branch).
- Offline or slow page loads fall back to the cached shell (4 s limit).
- No worker in the iOS or Board builds (`src/main.js:90`, `vite.config.js`), and the family build removes `sw.js`.
- Broken place pictures are hidden, not shown as broken images.
- `docs/PRIVACY.md` line 110 matches what the worker stores.

## Not checked

No browser or device was used. The cases below drive the real `sw.js` through `test/helpers/fakesw.js`, which does not
load a page's scripts the way a browser does. Safari quota, eviction and service-worker lifetime were not measured.

## Reproduction script (cases A, B, C)

Save outside the repository and run from its root with `node`.

```js
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const { makeEnv, deployWorker, url } = await import(pathToFileURL(join(process.cwd(), 'test/helpers/fakesw.js')).href);
const shell = (b) => `<script src="/whisker-walk/assets/index-${b}.js"></script>`;
const deploy = (env, b) => {
  env.net.deploy(b, [`assets/index-${b}.js`, `assets/woods-${b}.js`]);
  env.net.serve('', shell(b));
  env.net.serve('index.html', shell(b));
};
const report = async (name, env, w, b) => {
  env.net.online = false;
  const page = await (await w.navigate('')).text();
  const has = async (p) => (await env.cached('whisker-v2')).includes(url(p));
  console.log(name, page, 'entry', await has(`assets/index-${b}.js`), 'place', await has(`assets/woods-${b}.js`));
};

// A: three newer builds, none seen by a load of the start URL itself
let env = makeEnv();
deploy(env, 'b1');
let w = await deployWorker(env);
await w.navigate('');
for (const b of ['b2', 'b3', 'b4']) {
  deploy(env, b);
  w = await deployWorker(env);
  await w.navigate('?x=1');
}
await report('A', env, w, 'b1'); // b1 shell, entry true, place false

// B: another app's cache on the same origin
env = makeEnv();
deploy(env, 'b1');
await env.caches.open('other-app-v1');
await deployWorker(env);
console.log('B', await env.caches.keys()); // other-app-v1 is gone

// C: a load after a deploy, the connection lost right after the page arrives
env = makeEnv();
deploy(env, 'b1');
w = await deployWorker(env);
await w.navigate('');
deploy(env, 'b2');
const real = env.net.fetch.bind(env.net);
env.net.fetch = async (i, o) => {
  if ((typeof i === 'string' ? i : i.url).endsWith('precache.json')) env.net.online = false;
  return real(i, o);
};
await w.navigate('');
await report('C', env, w, 'b2'); // b2 shell, entry false, place false
```

## Proposed fix jobs, in order

1. `sw-shell-after-assets`: cache a new shell only after the files it names are cached (finding 1).
2. `sw-stable-chunk-names`: keep the build stamp out of chunk contents, so a deploy re-downloads only what changed (finding 2).
3. `sw-precache-order`: places first, and a record that a build is complete (finding 3).
4. `sw-refresh-scope`: refresh the start URL's cached page with each precache (finding 4; can ride with job 1).
5. `lazy-catch-moon-lighthouse`: failure handlers for three lazy imports (finding 6).
6. `sw-precache-pictures`: precache the map thumbnails (finding 7).
7. `sw-own-caches-only`: delete and read only this game's caches (finding 8).

Finding 5 is the already queued `cue-chunk-fails-soft`.
