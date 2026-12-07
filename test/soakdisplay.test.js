import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { displayState, displayVerdict, noMonitor, noFrames, parseLoginctl, parseScreenSaver, NO_FRAMES_MESSAGE } from '../scripts/soak/display.mjs';
import { adaptLanes, loadBoxes } from '../scripts/soak/box.mjs';
import { newQueue, recordResult, ASLEEP_STREAK } from '../scripts/soak/queue.mjs';
import { isHarness, countsTowardsVerdict, verdict } from '../scripts/soak/classify.mjs';

const LOCKED = 'LockedHint=yes\nIdleHint=yes\nType=wayland\nActive=yes\n';
const AWAKE = 'LockedHint=no\nIdleHint=no\nType=wayland\nActive=yes\n';

describe('parsers', () => {
  it('reads loginctl show-session', () => {
    expect(parseLoginctl(LOCKED)).toEqual({ locked: true, idle: true, type: 'wayland', active: true });
    expect(parseLoginctl(AWAKE)).toMatchObject({ locked: false, idle: false });
    expect(parseLoginctl('')).toEqual({ locked: null, idle: null, type: null, active: null });
  });
  it('reads gdbus GetActive', () => {
    expect(parseScreenSaver('(true,)\n')).toBe(true);
    expect(parseScreenSaver('(false,)\n')).toBe(false);
    expect(parseScreenSaver('Error: no such name')).toBeNull();
  });
  it('is asleep when locked, idle or the screensaver is active', () => {
    expect(displayVerdict({ loginctl: parseLoginctl(LOCKED), saver: true }).asleep).toBe(true);
    expect(displayVerdict({ loginctl: parseLoginctl('LockedHint=no\nIdleHint=yes'), saver: false }).asleep).toBe(true);
    expect(displayVerdict({ loginctl: parseLoginctl(AWAKE), saver: true }).asleep).toBe(true);
    expect(displayVerdict({ loginctl: parseLoginctl(AWAKE), saver: false }).asleep).toBe(false);
    expect(displayVerdict({}).asleep).toBe(false);
  });
});

describe('displayState with a fake machine', () => {
  const fake = (lc, gs) => async (cmd, args) => (cmd === 'loginctl' ? (args[0] === 'show-user' ? '2\n' : lc) : cmd === 'gdbus' ? gs : null);
  it('the Dell as found: locked session, screensaver active', async () => {
    const s = await displayState({ platform: 'linux', env: {}, uid: 1000, exec: fake(LOCKED, '(true,)\n') });
    expect(s).toMatchObject({ asleep: true, known: true, session: '2' });
    expect(s.reason).toMatch(/locked/);
  });
  it('an awake desktop, and a machine that cannot say', async () => {
    expect((await displayState({ platform: 'linux', env: { XDG_SESSION_ID: '3' }, exec: fake(AWAKE, '(false,)\n') })).asleep).toBe(false);
    expect(await displayState({ platform: 'linux', env: {}, exec: async () => null })).toMatchObject({ asleep: false, known: false });
    expect(await displayState({ platform: 'darwin' })).toMatchObject({ asleep: false, known: false });
  });
});

describe('noFrames: the in-run check', () => {
  const base = { headed: true, runMs: 61e3, frames: 1, walkSeen: false, alive: true };
  it('fires for the Dell heartbeat (1 frame after 2 minutes, never a walk)', () => {
    expect(noFrames({ ...base, runMs: 120e3 })).toBe(true);
    expect(noFrames(base)).toBe(true);
    expect(noFrames({ ...base, frames: 2 })).toBe(true);
  });
  it('does not fire for a healthy or an early or a headless run', () => {
    expect(noFrames({ ...base, frames: 3 })).toBe(false);
    expect(noFrames({ ...base, runMs: 59e3 })).toBe(false);
    expect(noFrames({ ...base, walkSeen: true })).toBe(false);
    expect(noFrames({ ...base, headed: false })).toBe(false);
    expect(noFrames({ ...base, alive: false })).toBe(false);
  });
  it('is a harness kind that never counts against the build', () => {
    expect(isHarness('display-asleep')).toBe(true);
    expect(countsTowardsVerdict('display-asleep')).toBe(false);
    expect(verdict([{ kind: 'display-asleep' }])).toBe('warn');
    expect(NO_FRAMES_MESSAGE).toBe('no frames: the screen is probably locked or blank');
  });
});

describe('a locked screen moves the hardware lanes to software', () => {
  const boxes = loadBoxes();
  const dell = { name: 'P3630', ...boxes.P3630 };
  it('adaptLanes: lane C only, with a RED note', () => {
    const r = adaptLanes(dell, { displayAsleep: true });
    expect(r.lanes).toMatchObject([{ lane: 'C', share: 100, gpu: 'software' }]);
    expect(r.notes[0]).toMatch(/^RED: the display is asleep/);
    expect(adaptLanes(dell, {}).lanes.length).toBe(4);
  });
});

describe('three display-asleep runs in a row on a hardware lane degrade it', () => {
  const jobs = ['A01', 'A02', 'A03', 'A04'].map((id) => ({ id, lane: 'A', gpu: 'amd', minutes: 4 }));
  const fresh = () => newQueue({ jobs, night: 'n', box: 'b', endAt: 'x' });
  it('asleep, asleep, then degrade on the third; no retry of the same job', () => {
    let r = recordResult(fresh(), jobs[0], { code: 4, run: 'r1', harnessKind: 'display-asleep' });
    expect(r.action).toBe('asleep'); expect(r.queue.done).toContain('A01');
    r = recordResult(r.queue, jobs[1], { code: 4, run: 'r2', harnessKind: 'display-asleep' });
    expect(r.action).toBe('asleep');
    r = recordResult(r.queue, jobs[2], { code: 4, run: 'r3', harnessKind: 'display-asleep' });
    expect(ASLEEP_STREAK).toBe(3);
    expect(r.action).toBe('degrade-asleep');
  });
  it('a good run in between breaks the streak', () => {
    let r = recordResult(fresh(), jobs[0], { code: 4, harnessKind: 'display-asleep' });
    r = recordResult(r.queue, jobs[1], { code: 4, harnessKind: 'display-asleep' });
    r = recordResult(r.queue, jobs[2], { code: 0 });
    r = recordResult(r.queue, jobs[3], { code: 4, harnessKind: 'display-asleep' });
    expect(r.action).toBe('asleep');
  });
  it('an ordinary GL harness exit still retries once', () => {
    expect(recordResult(fresh(), jobs[0], { code: 4, harnessKind: 'gl-fallback' }).action).toBe('retry');
  });
});

describe('precheck.sh with fake loginctl and gdbus', () => {
  const root = mkdtempSync(join(tmpdir(), 'soak-precheck-'));
  let n = 0;
  const run = (lc, gs) => {
    const bin = join(root, `bin-${++n}`);
    mkdirSync(bin);
    writeFileSync(join(bin, 'loginctl'), `#!/bin/sh\ncat <<'EOF'\n${lc}\nEOF\n`);
    writeFileSync(join(bin, 'gdbus'), `#!/bin/sh\necho '${gs}'\n`);
    chmodSync(join(bin, 'loginctl'), 0o755); chmodSync(join(bin, 'gdbus'), 0o755);
    const tree = join(root, `tree-${n}`);
    mkdirSync(join(tree, 'scripts/soak/ops/linux'), { recursive: true });
    cpSync(join(process.cwd(), 'scripts/soak/ops/linux/precheck.sh'), join(tree, 'scripts/soak/ops/linux/precheck.sh'));
    const p = spawnSync('bash', [join(tree, 'scripts/soak/ops/linux/precheck.sh')], { env: { PATH: `${bin}:/usr/bin:/bin`, XDG_SESSION_ID: '2', XDG_RUNTIME_DIR: tree }, encoding: 'utf8' });
    return { out: p.stdout, code: p.status, json: JSON.parse(readFileSync(join(tree, 'soak-out/preflight.json'), 'utf8')) };
  };
  it('records display-asleep for a locked session', () => {
    const r = run('LockedHint=yes\nIdleHint=yes', '(true,)');
    expect(r.json.display).toBe('display-asleep');
    expect(r.out).toMatch(/RED/);
    expect(r.code).toBe(0);
  });
  it('records display-asleep for an active screensaver alone, and ok for an awake desktop', () => {
    expect(run('LockedHint=no\nIdleHint=no', '(true,)').json.display).toBe('display-asleep');
    expect(run('LockedHint=no\nIdleHint=no', '(false,)').json.display).toBe('ok');
  });
  it('cleans up', () => { rmSync(root, { recursive: true, force: true }); });
});

describe('the leak plant gets enough home cycles (found on the first live self-test)', () => {
  it('uses a fast cycle, stays in its place, and the whole self-test stays under 20 minutes', async () => {
    const { PLANT_TABLE } = await import('../scripts/soak/selftest.mjs');
    const leak = PLANT_TABLE.find((r) => r.plant === 'leak');
    expect(leak.cycle).toBeLessThanOrEqual(3);
    expect(leak.minutes).toBeGreaterThanOrEqual(5);
    expect(PLANT_TABLE.reduce((n, r) => n + r.minutes, 0)).toBeLessThan(20);
    const bot = readFileSync(join(process.cwd(), 'scripts/soak/pagebot.js'), 'utf8');
    expect(bot).toMatch(/plan\.travelling = \(cfg\.plant === 'leak' \|\| cfg\.stay\) \? 0 : 1/);
  });
});

describe('no monitor connected (the Dell, 2026-12-06)', () => {
  it('reads the connector statuses', () => {
    expect(noMonitor('disconnected\ndisconnected\n')).toBe(true);
    expect(noMonitor('disconnected\nconnected\n')).toBe(false);
    expect(noMonitor('')).toBe(false);
    expect(noMonitor(null)).toBe(false);
  });
  it('counts as a display that cannot draw, so the night runs lane C only', async () => {
    const exec = async (cmd, args) => (cmd === 'loginctl' ? (args[0] === 'show-user' ? '2\n' : AWAKE) : cmd === 'gdbus' ? '(false,)\n' : cmd === 'sh' ? 'disconnected\ndisconnected\n' : null);
    const s = await displayState({ platform: 'linux', env: {}, uid: 1000, exec });
    expect(s.asleep).toBe(true);
    expect(s.reason).toMatch(/no monitor/);
    const ok = await displayState({ platform: 'linux', env: {}, uid: 1000, exec: async (c, a) => (c === 'sh' ? 'connected\n' : exec(c, a)) });
    expect(ok.asleep).toBe(false);
  });
});
