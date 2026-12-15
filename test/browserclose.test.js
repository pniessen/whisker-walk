import { describe, it, expect, vi, afterEach } from 'vitest';
import { EventEmitter } from 'node:events';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { trackBrowser, runBrowser, GRACE_MS } from '../scripts/browserclose.mjs';

// scripts/browserclose.mjs: the picture scripts always close the browser they start. The child here is a fake (so is the
// script's own process), so no signal ever leaves the test.

/** @param {string[]} [obeys] the signals the fake child exits on */
function fakeChild(obeys = ['SIGTERM', 'SIGKILL']) {
  const child = Object.assign(new EventEmitter(), {
    pid: 4242, exitCode: null, signalCode: null, sent: /** @type {string[]} */ ([]),
    kill(sig) {
      this.sent.push(sig);
      if (obeys.includes(sig) && this.signalCode === null) { this.signalCode = sig; queueMicrotask(() => this.emit('exit', null, sig)); }
      return true;
    },
  });
  return /** @type {any} */ (child);
}
const fakeProc = () => /** @type {any} */ (Object.assign(new EventEmitter(), { exit: vi.fn() }));
const settle = () => new Promise((r) => setImmediate(r));
const listeners = (proc) => proc.eventNames().reduce((n, e) => n + proc.listenerCount(e), 0);

afterEach(() => vi.useRealTimers());

describe('closing the browser a script started', () => {
  it('asks it to close, removes its profile and leaves no listeners behind', async () => {
    const child = fakeChild();
    const proc = fakeProc();
    const profile = mkdtempSync(join(tmpdir(), 'browserclose-'));
    const browser = trackBrowser(child, { profile, proc });
    expect(listeners(proc)).toBeGreaterThan(0);
    await browser.close();
    await browser.close(); // twice is once
    expect(child.sent).toEqual(['SIGTERM']);
    expect(existsSync(profile)).toBe(false);
    expect(listeners(proc)).toBe(0);
  });

  it('hard-kills a browser that has not closed in 5 s, and not before', async () => {
    vi.useFakeTimers();
    const child = fakeChild(['SIGKILL']);
    const done = trackBrowser(child, { proc: fakeProc() }).close();
    expect(GRACE_MS).toBe(5000);
    await vi.advanceTimersByTimeAsync(4999);
    expect(child.sent).toEqual(['SIGTERM']);
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(child.sent).toEqual(['SIGTERM', 'SIGKILL']);
  });

  it.each([['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]])('closes every browser on %s, then exits %i', async (sig, code) => {
    const [a, b, proc] = [fakeChild(), fakeChild(), fakeProc()];
    trackBrowser(a, { proc });
    trackBrowser(b, { proc });
    proc.emit(sig);
    expect(proc.exit).not.toHaveBeenCalled();
    await settle();
    expect([a.sent, b.sent]).toEqual([['SIGTERM'], ['SIGTERM']]);
    expect(proc.exit).toHaveBeenCalledWith(code);
  });

  it('closes on an uncaught exception, and kills at once on process exit', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const [a, proc] = [fakeChild(), fakeProc()];
    trackBrowser(a, { proc });
    proc.emit('uncaughtException', new Error('boom'));
    await settle();
    expect(a.sent).toEqual(['SIGTERM']);
    expect(proc.exit).toHaveBeenCalledWith(1);
    log.mockRestore();

    const [b, other] = [fakeChild(), fakeProc()];
    trackBrowser(b, { proc: other });
    other.emit('exit', 0);
    expect(b.sent).toEqual(['SIGKILL']);
  });

  it('closes a browser started while the script is being stopped, and a second Ctrl-C does not wait', async () => {
    const [stuck, late, proc] = [fakeChild(['SIGKILL']), fakeChild(), fakeProc()];
    trackBrowser(stuck, { proc });
    proc.emit('SIGINT');
    trackBrowser(late, { proc });
    expect(late.sent).toEqual(['SIGTERM']);
    proc.emit('SIGINT');
    await settle();
    expect(stuck.sent).toEqual(['SIGTERM', 'SIGKILL']);
    expect(proc.exit).toHaveBeenCalled();
  });

  it('leaves the exit to a script with its own signal handler, and uses its own kill (a process group)', async () => {
    const [child, proc, kill] = [fakeChild(), fakeProc(), vi.fn()];
    kill.mockImplementation((sig) => child.kill(sig));
    trackBrowser(child, { proc, kill });
    proc.on('SIGTERM', () => {});
    proc.emit('SIGTERM');
    await settle();
    expect(kill.mock.calls).toEqual([['SIGTERM'], ['SIGKILL']]); // the second sweeps the group
    expect(proc.exit).not.toHaveBeenCalled();
  });

  it('runs a one-shot browser to its end, and throws on a failure or a timeout', async () => {
    const node = process.execPath;
    await expect(runBrowser(node, ['-e', ''])).resolves.toEqual({ stderr: '' });
    await expect(runBrowser(node, ['-e', 'process.exit(3)'])).rejects.toThrow(/failed \(3\)/);
    await expect(runBrowser(node, ['-e', 'setInterval(() => {}, 1000)'], { timeout: 200 })).rejects.toThrow(/did not finish/);
  });
});
