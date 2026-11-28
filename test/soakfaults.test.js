import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buildSchedule, classifyOutcome, createRing, drawParams, FAULT_IDS, GL_RELOAD_GAP_MS, isExpectedReload, judgeResume, parseFaults, SCHEDULED } from '../scripts/soak/faultplan.mjs';
import { createRssWatcher, overLimit, pickRenderer, resolveRssLimit, sumRss, groupRows, measureRss } from '../scripts/soak/rsswatch.mjs';
import { parsePs } from '../scripts/soak/sampler.mjs';
import { assertLocalUrl, chooseMode, DEFAULT_WEIGHTS, startStubCloud, stubBuildEnv } from '../scripts/soak/stubcloud.mjs';
import { chromeArgs, launchCommand, resolveMemCap } from '../scripts/soak/chrome.mjs';
import { parseSoakArgs, replayCommand } from '../scripts/soak/args.mjs';
import { mulberry32 } from '../scripts/soak/rng.mjs';
import { plantCaught, glVerdict } from '../scripts/soak/classify.mjs';
const SWIFT_FLAGS = ['--use-gl=angle', '--use-angle=swiftshader'];
import { createFaultRunner } from '../scripts/soak/faults.mjs';

describe('fault list', () => {
  it('takes all, none or a list, in id order', () => {
    expect(parseFaults('none')).toEqual([]);
    expect(parseFaults('')).toEqual([]);
    expect(parseFaults('f4, F1,f3,F1')).toEqual(['F1', 'F3', 'F4']);
    const all = parseFaults('all');
    expect(all).toEqual(SCHEDULED.filter((id) => id !== 'F8'));
    expect(all).not.toContain('F11');
    expect(parseFaults('all', { hasStub: true })).toContain('F8');
  });
  it('refuses what cannot run here', () => {
    expect(() => parseFaults('F13')).toThrow(/--faults is/);
    expect(() => parseFaults('F1,banana')).toThrow(/banana/);
    expect(() => parseFaults('F11')).toThrow(/swswap/);
    expect(() => parseFaults('F8')).toThrow(/stub/);
    expect(parseFaults('F8', { hasStub: true })).toEqual(['F8']);
  });
});

describe('fault scheduler', () => {
  const base = { seed: 7, faults: parseFaults('all'), ratePerMin: 2, minutes: 30 };
  it('gives the same table for the same seed and a different one for another', () => {
    const a = buildSchedule(base);
    expect(a.length).toBeGreaterThan(30);
    expect(buildSchedule({ ...base })).toEqual(a);
    expect(buildSchedule({ ...base, seed: 8 })).not.toEqual(a);
  });
  it('keeps time order, stays inside the run and numbers the faults', () => {
    const a = buildSchedule(base);
    a.forEach((f, i) => { expect(f.n).toBe(i + 1); expect(f.atMs).toBeLessThan(30 * 60e3); if (i) expect(f.atMs).toBeGreaterThan(a[i - 1].atMs); });
    expect(new Set(a.map((f) => f.id)).size).toBeGreaterThan(5);
    for (const f of a) expect(base.faults).toContain(f.id);
  });
  it('averages about the asked rate', () => {
    const a = buildSchedule({ ...base, ratePerMin: 4, minutes: 60 });
    expect(a.length / 60).toBeGreaterThan(3.3);
    expect(a.length / 60).toBeLessThan(4.7);
  });
  it('only draws from the listed faults, and is empty for none', () => {
    expect(buildSchedule({ ...base, faults: [] })).toEqual([]);
    for (const f of buildSchedule({ ...base, faults: ['F3'] })) expect(f.id).toBe('F3');
    expect(() => buildSchedule({ ...base, ratePerMin: 0 })).toThrow();
  });
  it('scales the durations but not the choices', () => {
    const rnd1 = mulberry32(5); const rnd2 = mulberry32(5);
    const full = drawParams('F5', rnd1, 1); const small = drawParams('F5', rnd2, 0.1);
    expect(full.holdS).toBeGreaterThanOrEqual(30); expect(full.holdS).toBeLessThanOrEqual(120);
    expect(small.holdS).toBeCloseTo(full.holdS / 10, 0);
    expect(small.across).toBe(full.across);
  });
  it('draws every fault inside the plan\'s ranges', () => {
    const rnd = mulberry32(99);
    for (let i = 0; i < 200; i++) {
      const f1 = drawParams('F1', rnd); expect(f1.holdS).toBeGreaterThanOrEqual(5); expect(f1.holdS).toBeLessThanOrEqual(60);
      const f3 = drawParams('F3', rnd); expect(['walk', 'load', 'seated', 'home']).toContain(f3.when); expect(f3.restoreS).toBeGreaterThanOrEqual(0.5); expect(f3.restoreS).toBeLessThanOrEqual(3);
      const f5 = drawParams('F5', rnd); expect(f5.holdS).toBeGreaterThanOrEqual(30); expect(f5.holdS).toBeLessThanOrEqual(120);
      expect(drawParams('F6', rnd)).toMatchObject({ kbps: 400, rttMs: 400 });
      expect(['reload', 'crash']).toContain(drawParams('F4', rnd).mode);
    }
    expect(FAULT_IDS).toHaveLength(12);
  });
});

describe('expected versus unexpected outcomes', () => {
  it('never excuses the Oops card', () => {
    expect(classifyOutcome({ walkEnded: true, stuck: null, lastLossAgoMs: 100 })).toMatchObject({ kind: 'walk-ended', fatal: true });
  });
  it('a second context loss inside 60 s gives the stuck notice: expected, not fatal', () => {
    expect(classifyOutcome({ walkEnded: false, stuck: 'gl', lastLossAgoMs: 20e3 })).toMatchObject({ kind: 'expected-stuck', fatal: false });
    expect(classifyOutcome({ walkEnded: false, stuck: 'gl', lastLossAgoMs: GL_RELOAD_GAP_MS })).toMatchObject({ kind: 'expected-stuck', fatal: false });
  });
  it('the same notice with no loss just before, or after the gap, is fatal', () => {
    expect(classifyOutcome({ walkEnded: false, stuck: 'gl', lastLossAgoMs: null })).toMatchObject({ kind: 'stuck-gl-unexpected', fatal: true });
    expect(classifyOutcome({ walkEnded: false, stuck: 'gl', lastLossAgoMs: GL_RELOAD_GAP_MS + 1 })).toMatchObject({ kind: 'stuck-gl-unexpected', fatal: true });
  });
  it('the "Something went wrong" notice is fatal even after a loss', () => {
    expect(classifyOutcome({ walkEnded: false, stuck: 'error', lastLossAgoMs: 5e3 })).toMatchObject({ kind: 'stuck-error', fatal: true });
  });
  it('a clean page is fine', () => {
    expect(classifyOutcome({ walkEnded: false, stuck: null, lastLossAgoMs: 1000 })).toBeNull();
  });
  it('judges a resume: needs "Welcome back" in 60 s and no frame notes in the next 10 s', () => {
    expect(judgeResume({ expected: false, welcomeMs: null, frameNotes: 0 })).toBeNull();
    expect(judgeResume({ expected: true, welcomeMs: 4000, frameNotes: 0 })).toBeNull();
    expect(judgeResume({ expected: true, welcomeMs: null, frameNotes: 0 })).toMatchObject({ kind: 'resume-failed', fatal: true });
    expect(judgeResume({ expected: true, welcomeMs: 61e3, frameNotes: 0 })).toMatchObject({ kind: 'resume-failed' });
    expect(judgeResume({ expected: true, welcomeMs: 2000, frameNotes: 2 })).toMatchObject({ kind: 'resume-failed', message: expect.stringContaining('frame note') });
  });
  it('knows which reloads were asked for', () => {
    expect(isExpectedReload(1000, [500, 1500])).toBe(true);
    expect(isExpectedReload(2000, [500, 1500])).toBe(false);
    expect(isExpectedReload(2000, [])).toBe(false);
  });
  it('the lose plant passes by NOT being fatal', () => {
    expect(plantCaught('lose', ['console-error', 'expected-stuck'])).toBe(true);
    expect(plantCaught('lose', ['walk-ended'])).toBe(false);
    expect(plantCaught('lose', [])).toBe(true);
  });
  it('keeps the last 20', () => {
    const r = createRing(20);
    for (let i = 0; i < 45; i++) r.push(i);
    expect(r.list()).toEqual(Array.from({ length: 20 }, (_, i) => 25 + i));
  });
});

const PS = `  PID  PPID    RSS ARGS
 4100  4000  95000 /opt/chrome/chrome --remote-debugging-port=0 --user-data-dir=/tmp/soak-chrome-x about:blank
 4110  4100 210000 /opt/chrome/chrome --type=gpu-process --use-angle=swiftshader
 4120  4100  40000 /opt/chrome/chrome --type=utility --utility-sub-type=network.mojom.NetworkService
 4130  4100 880000 /opt/chrome/chrome --type=renderer --field-trial-handle=1 --lang=en-US
 4140  4100 120000 /opt/chrome/chrome --type=renderer --extension-process
`;
describe('RSS watcher', () => {
  const rows = parsePs(PS);
  it('adds up the group in MB', () => {
    expect(rows).toHaveLength(5);
    expect(sumRss(rows).totalMB).toBeCloseTo((95000 + 210000 + 40000 + 880000 + 120000) / 1024, 0);
  });
  it('picks the biggest renderer and never the browser or GPU process', () => {
    expect(pickRenderer(rows).pid).toBe(4130);
    expect(pickRenderer(rows.filter((r) => !/renderer/.test(r.args)))).toBeNull();
  });
  it('compares against the limit; 0 is off; ipad7 defaults to 1200', () => {
    expect(overLimit(1300, 1200)).toBe(true);
    expect(overLimit(1100, 1200)).toBe(false);
    expect(overLimit(99999, 0)).toBe(false);
    expect(resolveRssLimit(null, 'ipad7')).toBe(1200);
    expect(resolveRssLimit(null, 'desk')).toBe(0);
    expect(resolveRssLimit(800, 'ipad7')).toBe(800);
    expect(resolveRssLimit(0, 'ipad7')).toBe(0);
  });
  it('reads the group with ps -g first, then falls back to the descendants', async () => {
    const calls = [];
    const exec = async (cmd, args) => { calls.push(args.join(' ')); return args.includes('-g') ? '' : PS; };
    const got = await groupRows(4100, exec);
    expect(got.map((r) => r.pid).sort()).toEqual([4100, 4110, 4120, 4130, 4140]);
    expect(calls[0]).toContain('-g 4100');
  });
  it('stops only the renderer, by pid, and only once inside the cooldown', async () => {
    const killed = []; const events = []; let t = 0;
    const w = createRssWatcher({ pgid: 4100, limitMB: 800, exec: async () => PS, kill: (pid) => killed.push(pid), onKill: (i) => events.push(i), now: () => t, cooldownMs: 20e3 });
    await w.check();
    t = 5000; await w.check();
    expect(killed).toEqual([4130]);
    expect(events[0]).toMatchObject({ pid: 4130, limitMB: 800 });
    t = 30e3; await w.check();
    expect(killed).toEqual([4130, 4130]);
    expect(w.peakMB).toBeGreaterThan(800);
  });
  it('a headed Chrome at ~2 GB in total does not trip a 1200 MB limit; the renderer alone over it does', async () => {
    const HEADED = `  PID  PPID    RSS ARGS
 231000 230900 409600 /opt/google/chrome/chrome --remote-debugging-port=0 --user-data-dir=/tmp/soak-chrome-x
 231010 231000 614400 /opt/google/chrome/chrome --type=gpu-process --ozone-platform=wayland
 231020 231000 150000 /opt/google/chrome/chrome --type=utility --utility-sub-type=network.mojom.NetworkService
 231021 231000 120000 /opt/google/chrome/chrome --type=utility --utility-sub-type=storage.mojom.StorageService
 231030 231000 225000 /opt/google/chrome/chrome --type=zygote
 231156 231000 367000 /opt/google/chrome/chrome --type=renderer --field-trial-handle=1
 231160 231000  60000 /opt/google/chrome/chrome --type=renderer --extension-process
 231170 231000  90000 /opt/google/chrome/chrome --type=renderer --lang=en-US about:blank
`;
    const m = measureRss(parsePs(HEADED));
    expect(m.totalMB).toBeGreaterThan(1980);
    expect(m).toMatchObject({ rendererPid: 231156, rendererCount: 2, gpuMB: 600 });
    expect(m.rendererMB).toBeCloseTo(358.4, 0);
    const killed = [];
    const w = createRssWatcher({ pgid: 231000, limitMB: 1200, exec: async () => HEADED, kill: (pid) => killed.push(pid) });
    await w.check();
    expect(killed).toEqual([]);
    expect(w.peakMB).toBeCloseTo(358.4, 0);
    expect(w.gpuPeakMB).toBe(600);
    const events = [];
    const w2 = createRssWatcher({ pgid: 231000, limitMB: 300, exec: async () => HEADED, kill: (pid) => killed.push(pid), onKill: (i) => events.push(i) });
    await w2.check();
    expect(killed).toEqual([231156]);
    expect(events[0]).toMatchObject({ pid: 231156, gpuMB: 600, limitMB: 300 });
  });
  it('a Mac renderer is found by its type argument and a huge GPU process never trips the limit', async () => {
    const MAC = `  PID  PPID    RSS ARGS
 52001     1 300000 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome --remote-debugging-port=0
 52010 52001 3000000 /Applications/Google Chrome.app/Contents/Frameworks/Helpers/Google Chrome Helper (GPU).app/Contents/MacOS/Google Chrome Helper (GPU) --type=gpu-process
 52020 52001 500000 /Applications/Google Chrome.app/Contents/Frameworks/Helpers/Google Chrome Helper (Renderer).app/Contents/MacOS/Google Chrome Helper (Renderer) --type=renderer
`;
    const killed = [];
    const w = createRssWatcher({ pgid: 52001, limitMB: 1200, exec: async () => MAC, kill: (pid) => killed.push(pid) });
    await w.check();
    expect(killed).toEqual([]);
    expect(w.last.rendererPid).toBe(52020);
  });
  it('does nothing under the limit', async () => {
    const killed = [];
    const w = createRssWatcher({ pgid: 4100, limitMB: 4000, exec: async () => PS, kill: (pid) => killed.push(pid) });
    await w.check();
    expect(killed).toEqual([]);
  });
});

describe('stub cloud', () => {
  it('refuses every address that is not this machine', () => {
    for (const bad of ['https://abcdefgh.supabase.co', 'https://abcdefgh.supabase.co/rest/v1', 'http://example.com/stub', 'http://10.0.0.5:8799/stub', 'http://127.0.0.1.evil.com/stub', 'https://127.0.0.1:8799/stub', 'ftp://127.0.0.1/', 'not a url', '']) {
      expect(() => assertLocalUrl(bad), bad).toThrow();
    }
  });
  it('accepts 127.0.0.1 and localhost over http', () => {
    expect(assertLocalUrl('http://127.0.0.1:8799/stub').hostname).toBe('127.0.0.1');
    expect(assertLocalUrl('http://localhost:8799/stub').hostname).toBe('localhost');
  });
  it('builds the environment for a stub build, and nothing else', () => {
    expect(stubBuildEnv(8799)).toEqual({ VITE_SUPABASE_URL: 'http://127.0.0.1:8799/stub', VITE_SUPABASE_ANON_KEY: 'soak' });
    expect(() => stubBuildEnv(0)).toThrow();
    expect(() => stubBuildEnv(70000)).toThrow();
    expect(() => stubBuildEnv('8799')).toThrow();
  });
  it('picks modes from the seed, the same way twice', () => {
    const run = (seed) => { const r = mulberry32(seed); return Array.from({ length: 60 }, () => chooseMode(r, DEFAULT_WEIGHTS)); };
    expect(run(4)).toEqual(run(4));
    expect(run(4)).not.toEqual(run(5));
    expect(new Set(run(4)).size).toBe(4);
  });
  it('answers 200, 503, 401 and a stall, with CORS for the page', async () => {
    const s = await startStubCloud({ port: 0, seed: 1, stallMs: 150, forced: '200' });
    try {
      expect(s.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/stub$/);
      const pre = await fetch(`${s.url}/rest/v1/rpc/get_save`, { method: 'OPTIONS', headers: { 'access-control-request-headers': 'apikey,authorization' } });
      expect(pre.status).toBe(204);
      expect(pre.headers.get('access-control-allow-origin')).toBe('*');
      expect(pre.headers.get('access-control-allow-headers')).toBe('apikey,authorization');
      const ok = await fetch(`${s.url}/rest/v1/rpc/get_save`, { method: 'POST', body: '{}' });
      expect(ok.status).toBe(200);
      expect(await ok.json()).toEqual({ ok: true });
      expect(await (await fetch(`${s.url}/rest/v1/saves?select=*`)).json()).toEqual([]);
      s.setMode('503'); expect((await fetch(`${s.url}/rest/v1/saves`)).status).toBe(503);
      s.setMode('401'); expect((await fetch(`${s.url}/rest/v1/saves`)).status).toBe(401);
      s.setMode('stall');
      const t0 = Date.now(); const st = await fetch(`${s.url}/rest/v1/saves`);
      expect(st.status).toBe(504); expect(Date.now() - t0).toBeGreaterThanOrEqual(120);
      expect((await fetch('http://127.0.0.1:' + s.port + '/elsewhere')).status).toBe(404);
      expect(() => s.setMode('418')).toThrow();
      expect(s.stats).toMatchObject({ 200: 2, 503: 1, 401: 1, stall: 1 });
    } finally { await s.close(); }
  });
  it('binds nowhere but 127.0.0.1', async () => {
    const s = await startStubCloud({ port: 0 });
    try { expect(s.server.address().address).toBe('127.0.0.1'); } finally { await s.close(); }
  });
});

describe('3 GB emulation and the new arguments', () => {
  it('wraps Chrome in a capped systemd scope on Linux only', () => {
    const c = launchCommand('/usr/bin/google-chrome', ['--x'], 'linux', '3G');
    expect(c.cmd).toBe('systemd-run');
    expect(c.args).toEqual(expect.arrayContaining(['--user', '--scope', 'MemoryMax=3G', 'MemorySwapMax=0']));
    expect(c.args.slice(-2)).toEqual(['/usr/bin/google-chrome', '--x']);
    expect(() => launchCommand('chrome', [], 'darwin', '3G')).toThrow(/Linux/);
    expect(launchCommand('chrome', ['--x'], 'linux').cmd).toBe('nice');
  });
  it('caps the JS heap only when a memory cap is given', () => {
    expect(chromeArgs({ profile: '/tmp/p', platform: 'linux', gpu: 'software', memCap: '3G' })).toContain('--js-flags=--max-old-space-size=512');
    expect(chromeArgs({ profile: '/tmp/p', platform: 'linux', gpu: 'software' }).some((a) => a.startsWith('--js-flags'))).toBe(false);
  });
  it('the fallback plant launches headless with the SwiftShader flags on a hardware lane, and the lane check says gl-fallback', () => {
    for (const gpu of ['intel', 'amd']) {
      const a = chromeArgs({ profile: '/tmp/p', platform: 'linux', gpu, plant: 'fallback', headed: false });
      expect(a).toContain('--headless=new');
      expect(a).toEqual(expect.arrayContaining(SWIFT_FLAGS));
      expect(a.join(' ')).not.toMatch(/ozone-platform|render-node-override/);
    }
    const o = parseSoakArgs(['--plant', 'fallback', '--gpu', 'intel', '--place', 'neighborhood', '--cat', 'custom'], 'linux');
    expect(o.headed).toBe(false);
    expect(glVerdict('intel', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)')).toMatchObject({ ok: false, kind: 'gl-fallback' });
    expect(parseSoakArgs(['--gpu', 'intel', '--place', 'neighborhood', '--cat', 'custom'], 'linux').headed).toBe(true);
  });
  it('the wronggpu plant stays headed on Wayland with the Intel node', () => {
    const a = chromeArgs({ profile: '/tmp/p', platform: 'linux', gpu: 'amd', plant: 'wronggpu', headed: true });
    expect(a).not.toContain('--headless=new');
    expect(a).toContain('--ozone-platform=wayland');
    expect(a.some((x) => /render-node-override=.*/.test(x))).toBe(true);
  });
  it('--mem-cap on ipad7 never goes below 3.5G for the whole browser', () => {
    expect(resolveMemCap('3G', 'ipad7')).toEqual({ memCap: '3584M', raised: true });
    expect(resolveMemCap('2500M', 'ipad7').raised).toBe(true);
    expect(resolveMemCap('4G', 'ipad7')).toEqual({ memCap: '4G', raised: false });
    expect(resolveMemCap('3G', 'desk')).toEqual({ memCap: '3G', raised: false });
    expect(resolveMemCap(null, 'ipad7')).toEqual({ memCap: null, raised: false });
  });
  it('parses --faults, --fault-rate, --mem-cap, --rss-limit and carries them in the replay line', () => {
    const o = parseSoakArgs(['--seed', '9', '--faults', 'F3,F4', '--fault-rate', '2', '--fault-scale', '0.5', '--mem-cap', '3G', '--rss-limit', '900', '--profile', 'ipad7'], 'linux');
    expect(o).toMatchObject({ faults: ['F3', 'F4'], faultRate: 2, faultScale: 0.5, memCap: '3G', rssLimit: 900 });
    const line = replayCommand(o);
    expect(line).toContain('--seed 9');
    expect(line).toContain('--faults F3,F4 --fault-rate 2');
    expect(line).toContain('--fault-scale 0.5');
    expect(line).toContain('--mem-cap 3G');
    expect(line).toContain('--rss-limit 900');
    // the replay line parses back to the same faults
    expect(parseSoakArgs(line.split(' ').slice(2), 'linux').faults).toEqual(['F3', 'F4']);
  });
  it('has no faults unless asked and refuses nonsense', () => {
    expect(parseSoakArgs([], 'darwin').faults).toEqual([]);
    expect(replayCommand(parseSoakArgs([], 'darwin'))).not.toContain('--faults');
    expect(() => parseSoakArgs(['--mem-cap', '3G'], 'darwin')).toThrow(/Linux/);
    expect(() => parseSoakArgs(['--mem-cap', 'lots'], 'linux')).toThrow();
    expect(() => parseSoakArgs(['--fault-rate', '0'], 'linux')).toThrow();
    expect(() => parseSoakArgs(['--faults', 'F8'], 'linux')).toThrow(/stub/);
    expect(parseSoakArgs(['--faults', 'all', '--stub-port', '8799'], 'linux').faults).toContain('F8');
    expect(() => parseSoakArgs(['--plant', 'lose'], 'darwin')).not.toThrow();
  });
});

// a fake page for the runner: records what it was asked, answers the state reads
function fakeCtl(overrides = {}) {
  const calls = [];
  let reloads = 0;
  const ctl = {
    calls,
    evalIn: async (expr) => {
      calls.push(['eval', expr]);
      if (expr.includes('faults.state()')) return JSON.stringify({ phase: 'walk', place: 'reef', seated: false, resumeNote: 1, welcome: 0 });
      return JSON.stringify('ok');
    },
    send: async (m, p) => { calls.push([m, p]); return {}; },
    reopen: async () => { calls.push(['reopen']); },
    expectReload: () => { reloads += 1; }, expectCrash: () => {},
    metrics: { w: 480, h: 270, scale: 1, mobile: false }, stub: null, walkSeen: () => true, log: () => {},
    get reloads() { return reloads; },
    ...overrides,
  };
  return ctl;
}
describe('fault runner', () => {
  it('plays a network fault: offline on, optional place change, offline off', async () => {
    const ctl = fakeCtl();
    const r = createFaultRunner({ schedule: [{ n: 1, atMs: 0, id: 'F5', params: { holdS: 0.1, across: false } }], ctl });
    await r.start();
    const net = ctl.calls.filter((c) => c[0] === 'Network.emulateNetworkConditions');
    expect(net[0][1]).toMatchObject({ offline: true });
    expect(net[1][1]).toMatchObject({ offline: false });
    expect(r.last()[0]).toMatchObject({ id: 'F5', state: { phase: 'walk', place: 'reef', seated: false } });
    expect(r.injected.has('F5')).toBe(true);
  });
  it('slow network uses 400 kbps and 400 ms and travels', async () => {
    const ctl = fakeCtl();
    const r = createFaultRunner({ schedule: [{ n: 1, atMs: 0, id: 'F6', params: { holdS: 0.1, kbps: 400, rttMs: 400 } }], ctl });
    await r.start();
    expect(ctl.calls.find((c) => c[0] === 'Network.emulateNetworkConditions')[1]).toMatchObject({ latency: 400, downloadThroughput: 50000 });
    expect(ctl.calls.some((c) => c[0] === 'eval' && c[1].includes('travelNow'))).toBe(true);
  });
  it('freezes then reactivates and holds the driver\'s polls meanwhile', async () => {
    const ctl = fakeCtl();
    const r = createFaultRunner({ schedule: [{ n: 1, atMs: 0, id: 'F1', params: { holdS: 0.4, inPage: false } }], ctl });
    const done = r.start();
    await new Promise((res) => setTimeout(res, 150));
    expect(r.holdPolls()).toBe(true);
    await done;
    expect(r.holdPolls()).toBe(false);
    const states = ctl.calls.filter((c) => c[0] === 'Page.setWebLifecycleState').map((c) => c[1].state);
    expect(states).toEqual(['frozen', 'active']);
  });
  it('writes a start and an end line per fault', async () => {
    const { mkdtempSync, readFileSync: rf } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const dir = mkdtempSync(join(tmpdir(), 'soakfaults-test-'));
    const r = createFaultRunner({ schedule: [{ n: 1, atMs: 0, id: 'F12', params: { gapS: 0.1 } }], ctl: fakeCtl(), dir });
    await r.start();
    const lines = rf(join(dir, 'faults.ndjson'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(lines.map((l) => l.ev)).toEqual(['start', 'end']);
    expect(lines[0]).toMatchObject({ id: 'F12', name: 'pad-disconnect', state: { phase: 'walk', place: 'reef' } });
  });
  it('the emulated kill reopens and reports a walk that never says Welcome back', async () => {
    let reopened = 0;
    const never = fakeCtl({
      evalIn: async (expr) => (expr.includes('faults.state()') ? JSON.stringify({ phase: 'home', welcome: 0, resumeNote: 1 }) : 'null'),
      reopen: async () => { reopened += 1; },
    });
    const r = createFaultRunner({ schedule: [], ctl: never, now: (() => { let t = 0; return () => (t += 20e3); })() });
    const res = await r.afterKill({ expected: true, pid: 1, totalMB: 1500, limitMB: 1200 });
    expect(reopened).toBe(1);
    expect(res.verdict).toMatchObject({ kind: 'resume-failed' });
    expect(r.takeProblems()[0]).toMatchObject({ kind: 'resume-failed', fatal: true });
  });
  it('a kill with nothing to pick up is not a failure', async () => {
    const quiet = fakeCtl({ evalIn: async (expr) => (expr.includes('faults.state()') ? JSON.stringify({ phase: 'home', welcome: 0, resumeNote: 0 }) : 'null') });
    const r = createFaultRunner({ schedule: [], ctl: quiet });
    const res = await r.afterKill({ expected: false, pid: 1, totalMB: 1500, limitMB: 1200 });
    expect(res.verdict).toBeNull();
    expect(r.takeProblems()).toEqual([]);
  });
});

describe('in-page fault module', () => {
  const src = readFileSync(new URL('../scripts/soak/bot/faults.js', import.meta.url), 'utf8');
  function page({ quota = 600000, cfg = { faults: true, seed: 3 } } = {}) {
    const events = [];
    const store = new Map();
    const localStorage = {
      get length() { return store.size; }, key: (i) => [...store.keys()][i] ?? null,
      getItem: (k) => (store.has(k) ? store.get(k) : null), removeItem: (k) => store.delete(k),
      setItem: (k, v) => { const used = [...store].reduce((n, [kk, vv]) => n + kk.length + vv.length, 0) - (store.get(k)?.length ?? 0) - (store.has(k) ? k.length : 0); if (used + k.length + String(v).length > quota) throw new Error('QuotaExceededError'); store.set(k, String(v)); },
    };
    const pads = [{ index: 0, connected: true }];
    const ctxs = [];
    class FakeAudio { constructor() { this.state = 'running'; ctxs.push(this); } suspend() { this.state = 'suspended'; return Promise.resolve(); } resume() { this.state = 'running'; return Promise.resolve(); } }
    const sandbox = {
      localStorage, sessionStorage: { getItem: () => null, setItem: () => {} }, navigator: { getGamepads: () => pads },
      document: { getElementById: () => null, querySelector: () => null, dispatchEvent: () => true },
      Event, CustomEvent, Function, Reflect, Date, Math, Array, Object, Promise,
      setInterval: () => 0, setTimeout: (fn) => { fn(); return 0; },
      AudioContext: FakeAudio, __SOAK_CFG: cfg,
      addEventListener: () => {}, removeEventListener: () => {},
      dispatchEvent: (e) => { events.push(e); return true; },
      __soakMods: [],
    };
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(src, sandbox);
    const state = { phase: 'walk', step: 5, started: Date.now(), plan: { nextTravel: 99 } };
    sandbox.__soakMods[0]({ cfg, state, $: () => null, note: () => {} });
    return { sandbox, events, store, F: sandbox.__soakM.faults, ctxs, pads, state };
  }
  it('does nothing unless the run has faults', () => {
    const p = page({ cfg: { seed: 1 } });
    expect(p.F).toBeUndefined();
  });
  it('fills storage until a write throws, then frees every key', () => {
    const p = page();
    const r = p.F.run('F7');
    expect(r).toMatch(/^filled \d+ kB in \d+ keys/);
    expect(() => p.sandbox.localStorage.setItem('whisker-walk-save', 'x'.repeat(2000))).toThrow();
    expect(p.store.has('__soak_fill')).toBe(true);
    p.F.freeStorage();
    expect([...p.store.keys()].filter((k) => k.startsWith('__soak_fill'))).toEqual([]);
    expect(() => p.sandbox.localStorage.setItem('whisker-walk-save', 'x'.repeat(2000))).not.toThrow();
  });
  it('sends the iOS bridge events with a memory warning, then heat', () => {
    const p = page();
    p.F.run('F10');
    const first = p.events.find((e) => e.type === 'whisker-device');
    expect(first.detail).toMatchObject({ memoryWarning: true, model: 'iPad7,11' });
    expect(p.events.filter((e) => e.type === 'whisker-device').map((e) => e.detail.thermal)).toEqual([undefined, 'serious']);
  });
  it('unplugs the pad and plugs it in again', () => {
    const p = page();
    p.F.run('F12', { gapS: 0.1 });
    expect(p.events.map((e) => e.type)).toEqual(['gamepaddisconnected', 'gamepadconnected']);
    expect(p.pads[0].connected).toBe(true);
  });
  it('knows every audio context made after it and flips them', () => {
    const p = page();
    new p.sandbox.AudioContext();
    new p.sandbox.AudioContext();
    expect(p.F.audio).toHaveLength(2);
    expect(p.F.run('F9', { flips: 3, spanS: 1 })).toMatch(/over 2 context/);
    expect(p.ctxs.every((c) => c.state === 'running')).toBe(true); // it ends running
  });
  it('can ask the bot for a place change', () => {
    const p = page();
    expect(p.F.travelNow()).toBe(true);
    expect(p.state.plan.nextTravel).toBe(0);
  });
});

describe('the new files', () => {
  it('carry no stray prompt markup', () => {
    for (const f of ['faultplan.mjs', 'faults.mjs', 'rsswatch.mjs', 'stubcloud.mjs', 'swswap.mjs', 'bot/faults.js']) {
      const text = readFileSync(new URL(`../scripts/soak/${f}`, import.meta.url), 'utf8');
      expect(text, f).not.toMatch(/<\/?system-reminder/i);
    }
  });
});
