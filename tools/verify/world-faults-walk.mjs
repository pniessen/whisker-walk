#!/usr/bin/env node
// World look faults (2026-12-22): reach the world score's camera spots the way a player does, and take the picture there.
//   node tools/verify/world-faults-walk.mjs <out-dir> <world[,world]> [views: v1,v2,v3,v4,phone] [--placed]
// The built game (npm run build) in headless Chrome, a fresh save with the world open. The walk starts from the home screen; the cat
// is walked with the W key along the game's own route-finder (the sniff trail's), the camera turned as a mouse turns it, and the
// picture is taken after the place has settled. --placed also takes the score tool's picture (the cat set at the spot) to compare.
// Pictures are gitignored. A spot the route-finder cannot reach, or a walk that stalls, is printed.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { startServer } from '../../scripts/soak/server.mjs';
import { seedSettings, SAVE_KEY, SETTINGS_KEY } from '../../scripts/soak/save.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { plantedSave } from '../../scripts/playtest/game.mjs';

const args = process.argv.slice(2);
const placedToo = args.includes('--placed');
const [out = 'tools/verify/world-faults-pics', worlds = 'hillpath', viewList = 'v1,v2,v3,v4,phone', suffix = ''] = args.filter((a) => !a.startsWith('--'));
const VIEWS = JSON.parse(readFileSync(process.env.WF_VIEWS ?? join(homedir(), 'tripq/world-score/views.json'), 'utf8'));
const WIDE = { w: 1280, h: 800 }, PHONE = { w: 390, h: 844 };
const KEYS = { w: ['KeyW', 'w', 87], space: ['Space', ' ', 32] };
const dist = join(process.cwd(), 'dist');
mkdirSync(out, { recursive: true });

async function shootWorld(/** @type {string} */ world) {
  const server = await startServer(dist, { inject: false });
  const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: 'software', w: WIDE.w, h: WIDE.h, extra: [] });
  try {
    const tab = await openTab(chrome.port, 'about:blank');
    const errors = /** @type {string[]} */ ([]);
    tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(String(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text).slice(0, 300)));
    await tab.send('Runtime.enable');
    await tab.send('Page.enable');
    await tab.send('Network.enable');
    await tab.send('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
    const metrics = (/** @type {{ w: number, h: number }} */ s) => tab.send('Emulation.setDeviceMetricsOverride', { width: s.w, height: s.h, deviceScaleFactor: 1, mobile: s.w < 500 });
    await metrics(WIDE);
    const save = plantedSave({ world, place: world }, world, 'tabby', undefined);
    const settings = { ...seedSettings({}), showTips: false, perfReadout: false, quality: 'auto' };
    const seed = `if (!sessionStorage.getItem('pt')) { sessionStorage.setItem('pt', '1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(settings))}); }`;
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `${seed}\n${readFileSync(new URL('../../scripts/playtest/clock.js', import.meta.url), 'utf8')}` });
    await tab.send('Page.navigate', { url: `${server.localUrl}?${new URLSearchParams({ playtest: '1', sound: '0', rung: '3', [world]: '1' })}` }); // ?<world>=1: some places exist only behind their own switch
    const run = (/** @type {string} */ js) => evalIn(tab, js);
    const advance = (/** @type {number} */ ms, breath = 0) => run(`window.__ptClock.advance(${Math.round(ms)}, ${breath})`);
    async function until(/** @type {string} */ js, /** @type {string} */ what, seconds = 120) {
      const end = Date.now() + seconds * 1000;
      for (;;) {
        if (await run(js).catch(() => false)) return;
        if (Date.now() > end) throw new Error(`${world}: gave up waiting for ${what}${errors.length ? `: ${errors[0]}` : ''}`);
        await run('window.__ptClock && window.__ptClock.advance(100, 30)').catch(() => {});
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    const key = (/** @type {string} */ type, /** @type {keyof typeof KEYS} */ k) => {
      const [code, name, vk] = KEYS[k];
      return tab.send('Input.dispatchKeyEvent', { type, code, key: name, windowsVirtualKeyCode: vk, ...(type === 'keyDown' && name.length === 1 ? { text: name } : {}) });
    };
    const state = () => run('window.__ptGame.state()');
    const shot = async (/** @type {string} */ name, /** @type {{ w: number, h: number }} */ s) => {
      const png = await tab.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: s.w, height: s.h, scale: 1 } });
      writeFileSync(join(out, `${world}-${name}${suffix}-${s.w}x${s.h}.png`), Buffer.from(png.data, 'base64'));
    };
    // face (dx, dz): the camera's forward is (-sin yaw, -cos yaw); turn(r) takes r off the yaw
    const face = async (/** @type {number} */ dx, /** @type {number} */ dz) => {
      const want = Math.atan2(-dx, -dz);
      const yaw = (await state()).view ?? 0;
      let d = yaw - want;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      await run(`window.__ptGame.turn(${d})`);
    };

    await until('!!window.__ptGame && !!document.querySelector("#btn-start")', 'the home screen');
    await advance(500);
    await run('document.querySelector("#btn-start").click()');
    await until('window.__ptGame.state().walking && !!document.querySelector("#btn-resume")', 'the walk');
    await advance(1000, 30);
    await run('window.__ptGame.engage()');
    // let loading settle, then close the story card with its OK button, as a player does
    await advance(6000, 30);
    const okAt = await run('window.__ptClock.buttonAt("OK")');
    if (okAt) {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, x: okAt.x, y: okAt.y, button: 'left', clickCount: 1 });
      await advance(1200, 10);
      await run('window.__ptGame.engage()');
    }
    const views = viewList.split(',');
    const v = VIEWS[world];
    const arrival = (await state()).cat;
    if (views.includes('phone')) { await metrics(PHONE); await advance(1500, 10); await shot('phone', PHONE); await metrics(WIDE); await advance(1500, 10); }
    if (views.includes('v1')) await shot('v1', WIDE);
    console.log(`${world} arrival cat ${JSON.stringify(arrival)} view ${JSON.stringify(v.spawn)}`);
    for (const name of ['v2', 'v3', 'v4'].filter((n) => views.includes(n))) {
      const goal = v[name];
      let way = await run(`window.__ptGame.route(${goal.x}, ${goal.z})`);
      if (!way) {
        console.log(`${world} ${name}: NO ROUTE to the spot itself ${goal.x},${goal.z}`);
        // the nearest spot a player can reach: rings around it
        search: for (let r = 1.5; r <= 24; r += 1.5) {
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2, x = goal.x + Math.cos(a) * r, z = goal.z + Math.sin(a) * r;
            way = await run(`window.__ptGame.route(${x}, ${z})`);
            if (way) { console.log(`${world} ${name}: nearest reachable ${x.toFixed(1)},${z.toFixed(1)} (${r} m off)`); break search; }
          }
        }
      }
      let best = Infinity, stall = 0, i = 0;
      for (const p of way ?? []) {
        for (let n = 0; n < 60; n++) {
          const c = (await state()).cat;
          const d = Math.hypot(p.x - c.x, p.z - c.z);
          if (d < 1.2) break;
          await face(p.x - c.x, p.z - c.z);
          await key('keyDown', 'w');
          await advance(Math.min(500, 120 + d * 120));
          await key('keyUp', 'w');
          const left = Math.hypot(goal.x - c.x, goal.z - c.z);
          if (left < best - 0.3) { best = left; stall = 0; } else if (++stall % 6 === 5) { await key('keyDown', 'space'); await advance(120); await key('keyUp', 'space'); await advance(600); }
          if (++i > 900) break;
        }
      }
      await advance(800);
      const c = (await state()).cat;
      await face(goal.dx, goal.dz);
      await advance(2500, 10);
      await shot(name, WIDE);
      console.log(`${world} ${name}: walked to ${JSON.stringify(c)}, spot ${goal.x},${goal.z} (off by ${Math.hypot(goal.x - c.x, goal.z - c.z).toFixed(1)})`);
      if (placedToo) {
        await run(`window.__ptGame.place(${goal.x}, ${goal.z})`);
        await advance(600);
        await face(goal.dx, goal.dz);
        await advance(2500, 10);
        await shot(`${name}-placed`, WIDE);
        const cp = (await state()).cat;
        console.log(`${world} ${name}-placed: cat at ${JSON.stringify(cp)}`);
        await run(`window.__ptGame.place(${c.x}, ${c.z})`);
        await advance(600);
      }
    }
    if (errors.length) console.log(`${world} page errors:\n${errors.slice(0, 3).join('\n')}`);
    tab.close();
  } finally {
    await chrome.stop();
    await server.close();
  }
}

for (const w of worlds.split(',')) {
  try { await shootWorld(w); } catch (e) { console.log(`${w} FAILED: ${/** @type {Error} */ (e).message}`); }
}
process.exit(0);
