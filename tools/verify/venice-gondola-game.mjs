#!/usr/bin/env node
// Venice's gondola ride in the REAL walk at ?venice=1: walk starts, the cat is put by the landing, E is pressed with a real key event, pictures are taken along the way, and E
// brings it back. Slow without a graphics card (minutes). The pictures are gitignored.
//   node tools/verify/venice-gondola-game.mjs [out-dir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome, launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] ?? 'tools/verify/venice-gondola-pics';
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const STATE = '(() => { const s = window.__ww.session, c = s.cat.position, el = document.querySelector("#hud .prompt, #prompt, .hud-prompt"); return JSON.stringify({ x: +c.x.toFixed(1), y: +c.y.toFixed(2), z: +c.z.toFixed(1), walk: +(s.walkTime ?? 0).toFixed(1), prompt: s.prompt?.kind ?? null, line: el?.textContent ?? null, riding: s.fair?.riding?.id ?? null, life: typeof s.areaLife?.promptAt, offer: s.areaLife?.promptAt?.(c) ?? null }); })()';
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await launchChrome({ chrome: findChrome(process.env.WW_CHROME), headed: false, gpu: undefined, angle: null, audio: 'off', plant: null, w: 960, h: 640 });
let failed = false;
try {
  const tab = await openTab(chrome.port, `${server.resolvedUrls?.local[0]}?venice=1`);
  const errors = /** @type {string[]} */ ([]);
  tab.on('Runtime.exceptionThrown', (/** @type {any} */ p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  tab.on('Runtime.consoleAPICalled', (/** @type {any} */ p) => { if (p.type === 'error') errors.push(p.args.map((/** @type {any} */ a) => a.value ?? a.description).join(' ')); });
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  const until = async (/** @type {string} */ what, /** @type {string} */ expr, ms = 600e3) => {
    const end = Date.now() + ms;
    while (!(await evalIn(tab, expr).catch(() => false))) {
      if (Date.now() > end) throw new Error(`never: ${what}\n${await evalIn(tab, STATE).catch(String)}\n${errors.join('\n')}`);
      await sleep(500);
    }
  };
  const shot = async (/** @type {string} */ name) => {
    const s = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}.png`), Buffer.from(s.data, 'base64'));
    console.log(`shot ${name} ${await evalIn(tab, STATE)}`);
  };
  const press = async () => {
    for (const type of ['keyDown', 'keyUp']) await tab.send('Input.dispatchKeyEvent', { type, key: 'e', code: 'KeyE', windowsVirtualKeyCode: 69, ...(type === 'keyDown' ? { text: 'e' } : {}) });
  };
  await until('the walk starts', 'window.__ww?.session ? true : (document.getElementById("btn-start")?.click(), false)');
  await sleep(5000);
  // the "Ready?" card: a real click on its button
  for (let i = 0; i < 20; i++) {
    const at = await evalIn(tab, '(() => { const b = [...document.querySelectorAll("button")].find((e) => /Start exploring/.test(e.textContent) && e.getBoundingClientRect().width > 0); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()');
    if (at) for (const type of ['mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: 'left', clickCount: 1 });
    await sleep(1500);
    if (!at && (await evalIn(tab, '(window.__ww.session.walkTime ?? 0) > 0'))) break;
  }
  // walk over the hump bridge on foot, with a real key held (`bridge` as the second argument: only this)
  const walk = async (/** @type {string} */ type) => tab.send('Input.dispatchKeyEvent', { type, key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
  await evalIn(tab, 'window.__ww.session.cat.position.set(0, 0, 14), window.__ww.player.setViewYaw(0)');
  await walk('keyDown');
  await until('on top of the bridge', 'window.__ww.session.cat.position.z < 7', 90e3);
  await walk('keyUp');
  await sleep(1500);
  await shot('0-on-the-bridge');
  await walk('keyDown');
  await until('down the other side', 'window.__ww.session.cat.position.z < 0', 90e3);
  await walk('keyUp');
  await shot('0-over-the-bridge');
  if (process.argv[3] === 'bridge') throw new Error('bridge only: done');
  await evalIn(tab, 'window.__ww.session.cat.position.set(-12.2, 0, 11.4), window.__ww.player.setViewYaw(0)');
  await until('the offer at the landing', 'window.__ww.session.prompt?.kind === "area-life"', 90e3);
  await shot('1-landing');
  await press();
  await until('she is aboard', 'window.__ww.session.fair?.riding?.id === "venice-gondola" && !window.__ww.session.leaping');
  await shot('2-aboard');
  await until('under the hump bridge', 'window.__ww.session.cat.position.x > -4.5');
  await shot('3-before-bridge');
  await until('under it', 'window.__ww.session.cat.position.x > -0.5');
  await shot('4-under-bridge');
  await until('past it', 'window.__ww.session.cat.position.x > 9');
  await shot('5-grand-canal');
  await until('up the side canal', 'window.__ww.session.cat.position.z < 0');
  await shot('6-side-canal');
  await until('set down at the square', '!window.__ww.session.fair?.riding && !window.__ww.session.leaping');
  await sleep(3000);
  await shot('7-landed');
  await until('the offer back', 'window.__ww.session.prompt?.kind === "area-life"');
  await press();
  await until('aboard again', 'window.__ww.session.fair?.riding?.id === "venice-gondola" && !window.__ww.session.leaping');
  await until('going back', 'window.__ww.session.cat.position.z > -11');
  await shot('8-way-back');
  await press();
  await until('hopped off mid-way', '!window.__ww.session.fair?.riding && !window.__ww.session.leaping');
  await sleep(3000);
  await shot('9-hopped-off');
  console.log(errors.length ? `page errors:\n${errors.slice(0, 8).join('\n')}` : 'no page errors');
  tab.close();
} catch (err) {
  failed = true;
  console.error(err);
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(failed ? 1 : 0);
