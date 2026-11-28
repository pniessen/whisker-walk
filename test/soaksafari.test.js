import { describe, it, expect } from 'vitest';
import { spawn as require_spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createClient, startDriver, launchSafari, safariTab, wdError, requireSafariPlatform, ENABLE_HINT } from '../scripts/soak/safari.mjs';
import { startFake } from './helpers/fakewebdriver.mjs';
import { parseSoakArgs } from '../scripts/soak/args.mjs';

const FAKE_BIN = fileURLToPath(new URL('./helpers/fakewebdriver.mjs', import.meta.url));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

describe('the WebDriver client against a fake server', () => {
  it('opens a session, navigates, runs script, takes a screenshot, deletes the session', async () => {
    const fake = await startFake();
    try {
      const c = createClient(fake.url);
      await c.newSession();
      expect(c.sessionId).toBe('sess-1');
      await c.setTimeouts({ script: 5000 });
      await c.navigate('http://127.0.0.1:1/whisker-walk/?soak=1');
      expect(await c.evaluate('1+1')).toBe('ran:1+1');
      expect(await c.execute('return 5;', [])).toBe('ran:undefined');
      expect(Buffer.from(await c.screenshot(), 'base64').toString()).toBe('png-bytes');
      await c.deleteSession();
      expect(c.sessionId).toBeNull();
      const paths = fake.log.map((l) => `${l.method} ${l.path}`);
      expect(paths).toContain('POST /session/sess-1/url');
      expect(paths).toContain('POST /session/sess-1/execute/sync');
      expect(paths).toContain('DELETE /session/sess-1');
      expect(fake.log.find((l) => l.path === '/session').body).toEqual({ capabilities: { alwaysMatch: { browserName: 'safari' } } });
      expect(fake.log.find((l) => l.path === '/session/sess-1/url').body).toEqual({ url: 'http://127.0.0.1:1/whisker-walk/?soak=1' });
    } finally { await fake.close(); }
  });

  it('a WebDriver error carries its code, and a call with no session says so', async () => {
    const fake = await startFake();
    try {
      const c = createClient(fake.url);
      await expect(c.navigate('x')).rejects.toThrow(/no WebDriver session/);
      await c.newSession();
      await expect(c.evaluate('throw')).rejects.toMatchObject({ code: 'javascript error', message: expect.stringContaining('boom') });
    } finally { await fake.close(); }
  });

  it('a refused session says to ask the owner to run safaridriver --enable', async () => {
    const fake = await startFake({ disabled: true });
    try {
      const c = createClient(fake.url);
      const e = await c.newSession().catch((x) => x);
      expect(e.needsEnable).toBe(true);
      expect(e.message).toContain("ask the owner to run: safaridriver --enable (needs the owner's password)");
    } finally { await fake.close(); }
    expect(wdError(500, { error: 'unknown error', message: 'other' }).needsEnable).toBeUndefined();
    expect(ENABLE_HINT).toMatch(/safaridriver --enable/);
  });

  it('a server that never answers times out', async () => {
    const c = createClient('http://127.0.0.1:1', { timeoutMs: 200 });
    await expect(c.status()).rejects.toThrow(/WebDriver GET \/status/);
  });
});

describe('the driver process', () => {
  it('starts in its own process group, answers /status, and stop() kills that group', async () => {
    const d = await startDriver({ bin: process.execPath, binArgs: [FAKE_BIN] });
    expect(alive(d.pid)).toBe(true);
    expect((await (await fetch(`${d.url}/status`)).json()).value.ready).toBe(true);
    await d.stop();
    await sleep(100);
    expect(alive(d.pid)).toBe(false);
  });

  it('a driver that dies on start is reported, not waited for', async () => {
    await expect(startDriver({ bin: process.execPath, binArgs: ['-e', 'process.exit(3)'], readyMs: 5000 })).rejects.toThrow(/did not start/);
  });

  it('launchSafari with remote automation off fails clearly and still stops the driver', async () => {
    process.env.FAKE_WD_DISABLED = '1';
    let pid;
    try {
      const spawnFn = (...a) => { const ch = require_spawn(...a); pid = ch.pid; return ch; };
      await expect(launchSafari({ bin: process.execPath, binArgs: [FAKE_BIN], platform: 'darwin', spawnFn })).rejects.toThrow(/safaridriver --enable/);
      await sleep(150);
      expect(alive(pid)).toBe(false);
    } finally { delete process.env.FAKE_WD_DISABLED; }
  });

  it('launchSafari opens a session and stop() closes it and the driver', async () => {
    const { spawn } = await import('node:child_process');
    let pid;
    const spawnFn = (...a) => { const ch = spawn(...a); pid = ch.pid; return ch; };
    const s = await launchSafari({ bin: process.execPath, binArgs: [FAKE_BIN], platform: 'darwin', spawnFn });
    expect(s.client.sessionId).toBe('sess-1');
    await s.stop();
    await sleep(150);
    expect(alive(pid)).toBe(false);
  });
});


describe('the tab stand-in and the platform rule', () => {
  it('maps Runtime.evaluate and screenshots, refuses the rest', async () => {
    const fake = await startFake();
    try {
      const c = createClient(fake.url);
      await c.newSession();
      const tab = safariTab(c);
      expect((await tab.send('Runtime.evaluate', { expression: 'window.__soak ? 1 : 0' })).result.value).toBe(1);
      expect((await tab.send('Runtime.evaluate', { expression: 'throw' })).exceptionDetails.text).toMatch(/boom/);
      expect(Buffer.from((await tab.send('Page.captureScreenshot', {})).data, 'base64').toString()).toBe('png-bytes');
      await expect(tab.send('Page.crash')).rejects.toThrow(/not available in Safari/);
      tab.close();
      expect(tab.closed).toBe(true);
      await expect(tab.send('Runtime.evaluate', { expression: '1' })).rejects.toThrow(/closed/);
    } finally { await fake.close(); }
  });

  it('safari is refused off darwin, with a clear message', () => {
    expect(() => requireSafariPlatform('linux')).toThrow(/Safari runs need macOS/);
    expect(() => requireSafariPlatform('darwin')).not.toThrow();
    expect(() => parseSoakArgs(['--browser', 'safari'], 'linux')).toThrow(/needs macOS/);
    expect(parseSoakArgs(['--browser', 'safari'], 'darwin').browser).toBe('safari');
    expect(() => parseSoakArgs(['--browser', 'safari', '--plant', 'crash'], 'darwin')).toThrow(/needs Chrome/);
    expect(() => parseSoakArgs(['--browser', 'firefox'], 'darwin')).toThrow(/chrome\|safari/);
  });
});
