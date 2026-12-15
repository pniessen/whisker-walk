// Every script that starts a headless browser hands the child to trackBrowser(), so the browser is closed however the
// script ends: its own finally (close()), SIGINT / SIGTERM / SIGHUP, an uncaught exception, or process.exit(). A browser
// left behind keeps drawing for days. close() asks first (SIGTERM) and hard-kills after 5 s.
// Only the process the script started is ever signalled (its own pid), never anything found by name.
// SIGKILL of the script itself cannot be caught. A spawnSync/execFileSync browser cannot be closed while it blocks the
// event loop, so one-shot runs use runBrowser() instead.
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

export const GRACE_MS = 5000;
const SIGNALS = { SIGHUP: 129, SIGINT: 130, SIGTERM: 143 };

const states = new WeakMap(); // process -> { live, stopping, off }

function remove(profile) {
  if (!profile) return;
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* the OS clears tmp */ }
}

function watch(proc) {
  let state = states.get(proc);
  if (state) return state;
  const made = state = { live: new Set(), stopping: false, off: () => {} };
  states.set(proc, state);
  const listeners = {};
  // A script with its own listener for the same event (soak.mjs) decides when to exit; otherwise we do, once all are closed.
  const stop = (event, code) => {
    const ours = proc.listenerCount(event) <= 1;
    if (made.stopping) for (const b of made.live) b.killNow(); // a second Ctrl-C: no more waiting
    made.stopping = true;
    Promise.all([...made.live].map((b) => b.close())).then(() => { if (ours) proc.exit(code); });
  };
  for (const [sig, code] of Object.entries(SIGNALS)) listeners[sig] = () => stop(sig, code);
  listeners.uncaughtException = (err) => { console.error(err); stop('uncaughtException', 1); };
  listeners.exit = () => { for (const b of made.live) b.killNow(); }; // synchronous: all that 'exit' allows
  for (const [event, fn] of Object.entries(listeners)) proc.on(event, fn);
  made.off = () => {
    for (const [event, fn] of Object.entries(listeners)) proc.off(event, fn);
    states.delete(proc);
  };
  return made;
}

/**
 * @param {import('node:child_process').ChildProcess} child the browser this script started
 * @param {{ profile?: string, kill?: (signal: NodeJS.Signals) => void, graceMs?: number, proc?: NodeJS.Process }} [opts]
 *   profile: its throwaway folder, removed once it has gone. kill: how to signal it (a process group of its own).
 * @returns {{ close: () => Promise<void>, killNow: () => void }}
 */
export function trackBrowser(child, { profile, kill, graceMs = GRACE_MS, proc = process } = {}) {
  const state = watch(proc);
  const signal = (/** @type {NodeJS.Signals} */ sig) => {
    try { if (kill) kill(sig); else child.kill(sig); } catch { /* already gone */ }
  };
  const hasGone = () => child.exitCode !== null || child.signalCode !== null;
  const gone = new Promise((resolve) => {
    if (hasGone()) resolve(undefined);
    child.once('exit', resolve);
    child.once('error', (err) => { console.error(err.message); resolve(undefined); }); // it never started
  });
  const within = (/** @type {number} */ ms) => new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), ms);
    gone.then(() => { clearTimeout(timer); resolve(true); });
  });
  let closing = /** @type {Promise<void> | null} */ (null);
  const done = () => {
    remove(profile);
    state.live.delete(browser);
    if (!state.live.size && !state.stopping) state.off();
  };
  const browser = {
    close() {
      closing ??= (async () => {
        if (!hasGone()) signal('SIGTERM');
        const closed = await within(graceMs);
        // With a kill of its own, also sweep what the group's leader left behind.
        if (!closed || kill) signal('SIGKILL');
        if (!closed) await within(2000);
        done();
      })();
      return closing;
    },
    killNow() {
      signal('SIGKILL');
      remove(profile);
    },
  };
  state.live.add(browser);
  if (state.stopping) browser.close(); // started while the script is being stopped: close it at once
  return browser;
}

/**
 * Runs a browser that ends by itself (--screenshot): the async execFileSync, with the same cleanup.
 * Throws when it fails or runs past `timeout`.
 * @param {string} chrome
 * @param {string[]} args
 * @param {{ timeout?: number, stdio?: import('node:child_process').StdioOptions }} [opts]
 * @returns {Promise<{ stderr: string }>}
 */
export async function runBrowser(chrome, args, { timeout = 120000, stdio = 'ignore' } = {}) {
  const child = spawn(chrome, args, { stdio });
  const browser = trackBrowser(child);
  let stderr = '';
  child.stderr?.on('data', (d) => { stderr = (stderr + d).slice(-4000); });
  let timedOut = false;
  let timer;
  try {
    const status = await new Promise((resolve, reject) => {
      timer = setTimeout(() => { timedOut = true; browser.close(); }, timeout);
      child.once('error', reject);
      child.once('exit', (code, sig) => resolve(code ?? sig));
    });
    if (timedOut) throw new Error(`the browser did not finish in ${timeout} ms`);
    if (status !== 0) throw new Error(`the browser failed (${status}) ${stderr}`);
    return { stderr };
  } finally {
    clearTimeout(timer);
    await browser.close();
  }
}
