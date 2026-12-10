// Chrome for the soak: where it lives, how it is started (low priority, one at a
// time, a throwaway profile) and one DevTools session with events.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readPort } from '../record-page.mjs';
import { trackBrowser } from '../browserclose.mjs';

export const CHROME_PATHS = Object.freeze({
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  linux: '/usr/bin/google-chrome',
});

export function findChrome(override, platform = process.platform, exists = existsSync) {
  if (override) return override;
  const p = CHROME_PATHS[platform];
  if (p && exists(p)) return p;
  if (platform === 'linux') for (const alt of ['/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']) if (exists(alt)) return alt;
  throw new Error(`no Chrome found for ${platform}; pass --chrome <path>`);
}

// The render nodes the Dell lanes pin (a reboot that changes the default must not move a lane).
export const RENDER_NODES = Object.freeze({ intel: '/dev/dri/renderD128', amd: '/dev/dri/renderD129' });
const SWIFTSHADER = Object.freeze(['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']);

// Chrome flags per GPU lane (docs: soak-plan-v2-gpu-rev2).
//   software  Linux control lane: SwiftShader, headless unless --headed
//   intel/amd Linux, always headed, on Wayland with a pinned render node (amd + angle:'vulkan' adds RADV)
//   mac       macOS: no GL flags
// plant: 'fallback' launches HEADLESS with the SwiftShader flags (no Wayland, no render node: a headed SwiftShader Chrome on
// Wayland never presents a frame and the run was mistaken for display-asleep) while the lane stays intel/amd, so the GL identity
// check reports gl-fallback within 30 s; 'wronggpu' points amd at the Intel node.
// audio 'on' drops the autoplay-policy flag (the game must meet a suspended audio context like a real browser;
// --mute-audio stays so the box is silent while the WebAudio graph runs).
export function chromeArgs({ profile, headed, gpu, angle = null, platform = process.platform, w = 1280, h = 720, audio = 'off', plant = null, memCap = null }) {
  const lane = gpu ?? (platform === 'darwin' ? 'mac' : 'software');
  const hw = lane === 'intel' || lane === 'amd';
  const fallbackPlant = hw && plant === 'fallback';
  if (hw && platform !== 'linux') throw new Error(`--gpu ${lane} needs Linux`);
  if (lane === 'mac' && platform !== 'darwin') throw new Error('--gpu mac needs macOS');
  if (angle && lane !== 'amd') throw new Error('--angle vulkan goes with --gpu amd');
  const a = ['--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`, '--ignore-gpu-blocklist', '--mute-audio', '--enable-precise-memory-info',
    '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows'];
  if (audio !== 'on') a.push('--autoplay-policy=no-user-gesture-required');
  if (memCap) a.push('--js-flags=--max-old-space-size=512'); // 3 GB device emulation: a small JS heap too
  if ((!headed && !hw) || fallbackPlant) a.push('--headless=new');
  if (platform === 'linux') a.push('--no-sandbox');
  if (fallbackPlant) {
    a.push(...SWIFTSHADER);
  } else if (hw) {
    const node = lane === 'amd' && plant === 'wronggpu' ? RENDER_NODES.intel : RENDER_NODES[lane];
    a.push('--ozone-platform=wayland', `--render-node-override=${node}`);
    if (lane === 'amd' && angle === 'vulkan') a.push('--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan');
  } else if (lane === 'software') {
    a.push(...SWIFTSHADER);
  }
  a.push('about:blank');
  return a;
}

// Extra environment for the browser process: the Dell's Wayland session for the hardware lanes.
export function launchEnv({ gpu } = {}) {
  if (gpu === 'intel' || gpu === 'amd') return { XDG_RUNTIME_DIR: '/run/user/1000', WAYLAND_DISPLAY: 'wayland-0' };
  return {};
}

// nice(1) where there is one, so a soak never fights the person using the machine.
// The cgroup cap covers the WHOLE browser (browser + GPU + utility + renderers: a headed Chrome is ~2 GB before the game
// starts), so a profile that emulates a 3 GB iPad still needs at least this much for the container. The page itself is
// held to the iPad's limit by --rss-limit (renderer only). There is no default cap: --mem-cap is opt-in, and a value
// below the floor on ipad7 is raised to it (the second figure says whether it was).
export const MEM_CAP_FLOOR_MB = Object.freeze({ ipad7: 3584 });
const capMB = (c) => (/G$/.test(c) ? parseInt(c, 10) * 1024 : parseInt(c, 10));
export function resolveMemCap(memCap, profile) {
  if (!memCap) return { memCap: null, raised: false };
  const floor = MEM_CAP_FLOOR_MB[profile];
  if (floor && capMB(memCap) < floor) return { memCap: '3584M', raised: true };
  return { memCap, raised: false };
}
// memCap ('3G'): Linux only, Chrome runs inside a transient systemd scope whose memory the kernel caps with no swap,
// so it is killed the way iOS would kill a page that grows too big.
export function launchCommand(chrome, args, platform = process.platform, memCap = null) {
  if (platform === 'win32') return { cmd: chrome, args };
  if (memCap) {
    if (platform !== 'linux') throw new Error('--mem-cap needs Linux (systemd-run)');
    return { cmd: 'systemd-run', args: ['--user', '--scope', '--quiet', '-p', `MemoryMax=${memCap}`, '-p', 'MemorySwapMax=0', 'nice', '-n', '15', chrome, ...args] };
  }
  return { cmd: 'nice', args: ['-n', '15', chrome, ...args] };
}

// Chrome runs detached in its own process group and is stopped by that group's id (never by name).
export async function launchChrome({ chrome, headed, gpu, angle, audio, plant, w, h, memCap = null, extra = /** @type {string[]} */ ([]) }) {
  const profile = mkdtempSync(join(tmpdir(), 'soak-chrome-'));
  const { cmd, args } = launchCommand(chrome, [...extra, ...chromeArgs({ profile, headed, gpu, angle, audio, plant, w, h, memCap })], process.platform, memCap);
  const child = spawn(cmd, args, { stdio: 'ignore', detached: process.platform !== 'win32', env: { ...process.env, ...launchEnv({ gpu }) } });
  const killGroup = (/** @type {NodeJS.Signals} */ signal) => {
    try { if (process.platform !== 'win32') process.kill(-child.pid, signal); else child.kill(signal); } catch { try { child.kill(signal); } catch { /* gone */ } }
  };
  // also closes it on a signal, an uncaught exception or process.exit (scripts/browserclose.mjs)
  const browser = trackBrowser(child, { profile, kill: killGroup });
  let port;
  try {
    port = await readPort(profile);
  } catch (e) {
    await browser.close();
    throw e;
  }
  return { port, pid: child.pid, profile, stop: () => browser.close() };
}

// One tab: { send, on(method, fn), close }.
export async function openTab(port, url) {
  const res = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  if (!res.ok) throw new Error(`could not open the page: HTTP ${res.status}`);
  const target = await res.json();
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    const pending = new Map();
    const handlers = new Map();
    let nextId = 1;
    let closed = false;
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
      if (msg.method) { for (const fn of handlers.get(msg.method) ?? []) try { fn(msg.params); } catch { /* a handler must not kill the session */ } return; }
      const p = pending.get(msg.id);
      if (!p) return;
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(`${p.method}: ${msg.error.message}`));
      else p.resolve(msg.result);
    });
    ws.addEventListener('error', () => reject(new Error('could not reach the tab')));
    ws.addEventListener('close', () => {
      closed = true;
      for (const p of pending.values()) p.reject(new Error('DevTools connection closed'));
      pending.clear();
    });
    ws.addEventListener('open', () => resolve({
      id: target.id,
      get closed() { return closed; },
      // end this page for good (a crashed page stays listed until it is closed by id)
      async closeTarget() { try { await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`); } catch { /* gone */ } },
      send(method, params = {}) {
        if (closed) return Promise.reject(new Error('DevTools connection closed'));
        const id = nextId++;
        ws.send(JSON.stringify({ id, method, params }));
        return new Promise((res, rej) => pending.set(id, { resolve: res, reject: rej, method }));
      },
      on(method, fn) { handlers.set(method, [...(handlers.get(method) ?? []), fn]); },
      close() { ws.close(); },
    }));
  });
}

export async function evalIn(tab, expression) {
  const r = await tab.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
  return r.result.value;
}
