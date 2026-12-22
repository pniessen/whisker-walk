// Pictures of Change place's flat map with ?landscape=1 (slice 2 of docs/superpowers/plans/2026-12-21-landscape-map.md), into
// tools/verify/landscape-2d/<tag>/ (gitignored). Starts its own Vite server and the headless shell; never the Chrome app.
//   node tools/verify/landscape-2d-shot.mjs <tag> [extra address switches, e.g. "landscape=0"]
//   node tools/verify/landscape-2d-shot.mjs sheet <tag>     (a contact sheet of one run, needs ImageMagick's montage if present)
// Each size: the opening view, the whole map (zoomed out), then three regions (home, drylands, coast) by their badges.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , tag = 'after', extra = ''] = process.argv;
if (tag === 'sheet') {
  const dir = resolve('tools/verify/landscape-2d', extra || 'after');
  const files = readdirSync(dir).filter((f) => f.endsWith('.png') && !f.startsWith('sheet')).sort();
  // a page of every picture, photographed by the headless shell (no ImageMagick on the box)
  const cells = files.map((f) => `<figure><img src="${f}"><figcaption>${f}</figcaption></figure>`).join('');
  writeFileSync(join(dir, 'sheet.html'), `<style>body{margin:0;background:#222;display:flex;flex-wrap:wrap;gap:6px;font:12px sans-serif;color:#ddd}figure{margin:0}img{height:380px}</style>${cells}`);
  const r = spawnSync(pickChrome(), ['--headless', '--window-size=2400,1600', '--hide-scrollbars', `--screenshot=${join(dir, 'sheet.png')}`, 'file://' + join(dir, 'sheet.html')], { stdio: 'ignore' });
  process.exit(r.status ?? 1);
}
const OUT = resolve('tools/verify/landscape-2d', tag);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
mkdirSync(OUT, { recursive: true });
// name, width, height, touch
const SIZES = [['laptop-1280x800', 1280, 800, false], ['ipad-1180x820', 1180, 820, true], ['phone-390x844', 390, 844, true]]
  .filter((s) => !process.env.SIZE || s[0].includes(process.env.SIZE));
const REGIONS = (process.env.REGIONS || 'home,drylands,coast').split(',');
// worlds still behind their own switch, so the picture shows the whole roster that is built
const WORLDS = 'floatingmarket=1&arches=1&wattle=1&souk=1&chimneyvale=1&nightmarket=1&fjord=1&kettlequay=1&kettle=1&sunreed=1&cenote=1&windisle=1&lavender=1&tinytown=1&railwayhalt=1&piratecove=1&hillpath=1&bamboo=1&aurora=1&granite=1';

async function withPage(w, h, touch, run) {
  const profile = mkdtempSync(join(tmpdir(), 'ls2d-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, `--window-size=${w},${h}`,
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    const port = await readPort(profile);
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: touch });
    if (touch) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await run(cdp);
    cdp.close();
  } finally {
    chrome.kill('SIGKILL'); // (the one process this script started, by its own handle)
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}
async function until(cdp, expr, ms = 90000) {
  const end = Date.now() + ms;
  while (!(await evaluate(cdp, expr))) {
    if (Date.now() > end) throw new Error('timed out: ' + expr);
    await sleep(200);
  }
}
const png = async (cdp, w, h) => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } })).data, 'base64');
const click = (cdp, sel) => evaluate(cdp, `(() => { const e = document.querySelector(${JSON.stringify(sel)}); e?.dispatchEvent(new MouseEvent('click', { bubbles: true })); return !!e; })()`);
const info = `(() => { const svg = document.querySelector('svg.world-map'); const r = svg?.getBoundingClientRect();
  return { box: r && [Math.round(r.width), Math.round(r.height)], tier: svg?.getAttribute('data-tier'), view: svg?.getAttribute('viewBox'), landscape: svg?.hasAttribute('data-landscape'), places: svg?.querySelectorAll('[data-dr-map-place]').length }; })()`;

const vite = spawn('npx', ['vite', '--port', '5462', '--strictPort'], { stdio: ['ignore', 'pipe', 'inherit'] });
try {
  await new Promise((ok) => vite.stdout.on('data', (d) => { if (String(d).includes('5462')) ok(); }));
  const url = `http://localhost:5462/?map=old&${WORLDS}${extra ? '&' + extra : '&landscape=1'}`;
  for (const [name, w, h, touch] of SIZES) {
    await withPage(w, h, touch, async (cdp) => {
      await cdp.send('Page.navigate', { url });
      await until(cdp, `!!window.__ww && !!document.querySelector('#homebase .dr-today-card')`);
      await sleep(1500);
      await evaluate(cdp, `(() => { document.querySelectorAll('.colony-news, .visit-cel').forEach((e) => e.remove()); return true; })()`);
      await click(cdp, '#homebase .dr-today-card');
      await until(cdp, `!!document.querySelector('.hb-sheet-map .wm-frame svg.world-map')`);
      await sleep(3000);
      const save = async (n) => writeFileSync(join(OUT, `${name}-${n}.png`), await png(cdp, w, h));
      await save('1-open');
      console.log(name, 'open', JSON.stringify(await evaluate(cdp, info)));
      for (let i = 0; i < 4; i++) { await click(cdp, '[data-wm-zoom="out"]'); await sleep(200); }
      await sleep(800);
      await save('2-whole');
      console.log(name, 'whole', JSON.stringify(await evaluate(cdp, info)));
      for (const land of REGIONS) {
        if (!(await click(cdp, `.wm-badge[data-land="${land}"]`))) { console.log(name, land, 'no badge'); continue; }
        await sleep(800);
        await save('3-' + land);
        console.log(name, land, JSON.stringify(await evaluate(cdp, info)));
        for (let i = 0; i < 4; i++) { await click(cdp, '[data-wm-zoom="out"]'); await sleep(150); }
        await sleep(500);
      }
      // keyboard: Enter on a region badge (from afar) flies to it, as a tap does
      for (let i = 0; i < 4; i++) { await click(cdp, '[data-wm-zoom="out"]'); await sleep(150); }
      const key = await evaluate(cdp, `(() => { const b = document.querySelector('.wm-badge[data-land="jungle"]'); if (!b) return 'no badge'; b.focus(); const before = document.querySelector('svg.world-map').getAttribute('viewBox');
        b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); const svg = document.querySelector('svg.world-map'); return before + ' -> ' + svg.getAttribute('viewBox') + ' ' + svg.getAttribute('data-tier'); })()`);
      console.log(name, 'keyboard', key);
      if (process.env.CLOSE) {
        await click(cdp, '.wm-badge[data-land="home"]');
        await sleep(300);
        for (let i = 0; i < 3; i++) { await click(cdp, '[data-wm-zoom="in"]'); await sleep(400); }
        await sleep(600);
        await save('4-close');
      }
    });
  }
} finally {
  vite.kill('SIGTERM'); // (the dev server this script started, by its own handle)
}
process.exit(0);
