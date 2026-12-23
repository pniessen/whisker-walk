// Hand-check driver for the landscape map (job map-handcheck-2396): real key presses, mouse clicks and touches over DevTools. No game functions called.
import { writeFileSync } from 'node:fs';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { startServer } from '../../scripts/soak/server.mjs';
import { buildSeedSave, seedSettings, SAVE_KEY, SETTINGS_KEY } from '../../scripts/soak/save.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

export const PICS = new URL('./map-handcheck-pics/', import.meta.url).pathname;
const KEYS = {
  up: ['ArrowUp', 'ArrowUp', 38], down: ['ArrowDown', 'ArrowDown', 40], left: ['ArrowLeft', 'ArrowLeft', 37], right: ['ArrowRight', 'ArrowRight', 39],
  enter: ['Enter', 'Enter', 13], escape: ['Escape', 'Escape', 27], tab: ['Tab', 'Tab', 9], space: ['Space', ' ', 32],
  w: ['KeyW', 'w', 87], a: ['KeyA', 'a', 65], s: ['KeyS', 's', 83], d: ['KeyD', 'd', 68],
};

export async function open({ w = 1280, h = 800, touch = false, query = '', save = null, setup = '', prefix = 'x', tweak = null } = {}) {
  const server = await startServer(new URL('../../dist', import.meta.url).pathname, { inject: false });
  const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: 'software', w, h });
  const tab = await openTab(chrome.port, 'about:blank');
  const errors = [];
  tab.on('Runtime.exceptionThrown', (p) => errors.push('EXC ' + String(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text).slice(0, 300)));
  tab.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') errors.push('CONSOLE ' + p.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300)); });
  await tab.send('Runtime.enable'); await tab.send('Page.enable'); await tab.send('Network.enable');
  await tab.send('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
  if (touch) await tab.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const s = save ?? buildSeedSave({ place: 'neighborhood', cat: 'tabby' });
  if (!save) s.petName = 'Biff';
  if (tweak) tweak(s);
  const settings = { ...seedSettings({}), showTips: false, perfReadout: false, quality: 'auto' };
  const seed = `if (!sessionStorage.getItem('hc')) { sessionStorage.setItem('hc', '1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(s))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(settings))}); }\n${setup}`;
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: seed });
  await tab.send('Page.navigate', { url: `${server.localUrl}?${query}` });
  const run = (js) => evalIn(tab, js);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let n = 0;
  const api = {
    errors, run, sleep, tab,
    async shot(name, scale = 1) {
      const d = await tab.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale } });
      const f = `${PICS}${prefix}-${String(++n).padStart(2, '0')}-${name}.png`;
      writeFileSync(f, Buffer.from(d.data, 'base64'));
      return f;
    },
    text: () => run("(document.body.innerText||'').replace(/\\s+/g,' ').slice(0,1200)"),
    focus: () => run("(()=>{const a=document.activeElement;return a?a.tagName+'#'+a.id+' ['+(a.getAttribute('aria-label')||a.textContent||'').trim().slice(0,40)+']':'none'})()"),
    async key(k, hold = 80) {
      const [code, key, vk] = KEYS[k] ?? [k, k, k.toUpperCase().charCodeAt(0)];
      await tab.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: vk, ...(k === 'Enter' ? { text: '\r' } : {}) });
      await sleep(hold);
      await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk });
      await sleep(250);
    },
    async clickXY(x, y) {
      if (touch) {
        await tab.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(60);
        await tab.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      await sleep(500);
    },
    /** centre of the first visible element matching selector (and, optionally, text) */
    rect: (sel, text = '') => run(`(()=>{const t=${JSON.stringify(text)};for(const e of document.querySelectorAll(${JSON.stringify(sel)})){if(t&&!(e.textContent+' '+(e.getAttribute('aria-label')||'')).toLowerCase().includes(t.toLowerCase()))continue;const r=e.getBoundingClientRect();if(r.width<1||r.height<1)continue;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')continue;return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),w:Math.round(r.width),h:Math.round(r.height)}}return null})()`),
    async click(sel, text = '') { const r = await api.rect(sel, text); if (!r) return null; await api.clickXY(r.x, r.y); return r; },
    async until(js, what, sec = 60) {
      const end = Date.now() + sec * 1000;
      for (;;) {
        if (await run(js).catch(() => false)) return;
        if (Date.now() > end) throw new Error('gave up: ' + what + ' ' + errors[0]);
        await sleep(300);
      }
    },
    async close() { try { tab.close(); } catch { /* gone */ } await chrome.stop(); await server.close(); },
  };
  await api.until('!!document.querySelector("#btn-start")', 'home screen', 90);
  // a player taps the loading show away
  await api.clickXY(Math.round(w / 2), Math.round(h / 2));
  await api.until('(()=>{const s=document.getElementById("splash");return !s||s.classList.contains("hidden")||getComputedStyle(s).opacity==="0"||getComputedStyle(s).display==="none"})()', 'splash gone', 20);
  await sleep(1200);
  return api;
}
