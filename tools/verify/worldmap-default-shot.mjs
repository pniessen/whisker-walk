// The real game, a fresh device, no ?map= flag: Change place must open the walkable map (the default since 2026-12-10), and keyboard,
// pad and touch must each open and use it; ?map=old must give the flat map. Pictures go to tools/verify/worldmap-default-pics/ (gitignored).
//   node node_modules/vite/bin/vite.js --port 5437 --strictPort      (first)
//   node tools/verify/worldmap-default-shot.mjs [--base http://localhost:5437]
// Headless shell or $WW_CHROME only.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASE = arg('--base', 'http://localhost:5437');
const OUT = resolve('tools/verify/worldmap-default-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// A stand-in pad: window.__pad.buttons[i] is pressed while true.
const PAD = `window.__pad = { id: 'Test pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
Object.defineProperty(navigator, 'getGamepads', { value: () => [window.__pad.on ? window.__pad : null] });`;
const KEYS = { Enter: 13, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };

async function run(name, { w, h, touch = false, search = '', input }) {
  const profile = mkdtempSync(join(tmpdir(), 'wwmap-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, `--window-size=${w},${h}`, '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
    if (touch) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    if (input === 'pad') await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PAD });
    await cdp.send('Page.navigate', { url: BASE + '/' + search });
    const ev = (x) => evaluate(cdp, x);
    const until = async (x, ms = 60000) => { const end = Date.now() + ms; while (!(await ev(x))) { if (Date.now() > end) throw new Error(`${name}: waited for ${x}\n` + await ev('document.body.innerText.slice(0, 600)')); await sleep(200); } };
    const shot = async (file) => { const s = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } }); writeFileSync(join(OUT, file + '.png'), Buffer.from(s.data, 'base64')); };
    const key = async (k, hold = 60) => { const p = { key: k, code: k, windowsVirtualKeyCode: KEYS[k] }; await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', ...p, ...(k === 'Enter' ? { text: '\r' } : {}) }); await sleep(hold); await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); await sleep(150); };
    const pad = async (i, hold = 120) => { await ev(`(window.__pad.on = true, window.__pad.buttons[${i}] = { pressed: true, touched: true, value: 1 }, window.__pad.timestamp++)`); await sleep(hold); await ev(`(window.__pad.buttons[${i}] = { pressed: false, touched: false, value: 0 }, window.__pad.timestamp++)`); await sleep(200); };
    const tap = async (sel) => {
      const p = await ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      if (touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] }); await sleep(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      else for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
      await sleep(300);
    };
    const OPEN = '[data-dr-sheet="places"], .dr-where-card, [data-hb-sheet="places"]';
    await until(`!!document.querySelector('${OPEN}')`);
    await sleep(1500);
    const map = search.includes('map=old') ? '.wm-frame svg' : '[data-wwm] .wwm-stops [data-wwm-stop]';
    if (input === 'keys') {
      await ev(`document.querySelector('${OPEN}').focus()`);
      await key('Enter');
    } else if (input === 'pad') {
      await pad(12); // (the first press wakes the pad's focus ring)
      const seen = [];
      // A fresh device has the daily present up first: A on it until it is gone.
      await pad(13); // (rings whatever is up)
      for (let i = 0; i < 4 && await ev('/present/i.test(document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent || "")'); i++) { await pad(0); await sleep(2000); await pad(13); }
      for (const dir of [12, 12, 13, 13, 13, 13, 12, 15, 12, 14, 12, 13, 15, 13, 14, 13]) {
        if (await ev(`document.activeElement?.matches?.('${OPEN}') ?? false`)) break;
        await pad(dir);
        seen.push(dir + ':' + await ev('(document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent || "").trim().slice(0, 40)'));
      }
      console.log('pad steps', seen.join(' | '));
      if (!(await ev(`document.activeElement?.matches?.('${OPEN}') ?? false`))) throw new Error(name + ': the pad never reached Change place');
      await pad(0);
    } else await tap(OPEN);
    await until(`!!document.querySelector('${map}')`);
    await sleep(3500);
    await shot(name);
    if (!search.includes('map=old')) {
      const places = await ev(`document.querySelectorAll('[data-wwm-stop]').length`);
      const where = () => ev(`[...document.querySelectorAll('[data-wwm-stop]')].map((b) => b.style.transform).join()`);
      const before = await where();
      if (input === 'keys') { for (const k of ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown']) await key(k, 700); }
      else if (input === 'pad') { for (const b of [15, 12, 14, 13]) await pad(b, 700); }
      else {
        // a place on screen that is not where she already stands
        const id = await ev(`[...document.querySelectorAll('[data-wwm-stop]')].find((b) => { const r = b.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; return b.getAttribute('data-wwm-stop') !== 'neighborhood' && b.contains(document.elementFromPoint(x, y)); })?.getAttribute('data-wwm-stop') ?? null`);
        console.log(name, 'taps', id);
        await tap(`[data-wwm-stop="${id}"]`);
      }
      await sleep(1500);
      const moved = before !== await where();
      const card = await ev(`!!document.querySelector('.wwm-card-slot').childElementCount`);
      console.log(name, `${w}x${h}`, input, '| places', places, '| the view moved', moved, '| a card is up', card);
      await shot(name + '-used');
    } else console.log(name, `${w}x${h}`, input, '| flat map up, walkable map present:', await ev(`!!document.querySelector('[data-wwm]')`));
    cdp.close();
  } finally {
    chrome.kill('SIGKILL');
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

const SHOTS = [
  ['desktop-keys', { w: 1280, h: 800, input: 'keys' }],
  ['desktop-pad', { w: 1280, h: 800, input: 'pad' }],
  ['phone-touch', { w: 390, h: 844, touch: true, input: 'touch' }],
  ['desktop-off', { w: 1280, h: 800, input: 'keys', search: '?map=old' }],
  ['phone-off', { w: 390, h: 844, touch: true, input: 'touch', search: '?map=old' }],
];
for (const [name, o] of SHOTS) await run(name, o).catch((e) => { console.error(e.message); process.exitCode = 1; });

// The sheet: every picture on one page.
const png = (f) => { try { return `<figure><figcaption>${f}</figcaption><img src="data:image/png;base64,${readFileSync(join(OUT, f + '.png')).toString('base64')}"></figure>`; } catch { return ''; } };
writeFileSync(join(OUT, 'sheet.html'), '<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:#10151f;color:#f1e0c2;font:700 16px system-ui;display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;width:1330px}figure{margin:0}img{display:block}[src]{max-width:650px;max-height:560px}</style>'
  + ['desktop-keys', 'desktop-keys-used', 'phone-touch', 'phone-touch-used', 'desktop-pad-used', 'desktop-off', 'phone-off'].map(png).join(''));
spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--window-size=1354,2300', '--screenshot=' + join(OUT, 'sheet.png'), 'file://' + join(OUT, 'sheet.html')], { stdio: 'ignore' });
