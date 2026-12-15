import { describe, it, expect } from 'vitest';
import { makeEnv, startWorker, deployWorker, url } from './helpers/fakesw.js';

// The real public/sw.js, run against fake caches and a fake network
// (test/helpers/fakesw.js). Each deploy is a new worker sharing the origin's
// caches, as on a real device.
const CACHE = 'whisker-v2';
const files = (b) => [`assets/index-${b}.js`, `assets/woods-${b}.js`, `assets/index-${b}.css`];
const has = async (env, path) => (await env.cached(CACHE)).includes(url(path));
const builds = async (env) => (await env.cached(CACHE)).filter((u) => u.includes('/__builds/'));

describe('install', () => {
  it('install caches the shell, every listed file and the build list', async () => {
    const env = makeEnv();
    env.net.deploy('b1', ['assets/a.js', 'assets/b.js']);
    await deployWorker(env);
    for (const p of ['', 'index.html', 'assets/a.js', 'assets/b.js']) expect(await has(env, p), p).toBe(true);
    expect(await builds(env)).toEqual([url('__builds/b1')]);
    const list = await (await env.caches.match(url('__builds/b1'))).json();
    expect(list.files).toEqual(['assets/a.js', 'assets/b.js']);
    const pre = env.net.requests.find((r) => r.url === url('precache.json'));
    expect(pre.init).toMatchObject({ cache: 'no-store' });
  });

  it('one missing file does not stop the rest, and install still succeeds', async () => {
    const env = makeEnv();
    env.net.deploy('b1', ['assets/a.js', 'assets/b.js']);
    env.net.unserve('assets/b.js');
    const w = startWorker(env);
    await expect(w.install()).resolves.toBeUndefined();
    expect(await has(env, 'assets/a.js')).toBe(true);
    expect(await has(env, 'assets/b.js')).toBe(false);
  });

  it('a missing or broken precache.json never fails install', async () => {
    for (const body of [null, 'not json', '{"build":"b1"}']) {
      const env = makeEnv();
      if (body !== null) env.net.serve('precache.json', body);
      await expect(startWorker(env).install()).resolves.toBeUndefined();
      expect(await has(env, 'index.html')).toBe(true);
      expect(await builds(env)).toEqual([]);
    }
  });

  it('offline at install, the next online page load fills the gaps', async () => {
    const env = makeEnv();
    env.net.deploy('b1', ['assets/a.js', 'assets/b.js']);
    env.net.online = false;
    const w = await deployWorker(env);
    expect(await has(env, 'assets/a.js')).toBe(false);
    env.net.online = true;
    await w.navigate();
    expect(await has(env, 'assets/a.js')).toBe(true);
    expect(await has(env, 'assets/b.js')).toBe(true);
    expect(await builds(env)).toEqual([url('__builds/b1')]);
  });
});

describe('offline play', () => {
  it("after one online visit, a place's chunk is served offline", async () => {
    const env = makeEnv();
    env.net.deploy('b1', ['assets/index-1.js', 'assets/woods-x.js']);
    const w = await deployWorker(env);
    env.net.online = false;
    const res = await w.request('assets/woods-x.js');
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('/* assets/woods-x.js */');
  });

  it('offline, a file never cached fails the fetch (the page shows its gentle offline line)', async () => {
    const env = makeEnv();
    env.net.deploy('b1', ['assets/a.js']);
    const w = await deployWorker(env);
    env.net.online = false;
    await expect(w.request('assets/never-x.js')).rejects.toThrow();
  });

  it('offline, a page load gets the cached shell', async () => {
    const env = makeEnv();
    env.net.deploy('b1', ['assets/a.js']);
    const w = await deployWorker(env);
    env.net.online = false;
    const res = await w.navigate();
    expect(res.status).toBe(200);
  });

  it('a page left open across a deploy still enters a new place: the old build\'s chunk comes from the cache', async () => {
    const env = makeEnv();
    env.net.deploy('A', files('A'));
    await deployWorker(env); // the page is open on build A
    env.net.deploy('B', files('B')); // CI deploys B: A's chunks now 404 on Pages
    const wB = await deployWorker(env);
    expect((await env.net.fetch(url('assets/woods-A.js'))).status).toBe(404);
    const res = await wB.request('assets/woods-A.js');
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('/* assets/woods-A.js */');
    expect(await has(env, 'assets/woods-B.js')).toBe(true);
  });
});

describe('pruning by build list', () => {
  it("activate keeps the newest three builds' files and drops the rest", async () => {
    const env = makeEnv();
    env.net.serve('places/park.jpg');
    env.net.serve('sounds/x');
    const w0 = startWorker(env);
    for (const b of ['1', '2', '3', '4']) {
      env.net.deploy(b, files(b));
      if (b === '1') {
        await w0.install();
        await w0.activate();
        await w0.request('places/park.jpg');
        await w0.request('sounds/x');
      } else await deployWorker(env);
    }
    for (const f of files('1')) expect(await has(env, f), f).toBe(false);
    for (const b of ['2', '3', '4']) for (const f of files(b)) expect(await has(env, f), f).toBe(true);
    for (const p of ['', 'index.html', 'places/park.jpg', 'sounds/x']) expect(await has(env, p), p).toBe(true);
    expect(await builds(env)).toEqual(['2', '3', '4'].map((b) => url(`__builds/${b}`)));
  });

  it('activate with no build list prunes nothing', async () => {
    const env = makeEnv();
    const old = await env.caches.open(CACHE);
    for (let i = 0; i < 30; i++) {
      env.net.serve(`assets/old-${i}.js`);
      await old.add(url(`assets/old-${i}.js`));
    }
    await deployWorker(env); // no precache.json on the site
    for (let i = 0; i < 30; i++) expect(await has(env, `assets/old-${i}.js`)).toBe(true);
  });

  it('a worker that could not read the build list prunes nothing at activate', async () => {
    const env = makeEnv();
    for (const b of ['1', '2', '3']) {
      env.net.deploy(b, files(b));
      await deployWorker(env);
    }
    const w = startWorker(env);
    await w.request('assets/woods-3.js');
    env.net.deploy('4', files('4'));
    const page = await w.request('assets/woods-4.js'); // the open page fetched build 4's chunk
    expect(page.status).toBe(200);
    env.net.unserve('precache.json');
    await deployWorker(env);
    expect(await has(env, 'assets/woods-4.js')).toBe(true);
    expect(await has(env, 'assets/woods-1.js')).toBe(true);
  });

  it('a worker that missed updates still keeps three builds: page-load top-ups store each list and prune', async () => {
    const env = makeEnv();
    env.net.deploy('1', files('1'));
    const w = await deployWorker(env);
    for (const b of ['2', '3', '4']) {
      env.net.deploy(b, files(b));
      await w.navigate(); // the same old worker sees each new build only by page loads
    }
    for (const f of files('1')) expect(await has(env, f), f).toBe(false);
    for (const b of ['2', '3', '4']) for (const f of files(b)) expect(await has(env, f), f).toBe(true);
    expect(await builds(env)).toEqual(['2', '3', '4'].map((b) => url(`__builds/${b}`)));
  });

  it('a build list is stored once, so order is when each build was first seen', async () => {
    const env = makeEnv();
    const w = startWorker(env);
    for (const b of ['1', '2', '3', '1', '4']) {
      env.net.deploy(b, files(b));
      await w.navigate();
    }
    expect(await builds(env)).toEqual(['2', '3', '4'].map((b) => url(`__builds/${b}`)));
    expect(await has(env, 'assets/woods-1.js')).toBe(false);
  });

  it('caching a page-fetched chunk never prunes by count', async () => {
    const env = makeEnv();
    env.net.deploy('1', files('1'));
    const w = await deployWorker(env);
    for (let i = 0; i < 30; i++) {
      env.net.serve(`assets/extra-${i}.js`);
      await w.request(`assets/extra-${i}.js`);
    }
    for (let i = 0; i < 30; i++) expect(await has(env, `assets/extra-${i}.js`)).toBe(true);
    for (const f of files('1')) expect(await has(env, f)).toBe(true);
  });
});

describe('what the worker leaves alone', () => {
  it('the first F6 deploy drops the old whisker-v1 cache', async () => {
    const env = makeEnv();
    await (await env.caches.open('whisker-v1')).put(url('assets/old.js'), new Response('x'));
    await deployWorker(env);
    expect(await env.caches.keys()).toEqual([CACHE]);
  });

  // Another site on the same web address, its cache older than the game's (the
  // origin-wide caches.match would look there first), holding the same URLs.
  const withForeignCache = async (env, paths) => {
    const other = await env.caches.open('other-app-v1');
    for (const p of paths) await other.put(url(p), new Response('foreign'));
    return other;
  };

  it("activate removes only old whisker- caches: another site's cache survives, untouched", async () => {
    const env = makeEnv();
    env.net.deploy('1', files('1'));
    const other = await withForeignCache(env, ['assets/theirs.js']);
    for (const name of ['whisker-v1', 'my-whisker-v1']) await env.caches.open(name);
    await deployWorker(env);
    expect(await env.caches.keys()).toEqual(['other-app-v1', 'my-whisker-v1', CACHE]);
    expect(await other.keys()).toEqual([{ url: url('assets/theirs.js') }]);
  });

  it("another site's cache never answers, online or off, and the game's own offline load still works", async () => {
    const env = makeEnv();
    env.net.deploy('1', files('1'));
    env.net.serve('', 'own start page');
    env.net.serve('index.html', 'own index page');
    env.net.serve('assets/late.js', 'own late chunk');
    await withForeignCache(env, ['', 'index.html', '?from=home', 'assets/late.js', 'assets/woods-1.js', 'icon.svg']);
    const w = startWorker(env);
    await w.install(); // no activate: only the lookups are under test here
    const text = async (res) => (await res)?.text();
    expect(await text(w.request('assets/late.js'))).toBe('own late chunk'); // cache-first, yet fetched
    env.net.online = false;
    expect(await text(w.navigate())).toBe('own start page');
    expect(await text(w.navigate('?from=home'))).toBe('own index page');
    expect(await text(w.request('assets/woods-1.js'))).toBe('/* assets/woods-1.js */');
    // Not in the game's cache: no answer, rather than the other site's.
    expect(await w.request('icon.svg')).toBeUndefined();
  });

  it('never intercepts cross-origin requests or non-GET', async () => {
    const env = makeEnv();
    const w = await deployWorker(env);
    expect(await w.request('https://db.example.com/rest/v1/cats')).toBe('network');
    expect(await w.request('assets/a.js', { method: 'POST' })).toBe('network');
  });

  it('a 404 is never cached, so the chunk is fetched again next time', async () => {
    const env = makeEnv();
    const w = await deployWorker(env);
    expect((await w.request('assets/late.js')).status).toBe(404);
    expect(await has(env, 'assets/late.js')).toBe(false);
    env.net.serve('assets/late.js');
    expect((await w.request('assets/late.js')).status).toBe(200);
  });

  it('page loads go to the network first', async () => {
    const env = makeEnv();
    env.net.deploy('1', files('1'));
    const w = await deployWorker(env);
    env.net.serve('', 'fresh page');
    expect(await (await w.navigate()).text()).toBe('fresh page');
  });
});

// Vite's built index.html names the entry script, every static import (as
// modulepreload) and the stylesheet. The page fetches those at runtime, so the
// shell that names them must never outlive them in the cache, whatever list
// precache.json happens to give (Pages can serve a fresh page with a stale
// list for minutes after a deploy).
describe('the start-up files the cached page names', () => {
  const shell = (b) =>
    `<!doctype html><html><head>\n    <script type="module" crossorigin src="/whisker-walk/assets/index-${b}.js"></script>\n` +
    `    <link rel="modulepreload" crossorigin href="/whisker-walk/assets/ground-${b}.js">\n` +
    `    <link rel="stylesheet" crossorigin href="/whisker-walk/assets/index-${b}.css">\n  </head><body></body></html>`;
  const named = (html) => [...html.matchAll(/(?:src|href)="\/whisker-walk\/(assets\/[^"]+)"/g)].map((m) => m[1]);
  // A deploy whose page is live but whose precache.json is still the previous one's.
  function freshPageStaleList(env, b) {
    env.net.serve('', shell(b));
    env.net.serve('index.html', shell(b));
    for (const f of [`assets/index-${b}.js`, `assets/ground-${b}.js`, `assets/index-${b}.css`]) env.net.serve(f);
  }
  // The page loads: its HTML, then the files it names (cached as they come).
  async function load(w, path = '') {
    const res = await w.navigate(path);
    const html = await res.text();
    for (const f of named(html)) expect((await w.request(f)).status, f).toBe(200);
    return html;
  }
  // Offline, a launch at `path` gets a page whose every named file is here.
  async function launchesOffline(env, w, path = '') {
    env.net.online = false;
    const html = await (await w.navigate(path)).text();
    expect(named(html).length).toBeGreaterThan(0);
    for (const f of named(html)) {
      expect(await has(env, f), f).toBe(true);
      expect((await w.request(f)).status, f).toBe(200);
    }
    return html;
  }

  it('a new worker activating with a stale list keeps the files the cached page names', async () => {
    const env = makeEnv();
    env.net.deploy('1', files('1'));
    const w1 = await deployWorker(env);
    freshPageStaleList(env, '2'); // build 2's page is live; precache.json is still build 1's
    await load(w1);
    const w2 = await deployWorker(env); // build 2's worker installs over the stale list and prunes
    expect(await launchesOffline(env, w2)).toBe(shell('2'));
  });

  it('a top-up prune with a stale list keeps the files the cached page names', async () => {
    const env = makeEnv();
    env.net.deploy('1', files('1'));
    const w = await deployWorker(env);
    freshPageStaleList(env, '2');
    await load(w);
    await w.navigate(); // the next online page load tops up and prunes, the list still stale
    expect(await launchesOffline(env, w)).toBe(shell('2'));
  });

  it('an online top-up refreshes the index.html shell, so an offline launch with a query string still starts', async () => {
    const env = makeEnv();
    const w = startWorker(env);
    for (const b of ['1', '2', '3', '4']) {
      env.net.deploy(b, [`assets/index-${b}.js`, `assets/ground-${b}.js`, `assets/index-${b}.css`, `assets/woods-${b}.js`]);
      env.net.serve('', shell(b));
      env.net.serve('index.html', shell(b));
      await load(w); // the same worker sees each build only by page loads
    }
    expect(await (await env.caches.match(url('index.html'))).text()).toBe(shell('4'));
    expect(await has(env, 'assets/index-1.js')).toBe(false); // build 1 is pruned
    expect(await launchesOffline(env, w, '?from=home')).toBe(shell('4'));
  });

  it('a page cached at a query string never pins its build: the prune drops it, and offline that URL gets the fresh index.html', async () => {
    const env = makeEnv();
    const w = startWorker(env);
    const site = (b) => {
      env.net.deploy(b, [`assets/index-${b}.js`, `assets/ground-${b}.js`, `assets/index-${b}.css`, `assets/woods-${b}.js`]);
      env.net.serve('', shell(b));
      env.net.serve('index.html', shell(b));
    };
    site('1');
    await load(w);
    // a page from build 1 sits in the cache under its query string
    const old = await env.caches.open(CACHE);
    await old.put(url('?roofs=1'), new Response(shell('1'), { headers: { 'content-type': 'text/html' } }));
    for (const b of ['2', '3', '4']) {
      site(b);
      await load(w); // each online load tops up and prunes
    }
    expect(await has(env, '?roofs=1')).toBe(false);
    for (const f of ['assets/index-1.js', 'assets/ground-1.js', 'assets/index-1.css']) expect(await has(env, f), f).toBe(false);
    expect(await launchesOffline(env, w, '?roofs=1')).toBe(shell('4'));
  });

  it('only pages are dropped: pictures, sounds and the two shells stay', async () => {
    const env = makeEnv();
    env.net.deploy('1', files('1'));
    env.net.serve('places/park.jpg');
    env.net.serve('sounds/manifest.json', '{}');
    env.net.serve('icon.svg', '<svg></svg>');
    const w = await deployWorker(env);
    for (const p of ['places/park.jpg', 'sounds/manifest.json', 'icon.svg']) await w.request(p);
    env.net.serve('?grow=1', '<!doctype html><p>a page</p>');
    expect((await w.navigate('?grow=1')).status).toBe(200);
    await w.navigate();
    for (const p of ['', 'index.html', 'places/park.jpg', 'sounds/manifest.json', 'icon.svg']) expect(await has(env, p), p).toBe(true);
    expect(await has(env, '?grow=1')).toBe(false);
  });

  const site = (env, b) => {
    env.net.deploy(b, [`assets/index-${b}.js`, `assets/ground-${b}.js`, `assets/index-${b}.css`, `assets/woods-${b}.js`]);
    env.net.serve('', shell(b));
    env.net.serve('index.html', shell(b));
  };
  const cachedPage = async (env, path) => (await env.caches.match(url(path))).text();

  it('a deploy whose entry chunk fails to download keeps the old shell, and offline it starts', async () => {
    const env = makeEnv();
    site(env, '1');
    const w = await deployWorker(env);
    site(env, '2');
    env.net.unserve('assets/index-2.js');
    expect(await (await w.navigate()).text()).toBe(shell('2')); // online, the page gets the new one at once
    env.net.serve('?from=home', shell('2'));
    await w.navigate('?from=home');
    await deployWorker(env); // and so does build 2's worker, whose install cannot get the file either
    for (const p of ['', 'index.html']) expect(await cachedPage(env, p), p).toBe(shell('1'));
    expect(await has(env, '?from=home')).toBe(false);
    expect(await launchesOffline(env, w)).toBe(shell('1'));
    expect(await launchesOffline(env, w, '?from=home')).toBe(shell('1'));
  });

  it('once the missing file arrives, the next top-up stores the new shell', async () => {
    const env = makeEnv();
    site(env, '1');
    const w = await deployWorker(env);
    site(env, '2');
    env.net.unserve('assets/index-2.js');
    await w.navigate();
    expect(await cachedPage(env, '')).toBe(shell('1'));
    env.net.serve('assets/index-2.js');
    env.net.serve('?from=home', shell('2'));
    await w.navigate('?from=home'); // a load of another URL: the top-up refreshes both shells
    for (const p of ['', 'index.html']) expect(await cachedPage(env, p), p).toBe(shell('2'));
    expect(await launchesOffline(env, w)).toBe(shell('2'));
  });

  it('once the page has fetched its files, the next load stores it', async () => {
    const env = makeEnv();
    site(env, '1');
    const w = await deployWorker(env);
    site(env, '2');
    env.net.unserve('assets/index-2.js');
    await w.navigate();
    env.net.serve('assets/index-2.js');
    await load(w);
    expect(await cachedPage(env, '')).toBe(shell('2'));
    expect(await launchesOffline(env, w)).toBe(shell('2'));
  });

  it('the connection lost right after a new page arrives leaves the old, complete build (review case C)', async () => {
    const env = makeEnv();
    site(env, '1');
    const w = await deployWorker(env);
    await w.navigate();
    site(env, '2');
    const real = env.net.fetch.bind(env.net);
    env.net.fetch = async (i, o) => {
      if ((typeof i === 'string' ? i : i.url).endsWith('precache.json')) env.net.online = false;
      return real(i, o);
    };
    await w.navigate();
    expect(await launchesOffline(env, w)).toBe(shell('1'));
    expect(await has(env, 'assets/woods-1.js')).toBe(true);
  });

  it("every precache refreshes the start URL's shell, so its places survive newer builds (review case A)", async () => {
    const env = makeEnv();
    site(env, '1');
    let w = await deployWorker(env);
    await w.navigate();
    for (const b of ['2', '3', '4']) {
      site(env, b);
      w = await deployWorker(env);
      await w.navigate('?x=1'); // never the start URL itself
    }
    expect(await launchesOffline(env, w)).toBe(shell('4'));
    expect(await has(env, 'assets/woods-4.js')).toBe(true);
  });

  it('a first visit ends with both shells cached', async () => {
    const env = makeEnv();
    site(env, '1');
    const w = await deployWorker(env);
    for (const p of ['', 'index.html']) expect(await cachedPage(env, p), p).toBe(shell('1'));
    expect(await launchesOffline(env, w)).toBe(shell('1'));
  });

  it('a failed refresh keeps the index.html shell already cached', async () => {
    const env = makeEnv();
    env.net.deploy('1', files('1'));
    env.net.serve('index.html', shell('1'));
    env.net.serve('assets/ground-1.js'); // every file the page names, as a real build has
    const w = await deployWorker(env);
    env.net.unserve('index.html'); // a 404 mid-deploy
    await w.navigate();
    expect(await (await env.caches.match(url('index.html'))).text()).toBe(shell('1'));
  });
});
