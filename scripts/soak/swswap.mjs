#!/usr/bin/env node
// F11: a service-worker update in the middle of a session (soak plan H9, web build only).
//   node scripts/soak/swswap.mjs [--dist dist] [--place reef] [--seed 1] [--size 480x270] [--quality low] [--gpu software] [--chrome path] [--out soak-out] [--settle 20] [--watch 90]
// What it does, on a COPY of the build (the original dist is never touched):
//   1. serves the copy, opens the page in Chrome (the bot plays), waits for a walk and for the service worker to control the page;
//   2. "deploys": deletes the hashed chunks the page has not loaded yet (what a new deploy does to the old build's files),
//      and changes the first line of sw.js (// build <id>) so the browser sees a new worker;
//   3. calls registration.update(), waits a few seconds, then makes the bot change place (the next lazy chunk is the old one);
//   4. watches for --watch seconds: the Oops card, the stuck notice or a page error is a failure (exit 3); a place that
//      arrives, or a polite message and the walk going on, is graceful (exit 0).
// LIMIT: the service worker needs a secure context. http://127.0.0.1 and http://localhost count as secure, so this works
// on the machine that runs it; http on a LAN address (the --lan recipe for a real iPad) is NOT secure, so the worker
// is off there and F11 cannot be exercised on a real device that way. It is the website build only: the iOS app has no worker.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findChrome, launchChrome, openTab, evalIn } from './chrome.mjs';
import { startServer } from './server.mjs';
import { parseSoakArgs } from './args.mjs';
import { profileSettings } from './profiles.mjs';
import { glVerdict } from './classify.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${what} timed out after ${ms} ms`)), ms))]);

// The hashed files under assets/ that the page has NOT loaded, as paths relative to the build.
// loaded: resource URLs (from performance.getEntriesByType('resource')).
export function unloadedChunks(files, loaded) {
  const seen = new Set(loaded.map((u) => { try { return new URL(u).pathname.split('/').pop(); } catch { return String(u).split('/').pop(); } }));
  return files.filter((f) => /\.(js|css)$/.test(f) && /-[A-Za-z0-9_-]{6,}\.(js|css)$/.test(f) && !seen.has(f.split('/').pop()));
}
// The new first line of sw.js: a different build id, so the browser installs it.
export function bumpSw(text, id) {
  return /^\/\/ build .*/.test(text) ? text.replace(/^\/\/ build .*/, `// build ${id}`) : `// build ${id}\n${text}`;
}

export async function swSwap(opts, log = console.log) {
  const dist = resolve(opts.dist);
  if (!existsSync(join(dist, 'sw.js'))) throw new Error(`no web build with a sw.js in ${dist} (F11 is the website build only)`);
  const copy = mkdtempSync(join(tmpdir(), 'soak-swswap-'));
  cpSync(dist, copy, { recursive: true });
  const root = resolve(opts.out);
  const dir = join(root, `${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}-swswap-${opts.place}-s${opts.seed}`);
  mkdirSync(dir, { recursive: true });
  const prof = profileSettings(opts);
  const srv = await startServer(copy, { base: '/whisker-walk/', inject: true, runDir: dir, defaults: { ...opts, faults: ['F11'] } }); // a non-empty list switches the page's fault module on (travelNow)
  let chrome = null; let tab = null;
  const result = { ok: false, outcome: null, notes: [], deleted: [], at: {} };
  const t0 = Date.now();
  const page = async (expr, ms = 20e3) => { const t = await withTimeout(evalIn(tab, expr), ms, 'page'); return t ? JSON.parse(t) : null; };
  const read = () => page('window.__soak ? JSON.stringify({ step: __soak.step, phase: __soak.phase, places: __soak.places, events: __soak.events.map(function(e){return {kind:e.kind,message:e.message}}), area: (window.__wwSoak && __wwSoak.where) ? __wwSoak.where().area : null }) : null').catch(() => null);
  try {
    chrome = await launchChrome({ chrome: findChrome(opts.chrome), headed: opts.headed, gpu: opts.gpu, audio: opts.audio, w: prof.w, h: prof.h });
    tab = await openTab(chrome.port, 'about:blank');
    await tab.send('Runtime.enable'); await tab.send('Page.enable');
    const errors = [];
    tab.on('Runtime.exceptionThrown', (p) => errors.push((p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text ?? '').split('\n')[0].slice(0, 200)));
    await tab.send('Emulation.setDeviceMetricsOverride', { width: prof.w, height: prof.h, deviceScaleFactor: prof.scale, mobile: prof.mobile });
    await tab.send('Page.navigate', { url: `${srv.url}?soak=1&perf=1&tv=${opts.tv}&coop=0` });
    log(`swswap: serving a copy of ${dist}; waiting for a walk and a controlling service worker`);

    // 1. a walk, and the worker in charge
    let st = null; let controlled = false;
    for (let i = 0; i < 180 && !(st?.phase === 'walk' && controlled); i++) {
      await sleep(1000);
      st = await read();
      controlled = !!(await page('JSON.stringify(!!(navigator.serviceWorker && navigator.serviceWorker.controller))').catch(() => false));
    }
    if (!(st?.phase === 'walk')) { result.outcome = 'never-started'; throw new Error('no walk started'); }
    if (!controlled) result.notes.push('the service worker never took control (is this a secure context?); the update is still tried');
    result.at.walkMs = Date.now() - t0;
    // let the worker finish its precache before the "deploy"
    await sleep(opts.settle * 1000);

    // 2. the deploy: old lazy chunks gone, a new worker on offer
    const loaded = await page('JSON.stringify(performance.getEntriesByType("resource").map(function(r){return r.name}))');
    const all = readdirSync(join(copy, 'assets')).map((f) => `assets/${f}`);
    const gone = unloadedChunks(all, loaded);
    for (const f of gone) rmSync(join(copy, f), { force: true });
    result.deleted = gone;
    writeFileSync(join(copy, 'sw.js'), bumpSw(readFileSync(join(copy, 'sw.js'), 'utf8'), `swswap-${Date.now()}`));
    log(`swswap: deployed: ${gone.length} old chunks deleted, sw.js changed`);
    result.at.deployMs = Date.now() - t0;

    // 3. the update, then a place change
    const upd = await page('navigator.serviceWorker.getRegistration().then(function(r){ return r ? r.update().then(function(){ return JSON.stringify({ updated: true, installing: !!r.installing, waiting: !!r.waiting, active: !!r.active }); }, function(e){ return JSON.stringify({ updated: false, error: String(e && e.message) }); }) : JSON.stringify({ updated: false, error: "no registration" }); })', 30e3).catch((e) => ({ updated: false, error: e.message }));
    result.update = upd;
    await sleep(5000);
    const before = await read();
    await page('JSON.stringify(window.__soakM && __soakM.faults ? __soakM.faults.travelNow() : false)');
    log(`swswap: update ${JSON.stringify(upd)}; the bot is changing place (was ${before?.area})`);

    // 4. watch
    const end = Date.now() + opts.watch * 1000;
    let arrived = false; let bad = null;
    while (Date.now() < end && !bad) {
      await sleep(1500);
      const s = await read();
      if (!s) { bad = { kind: 'hang', message: 'the page stopped answering' }; break; }
      const ev = s.events.find((e) => e.kind === 'walk-ended' || e.kind === 'stuck');
      if (ev) bad = { kind: ev.kind === 'stuck' ? 'stuck-error' : 'walk-ended', message: ev.message };
      if (s.places > (before?.places ?? 0) && s.phase === 'walk') { arrived = true; break; }
    }
    const gl = await page('JSON.stringify(window.__soak && __soak.glInfo ? __soak.glInfo.renderer : null)').catch(() => null);
    if (gl) { const v = glVerdict(opts.gpu, gl); if (!v.ok) result.notes.push(`harness: ${v.reason}`); }
    result.errors = errors.slice(0, 10);
    if (bad) { result.outcome = bad.kind; result.notes.push(bad.message); }
    else { result.outcome = arrived ? 'graceful-arrived' : 'graceful-no-arrival'; result.ok = true; if (!arrived) result.notes.push(`no new place within ${opts.watch} s, but no Oops and no stuck notice`); }
  } catch (e) {
    result.outcome ??= 'harness-error';
    result.notes.push(e.message);
  } finally {
    try { tab?.close(); } catch { /* gone */ }
    if (chrome) await chrome.stop();
    await srv.close();
    rmSync(copy, { recursive: true, force: true });
    result.minutes = Math.round((Date.now() - t0) / 600) / 100;
    writeFileSync(join(dir, 'swswap.json'), `${JSON.stringify(result, null, 2)}\n`);
    log(`swswap: ${result.outcome} (${result.minutes} min) -> ${join(dir, 'swswap.json')}`);
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2);
  const take = (name, dflt) => { const i = argv.indexOf(name); if (i < 0) return dflt; const v = argv[i + 1]; argv.splice(i, 2); return v; };
  const settle = Number(take('--settle', 20)); const watch = Number(take('--watch', 90));
  let opts;
  try { opts = { ...parseSoakArgs(argv), settle, watch }; } catch (e) { console.error(e.message); process.exit(1); }
  if (opts.build === 'ios') { console.error('F11 is the website build only (the iOS app has no service worker)'); process.exit(1); }
  swSwap(opts).then((r) => process.exit(r.ok ? 0 : r.outcome === 'harness-error' || r.outcome === 'never-started' ? 4 : 3)).catch((e) => { console.error(e.message); process.exit(1); });
}
