// Real-browser accessibility run of the walkable map (docs/a11y-audit.md, row 13). Needs `npx vite --port 5199` running.
//   node tools/verify/world-map-a11y-run.mjs [outdir] [style]     (style: board for the board-game look)
// For 390x844 and 320x568, normal and reduced motion: names, target sizes, overflow, focus after a card opens and closes, and
// whether anything still moves under reduced motion (the same frame twice, 600 ms apart, after a walk and a gate opening).
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_CHROME, readPort, connect, evaluate } from '../../scripts/record-page.mjs';

const out = process.argv[2] ?? 'tools/verify/map-a11y-pics';
const style = process.argv[3] ?? '';
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'map-a11y-'));
const chrome = spawn(DEFAULT_CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const results = [];
try {
  const port = await readPort(profile);
  for (const [w, h] of [[390, 844], [320, 568]]) {
    for (const reduced of [0, 1]) {
      const url = `http://localhost:5199/tools/verify/world-map-a11y.html?reduced=${reduced}&touch=1&style=${style}`;
      const res = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
      const cdp = await connect((await res.json()).webSocketDebuggerUrl);
      await cdp.send('Runtime.enable'); await cdp.send('Page.enable');
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
      await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] });
      for (let i = 0; i < 100 && !(await evaluate(cdp, 'window.__ready === true')); i++) await sleep(300);
      const r = { size: `${w}x${h}`, reduced: !!reduced };
      const shot = async (name) => writeFileSync(join(out, `${name}-${w}-${reduced ? 'reduced' : 'normal'}.png`), Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
      await sleep(1500);
      r.audit = await evaluate(cdp, `(() => {
        const root = document.querySelector('.wwm');
        const name = (b) => (b.getAttribute('aria-label') || b.textContent || '').trim();
        const vis = [...root.querySelectorAll('button')].filter((b) => b.style.visibility !== 'hidden' && b.getClientRects().length);
        const dims = (b) => { const q = b.getBoundingClientRect(); return Math.round(q.width) + 'x' + Math.round(q.height); };
        return { buttons: vis.length, unnamed: vis.filter((b) => !name(b)).length,
          small: vis.filter((b) => { const q = b.getBoundingClientRect(); return q.width < 44 || q.height < 44; }).map((b) => name(b) + ' ' + dims(b)),
          pressedOnWhole: document.querySelector('[data-wwm-whole]')?.hasAttribute('aria-pressed'),
          canvasHidden: document.querySelector('.wwm-canvas')?.getAttribute('aria-hidden'),
          overflowX: document.documentElement.scrollWidth > innerWidth };
      })()`);
      await shot('map');
      await evaluate(cdp, 'window.__map.visit("park"); 0');
      await sleep(reduced ? 600 : 3500);
      r.card = await evaluate(cdp, `(() => { const c = document.querySelector('.wwm-card'); const cr = c && c.getBoundingClientRect(); const v = document.querySelector('.wwm-view').getBoundingClientRect();
        return { open: !!c, focus: document.activeElement && document.activeElement.className, cardTop: cr && Math.round(cr.top), cardBottom: cr && Math.round(cr.bottom), cardRight: cr && Math.round(cr.right), viewH: Math.round(v.height), vw: innerWidth }; })()`);
      await shot('card');
      await evaluate(cdp, 'document.querySelector("[data-wwm-close]").click(); 0');
      await sleep(200);
      r.afterClose = await evaluate(cdp, '({ focus: document.activeElement.getAttribute("data-wwm-stop") || document.activeElement.className, cardStill: !!document.querySelector(".wwm-card"), stopVis: document.querySelector("[data-wwm-stop=park]").style.visibility })');
      await evaluate(cdp, 'document.querySelector("[data-wwm-list]").click(); 0');
      await sleep(300);
      r.list = await evaluate(cdp, '({ focus: document.activeElement.className, rows: document.querySelectorAll(".wwm-row").length, overflowX: document.querySelector(".wwm-list").scrollWidth > document.querySelector(".wwm-list").clientWidth })');
      await shot('list');
      await evaluate(cdp, 'document.querySelector("[data-wwm-list-close]").click(); 0');
      // motion: a gate opens (the save gains the Lighthouse); two frames 600 ms apart a moment later
      await evaluate(cdp, 'window.__state.points = 9999; window.__state.unlocked.areas.push("lighthouse"); window.__map.update(window.__state); 0');
      await sleep(reduced ? 300 : 1800);
      const frames = [];
      for (let i = 0; i < 4; i++) { frames.push((await cdp.send('Page.captureScreenshot', { format: 'png' })).data); await sleep(500); }
      r.framesThatDiffer = frames.filter((f, i) => i && f !== frames[i - 1]).length; // of 3 pairs
      cdp.close();
      results.push(r);
    }
  }
} finally { chrome.kill(); }
console.log(JSON.stringify(results, null, 1));
