// The bigger shop's pre-launch check (2026-12-23): a headless page of the real game, driven like a family on a TV.
// open({ url, size, save, pads }) starts the headless shell with its own profile, plants a save in localStorage, and puts
// up to two stand-in DualSense pads behind navigator.getGamepads (fresh snapshot objects with a new timestamp on every
// poll, as Chrome's are). Buttons are pressed for a few frames, then let go: the game's own poll sees each edge.
// Pictures go to tools/verify/switchon-skychute-pics (gitignored). The browser is closed by its own pid (browserclose.mjs).
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_CHROME, connect, evaluate, readPort } from '../../../scripts/record-page.mjs';
import { trackBrowser } from '../../../scripts/browserclose.mjs';
import { buildSeedSave, SAVE_KEY, SETTINGS_KEY, seedSettings } from '../../../scripts/soak/save.mjs';

export const BASE = process.env.SHOP_BASE || 'http://127.0.0.1:5391/';
export const PICS = new URL('../switchon-skychute-pics/', import.meta.url).pathname;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// The standard mapping's numbers.
export const B = { cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, share: 8, options: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15, ps: 16, pad: 17 };

const PAD_SCRIPT = (count) => `(() => {
  const N = ${count};
  const live = Array.from({ length: N }, (_, i) => ({ index: i, id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', mapping: 'standard', connected: true, buttons: Array(17).fill(0), axes: [0, 0, 0, 0] }));
  const snap = (p) => ({ index: p.index, id: p.id, mapping: p.mapping, connected: p.connected, timestamp: performance.now(), axes: p.axes.slice(), buttons: p.buttons.map((v) => ({ pressed: v > 0.5, touched: v > 0, value: v })), vibrationActuator: null });
  Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value: function () { const out = [null, null, null, null]; for (const p of live) out[p.index] = p.connected ? snap(p) : null; return out; } });
  window.__pads = live;
  // Held for at least three game frames and 140 ms, then let go for three more (a loaded machine draws only a few frames a second).
  const frames = (n) => new Promise((r) => { const f = () => (--n <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
  window.__padTap = async (i, b, ms = 140) => { live[i].buttons[b] = 1; await Promise.all([frames(3), new Promise((r) => setTimeout(r, ms))]); live[i].buttons[b] = 0; await frames(3); };
  window.__frames = frames;
  window.__padAxis = (i, a, v) => { live[i].axes[a] = v; };
  addEventListener('load', () => setTimeout(() => { for (const p of live) { const e = new Event('gamepadconnected'); e.gamepad = snap(p); dispatchEvent(e); } }, 300));
})();`;

export async function open({ url, size = { w: 1280, h: 800 }, save = {}, settings = {}, pads = 1, mobile = false, keepStorage = false }) {
  mkdirSync(PICS, { recursive: true });
  const profile = mkdtempSync(join(tmpdir(), 'skychute-check-'));
  const proc = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.w},${size.h}`,
    '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  const browser = trackBrowser(proc, { profile });
  const port = await readPort(profile);
  const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
  const target = await res.json();
  const cdp = await connect(target.webSocketDebuggerUrl);
  const errors = [];
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile });
  if (mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (pads) await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAD_SCRIPT(pads) });
  const seed = { ...buildSeedSave({ place: 'neighborhood', cat: 'tabby' }), points: 20000, lifetimePoints: 20000, ...save };
  const sets = { ...seedSettings({ tv: false, couch: false, audio: 'off' }), ...settings };
  // Plant the save on the game's own origin before its first script runs (once: a reload keeps what the game wrote).
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (!sessionStorage.getItem('__seeded')) { sessionStorage.setItem('__seeded', '1'); ${keepStorage ? '' : `localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(seed))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(sets))});`} }` });
  await cdp.send('Page.navigate', { url: new URL(url, BASE).href });
  const ev = (expr) => evaluate(cdp, expr);
  const page = {
    cdp, errors, ev,
    async waitFor(expr, ms = 30000) { const end = Date.now() + ms; for (;;) { try { const v = await ev(expr); if (v) return v; } catch { /* loading */ } if (Date.now() > end) throw new Error(`timed out waiting for ${expr}`); await sleep(150); } },
    async tap(b, i = 0) { await ev(`window.__padTap(${i}, ${b})`); await sleep(160); },
    async taps(list, i = 0) { for (const b of list) await page.tap(b, i); },
    async axis(i, a, v) { await ev(`window.__padAxis(${i}, ${a}, ${v})`); },
    async shot(name) { const r = await cdp.send('Page.captureScreenshot', { format: 'png' }); const f = join(PICS, `${name}.png`); writeFileSync(f, Buffer.from(r.data, 'base64')); return f; },
    focus: () => ev(`(() => { const a = document.activeElement; if (!a || a === document.body) return null; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return { tag: a.tagName, text: (a.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 60), cls: a.className, inView: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, shadow: cs.boxShadow.slice(0, 60), ring: document.body.classList.contains('pad-focus') }; })()`),
    // Steer the pad's focus (d-pad presses only) towards the first visible element matching `sel`, until it is focused.
    async seek(sel, max = 30, i = 0) {
      const q = JSON.stringify(sel);
      for (let n = 0; n < max; n++) {
        const where = await ev(`(() => { const t = [...document.querySelectorAll(${q})].find((e) => e.getClientRects().length); if (!t) return 'none'; const a = document.activeElement; if (a === t || (a && t.contains(a))) return 'here'; if (!a || a === document.body) return 'down'; const r = t.getBoundingClientRect(), f = a.getBoundingClientRect(); const dx = (r.left + r.width / 2) - (f.left + f.width / 2), dy = (r.top + r.height / 2) - (f.top + f.height / 2); return Math.abs(dy) > Math.max(8, Math.min(r.height, f.height) / 2) ? (dy > 0 ? 'down' : 'up') : (dx > 0 ? 'right' : 'left'); })()`);
        if (where === 'here') return true;
        if (where === 'none') return false;
        await page.tap(B[where], i);
      }
      return false;
    },
    reload: async () => { await cdp.send('Page.reload', {}); },
    async close() { try { cdp.close(); } catch { /* gone */ } await browser.close(); },
  };
  cdp.send('Runtime.enable');
  return page;
}

export const state = (page) => page.ev(`JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)}) || 'null')`);
export const check = (results, name, ok, info = '') => { results.push({ name, ok: !!ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? ` — ${typeof info === 'string' ? info : JSON.stringify(info)}` : ''}`); };
/** The main camera is not on the dev handle (window.__ww): catch it as three renders it, through the same module instance Vite serves the game. Sets window.__cam1. */
export const catchCam = (page) => page.ev(`(async () => { const u = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\\/deps\\/three\\.js/.test(n)); if (!u) return 'no three'; const T = await import(u);
  const pr = T.PerspectiveCamera.prototype; const o = pr.updateMatrixWorld; pr.updateMatrixWorld = function (f) { if (this.fov === 70 && this.far === 300) window.__cam1 = this; return o.call(this, f); }; await new Promise((r) => setTimeout(r, 2000)); return !!window.__cam1; })()`);
