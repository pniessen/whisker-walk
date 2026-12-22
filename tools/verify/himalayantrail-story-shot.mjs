#!/usr/bin/env node
// Himalayan Trail slice 3 (the story, Tufty at the Bridge): walks the whole story in the REAL built game (run `npm run build` first) in headless Chrome, with the game's clock standing still between steps
// (scripts/playtest/clock.js), and takes a picture at each step, HUD and all. The cat is set near each spot (__ptGame.place) and every step is done with a real E press.
//   node tools/verify/himalayantrail-story-shot.mjs [out-dir] [--size 390x844]
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { startServer } from '../../scripts/soak/server.mjs';
import { seedSettings, SAVE_KEY, SETTINGS_KEY } from '../../scripts/soak/save.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { plantedSave } from '../../scripts/playtest/game.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const i = args.indexOf('--size');
const [w, h] = (i < 0 ? '1280x800' : args.splice(i, 2)[1]).split('x').map(Number);
const out = args[0] ?? join(ROOT, 'tools/verify/himalayantrail-story-pics');
const phone = w < 600;
mkdirSync(out, { recursive: true });

const server = await startServer(join(ROOT, 'dist'), { inject: false });
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: 'mac', w, h, extra: ['--use-angle=metal', '--enable-gpu'] });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  const errors = [];
  tab.on('Runtime.exceptionThrown', (p) => errors.push(String(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text).slice(0, 300)));
  await tab.send('Runtime.enable');
  await tab.send('Page.enable');
  await tab.send('Network.enable');
  await tab.send('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
  await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: phone });
  if (phone) await tab.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const save = plantedSave({ world: 'himalayantrail' }, 'neighborhood', 'tabby');
  const settings = { ...seedSettings({}), showTips: true, perfReadout: false, quality: 'auto' };
  const seed = `if (!sessionStorage.getItem('pt')) { sessionStorage.setItem('pt', '1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(settings))}); }`;
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `${seed}\n${readFileSync(join(ROOT, 'scripts/playtest/clock.js'), 'utf8')}` });
  await tab.send('Page.navigate', { url: `${server.localUrl}?himalayantrail=1&playtest=1&sound=1&rung=1` });
  const run = (js) => evalIn(tab, js);
  const advance = (ms, breath = 0) => run(`window.__ptClock.advance(${Math.round(ms)}, ${breath})`);
  const until = async (js, what) => {
    const end = Date.now() + 180e3;
    while (!(await run(js).catch(() => false))) {
      if (Date.now() > end) throw new Error(`gave up waiting for ${what}: ${errors[0] ?? ''}`);
      await run('window.__ptClock && window.__ptClock.advance(100, 30)').catch(() => {});
      await new Promise((r) => setTimeout(r, 100));
    }
  };
  await until('!!window.__ptGame && (window.__ptGame.state().walking || !!document.querySelector("#btn-start"))', 'the game');
  if (!(await run('window.__ptGame.state().walking'))) await run('document.querySelector("#btn-start").click()');
  await until('window.__ptGame.state().walking && !!document.querySelector("#btn-resume")', 'the walk');
  await advance(1000, 30);
  const state = () => run('window.__ptGame.state()');
  const shot = async (name) => {
    await advance(100, 20);
    const { data } = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}-${w}x${h}.png`), Buffer.from(data, 'base64'));
    const s = await state();
    const text = await run('window.__ptClock.screenText()');
    const toasts = await run('window.__ptClock.toasts()');
    console.log(`${name}: step ${s.story?.key ?? '-'} holding ${s.holding ?? '-'} at ${s.cat?.x},${s.cat?.z}\n  words: ${text.join(' | ')}${toasts.length ? `\n  said: ${toasts.join(' | ')}` : ''}`);
  };
  await shot('00-card');
  await run('window.__ptGame.engage()');
  await run('document.querySelector("#btn-resume")?.click()');
  await advance(1500, 30);
  await shot('01-arrival');
  await advance(4500, 5);
  await shot('02-first-look');
  await advance(4000, 5);

  const key = async (type) => tab.send('Input.dispatchKeyEvent', { type, code: 'KeyE', key: 'e', windowsVirtualKeyCode: 69, ...(type === 'keyDown' ? { text: 'e' } : {}) });
  const press = async () => { await key('keyDown'); await advance(120, 5); await key('keyUp'); await advance(700, 10); };
  await press(); // (the story card: E closes it)
  /** Set her at (x, z) looking toward (tx, tz), and let the follow camera settle. */
  const stand = async (x, z, tx, tz) => {
    const want = Math.atan2(x - tx, z - tz);
    await run(`window.__ptGame.place(${x}, ${z})`);
    const view = (await state()).view ?? 0;
    await run(`window.__ptGame.turn(${Math.atan2(Math.sin(want - view), Math.cos(want - view))})`);
    await advance(1500, 10);
  };

  await stand(-33.3, 27, -32.2, 25.3); await shot('03-flask-prompt');
  await press(); await shot('04-flask-taken');
  await stand(-28, 7, -26, 2); await advance(24000, 2); await shot('05-on-the-trail-help');
  await stand(-6.8, -8, -4, -6.8); await shot('06-tufty-prompt');
  await press(); await shot('07-tufty-shy');
  await stand(2, -8, 14, -8); await shot('08-crossing');
  await stand(15.6, -8, -4, -7); await shot('09-call-prompt');
  await press(); await advance(3000, 5); await shot('10-he-comes');
  await stand(17.8, -13.8, 18.4, -15.8); await shot('11-stove-prompt');
  await press(); await shot('12-tea-on-stove');
  await advance(18000, 2); await stand(18, -10, 23, -17); await shot('13-gust');
  await stand(-8.2, -6.4, -9, -5); await shot('14-red-wool');
  await press(); await shot('15-carrying-wool');
  await stand(23, -16.6, 23.6, -19); await shot('16-hang-prompt');
  await press(); await shot('17-first-hung');
  await stand(5.6, -8, 7, -8); await shot('18-gold-wool');
  await press(); await stand(24, -16.8, 24, -19); await press(); await shot('19-second-hung');
  await stand(25.4, -6.6, 26.5, -6); await press(); await stand(24.2, -16.8, 24, -19); await press(); await shot('20-told');
  await stand(19.5, -10.5, 22, -16); await advance(6500, 5); await shot('21-postcard');
  await advance(6500, 5); await shot('22-the-end');
  if (errors.length) console.log(`page errors:\n${errors.slice(0, 5).join('\n')}`);
  tab.close();
} finally {
  await chrome.stop();
  await server.close();
}
process.exit(0);
