// A minimal W3C WebDriver client for Safari, on global fetch (no packages). It starts `safaridriver -p <port>`
// as a child in its own process group, opens a session, navigates, runs script (/execute/sync), takes
// screenshots, and closes the session. Safari has no DevTools here: no CPU throttle, no forced GC. The bot's
// beacon and the GL ledger are the instruments. Never changes a system setting: if safaridriver is not enabled
// the driver says so and stops.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';

export const ENABLE_HINT = "ask the owner to run: safaridriver --enable (needs the owner's password)";
export const NEEDS_DARWIN = 'Safari runs need macOS (safaridriver ships only there); use --browser chrome on this machine';

export function requireSafariPlatform(platform = process.platform) {
  if (platform !== 'darwin') throw new Error(NEEDS_DARWIN);
}

// A W3C error answer -> an Error that carries its code; remote-automation problems get the owner's step.
export function wdError(status, value) {
  const code = value?.error ?? `http ${status}`;
  const msg = value?.message ?? '';
  const e = new Error(`WebDriver ${code}: ${msg}`.trim());
  e.code = code;
  e.status = status;
  if (/remote automation|safaridriver --enable|not authorized|enable.*automation|automation.*enable/i.test(msg) || (code === 'session not created' && /enable|authoriz/i.test(msg))) {
    e.message = `Safari is not enabled for automation. ${ENABLE_HINT}. (${code}: ${msg})`;
    e.needsEnable = true;
  }
  return e;
}

export function createClient(baseUrl, { timeoutMs = 30e3, fetchFn = fetch } = {}) {
  let sid = null;
  async function call(method, path, body) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    let res;
    try {
      res = await fetchFn(`${baseUrl}${path}`, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal });
    } catch (e) {
      throw new Error(`WebDriver ${method} ${path}: ${ctl.signal.aborted ? `no answer in ${timeoutMs} ms` : e.message}`);
    } finally { clearTimeout(timer); }
    let json = null;
    try { json = await res.json(); } catch { /* an empty or non-JSON body */ }
    if (!res.ok || json?.value?.error) throw wdError(res.status, json?.value);
    return json?.value;
  }
  const s = () => { if (!sid) throw new Error('no WebDriver session'); return `/session/${sid}`; };
  return {
    get sessionId() { return sid; },
    status: () => call('GET', '/status'),
    async newSession(capabilities = { browserName: 'safari' }) {
      const v = await call('POST', '/session', { capabilities: { alwaysMatch: capabilities } });
      sid = v.sessionId;
      return v;
    },
    setTimeouts: async (t) => call('POST', `${s()}/timeouts`, t),
    navigate: async (url) => call('POST', `${s()}/url`, { url }),
    currentUrl: async () => call('GET', `${s()}/url`),
    execute: async (script, args = []) => call('POST', `${s()}/execute/sync`, { script, args }),
    // evaluate an expression string in the page (what the driver's polling uses)
    evaluate: async (expression) => call('POST', `${s()}/execute/sync`, { script: 'return eval(arguments[0]);', args: [expression] }),
    screenshot: async () => call('GET', `${s()}/screenshot`), // base64 PNG
    setWindowRect: async (rect) => call('POST', `${s()}/window/rect`, rect),
    async deleteSession() {
      if (!sid) return;
      const id = sid; sid = null;
      try { await call('DELETE', `/session/${id}`); } catch { /* already gone */ }
    },
  };
}

// A free TCP port on 127.0.0.1.
export function freePort() {
  return new Promise((ok, fail) => {
    const srv = createServer();
    srv.once('error', fail);
    srv.listen(0, '127.0.0.1', () => { const p = srv.address().port; srv.close(() => ok(p)); });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Starts the driver (own process group) and waits for /status to answer ready.
// bin and binArgs can be changed for a test (a fake driver script run with node).
export async function startDriver({ port, bin = 'safaridriver', binArgs = [], readyMs = 15e3, spawnFn = spawn, fetchFn = fetch } = {}) {
  const p = port ?? await freePort();
  const child = spawnFn(bin, [...binArgs, '-p', String(p)], { stdio: ['ignore', 'ignore', 'pipe'], detached: process.platform !== 'win32' });
  let exited = null; let stderr = '';
  child.stderr?.on('data', (d) => { stderr = (stderr + d).slice(-2000); });
  child.once('exit', (code, sig) => { exited = { code, sig }; });
  child.once('error', (e) => { exited = { code: null, sig: null, error: e }; });
  const stop = async () => {
    const pid = child.pid;
    if (!pid) return;
    for (const sig of ['SIGTERM', 'SIGKILL']) {
      try { if (process.platform !== 'win32') process.kill(-pid, sig); else child.kill(sig); } catch { try { child.kill(sig); } catch { /* gone */ } }
      for (let i = 0; i < 10 && !exited; i++) await sleep(50);
      if (exited) break;
    }
  };
  const url = `http://127.0.0.1:${p}`;
  const t0 = Date.now();
  try {
    for (;;) {
      if (exited) throw new Error(`safaridriver did not start${exited.error ? ` (${exited.error.message})` : ` (exit ${exited.code ?? exited.sig})`}${stderr ? `: ${stderr.trim()}` : ''}`);
      try {
        const r = await fetchFn(`${url}/status`);
        const j = await r.json().catch(() => null);
        if (r.ok && j?.value?.ready !== false) break;
      } catch { /* not listening yet */ }
      if (Date.now() - t0 > readyMs) throw new Error(`safaridriver did not answer within ${readyMs} ms`);
      await sleep(100);
    }
  } catch (e) { await stop(); throw e; }
  return { port: p, url, pid: child.pid, stop };
}

// Driver + session in one: { client, driver, stop }. Anything that fails on the way is cleaned up.
export async function launchSafari({ port, bin, binArgs, scriptTimeoutMs = 30e3, readyMs, spawnFn, fetchFn, platform = process.platform } = {}) {
  requireSafariPlatform(platform);
  const driver = await startDriver({ port, bin, binArgs, readyMs, spawnFn, fetchFn });
  const client = createClient(driver.url, { fetchFn });
  const stop = async () => { try { await client.deleteSession(); } finally { await driver.stop(); } };
  try {
    await client.newSession();
    await client.setTimeouts({ script: scriptTimeoutMs, pageLoad: 120e3 });
  } catch (e) {
    await stop();
    throw e;
  }
  return { client, driver, stop };
}

// A stand-in for the DevTools tab the Chrome driver loop uses, backed by WebDriver: just enough of
// send('Runtime.evaluate'), send('Page.captureScreenshot'), close(). Anything else says it is not available.
export function safariTab(client) {
  let closed = false;
  return {
    get closed() { return closed; },
    async send(method, params = {}) {
      if (closed) throw new Error('WebDriver session closed');
      if (method === 'Runtime.evaluate') {
        try { return { result: { value: await client.evaluate(params.expression) } }; } catch (e) { return { exceptionDetails: { text: e.message, exception: { description: e.message } }, result: {} }; }
      }
      if (method === 'Page.captureScreenshot') return { data: await client.screenshot() };
      throw new Error(`${method} is not available in Safari`);
    },
    on() { /* no DevTools events in Safari */ },
    close() { closed = true; },
  };
}
