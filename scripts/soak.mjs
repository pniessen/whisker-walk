#!/usr/bin/env node
// Overnight soak: plays the BUILT game (dist/) in Chrome with a seeded bot to find crashes.
// See docs/soak.md. One run = one Chrome, one place, one cat, for --minutes.
//   node scripts/soak.mjs --seed 7 --place reef --cat tabby --tv 0 --throttle 1 --minutes 5 --couch 0
// On a crash it writes soak-out/<run>/crash.json and a screenshot and exits 3.
// Exit codes: 0 clean (warnings allowed), 3 a fatal crash found, 4 a harness problem (wrong or software GL; never a
// build verdict), 1 the soak itself failed. Non-fatal errors are logged in run.json and the run plays on.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseSoakArgs, replayCommand, runName } from './soak/args.mjs';
import { findChrome, launchChrome, openTab, evalIn } from './soak/chrome.mjs';
import { startServer } from './soak/server.mjs';
import { buildSeedSave, seedSettings, SAVE_KEY, SETTINGS_KEY } from './soak/save.mjs';
import { BOOT_EVAL_TIMEOUT_MS, consoleLine, createRing, evalTimeoutFor, formatMetrics, isSoftwareGl, logLine, parseSize } from './soak/diagnose.mjs';
import { mergeEntries } from './soak/groups.mjs';
import { writeSummary } from './soak/summary.mjs';
import { glChanged, glIsSoftware, glVerdict, isHarness, normalizeKind, plantCaught, verdict } from './soak/classify.mjs';
import { profileSettings } from './soak/profiles.mjs';
import { createTouchState, touchCommands } from './soak/touch.mjs';
import { createSampler } from './soak/sampler.mjs';
import { analyze, readSamples } from './soak/leak.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const POLL_MS = 1000;
const LOAD_TIMEOUT = 180e3;  // the game never reached a walk (slow throttled runs get this long)
const FATAL_PAGE_KINDS = new Set(['walk-ended']); // what the page bot reports that ends a run; its errors are warnings now
const PLANT_AT_STEP = 120; // plants driven from Node fire once the walk has run this many bot ticks
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${what} timed out after ${ms} ms`)), ms))]);

// The modules in scripts/soak/bot/*.js, in name order (later builders add files there).
export function botModules() {
  const dir = join(HERE, 'soak', 'bot');
  return readdirSync(dir).filter((f) => f.endsWith('.js')).sort().map((f) => readFileSync(join(dir, f), 'utf8'));
}

export function injectedSource(opts) {
  const prof = profileSettings(opts);
  const cfg = { seed: opts.seed, place: opts.place, couch: !!opts.couch, hiddenTab: !!opts.hiddenTab, touch: !!opts.touch, touchCdp: prof.touch, plant: opts.plant ?? null, travel: true, sampler: true, cycleSec: opts.cycle || 0 };
  const save = JSON.stringify(buildSeedSave({ place: opts.place, cat: opts.cat }));
  const settings = JSON.stringify(seedSettings({ tv: opts.tv, couch: opts.couch, quality: opts.quality, audio: opts.audio }));
  const seed = `try { if (!localStorage.getItem('__soak_seeded')) { localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(save)}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(settings)}); localStorage.setItem('__soak_seeded', '1'); } } catch (e) {}`;
  // the iOS app's bridge object, as the app plants it before the game boots (the game then picks its own rung)
  const bridge = prof.bridge ? `try { Object.defineProperty(window, '__whiskerDevice', { value: Object.freeze(${JSON.stringify(prof.bridge)}), configurable: true }); } catch (e) {}\n` : '';
  return `${seed}\n${bridge}window.__SOAK_CFG = ${JSON.stringify(cfg)};\n${botModules().join('\n')}\n${readFileSync(join(HERE, 'soak', 'pagebot.js'), 'utf8')}`;
}

export function pageUrl(base, opts) {
  return `${base}?perf=1&tv=${opts.tv}&coop=${opts.couch}${opts.rung !== null && opts.rung !== undefined ? `&rung=${opts.rung}` : ''}${opts.split ? '&split=1' : ''}`;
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

  const prof = profileSettings(opts);
  const { w, h } = opts.tv && opts.size === '1280x720' ? { w: 1920, h: 1080 } : { w: prof.w, h: prof.h };
  const srv = await startServer(dist);
  const chrome = await launchChrome({ chrome: findChrome(opts.chrome), headed: opts.headed, gpu: opts.gpu, angle: opts.angle, audio: opts.audio, plant: opts.plant, w, h });
  // a stop signal kills only the Chrome process group this run started (process.kill(-pgid) inside chrome.stop), so it cannot be orphaned
  const onSignal = (sig) => { chrome.stop().catch(() => {}).finally(() => process.exit(sig === 'SIGINT' ? 130 : 143)); };
  const sigterm = () => onSignal('SIGTERM'); const sigint = () => onSignal('SIGINT');
  process.on('SIGTERM', sigterm); process.on('SIGINT', sigint);
  const started = Date.now();
  let tab = null;
  let crash = null; // a fatal kind, or a harness kind (then crash.harness is true)
  let last = { step: 0, phase: 'boot' };
  const pageErrors = [];
  let pageErrorCursor = 0;
  let warnings = []; // non-fatal records, merged by message; the run plays on
  const externals = new Map(); // host -> first url, the network guard's catches
  let renderer = null;
  const consoleRing = createRing(30);
  const timings = { runStart: 0 }; // ms since the run began, as Node saw them
  const since = () => Date.now() - started;
  const samplesFile = join(dir, 'samples.ndjson');
  let sampler = null;
  try {
    tab = await openTab(chrome.port, 'about:blank');
    await tab.send('Runtime.enable');
    await tab.send('Page.enable');
    await tab.send('Log.enable').catch(() => {});
    await tab.send('Performance.enable').catch(() => {});
    tab.on('Runtime.consoleAPICalled', (p) => consoleRing.push(consoleLine(p)));
    tab.on('Log.entryAdded', (p) => consoleRing.push(logLine(p.entry)));
    tab.on('Page.loadEventFired', () => { timings.pageLoadedMs ??= since(); });
    tab.on('Runtime.exceptionThrown', (p) => pageErrors.push({ kind: 'error', message: (p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text ?? '').split('\n')[0].slice(0, 300), source: (p.exceptionDetails?.url ?? '').split('/').pop(), line: p.exceptionDetails?.lineNumber ?? 0 }));
    tab.on('Inspector.targetCrashed', () => { renderer = 'the page process crashed'; });
    // network guard: every request that does not go to 127.0.0.1 fails and is recorded as external-request
    tab.on('Fetch.requestPaused', (p) => {
      const url = p.request?.url ?? '';
      if (isLocalUrl(url)) { tab.send('Fetch.continueRequest', { requestId: p.requestId }).catch(() => {}); return; }
      let host = url;
      try { host = new URL(url).host; } catch { /* keep the text */ }
      if (!externals.has(host)) externals.set(host, url.split('?')[0].slice(0, 200));
      tab.send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' }).catch(() => {});
    });
    await tab.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    // touch profiles: the bot calls window.__soakTouch(json); each call becomes a real CDP touch event
    if (prof.touch) {
      const touch = createTouchState();
      await tab.send('Runtime.addBinding', { name: '__soakTouch' });
      tab.on('Runtime.bindingCalled', (p) => {
        if (p.name !== '__soakTouch') return;
        let msg; try { msg = JSON.parse(p.payload); } catch { return; }
        for (const c of touchCommands(touch, msg)) tab.send('Input.dispatchTouchEvent', c).catch(() => {});
      });
      await tab.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    }
    await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: prof.scale, mobile: prof.mobile });
    if (prof.ua) await tab.send('Emulation.setUserAgentOverride', { userAgent: prof.ua });
    if (opts.throttle > 1) await tab.send('Emulation.setCPUThrottlingRate', { rate: opts.throttle });
    sampler = createSampler({ tab, evalIn, file: samplesFile, pgid: chrome.pid, gpu: opts.gpu, log, since });
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: injectedSource(opts) });
    await tab.send('Page.navigate', { url: pageUrl(srv.url, opts) });
    log(`soak ${name}: ${opts.minutes} min, seed ${opts.seed}, gpu ${opts.gpu}${opts.angle ? `+${opts.angle}` : ''}, profile ${opts.profile}`);

    let cursor = 0;
    const deadline = started + opts.minutes * 60e3;
    let walkSeen = false;
    const planted = new Set();
    const plantOnce = async (what, fn) => { if (planted.has(what)) return; planted.add(what); await fn(); };
    const eventLog = []; // every bot event, for warnings
    while (Date.now() < deadline && !crash) {
      await sleep(POLL_MS);
      let r;
      try {
        const limit = evalTimeoutFor(last.phase === 'boot' && !last.step ? undefined : last.phase, opts.evalTimeout * 1000);
        const text = await withTimeout(evalIn(tab, 'window.__soak ? JSON.stringify({ step: __soak.step, phase: __soak.phase, events: __soak.events, diag: __soak.diag || null, hops: __soak.hops, places: __soak.places, hides: __soak.hides, frames: __soak.frames, marks: __soak.marks, gl: __soak.gl, glInfo: __soak.glInfo || null, glHistory: __soak.glHistory || [], pauses: __soak.pauses, prompt: __soak.lastPrompt, phases: __soak.phaseCounts, touchSent: __soak.touchSent || 0, cycles: __soak.cycles || 0, net: (window.__soakM && __soakM.net) ? __soakM.net.blocked : null }) : null'), limit, 'page answer');
        r = text ? JSON.parse(text) : null;
      } catch (e) {
        const kind = renderer ? 'renderer-crashed' : tab.closed ? 'renderer-crashed' : 'hang';
        crash = { kind, message: renderer ?? e.message, entries: [{ kind, message: renderer ?? e.message, source: '', line: 0 }] };
        break;
      }
      if (!r) { if (Date.now() - started > LOAD_TIMEOUT) crash = { kind: 'never-started', message: 'the bot never came up', entries: [] }; continue; }
      last = r;
      timings.botAnswersMs ??= since();
      if (r.phase === 'walk') { walkSeen = true; timings.walkMs ??= since(); }
      for (const [host, url] of Object.entries(r.net ?? {})) if (!externals.has(host)) externals.set(host, url); // the in-page guard's catches, same key as the CDP guard
      if (r.phase !== 'boot' && !crash) { try { await sampler.poll(r); } catch (e) { log(`sampler: ${e.message}`); } }

      // GL identity: a software renderer or the wrong GPU on a lane stops the run (a harness problem, never a build verdict)
      if (r.glInfo) {
        const v = glVerdict(opts.gpu, r.glInfo.renderer);
        const bad = !v.ok ? v : (opts.gpu !== 'software' && !r.glInfo.webgl2 ? { kind: 'gl-fallback', reason: 'no WebGL2 on a hardware lane' } : glChanged(r.glHistory, false));
        if (bad) { crash = { kind: bad.kind, harness: true, message: bad.reason, entries: [] }; break; }
      }

      // plants that Node drives once the walk has run a few seconds (the page-side ones live in bot/plants.js)
      const plant = opts.selfTest ? 'throw' : opts.plant;
      if (walkSeen && r.step > PLANT_AT_STEP && plant) {
        if (plant === 'throw') await plantOnce('throw', () => evalIn(tab, "setTimeout(() => { throw new Error('soak self-test: deliberate error'); }, 10)"));
        else if (plant === 'egress') await plantOnce('egress', () => evalIn(tab, "fetch('https://example.invalid/soak-egress').catch(() => {}); undefined"));
        else if (plant === 'crash') await plantOnce('crash', () => { tab.send('Page.crash').catch(() => {}); });
        else if (plant === 'leak') await plantOnce('leak', () => log('plant leak: the page keeps 4 MB and a 1024x1024 texture per return home'));
      }
      if (!walkSeen && Date.now() - started > LOAD_TIMEOUT) { crash = { kind: 'never-started', message: `no walk after ${LOAD_TIMEOUT / 1000} s (phase ${r.phase})`, entries: [] }; break; }

      // new page errors and notes: warnings (play on); the Oops card is the fatal one
      const fresh = r.events.slice(cursor);
      cursor = r.events.length;
      eventLog.push(...fresh);
      const ended = fresh.find((e) => FATAL_PAGE_KINDS.has(e.kind));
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
      if (ended) crash = { kind: 'walk-ended', message: warnings[0]?.message ?? 'the Home again card showed', entries: mergeEntries([{ kind: 'walk-ended', message: ended.message, source: '', line: 0, count: 1 }, ...warnings.filter((x) => x.kind !== 'external-request').map((x) => ({ ...x, kind: 'error' }))]) };
    }
    const minutes = Math.round((Date.now() - started) / 600) / 100;
    // What the machine was doing: timings (page marks are ms since page start), the GL renderer,
    // Performance.getMetrics and the last console lines.
    let metrics = null;
    if (crash) { try { metrics = formatMetrics((await withTimeout(tab.send('Performance.getMetrics'), 8e3, 'metrics')).metrics); } catch (e) { metrics = { error: e.message }; } }
    const glInfo = last.glInfo ?? null;
    const gl = { lane: opts.gpu, angle: opts.angle, renderer: glInfo?.renderer ?? null, vendor: glInfo?.vendor ?? null, version: glInfo?.version ?? null, webgl2: glInfo?.webgl2 ?? null, software: glInfo ? glIsSoftware(glInfo.renderer) : null };
    const where = { gl: last.gl ?? null, softwareGl: last.gl ? isSoftwareGl(last.gl) : null, glInfo: gl, glHistory: last.glHistory ?? [], size: `${w}x${h}`, quality: opts.quality, evalTimeoutS: opts.evalTimeout, bootEvalTimeoutS: BOOT_EVAL_TIMEOUT_MS / 1000, frames: last.frames ?? 0, pageMarksMs: last.marks ?? {}, nodeTimingsMs: timings };
    // the last sample, then leak detection over the post-GC home samples (a short run just says it had too few cycles)
    await sampler?.final();
    let leak = null;
    try { leak = analyze(readSamples(samplesFile), { places: undefined }); } catch { /* no samples */ }
    if (leak?.leak) for (const f of leak.findings) warnings.push({ kind: 'leak', message: f.message, source: f.metric, line: 0, count: 1, at: since() });
    const kinds = [...(crash ? [crash.kind] : []), ...warnings.map((x) => x.kind)];
    const status = crash ? (isHarness(crash.kind) ? 'harness' : 'crash') : warnings.length ? 'warn' : 'ok';
    const run = {
      name, status, verdict: verdict([...(crash && !isHarness(crash.kind) ? [{ kind: crash.kind }] : []), ...warnings]), minutes, steps: last.step, hops: last.hops, hides: last.hides, phases: last.phases, ...where,
      places: last.places, pauses: last.pauses, profile: opts.profile, rung: opts.rung, audio: opts.audio, plant: opts.plant ?? (opts.selfTest ? 'throw' : null),
      plantCaught: plantCaught(opts.plant ?? (opts.selfTest ? 'throw' : null), kinds), touchEvents: last.touchSent ?? 0, warnings, harness: crash && isHarness(crash.kind) ? { kind: crash.kind, message: crash.message } : null,
      leak, samples: sampler ? { file: 'samples.ndjson', cycles: sampler.cycles } : null, args: opts, replay: replayCommand(opts),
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
        replay: replayCommand(opts), ...where, metrics, console: consoleRing.list(), warnings,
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
    await chrome.stop();
    await srv.close();
    writeSummary(root);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let opts;
  try { opts = parseSoakArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); }
  runSoak(opts).then((run) => process.exit(run.status === 'ok' || run.status === 'warn' ? 0 : run.status === 'harness' ? 4 : 3)).catch((e) => { console.error(e.message); process.exit(1); });
}
