// Fault injection, the Node/CDP side (soak plan section 2 "Faults"). A seeded timetable (faultplan.mjs) is played
// one fault at a time against the running page: what Chrome can do (freeze, resize, offline, slow network, reload,
// crash, memory pressure) it does over DevTools; what only the page can do (context loss, storage full, audio,
// device events, pad unplugging) it asks bot/faults.js to do. Every fault is logged with its time and the game's
// state to faults.ndjson (a start line and an end line); the last 20 ride along on any crash record.
// The driver (scripts/soak.mjs) owns the tab; the runner reaches it only through `ctl`:
//   ctl.evalIn(expr) -> value        ctl.send(method, params)       ctl.reopen() -> a new tab on the SAME profile
//   ctl.expectReload(ms)             ctl.expectCrash(on)            ctl.metrics { w, h, scale, mobile }
//   ctl.stub (stub cloud or null)    ctl.walkSeen()                 ctl.log(text)
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { FAULT_NAMES, RESUME_NOTES_MS, RESUME_WAIT_MS, GL_RELOAD_GAP_MS, MIN_LOSS_GAP_MS, createRing, judgeResume } from './faultplan.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HOLD_MAX_MS = 5 * 60e3; // polls are never held longer than this, whatever a fault does
const STATE_WAIT_MS = 120e3;  // how long a fault waits for the game to be in the state it asked for

export function createFaultRunner({ schedule, ctl, dir, scale = 1, since = () => 0, now = Date.now, minLossGapMs = MIN_LOSS_GAP_MS }) {
  const file = dir ? join(dir, 'faults.ndjson') : null;
  const ring = createRing();
  const problems = [];
  const injected = new Set();
  let stopped = false;
  let holdSince = 0;
  let lastLossAt = null;
  let prevLossAt = null;
  let lastRestoreAt = null; // when the last injected context loss is due to be restored (its restoreS after the loss)
  let current = null;
  let runPromise = null;

  const write = (rec) => { if (file) { try { appendFileSync(file, `${JSON.stringify(rec)}\n`); } catch { /* a full disk must not stop the run */ } } };
  const nap = async (ms) => { const end = now() + ms; while (!stopped && now() < end) await sleep(Math.min(250, end - now())); };
  const hold = (on) => { holdSince = on ? now() : 0; };
  const page = async (expr) => { try { const t = await ctl.evalIn(`JSON.stringify(${expr})`); return t ? JSON.parse(t) : null; } catch { return null; } };
  const readState = async () => (await page('window.__soakM && __soakM.faults ? __soakM.faults.state() : null')) ?? { phase: 'unknown' };
  const cdp = async (method, params) => { try { return { ok: true, result: await ctl.send(method, params) }; } catch (e) { return { ok: false, error: e.message }; } };
  const problem = (kind, message, fatal = true) => { problems.push({ kind, message, fatal, fault: current ? { n: current.n, id: current.id } : null, at: since() }); };

  // wait until the game is in the wanted state; true when it is, false after STATE_WAIT_MS (the fault then goes ahead anyway)
  async function waitFor(pred, ms = STATE_WAIT_MS) {
    const end = now() + ms;
    while (!stopped && now() < end) { const s = await readState(); if (pred(s)) return s; await nap(500); }
    return null;
  }
  const walking = (s) => s.phase === 'walk';

  // ---- the faults -----------------------------------------------------------------------------------
  async function f1(p) {
    if (p.inPage) {
      const r = await page('__soakM.faults.putAway()');
      await nap(p.holdS * 1000);
      await page('(function(){ var F = __soakM.faults; return F.comeBack ? F.comeBack() : null; })()');
      return `in-page hide ${p.holdS} s (${r})`;
    }
    hold(true); // a frozen page cannot answer, so the driver stops asking
    const a = await cdp('Page.setWebLifecycleState', { state: 'frozen' });
    if (!a.ok) { hold(false); return `unsupported: ${a.error}`; }
    await nap(p.holdS * 1000);
    const b = await cdp('Page.setWebLifecycleState', { state: 'active' });
    await nap(1500);
    hold(false);
    return b.ok ? `frozen ${p.holdS} s, then active` : `frozen ${p.holdS} s; active failed: ${b.error}`;
  }

  async function f2(p) {
    const { w, h, scale: sc, mobile } = ctl.metrics;
    const set = (width, height, orient) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: sc, mobile, screenOrientation: orient });
    const land = { type: 'landscapePrimary', angle: 0 };
    const port = { type: 'portraitPrimary', angle: 90 };
    let n = 0;
    if (p.kind === 'burst') {
      for (let i = 0; i < p.n; i++) {
        const j = 40 + ((i * 53) % 120);
        const r = await set(Math.max(320, w - j * (i % 2 ? -1 : 1)), Math.max(240, h - (j >> 1)), land);
        if (r.ok) n += 1;
        await page('__soakM.faults.run("F2", { n: 1, kind: "burst" })');
        await nap(150);
      }
      await set(w, h, land);
      return `${n} quick resizes, back to ${w}x${h}`;
    }
    await set(h, w, port);
    await page('__soakM.faults.run("F2", { n: 3, kind: "rotate" })');
    await nap(p.holdS * 1000);
    await set(w, h, land);
    await page('__soakM.faults.run("F2", { n: 3, kind: "rotate" })');
    return `rotated to ${h}x${w} for ${p.holdS} s, then back`;
  }

  async function f3(p) {
    const want = { walk: walking, load: (s) => s.phase === 'loading', seated: (s) => walking(s) && s.seated, home: (s) => s.phase === 'home' }[p.when] ?? walking;
    const got = await waitFor(want);
    if (!got && stopped) return 'skipped (run over)';
    // never a second loss inside the gap, whatever the table says (the designed stuck notice must not come by accident);
    // a deliberate one (the stuck plant) passes deliberate: true
    if (!p.deliberate && lastLossAt !== null && now() - lastLossAt < minLossGapMs) return `skipped (previous context loss ${Math.round((now() - lastLossAt) / 1000)} s ago, minimum gap ${Math.round(minLossGapMs / 1000)} s)`;
    const note = got ? `state ${p.when}` : `state ${p.when} not reached in ${STATE_WAIT_MS / 1000} s, fired anyway`;
    ctl.expectReload(GL_RELOAD_GAP_MS / 3);
    const ago = lastLossAt === null ? null : now() - lastLossAt;
    prevLossAt = lastLossAt;
    lastLossAt = now();
    lastRestoreAt = lastLossAt + p.restoreS * 1000;
    const r = await page(`__soakM.faults.run("F3", { restoreS: ${p.restoreS} })`);
    await nap(Math.max(p.restoreS * 1000, 2500));
    return `${r} (${note}${ago !== null ? `, previous loss ${Math.round(ago / 1000)} s ago` : ''})`;
  }

  // The walk was put away the way iOS does it and the page closed. Reopen and check it is picked up (at most
  // RESUME_MAX_TRIES = 2 tries, as the game itself counts them).
  async function f4(p) {
    if (p.seated) await waitFor((s) => walking(s) && s.seated, 60e3);
    const before = await readState();
    hold(true);
    await page('__soakM.faults.putAway()');
    await nap(400); // pagehide has written the resume note
    const after = await readState();
    const expected = after.resumeNote === 1;
    const info = { phase: before.phase, place: before.place, seated: before.seated, noteWritten: after.resumeNote === 1 };
    ctl.expectReload(RESUME_WAIT_MS + 30e3);
    let baseline = after.welcome ?? 0;
    if (p.mode === 'crash') {
      ctl.expectCrash(true);
      cdp('Page.crash'); // the answer may never come: the page is gone
      await nap(500);
      await ctl.reopen();
      baseline = 0; // a new tab: new session storage
      ctl.expectCrash(false);
    } else {
      await cdp('Page.reload', { ignoreCache: false });
    }
    const res = await checkResume({ expected, baseline, info, label: p.mode });
    return `${p.mode}; ${res.text}`;
  }

  // The page is coming back (reloaded, or a new tab on the same profile). Once the bot answers again the driver may poll it;
  // then the walk must be picked up: "Welcome back" within 60 s, no frame notes in the 10 s after it, at most 2 tries.
  async function checkResume({ expected, baseline, info, label }) {
    await waitFor((s) => s.phase && s.phase !== 'unknown', 90e3);
    hold(false);
    if (stopped) return { verdict: null, welcomeMs: null, frameNotes: 0, text: `run over before the check ${JSON.stringify(info)}` };
    if (!expected) return { verdict: null, welcomeMs: null, frameNotes: 0, text: `no resume note (nothing to pick up) ${JSON.stringify(info)}` };
    let welcomeMs = null; let frameNotes = 0; let tries = 0;
    for (tries = 1; tries <= 2; tries++) {
      const t0 = now();
      const ok = await waitFor((s) => (s.welcome ?? 0) > baseline, RESUME_WAIT_MS);
      if (ok) { welcomeMs = now() - t0; break; }
      if (!expected || stopped) break;
      if (tries < 2) { ctl.expectReload(RESUME_WAIT_MS + 30e3); await cdp('Page.reload', { ignoreCache: false }); await waitFor((s) => s.phase && s.phase !== 'unknown', 90e3); }
    }
    if (welcomeMs !== null) {
      await nap(RESUME_NOTES_MS);
      frameNotes = (await page('__soakM.faults.frameNotes()')) ?? 0;
    }
    const verdict = judgeResume({ expected, welcomeMs, frameNotes });
    if (verdict) problem(verdict.kind, `${verdict.message} (${label}, ${JSON.stringify(info)}, ${Math.min(tries, 2)} tries)`);
    return { verdict, welcomeMs, frameNotes, text: `${expected ? (welcomeMs !== null ? `Welcome back after ${Math.round(welcomeMs / 100) / 10} s, ${frameNotes} frame notes` : 'NO Welcome back') : 'no resume note (nothing to pick up)'} ${JSON.stringify(info)}` };
  }

  async function f5(p) {
    const a = await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    if (!a.ok) return `unsupported: ${a.error}`;
    let across = false;
    if (p.across) { await nap(2000); across = !!(await page('__soakM.faults.travelNow()')); }
    await nap(p.holdS * 1000);
    await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    return `offline ${p.holdS} s${across ? ', across a place change' : ''}`;
  }

  async function f6(p) {
    const bps = Math.round((p.kbps * 1000) / 8);
    const a = await cdp('Network.emulateNetworkConditions', { offline: false, latency: p.rttMs, downloadThroughput: bps, uploadThroughput: bps });
    if (!a.ok) return `unsupported: ${a.error}`;
    await nap(1500);
    const travelled = !!(await page('__soakM.faults.travelNow()'));
    await nap(p.holdS * 1000);
    await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    return `${p.kbps} kbps / ${p.rttMs} ms for ${p.holdS} s${travelled ? ' during a place change' : ''}`;
  }

  async function f7(p) {
    const r = await page('__soakM.faults.run("F7")');
    await nap(p.holdS * 1000);
    const freed = await page('__soakM.faults.freeStorage()');
    return `${r}; freed ${freed} keys after ${p.holdS} s`;
  }

  async function f8(p) {
    if (!ctl.stub) return 'skipped (no stub cloud)';
    ctl.stub.setMode(p.mode);
    await nap(p.holdS * 1000);
    ctl.stub.setMode(null);
    return `stub answers ${p.mode} for ${p.holdS} s`;
  }

  async function f10(p) {
    const parts = [];
    if (p.which !== 'device') { const a = await cdp('Memory.simulatePressureNotification', { level: 'critical' }); parts.push(a.ok ? 'critical pressure' : `pressure unsupported (${a.error})`); }
    if (p.which !== 'pressure') parts.push(await page('__soakM.faults.run("F10")'));
    return parts.join('; ');
  }

  const SIMPLE = { F9: 'F9', F12: 'F12' };
  async function execute(f) {
    switch (f.id) {
      case 'F1': return f1(f.params);
      case 'F2': return f2(f.params);
      case 'F3': return f3(f.params);
      case 'F4': return f4(f.params);
      case 'F5': return f5(f.params);
      case 'F6': return f6(f.params);
      case 'F7': return f7(f.params);
      case 'F8': return f8(f.params);
      case 'F10': return f10(f.params);
      default: return (async () => { const r = await page(`__soakM.faults.run("${SIMPLE[f.id]}", ${JSON.stringify(f.params)})`); await nap(((f.params.spanS ?? f.params.gapS ?? 1) + 1) * 1000); return r; })();
    }
  }

  async function loop() {
    while (!stopped && !ctl.walkSeen()) await sleep(500);
    const t0 = now();
    for (const f of schedule) {
      if (stopped) break;
      const wait = t0 + f.atMs - now();
      if (wait > 0) await nap(wait);
      if (stopped) break;
      const st = await readState();
      const rec = { n: f.n, id: f.id, name: FAULT_NAMES[f.id], tMs: since(), params: f.params, state: { phase: st.phase, place: st.place ?? null, seated: !!st.seated }, result: null, ms: null };
      current = rec;
      ring.push(rec);
      write({ ev: 'start', ...rec });
      const t = now();
      try { rec.result = await execute(f); } catch (e) { rec.result = `harness error: ${e.message}`; }
      rec.ms = now() - t;
      injected.add(f.id);
      write({ ev: 'end', n: f.n, id: f.id, result: rec.result, ms: rec.ms });
      ctl.log(`fault ${f.n} ${f.id} ${rec.name}: ${rec.result}`);
      current = null;
    }
  }

  return {
    start() { if (!runPromise) runPromise = loop().catch((e) => { ctl.log(`fault runner: ${e.message}`); }); return runPromise; },
    // end the run: undo what is still in force (network, viewport, filled storage)
    async stop({ restore = true } = {}) {
      stopped = true; hold(false);
      if (runPromise) await Promise.race([runPromise, sleep(3000)]);
      ctl.stub?.setMode(null);
      if (!restore) return;
      await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      try { await ctl.evalIn('window.__soakM && __soakM.faults && __soakM.faults.freeStorage && __soakM.faults.freeStorage()'); } catch { /* the page is gone */ }
      ctl.stub?.setMode(null);
    },
    // true while the page cannot be asked (frozen, being reopened); the driver skips its poll and its hang check
    // The emulated iOS kill (rsswatch.mjs stopped the renderer): reopen on the same profile and check the walk is picked up.
    // info: { expected: a resume note existed, ... }
    async afterKill(info) {
      hold(true);
      current = { n: 0, id: 'oom', params: info };
      ctl.expectReload(RESUME_WAIT_MS + 30e3);
      ctl.expectCrash(true);
      await ctl.reopen();
      ctl.expectCrash(false);
      const res = await checkResume({ expected: !!info.expected, baseline: 0, info, label: 'oom-emulated' });
      current = null;
      return res;
    },
    // true while a fault is being played (the frame watch does not judge then)
    get busy() { return current !== null; },
    // the stuck plant: a context loss that ignores the minimum gap
    injectLoss(p = {}) { return f3({ when: 'walk', restoreS: 1, deliberate: true, ...p }); },
    holdNow() { hold(true); },
    holdPolls() { if (holdSince && now() - holdSince > HOLD_MAX_MS) holdSince = 0; return holdSince > 0; },
    takeProblems() { return problems.splice(0); },
    last: () => ring.list(),
    get injected() { return injected; },
    // The gap between the last two context losses while the latest is recent (a stuck notice is the designed answer to
    // a SECOND loss within 60 s), else null. The driver passes it to classifyOutcome as lastLossAgoMs.
    lossGapMs: () => (lastLossAt !== null && prevLossAt !== null && now() - lastLossAt <= 45e3 ? lastLossAt - prevLossAt : null),
    // For the GL identity check: when the last injected context loss happened and when its restore is due (both null before the first).
    glDisturbance: () => ({ lossAt: lastLossAt, restoreAt: lastRestoreAt }),
    get count() { return ring.size; },
  };
}
