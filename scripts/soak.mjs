#!/usr/bin/env node
// Overnight soak: plays the BUILT game (dist/) in Chrome with a seeded bot to find crashes.
// See docs/soak.md. One run = one Chrome, one place, one cat, for --minutes.
//   node scripts/soak.mjs --seed 7 --place reef --cat tabby --tv 0 --throttle 1 --minutes 5 --couch 0
// On a crash it writes soak-out/<run>/crash.json and a screenshot and exits 3.
// Exit codes: 0 clean (warnings allowed), 3 a fatal crash found, 4 a harness problem (wrong or software GL; never a
// build verdict), 1 the soak itself failed. Non-fatal errors are logged in run.json and the run plays on.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseSoakArgs, replayCommand, runName } from './soak/args.mjs';
import { findChrome, launchChrome, openTab, evalIn, resolveMemCap } from './soak/chrome.mjs';
import { startServer } from './soak/server.mjs';
import { botModules, injectedSource } from './soak/inject.mjs';
import { launchSafari, safariTab } from './soak/safari.mjs';
import { BOOT_EVAL_TIMEOUT_MS, consoleLine, createRing, evalTimeoutFor, formatMetrics, isSoftwareGl, logLine, parseSize } from './soak/diagnose.mjs';
import { mergeEntries } from './soak/groups.mjs';
import { writeSummary } from './soak/summary.mjs';
import { createGlWatch, glIsSoftware, glUnreadable, isHarness, normalizeKind, plantCaught, reclassifyOverload, verdict } from './soak/classify.mjs';
import { profileSettings } from './soak/profiles.mjs';
import { createTouchState, touchCommands } from './soak/touch.mjs';
import { NO_FRAMES_MESSAGE, noFrames } from './soak/display.mjs';
import { createSampler } from './soak/sampler.mjs';
import { analyze, readSamples } from './soak/leak.mjs';
import { buildSchedule, classifyOutcome } from './soak/faultplan.mjs';
import { createFaultRunner } from './soak/faults.mjs';
import { createFrameWatch, createStuckRecovery, FROZEN_KIND, FROZEN_MESSAGE, RECOVERED_KIND } from './soak/stuck.mjs';
import { createRssWatcher, resolveRssLimit } from './soak/rsswatch.mjs';
import { startStubCloud } from './soak/stubcloud.mjs';

const POLL_MS = 1000;
const LOAD_TIMEOUT = 180e3;  // the game never reached a walk (slow throttled runs get this long)
const FATAL_PAGE_KINDS = new Set(['walk-ended']); // what the page bot reports that ends a run; its errors are warnings now
const PLANT_AT_STEP = 120; // plants driven from Node fire once the walk has run this many bot ticks
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${what} timed out after ${ms} ms`)), ms))]);

export { botModules, injectedSource };

export function pageUrl(base, opts) {
  return `${base}?soak=1&perf=1&tv=${opts.tv}&coop=${opts.couch}${opts.rung !== null && opts.rung !== undefined ? `&rung=${opts.rung}` : ''}${opts.split ? '&split=1' : ''}`;
}

async function shot(tab, file) {
  try {
    const r = await withTimeout(tab.send('Page.captureScreenshot', { format: 'png' }), 10e3, 'screenshot');
    writeFileSync(file, Buffer.from(r.data, 'base64'));
    return true;
  } catch { return false; }
}

// Hosts a page may talk to: only the soak server (a second guard next to the Fetch block).
const isLocalUrl = (url) => /^(data:|blob:|about:)/.test(url) || /^https?:\/\/127\.0\.0\.1[:/]/.test(url) || /^wss?:\/\/127\.0\.0\.1[:/]/.test(url);

export async function runSoak(opts, log = console.log) {
  const root = resolve(opts.out);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const name = runName(opts, stamp);
  const dir = join(root, name);
  mkdirSync(dir, { recursive: true });
  const dist = resolve(opts.dist);
  if (!existsSync(join(dist, 'index.html'))) throw new Error(`no build in ${dist}; run npm run build first`);

  const mc = resolveMemCap(opts.memCap, opts.profile);
  const memCap = mc.memCap;
  if (mc.raised) log(`soak ${name}: --mem-cap ${opts.memCap} is below the 3.5G the whole browser needs on ${opts.profile}; using ${memCap}`);
  const prof = profileSettings(opts);
  const { w, h } = opts.tv && opts.size === '1280x720' ? { w: 1920, h: 1080 } : { w: prof.w, h: prof.h };
  const safari = opts.browser === 'safari';
  // the bot reaches the page through the server (any browser); --inject cdp keeps the DevTools injection instead
  const srv = await startServer(dist, { base: opts.build === 'ios' ? '/' : 'auto', inject: opts.inject !== 'cdp', runDir: dir, defaults: opts });
  let chrome = null;
  let sf = null;
  let stub = null; // the stub cloud (F8): a local server, never the live project
  try {
    if (opts.stubPort) stub = await startStubCloud({ port: opts.stubPort, seed: opts.seed });
    if (safari) sf = await launchSafari();
    else chrome = await launchChrome({ chrome: findChrome(opts.chrome), headed: opts.headed, gpu: opts.gpu, angle: opts.angle, audio: opts.audio, plant: opts.plant, w, h, memCap });
  } catch (e) { await srv.close(); await stub?.close(); throw e; }
  // a stop signal kills only the browser process group this run started (chrome.stop uses process.kill(-pgid)), so it cannot be orphaned
  const onSignal = (sig) => { Promise.resolve(chrome?.stop?.()).catch(() => {}).finally(() => { sf?.stop?.().catch(() => {}); process.exit(sig === 'SIGINT' ? 130 : 143); }); };
  const sigterm = () => onSignal('SIGTERM'); const sigint = () => onSignal('SIGINT');
  process.on('SIGTERM', sigterm); process.on('SIGINT', sigint);
  const started = Date.now();
  let cur = null; // the page's DevTools session; F4 and the emulated kill swap it for a new tab on the same profile
  const tab = {
    send: (m, p) => (cur ? cur.send(m, p) : Promise.reject(new Error('no page'))),
    on: (m, fn) => cur?.on(m, fn),
    get closed() { return cur ? cur.closed : true; },
    close() { try { cur?.close(); } catch { /* gone */ } },
  };
  let crash = null; // a fatal kind, or a harness kind (then crash.harness is true)
  let last = { step: 0, phase: 'boot' };
  const pageErrors = [];
  let pageErrorCursor = 0;
  const infos = []; // info events (the emulated memory kill): reported, never a warning or a failure
  let warnings = []; // non-fatal records, merged by message; the run plays on
  const externals = new Map(); // host -> first url, the network guard's catches
  let renderer = null;
  const consoleRing = createRing(30);
  const timings = { runStart: 0 }; // ms since the run began, as Node saw them
  const since = () => Date.now() - started;
  const samplesFile = join(dir, 'samples.ndjson');
  let sampler = null;
  // ---- faults, reloads and the emulated kill (soak plan section 2) ----
  const rssLimit = safari ? 0 : resolveRssLimit(opts.rssLimit, opts.profile);
  const schedule = buildSchedule({ seed: opts.seed, faults: opts.faults, ratePerMin: opts.faultRate, minutes: opts.minutes, scale: opts.faultScale });
  const reloadWindows = []; // ends (ms since epoch) of the windows in which a page reload is expected (harness-started or by design)
  const expectReload = (ms) => { const until = Date.now() + ms; reloadWindows.push(until); if (reloadWindows.length > 50) reloadWindows.shift(); loadSince = Date.now(); };
  const inReloadWindow = (slack = 0) => reloadWindows.some((until) => Date.now() <= until + slack);
  let loadSince = Date.now();   // when the page was last (re)started, for the never-started check
  let navCount = 0;
  let unexpectedReload = null;
  let crashExpected = false;    // F4 / the emulated kill is about to end the page process
  let oomPending = null;
  let walkSeen = false;
  let cursor = 0;
  let faults = null;
  let rss = null;
  // everything that listens to one page; called again for the new tab after F4's crash or the emulated kill
  async function wireTab(t) {
    navCount = 0;
    await t.send('Runtime.enable');
    await t.send('Page.enable');
    await t.send('Log.enable').catch(() => {});
    await t.send('Performance.enable').catch(() => {});
    await t.send('Network.enable').catch(() => {});
    t.on('Runtime.consoleAPICalled', (p) => consoleRing.push(consoleLine(p)));
    t.on('Log.entryAdded', (p) => consoleRing.push(logLine(p.entry)));
    t.on('Page.loadEventFired', () => { timings.pageLoadedMs ??= since(); });
    t.on('Page.frameNavigated', (p) => {
      if (p.frame?.parentId) return;
      navCount += 1;
      if (navCount > 1 && !inReloadWindow(5e3) && !unexpectedReload) unexpectedReload = (p.frame?.url ?? '').split('?')[0];
    });
    t.on('Runtime.exceptionThrown', (p) => pageErrors.push({ kind: 'error', message: (p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text ?? '').split('\n')[0].slice(0, 300), source: (p.exceptionDetails?.url ?? '').split('/').pop(), line: p.exceptionDetails?.lineNumber ?? 0 }));
    t.on('Inspector.targetCrashed', () => { if (!crashExpected && !oomPending) renderer = 'the page process crashed'; });
    // network guard: every request that does not go to 127.0.0.1 fails and is recorded as external-request
    t.on('Fetch.requestPaused', (p) => {
      const url = p.request?.url ?? '';
      if (isLocalUrl(url)) { t.send('Fetch.continueRequest', { requestId: p.requestId }).catch(() => {}); return; }
      let host = url;
      try { host = new URL(url).host; } catch { /* keep the text */ }
      if (!externals.has(host)) externals.set(host, url.split('?')[0].slice(0, 200));
      t.send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }).catch(() => {});
    });
    await t.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    // touch profiles: the bot calls window.__soakTouch(json); each call becomes a real CDP touch event
    if (prof.touch) {
      const touch = createTouchState();
      await t.send('Runtime.addBinding', { name: '__soakTouch' });
      t.on('Runtime.bindingCalled', (p) => {
        if (p.name !== '__soakTouch') return;
        let msg; try { msg = JSON.parse(p.payload); } catch { return; }
        for (const c of touchCommands(touch, msg)) t.send('Input.dispatchTouchEvent', c).catch(() => {});
      });
      await t.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    }
    await t.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: prof.scale, mobile: prof.mobile });
    if (prof.ua) await t.send('Emulation.setUserAgentOverride', { userAgent: prof.ua });
    if (opts.throttle > 1) await t.send('Emulation.setCPUThrottlingRate', { rate: opts.throttle });
    if (opts.inject === 'cdp') await t.send('Page.addScriptToEvaluateOnNewDocument', { source: injectedSource(opts) });
  }
  // a new tab on the SAME Chrome profile (the game's localStorage, with its resume note, is still there)
  async function reopen() {
    const old = cur;
    const nt = await openTab(chrome.port, 'about:blank');
    await wireTab(nt);
    cur = nt;
    last = { step: 0, phase: 'boot' };
    cursor = 0;
    loadSince = Date.now();
    sampler?.reset?.();
    // close the dead tab BEFORE the new one navigates, so no torn window stays up (the new tab already exists, so Chrome never ends)
    try { old?.close(); await old?.closeTarget?.(); } catch { /* gone */ }
    await nt.send('Page.navigate', { url: pageUrl(srv.url, opts) });
  }
  try {
    if (safari) {
      // no DevTools: no throttle, no forced GC, no Fetch guard, no sampler; the page's beacon (server: beats.ndjson) and GL ledger are the instruments
      cur = safariTab(sf.client);
      sampler = { poll: async () => {}, final: async () => {}, cycles: 0 };
      await sf.client.setWindowRect({ x: 0, y: 0, width: w, height: h }).catch(() => {});
      await sf.client.navigate(pageUrl(srv.url, opts));
      log(`soak ${name}: ${opts.minutes} min, seed ${opts.seed}, safari, profile ${opts.profile}`);
    } else {
    cur = await openTab(chrome.port, 'about:blank');
    await wireTab(cur);
    sampler = createSampler({ tab, evalIn, file: samplesFile, pgid: chrome.pid, gpu: opts.gpu, log, since });
    await tab.send('Page.navigate', { url: pageUrl(srv.url, opts) });
    log(`soak ${name}: ${opts.minutes} min, seed ${opts.seed}, gpu ${opts.gpu}${opts.angle ? `+${opts.angle}` : ''}, profile ${opts.profile}, bot from ${opts.inject}${opts.faults.length ? `, faults ${opts.faults.join(',')} (${schedule.length} planned, ${opts.faultRate}/min)` : ''}${rssLimit ? `, rss limit ${rssLimit} MB (page renderer only)` : ''}${memCap ? `, mem cap ${memCap}` : ''}`);
    }

    // the fault runner, the stub cloud and the emulated-kill watcher; all of them go through `tab`, so a reopened page just works
    if (!safari) {
      faults = createFaultRunner({
        schedule, dir, scale: opts.faultScale, since,
        ctl: {
          evalIn: (expr) => withTimeout(evalIn(tab, expr), 15e3, 'fault eval'),
          send: (m, p) => withTimeout(tab.send(m, p), 45e3, m), // a page busy loading a place under software GL can be slow to answer
          reopen, expectReload, expectCrash: (on) => { crashExpected = on; },
          metrics: { w, h, scale: prof.scale, mobile: prof.mobile }, stub, walkSeen: () => walkSeen, log,
        },
      });
      faults.start();
      if (rssLimit > 0) {
        rss = createRssWatcher({
          pgid: chrome.pid, limitMB: rssLimit, log, skip: () => oomPending !== null || faults.holdPolls() || !walkSeen,
          onKill: (info) => { crashExpected = true; faults.holdNow(); oomPending = { ...info, expected: last.fs?.resumeNote === 1, place: last.fs?.place ?? null, seated: !!last.fs?.seated }; },
        });
        rss.start();
      }
    }

    const glWatch = createGlWatch({ lane: opts.gpu, faultsF3: () => faults?.injected.has('F3') ?? false });
    let deadline = started + opts.minutes * 60e3;
    const planted = new Set();
    const plantOnce = async (what, fn) => { if (planted.has(what)) return; planted.add(what); await fn(); };
    const eventLog = []; // every bot event, for warnings
    const recovery = createStuckRecovery();
    const frameWatch = createFrameWatch();
    // a hang (or the game's area-load timer) while the machine itself is saturated is a harness kind, unless a fault was being injected
    const settleOverload = (c) => {
      const o = reclassifyOverload(c, { lt: last.lt ?? null, faultActive: !!faults?.busy || opts.plant === 'hang' });
      if (o) log(`HARNESS box-overloaded: ${c.kind} reclassified (${o.message})`);
      return o ?? c;
    };
    while (Date.now() < deadline && !crash && !(opts.plant === 'stuck' && infos.some((i) => i.kind === RECOVERED_KIND))) {
      await sleep(POLL_MS);
      // what the fault runner found (a walk not picked up again) and what the emulated kill did
      for (const pr of faults?.takeProblems() ?? []) {
        if (pr.fatal && !crash) crash = { kind: pr.kind, message: pr.message, entries: [{ kind: pr.kind, message: pr.message, source: '', line: 0, count: 1 }] };
        else if (!pr.fatal) warnings.push({ kind: pr.kind, message: pr.message, source: '', line: 0, count: 1, at: pr.at });
      }
      if (oomPending && !crash) {
        const info = oomPending;
        const res = await faults.afterKill(info);
        oomPending = null;
        // An injected fault, not a game crash: an info event, unless the walk was not picked up (then resume-failed, fatal).
        const bad = faults.takeProblems();
        const resumed = !bad.some((pr) => pr.fatal);
        infos.push({ kind: 'oom-emulated', message: `emulated memory kill at ${info.rendererMB} MB (renderer, limit ${info.limitMB} MB), the walk was resumed: ${resumed ? 'yes' : 'no'}; ${res.text}`, at: since(), rendererMB: info.rendererMB, gpuMB: info.gpuMB, limitMB: info.limitMB, resumed });
        for (const pr of bad) {
          if (pr.fatal && !crash) crash = { kind: pr.kind, message: pr.message, entries: [{ kind: pr.kind, message: pr.message, source: '', line: 0, count: 1 }] };
          else if (!pr.fatal) warnings.push({ kind: pr.kind, message: pr.message, source: '', line: 0, count: 1, at: pr.at });
        }
        if (crash) break;
        continue;
      }
      if (crash) break;
      if (faults?.holdPolls()) continue; // frozen, or being reopened: nothing can answer
      if (unexpectedReload) { crash = { kind: 'reload-unexpected', message: `the page navigated by itself to ${unexpectedReload}`, entries: [{ kind: 'reload-unexpected', message: unexpectedReload, source: '', line: 0, count: 1 }] }; break; }
      let r;
      try {
        const limit = evalTimeoutFor(last.phase === 'boot' && !last.step ? undefined : last.phase, opts.evalTimeout * 1000, { bootMs: opts.bootEvalTimeout * 1000, areaLoadMs: (opts.areaLoadWait ?? 0) * 1000 });
        const text = await withTimeout(evalIn(tab, 'window.__soak ? JSON.stringify({ step: __soak.step, phase: __soak.phase, events: __soak.events, diag: __soak.diag || null, hops: __soak.hops, places: __soak.places, hides: __soak.hides, frames: __soak.frames, marks: __soak.marks, gl: __soak.gl, glInfo: __soak.glInfo || null, glHistory: __soak.glHistory || [], pauses: __soak.pauses, prompt: __soak.lastPrompt, phases: __soak.phaseCounts, touchSent: __soak.touchSent || 0, cycles: __soak.cycles || 0, net: (window.__soakM && __soakM.net) ? __soakM.net.blocked : null, fs: (window.__soakM && __soakM.faults) ? __soakM.faults.state() : null, lt: (window.__soakM && __soakM.frames) ? { winMs: __soakM.frames.latest ? __soakM.frames.latest.at : 0, winLongMs: __soakM.frames.latest ? __soakM.frames.latest.longtaskMs : 0, totalMs: Date.now() - __soak.started, totalLongMs: __soakM.frames.longtaskMs } : null }) : null'), limit, 'page answer');
        r = text ? JSON.parse(text) : null;
      } catch (e) {
        if (oomPending || crashExpected || inReloadWindow(10e3)) continue; // a page on its way out or back, by design
        const kind = renderer ? 'renderer-crashed' : tab.closed ? 'renderer-crashed' : 'hang';
        crash = { kind, message: renderer ?? e.message, entries: [{ kind, message: renderer ?? e.message, source: '', line: 0 }] };
        crash = settleOverload(crash);
        break;
      }
      if (!r) { if (Date.now() - loadSince > LOAD_TIMEOUT) crash = { kind: 'never-started', message: 'the bot never came up', entries: [] }; continue; }
      if (r.events.length < cursor) cursor = 0; // the page started again (a reload): its event list began anew
      last = r;
      timings.botAnswersMs ??= since();
      // the stuck notice ended a fault episode: recover as a player would (its button), else a fresh tab; never idle on a dead page
      if (recovery.active) {
        const step = recovery.poll({ frames: r.frames, phase: r.phase });
        if (step?.act === 'click') {
          expectReload(30e3);
          try { await evalIn(tab, "document.getElementById('btn-reload') && document.getElementById('btn-reload').click()"); } catch { /* the page is going */ }
        } else if (step?.act === 'reopen') {
          log('stuck recovery: the button did not bring the walk back, opening a fresh tab (same seed and place)');
          expectReload(60e3); crashExpected = true;
          try { await reopen(); } finally { crashExpected = false; }
          recovery.rebase(0); frameWatch.reset();
          continue;
        } else if (step?.done) {
          infos.push({ kind: RECOVERED_KIND, message: 'the designed stuck notice (second context loss within 60 s) ended the fault episode; the walk came back', at: since() });
          log('stuck recovery: the walk is back');
          frameWatch.reset();
        } else if (step?.failed) {
          crash = { kind: FROZEN_KIND, harness: true, message: `the stuck notice could not be recovered, not by its button and not by a fresh tab; ${FROZEN_MESSAGE}`, entries: [] };
          break;
        }
      }
      if (frameWatch.update({ frames: r.frames, walkSeen, planned: recovery.active || r.phase === 'boot' || !!faults?.busy || inReloadWindow(10e3) || oomPending !== null })) {
        crash = { kind: FROZEN_KIND, harness: true, message: FROZEN_MESSAGE, entries: [] };
        break;
      }
      if (r.phase === 'walk') { walkSeen = true; timings.walkMs ??= since(); }
      // a locked or blank screen stops a headed Chrome's frame callbacks: the page answers but never draws (harness problem, never a build verdict)
      if (noFrames({ headed: opts.headed, runMs: since(), frames: r.frames, walkSeen, alive: !tab.closed })) {
        crash = { kind: 'display-asleep', harness: true, message: NO_FRAMES_MESSAGE, entries: [] };
        break;
      }
      for (const [host, url] of Object.entries(r.net ?? {})) if (!externals.has(host)) externals.set(host, url); // the in-page guard's catches, same key as the CDP guard
      if (r.phase !== 'boot' && !crash) { try { await withTimeout(sampler.poll(r), 60e3, 'sampler'); } catch (e) { log(`sampler: ${e.message}`); } }

      // GL identity: a software renderer or the wrong GPU on a lane stops the run (a harness problem, never a build verdict)
      // (an injected context loss makes the string unreadable for a while: that is judged by createGlWatch, never as the wrong GPU)
      if (r.glInfo) {
        const dist = faults?.glDisturbance() ?? { lossAt: null, restoreAt: null };
        const res = glWatch.check({ now: Date.now(), glInfo: r.glInfo, glHistory: r.glHistory, lossAt: dist.lossAt, restoreAt: dist.restoreAt });
        if (res.note) { infos.push({ kind: 'gl-identity-unreadable', message: res.note, at: since() }); log(`gl identity: ${res.note}`); }
        if (res.reread) { try { await evalIn(tab, "window.__soak && __soak.readGl && __soak.readGl('recheck'); undefined"); } catch { /* the page is going */ } }
        if (res.bad) { crash = { kind: res.bad.kind, harness: true, message: res.bad.reason, entries: [] }; break; }
      }

      // plants that Node drives once the walk has run a few seconds (the page-side ones live in bot/plants.js)
      const plant = opts.selfTest ? 'throw' : opts.plant;
      if (walkSeen && r.step > PLANT_AT_STEP && plant) {
        if (plant === 'throw') await plantOnce('throw', () => evalIn(tab, "setTimeout(() => { throw new Error('soak self-test: deliberate error'); }, 10)"));
        else if (plant === 'egress') await plantOnce('egress', () => evalIn(tab, "fetch('https://example.invalid/soak-egress').catch(() => {}); undefined"));
        else if (plant === 'crash') await plantOnce('crash', () => { tab.send('Page.crash').catch(() => {}); });
        else if (plant === 'lose') await plantOnce('lose', async () => { expectReload(30e3); await evalIn(tab, '__soakM.faults.run("F3", { restoreS: 1 })'); log('plant lose: one context loss (the game reloads once and picks the walk up)'); });
        else if (plant === 'stuck') await plantOnce('stuck', async () => { log('plant stuck: two context losses 15 s apart (the designed stuck notice, then recovery)'); deadline = Math.max(deadline, Date.now() + 15e3 + 90e3); /* after the losses wait up to 90 s for the notice and the recovery */ (async () => { await faults.injectLoss(); await sleep(12e3); await faults.injectLoss(); })().catch(() => {}); });
        else if (plant === 'leak') await plantOnce('leak', () => log('plant leak: the page keeps 4 MB and a 1024x1024 texture per return home'));
      }
      if (!walkSeen && Date.now() - started > LOAD_TIMEOUT) { crash = { kind: 'never-started', message: `no walk after ${LOAD_TIMEOUT / 1000} s (phase ${r.phase})`, entries: [] }; break; }

      // new page errors and notes: warnings (play on); the Oops card is the fatal one
      const fresh = r.events.slice(cursor);
      cursor = r.events.length;
      eventLog.push(...fresh);
      const ended = fresh.find((e) => FATAL_PAGE_KINDS.has(e.kind));
      // the game's last-resort notice: designed after a SECOND context loss inside 60 s, a failure otherwise
      const stuck = fresh.find((e) => e.kind === 'stuck');
      if (stuck && !ended) {
        const o = classifyOutcome({ walkEnded: false, stuck: stuck.message, lastLossAgoMs: faults?.lossGapMs() ?? null });
        if (o.fatal) crash = { kind: o.kind, message: o.message, entries: [{ kind: o.kind, message: o.message, source: '', line: 0, count: 1 }] };
        else {
          warnings.push({ kind: o.kind, message: o.message, source: '', line: 0, count: 1, at: since() });
          recovery.begin(r.frames); // the next poll clicks the notice's button, and watches that the walk returns
        }
      }
      const newErrors = pageErrors.slice(pageErrorCursor);
      pageErrorCursor = pageErrors.length;
      const diagLines = r.diag?.total > 0 ? r.diag.lines : [];
      const noted = [
        ...fresh.filter((e) => e.kind === 'error' || e.kind === 'rejection'),
        ...diagLines.map((e) => ({ ...e, kind: 'diagnostics' })), ...newErrors,
      ].map((e) => ({ kind: normalizeKind(e.kind), message: e.message, source: e.source ?? '', line: e.line ?? 0, count: e.count ?? 1, at: since() }));
      if (noted.length) {
        warnings = mergeEntries([...warnings, ...noted]).map((e) => ({ ...e, kind: e.kind === 'rejection' ? 'console-error' : e.kind, at: e.at ?? since() }));
      }
      if (externals.size) {
        const have = new Set(warnings.filter((x) => x.kind === 'external-request').map((x) => x.message));
        for (const [host, url] of externals) if (!have.has(host)) warnings.push({ kind: 'external-request', message: host, source: url, line: 0, count: 1, at: since() });
      }
      if (ended) crash = settleOverload({ kind: 'walk-ended', message: warnings[0]?.message ?? 'the Home again card showed', entries: mergeEntries([{ kind: 'walk-ended', message: ended.message, source: '', line: 0, count: 1 }, ...warnings.filter((x) => x.kind !== 'external-request').map((x) => ({ ...x, kind: 'error' }))]) });
    }
    rss?.stop();
    await faults?.stop({ restore: !crash }); // undo what is still in force (network, viewport, filled storage)
    const minutes = Math.round((Date.now() - started) / 600) / 100;
    // What the machine was doing: timings (page marks are ms since page start), the GL renderer,
    // Performance.getMetrics and the last console lines.
    let metrics = null;
    if (crash) { try { metrics = formatMetrics((await withTimeout(tab.send('Performance.getMetrics'), 8e3, 'metrics')).metrics); } catch (e) { metrics = { error: e.message }; } }
    // the run's identity: the last read that gave a string (a context loss at the very end leaves 'unknown' as the latest read)
    const glInfo = [...(last.glHistory ?? [])].reverse().find((h) => !glUnreadable(h)) ?? last.glInfo ?? null;
    const gl = { lane: opts.gpu, angle: opts.angle, renderer: glInfo?.renderer ?? null, vendor: glInfo?.vendor ?? null, version: glInfo?.version ?? null, webgl2: glInfo?.webgl2 ?? null, software: glInfo ? glIsSoftware(glInfo.renderer) : null };
    const where = { gl: last.gl ?? null, softwareGl: last.gl ? isSoftwareGl(last.gl) : null, glInfo: gl, glHistory: last.glHistory ?? [], size: `${w}x${h}`, quality: opts.quality, evalTimeoutS: opts.evalTimeout, bootEvalTimeoutS: opts.bootEvalTimeout, areaLoadWaitS: opts.areaLoadWait, frames: last.frames ?? 0, pageMarksMs: last.marks ?? {}, nodeTimingsMs: timings };
    // the last sample, then leak detection over the post-GC home samples (a short run just says it had too few cycles)
    // (a dead or hung page has nothing to sample)
    try { if (!crash) await withTimeout(sampler?.final() ?? Promise.resolve(), 20e3, 'final sample'); } catch (e) { log(`sampler: ${e.message}`); }
    let leak = null;
    try { leak = analyze(readSamples(samplesFile), { places: undefined }); } catch { /* no samples */ }
    if (leak?.leak) for (const f of leak.findings) warnings.push({ kind: 'leak', message: f.message, source: f.metric, line: 0, count: 1, at: since() });
    const kinds = [...(crash ? [crash.kind] : []), ...warnings.map((x) => x.kind)];
    const status = crash ? (isHarness(crash.kind) ? 'harness' : 'crash') : warnings.length ? 'warn' : 'ok';
    const run = {
      name, status, verdict: verdict([...(crash && !isHarness(crash.kind) ? [{ kind: crash.kind }] : []), ...warnings]), minutes, steps: last.step, hops: last.hops, hides: last.hides, phases: last.phases, ...where,
      places: last.places, pauses: last.pauses, profile: opts.profile, rung: opts.rung, audio: opts.audio, plant: opts.plant ?? (opts.selfTest ? 'throw' : null),
      plantCaught: plantCaught(opts.plant ?? (opts.selfTest ? 'throw' : null), kinds), touchEvents: last.touchSent ?? 0, faultsPlanned: schedule.length, faultsInjected: faults ? [...faults.injected] : [], faults: faults ? faults.last() : [], rssLimitMB: rssLimit || null, rssPeakMB: rss?.peakMB ?? null, gpuRssPeakMB: rss?.gpuPeakMB ?? null, rssMeasures: rssLimit ? 'page renderer process (largest --type=renderer)' : null, info: infos, stub: stub ? stub.stats : null, warnings, harness: crash && isHarness(crash.kind) ? { kind: crash.kind, message: crash.message } : null,
      lastBeat: srv.latestBeat(), beats: srv.beats(), browser: opts.browser, leak, samples: sampler ? { file: 'samples.ndjson', cycles: sampler.cycles } : null, args: opts, replay: replayCommand(opts),
    };
    if (crash) {
      const screenshot = (await shot(tab, join(dir, 'crash.png'))) ? 'crash.png' : null;
      // the diagnostics record as the page shows it, once more, for the file
      let diag = null;
      try { diag = await withTimeout(evalIn(tab, 'JSON.stringify(window.__soak && window.__soak.diag)'), 5e3, 'diag read'); } catch { /* the page is gone */ }
      // a harness problem never goes into crash.json, so it never joins the crash groups or a build verdict
      writeFileSync(join(dir, crash.harness ? 'harness.json' : 'crash.json'), `${JSON.stringify({
        kind: crash.kind, message: crash.message, entries: crash.entries, seed: opts.seed, step: last.step, phase: last.phase, lastPrompt: last.prompt,
        place: opts.place, cat: opts.cat, args: opts, elapsedMin: minutes, screenshot, diagnostics: diag ? JSON.parse(diag) : null,
        replay: replayCommand(opts), ...where, metrics, console: consoleRing.list(), warnings, faults: faults ? faults.last() : [],
      }, null, 2)}\n`);
      log(`${crash.harness ? 'HARNESS' : 'CRASH'} ${crash.kind}: ${crash.message}`);
    }
    if (!crash) await shot(tab, join(dir, 'end.png'));
    writeFileSync(join(dir, 'run.json'), `${JSON.stringify(run, null, 2)}\n`);
    log(`soak ${name}: ${run.status}, ${minutes} min, ${last.step} steps, ${last.hops ?? 0} hops, ${last.hides ?? 0} hidden-tab returns, ${warnings.length} warnings, gl ${gl.renderer ?? '?'}`);
    return run;
  } finally {
    try { tab?.close(); } catch { /* gone */ }
    process.off('SIGTERM', sigterm); process.off('SIGINT', sigint);
    if (sf) await sf.stop().catch(() => {});
    rss?.stop();
    await stub?.close().catch(() => {});
    if (chrome) await chrome.stop();
    await srv.close();
    writeSummary(root);
  }
}

// --serve-only: serve a build for a real device to open (the A10 iPad recipe). Prints the address, keeps the
// beacon's heartbeat in a run folder, and stops on Ctrl-C (SIGINT/SIGTERM).
export async function serveOnly(opts, log = console.log, until = new Promise((done) => { for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, done); })) {
  const dist = resolve(opts.dist);
  if (!existsSync(join(dist, 'index.html'))) throw new Error(`no build in ${dist}; run ${opts.build === 'ios' ? 'npm run build:ios' : 'npm run build'} first`);
  const root = resolve(opts.out);
  const dir = join(root, `${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}-serve-${opts.place}-s${opts.seed}`);
  const srv = await startServer(dist, { base: opts.build === 'ios' ? '/' : 'auto', lan: opts.lan, port: opts.port, inject: true, runDir: dir, defaults: opts });
  const q = `?soak=1&perf=1&tv=${opts.tv}&seed=${opts.seed}&place=${opts.place}&cat=${opts.cat}&profile=${opts.profile}${opts.rung !== null && opts.rung !== undefined ? `&rung=${opts.rung}` : ''}`;
  log(`serving ${dist} (${opts.build} build, base ${srv.base})`);
  if (opts.lan && !srv.lanIp) log('no LAN address found; the server listens on every interface, use this machine\'s address by hand');
  log(`open this on the device: ${srv.url}${q}`);
  log(`beats and heartbeat.json go to ${dir}`);
  log('plain http is not a secure context, so the service worker stays off; Ctrl-C stops the server');
  await until;
  await srv.close();
  log(`stopped; ${srv.beats()} beats received`);
  return srv;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let opts;
  try { opts = parseSoakArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); }
  (opts.serveOnly ? serveOnly(opts).then(() => ({ status: 'ok' })) : runSoak(opts)).then((run) => process.exit(run.status === 'ok' || run.status === 'warn' ? 0 : run.status === 'harness' ? 4 : 3)).catch((e) => { console.error(e.message); process.exit(1); });
}
