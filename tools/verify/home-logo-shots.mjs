// Pictures and sizes of the REAL home screen (index.html on a dev server) with a demo save, for "room around the logo".
// Usage: node tools/verify/home-logo-shots.mjs <url> <outdir> <tag>   (the dev server is already running)
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const [url, out, tag] = process.argv.slice(2);
const SIZES = [
  ['1440x900', 1440, 900, false], ['1280x800', 1280, 800, false], ['ipad-820x1180', 820, 1180, true],
  ['ipad-1180x820', 1180, 820, true], ['iphone-390x844', 390, 844, true], ['iphone-375x667', 375, 667, true],
  ['1280x600', 1280, 600, false], ['1920x1080', 1920, 1080, false], ['ipad-768x1024', 768, 1024, true], ['iphone-320x568', 320, 568, true], ['iphone-844x390', 844, 390, true],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'home-logo-'));
const chrome = spawn(pickChrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const browser = trackBrowser(chrome, { profile });

const SEED = `(async (holiday) => {
  const { createProgression } = await import('./src/progression.js');
  const m = new Map();
  const blank = JSON.parse(JSON.stringify(createProgression({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }).state));
  Object.assign(blank, { points: 120, lifetimePoints: 400, visits: 12, area: 'park' });
  blank.unlocked.areas = [...new Set([...blank.unlocked.areas, 'neighborhood', 'park'])];
  blank.clanPick = { mine: 'moor', partner: null, partnerId: null };
  for (const a of ['neighborhood', 'park']) blank.walks[a] = 3;
  localStorage.clear();
  localStorage.setItem('whisker-walk-save', JSON.stringify(blank));
  localStorage.setItem('whisker-walk-settings', JSON.stringify({ holidayDecor: holiday }));
})`;

const RECTS = `(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
  const h = document.getElementById('homebase');
  return { logo: r('.dr-logo'), edition: r('.dr-edition'), points: r('.hb-points'), badge: r('.hf-badge'), menu: r('.hb-menu-btn'), lights: r('.hf-strip'), top: r('.dr-top'),
    stage: r('.dr-stage'), name: r('.dr-hero-text'), strip: r('.dr-strip'), wearing: r('.dr-wearing'), today: r('.dr-today'), start: r('#btn-start'), scroll: [h.scrollHeight, h.clientHeight] };
})()`;

try {
  const port = await readPort(profile);
  for (const [name, w, h, touch] of SIZES.filter((s) => !process.argv[5] || process.argv[5].split(',').includes(s[0]))) {
    const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    const target = await res.json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
    if (touch) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const ready = async () => {
      for (let i = 0; i < 600; i++) {
        if (await evaluate(cdp, "!!document.querySelector('#btn-start') && (!document.getElementById('splash') || document.getElementById('splash').classList.contains('hide') || getComputedStyle(document.getElementById('splash')).display === 'none')").catch(() => false)) return;
        await sleep(200);
      }
      throw new Error(`home never came up at ${name}: ` + await evaluate(cdp, "location.href + ' ' + document.body.innerHTML.slice(-1500)"));
    };
    for (const holiday of ['auto', 'off']) {
      await cdp.send('Page.navigate', { url });
      await ready();
      await evaluate(cdp, `${SEED}(${JSON.stringify(holiday)})`);
      await cdp.send('Page.reload');
      await sleep(800);
      await ready();
      await sleep(3500);
      const shot = `${tag}-${name}-${holiday === 'off' ? 'plain' : 'holiday'}`;
      console.log(shot, JSON.stringify(await evaluate(cdp, RECTS)));
      await evaluate(cdp, `(() => { const st = document.createElement('style'); st.textContent = '.visit-cel, [class*=confetti], .visit-welcome { display: none !important; }'; document.head.appendChild(st); })()`);
      await sleep(300);
      const png = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${shot}.png`), Buffer.from(png.data, 'base64'));
    }
    // "views": a tall outfit on, then the dress-up view and the cat builder
    if (process.argv[6] === 'views') {
      for (const [view, door] of [['outfit', null], ['wardrobe', '.dr-dressup'], ['builder', '[data-dr-make]']]) {
        await evaluate(cdp, `(() => { const s = JSON.parse(localStorage.getItem('whisker-walk-save'));
          const worn = { head: 'wizard', back: 'balloonbunch', body: 'cape', feet: 'rainboots', face: null };
          s.unlocked.accessories = [...new Set([...s.unlocked.accessories, ...Object.values(worn).filter(Boolean)])];
          Object.assign(s.equipped, worn); localStorage.setItem('whisker-walk-save', JSON.stringify(s)); })()`);
        await cdp.send('Page.reload');
        await sleep(800);
        await ready();
        await sleep(2500);
        if (door) await evaluate(cdp, `document.querySelector('${door}')?.click()`);
        await sleep(2500);
        await evaluate(cdp, `(() => { const st = document.createElement('style'); st.textContent = '.visit-cel, [class*=confetti], .visit-welcome { display: none !important; }'; document.head.appendChild(st); })()`);
        await sleep(300);
        const png = await cdp.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(out, `${tag}-${name}-${view}.png`), Buffer.from(png.data, 'base64'));
        console.log(`${tag}-${name}-${view}`, JSON.stringify(await evaluate(cdp, RECTS)));
      }
    }
    cdp.close();
    await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`);
  }
} finally {
  await browser.close();
}
