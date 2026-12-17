// Photographs a cat WALKED to the Treehouse's Bell Tower (tools/verify/verify-treehouse-bell.html) at 960x540 and 390x844,
// into tools/verify/clarity-treehouse-bell-pics/ (gitignored). It starts its own dev server and stops it.
//   node tools/verify/treehouse-bell-shot.mjs [--tag walked] [--out <dir>] [--sizes 960x540,390x844]
//     --turns          only the last steps to the bell (quick), then the camera turned round
//     --placed         no walk: the cat put where the story clarity check puts it for the bell step
//     --yaws a,b       only these camera turns (facing-tower, -west, -east, -south, -sw, -se), and no bell ringing
// Software rendering walks slowly: a whole walk at 960x540 takes about 10 minutes. Headless shell or $WW_CHROME only.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { connect, evaluate, readPort } from '../../scripts/record-page.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { trackBrowser } from '../../scripts/browserclose.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const TAG = arg('--tag', 'walked');
const OUT = resolve(arg('--out', 'tools/verify/clarity-treehouse-bell-pics'));
const SIZES = arg('--sizes', '960x540,390x844').split(',').map((s) => s.split('x').map(Number));
const TURNS = process.argv.includes('--turns');
const PLACED = process.argv.includes('--placed');
const YAWS = arg('--yaws', '').split(',').filter(Boolean);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
mkdirSync(OUT, { recursive: true });

// the walk: from the far platform over the rope bridge, up to the Crown deck, to the bell's perch
const WAY = [['rope-bridge', 4.4, -8.7], ['crown-edge', 0.6, -13.0], ['bell', -0.6, -14.0]];
const TURN = [['facing-tower', 0], ['facing-west', Math.PI / 2], ['facing-east', -Math.PI / 2], ['facing-south', Math.PI], ['facing-sw', 2.36], ['facing-se', -2.36]];

const server = await createServer({ configFile: resolve('tools/verify/story-clarity.vite.config.mjs'), server: { port: 5437, strictPort: false } });
await server.listen();
const base = `http://localhost:${server.httpServer.address().port}`;
try {
  for (const [w, h] of SIZES) {
    const profile = mkdtempSync(join(tmpdir(), 'treehouse-bell-'));
    const chrome = spawn(CHROME, ['--headless', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
      '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
    const browser = trackBrowser(chrome, { profile });
    let cdp = null;
    try {
      const port = await readPort(profile);
      const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
      cdp = await connect((await res.json()).webSocketDebuggerUrl);
      await cdp.send('Runtime.enable');
      await cdp.send('Page.enable');
      const view = (vw, vh) => cdp.send('Emulation.setDeviceMetricsOverride', { width: vw, height: vh, deviceScaleFactor: 1, mobile: false });
      await view(w, h);
      await cdp.send('Page.setBypassCSP', { enabled: true });
      await cdp.send('Page.navigate', { url: `${base}/tools/verify/verify-treehouse-bell.html${PLACED ? '?placed' : TURNS ? '?turns' : ''}` });
      for (let i = 0; !(await evaluate(cdp, 'window.__ready === true').catch(() => false)); i++) {
        if (i > 600) throw new Error('the page never got ready');
        await new Promise((r) => setTimeout(r, 200));
      }
      // software rendering is slow: the cat walks with a small view (the camera is the same), and the view is full size for each picture
      const walk = async (x, z, near = 0.35) => {
        await view(Math.round(w / 4), Math.round(h / 4));
        return evaluate(cdp, `window.__walk(${x}, ${z}, ${near})`);
      };
      const shot = async (name) => {
        await view(w, h);
        await evaluate(cdp, 'window.__settle(2500)');
        const data = (await cdp.send('Page.captureScreenshot', { format: 'png' })).data;
        const file = join(OUT, `${TAG}-${w}x${h}-${name}.png`);
        writeFileSync(file, Buffer.from(data, 'base64'));
        console.log(file, JSON.stringify(await evaluate(cdp, 'window.__state()')));
      };
      await evaluate(cdp, 'window.__start()');
      await shot('0-start');
      if (PLACED) continue;
      for (const [i, [name, x, z]] of (TURNS ? WAY.slice(-1) : WAY).entries()) {
        if (!(await walk(x, z))) console.log(`did NOT reach ${name}`);
        await shot(`${i + 1}-${name}`);
      }
      for (const [name, yaw] of TURN.filter(([n]) => !YAWS.length || YAWS.includes(n))) {
        await walk(-0.6, -14.0, 0.2);
        await evaluate(cdp, `window.__look(${yaw})`);
        await shot(`6-${name}`);
      }
      if (YAWS.length) continue;
      await evaluate(cdp, 'window.__look(0, 1000)');
      await evaluate(cdp, 'window.__press()');
      await evaluate(cdp, 'window.__settle(1500)');
      await shot('7-rung');
    } finally {
      cdp?.close();
      await browser.close();
    }
  }
} finally {
  await server.close();
}
process.exit(0);
