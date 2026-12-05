// TRIAL ONLY: starts a Park walk on a running dev server in headless Chrome and steers the cat round the prototype.
// Run: npx vite --port 5199 &  then  node tools/trials/park-play.mjs SDS [course]. Pictures go to /tmp, never the repo.
import { writeFileSync, mkdirSync } from 'node:fs';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { buildSeedSave, seedSettings, SAVE_KEY, SETTINGS_KEY } from '../../scripts/soak/save.mjs';
import * as C from '../../src/dev/parkruncourse.js';

const layout = process.argv[2] ?? 'SDS';
const which = process.argv[3] ?? '2';
const course = which === '1' ? C.COURSE_1 : C.COURSE_2;
const base = 'http://localhost:5199/whisker-walk/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync('/tmp/parktrial', { recursive: true });
const chrome = await launchChrome({ chrome: findChrome(), headed: false, gpu: undefined, w: 1180, h: 820 });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  const errors = [], outside = [];
  tab.on('Runtime.exceptionThrown', (p) => errors.push(p.exceptionDetails.exception?.description?.slice(0, 300)));
  tab.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300)); });
  tab.on('Network.requestWillBeSent', (p) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(p.request.url)) outside.push(p.request.url.slice(0, 80)); });
  await tab.send('Runtime.enable'); await tab.send('Page.enable'); await tab.send('Network.enable');
  await tab.send('Network.setBlockedURLs', { urls: ['*supabase*'] });
  const seed = `if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s','1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(buildSeedSave({ place: 'park', cat: 'tabby' })))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(seedSettings({ audio: 'off' })))}); }`;
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: seed });
  await tab.send('Page.navigate', { url: `${base}?parkrun=${layout}&course=${which}` });
  const wait = async (expr, ms = 90000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await evalIn(tab, expr)) return true; await sleep(500); } return false; };
  await wait(`!!document.querySelector('#btn-start') && !!window.__ww`);
  await sleep(1500);
  const note = `document.querySelector('#parkrun-note')?.textContent ?? ''`;
  const clear = `(() => { const seen = (e) => e && e.offsetParent !== null; for (const b of document.querySelectorAll('button')) if (seen(b) && /^(OK|Keep exploring.*)$/.test(b.textContent.trim())) b.click(); if (!window.__ww.session) document.querySelector('#btn-start')?.click(); })()`;
  for (let i = 0; i < 80; i++) {
    await evalIn(tab, clear);
    await sleep(1500);
    if (i > 4 && await evalIn(tab, `!!window.__ww.session?.cat && !!(${note})`)) break;
  }
  await evalIn(tab, clear);
  console.log('note:', await evalIn(tab, note));
  const pts = [course.pad, ...C.hoops(course, layout)];
  await evalIn(tab, `(() => { const w = window.__ww, p = w.player; p.setTouchEngaged(true); w.pace = 0;
    w.session.cat.position.set(${course.pad.x}, 0, ${course.pad.z - 3});
    const pts = ${JSON.stringify(pts)}; let i = 0; window.__log = { dash: 0, wet: 0, frames: 0 };
    window.__bot = setInterval(() => { const c = w.session.cat.position, t = pts[i]; if (!t) { p.setTouchMove(null); return; }
      const dx = t.x - c.x, dz = t.z - c.z, yaw = p.yaw ?? 0, co = Math.cos(yaw), si = Math.sin(yaw);
      p.setTouchMove({ x: dx * co - dz * si, z: dx * si + dz * co, mag: 1 });
      const m = Math.hypot(dx, dz); p.setTouchMove({ x: (dx * co - dz * si) / m, z: (dx * si + dz * co) / m, mag: 1 });
      window.__log.frames++; window.__log.at = [Math.round(c.x), Math.round(c.z)]; window.__log.i = i; if (p.zooming) window.__log.dash++; if (p.inWater) window.__log.wet++;
      if (m < 1.0) i++; }, 16); })()`);
  await sleep(1200); await evalIn(tab, clear); await sleep(1300);
  const png = async (name) => writeFileSync(`/tmp/parktrial/${name}.png`, Buffer.from((await tab.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await png(`${layout}-running`);
  const done = await wait(`/dog /.test(${note})`, 60000);
  await png(`${layout}-end`);
  console.log('finished:', done, '|', await evalIn(tab, note), '| samples', JSON.stringify(await evalIn(tab, 'window.__log')));
  console.log('page errors:', errors.length ? errors : 'none', '| requests off localhost:', outside.length ? outside : 'none');
} finally {
  await chrome.stop();
}
