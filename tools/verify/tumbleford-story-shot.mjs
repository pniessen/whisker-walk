// Walks The Jammed Windmill start to end in the real built game (?tumbleford=1) and takes a picture at every step, on a phone
// (390x844) and a desktop screen. Uses the play-test seam (?playtest=1 and the harness's page script) to stand the cat at each spot.
// Usage: npm run build, then node tools/verify/tumbleford-story-shot.mjs [out-dir] [dist]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { startServer } from '../../scripts/soak/server.mjs';
import { seedSettings, SAVE_KEY, SETTINGS_KEY, buildSeedSave } from '../../scripts/soak/save.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const out = resolve(process.argv[2] ?? join(ROOT, 'tools/verify/tumbleford-story-pics'));
const dist = resolve(process.argv[3] ?? join(ROOT, 'dist'));
const SIZES = [{ name: 'phone', w: 390, h: 844, mobile: true }, { name: 'desktop', w: 1280, h: 800, mobile: false }];
mkdirSync(out, { recursive: true });

const server = await startServer(dist, { inject: false });
for (const size of SIZES) {
  const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: 'mac', w: size.w, h: size.h, extra: ['--use-angle=metal', '--enable-gpu'] });
  try {
    const tab = await openTab(chrome.port, 'about:blank');
    const errors = [];
    tab.on('Runtime.exceptionThrown', (p) => errors.push(String(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text).slice(0, 300)));
    for (const m of ['Runtime.enable', 'Page.enable', 'Network.enable']) await tab.send(m);
    await tab.send('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
    await tab.send('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: 1, mobile: size.mobile });
    if (size.mobile) await tab.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const save = buildSeedSave({ place: 'neighborhood', cat: 'tabby' });
    save.petName = 'Biff';
    const settings = { ...seedSettings({}), showTips: false, perfReadout: false, quality: 'high' };
    const seed = `if (!sessionStorage.getItem('pt')) { sessionStorage.setItem('pt', '1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(settings))}); }`;
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `${seed}\n${readFileSync(join(ROOT, 'scripts/playtest/clock.js'), 'utf8')}` });
    await tab.send('Page.navigate', { url: `${server.localUrl}?playtest=1&tumbleford=1` });

    const run = (js) => evalIn(tab, js);
    const advance = (ms, breath = 2) => run(`window.__ptClock.advance(${Math.round(ms)}, ${breath})`);
    const state = () => run('window.__ptGame.state()');
    const until = async (js, what) => {
      const end = Date.now() + 120e3;
      for (;;) {
        if (await run(js).catch(() => false)) return;
        if (Date.now() > end) throw new Error(`gave up waiting for ${what} ${errors[0] ?? ''}`);
        await run('window.__ptClock && window.__ptClock.advance(100, 30)').catch(() => {});
        await new Promise((r) => setTimeout(r, 100));
      }
    };
    const key = async (code, name, vk) => {
      await tab.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: name, windowsVirtualKeyCode: vk, text: name });
      await advance(150);
      await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: name, windowsVirtualKeyCode: vk });
      await advance(500);
    };
    const press = () => key('KeyE', 'e', 69);
    const place = async (x, z, ms = 1500) => { await run(`window.__ptGame.place(${x}, ${z})`); await advance(ms, 3); };
    const face = async (x, z) => {
      const s = await state();
      const want = Math.atan2(-(x - s.cat.x), -(z - s.cat.z));
      const d = Math.atan2(Math.sin(s.view - want), Math.cos(s.view - want));
      await run(`window.__ptGame.turn(${d})`);
      await advance(1500, 3);
    };
    let n = 0;
    const shot = async (label) => {
      n += 1;
      const s = await state();
      const words = await run('window.__ptClock.screenText()');
      const data = (await tab.send('Page.captureScreenshot', { format: 'png' })).data;
      const file = `${size.name}-${String(n).padStart(2, '0')}-${label}.png`;
      writeFileSync(join(out, file), Buffer.from(data, 'base64'));
      console.log(file, JSON.stringify({ cat: s.cat, key: s.story?.key, goal: s.story?.goal, words: s.story?.words, told: s.story?.told, screen: words.slice(0, 14) }));
    };

    await until('!!window.__ptGame', 'the game');
    await advance(1000, 30);
    await run('document.querySelector("#btn-start") && !window.__ptGame.state().walking && document.querySelector("#btn-start").click()');
    await until('window.__ptGame.state().walking && !!window.__ptGame.state().story', 'the walk and its story');
    await advance(2000, 30);
    await run('window.__ptGame.engage()');
    await advance(1500, 10);
    await shot('start');

    await place(-3.4, -13.5);await face(-3.4, -15.7); await shot('saffron');
    await press(); await advance(2500); await shot('hello');
    await place(-6, 14.6); await face(-6, 12); await shot('pony');
    await press(); await advance(2000); await face(-6, 4); await shot('ride-out');
    // beside Chaparral along the trail: she waits for the cat, so the cat keeps a step ahead
    for (const [x, z, label] of [[-5, 5, 'trail-a'], [-1, -9, null], [14, -9, 'trail-b'], [27, -9, null], [30, -8, null]]) {
      await place(x, z, 5000);
      if (label) { await face(31, -5); await shot(label); }
    }
    await place(30, -2.4, 6000); await face(30, -4.85); await shot('jam');
    await press(); await advance(900); await shot('pounce');
    await advance(5000); await face(31, -6); await shot('water-runs');
    await place(22, -1, 12000); await face(31, -5); await shot('wheel-turns');
    await place(-1.8, -12.6); await face(-1.8, -15.4); await shot('home');
    await place(-1.8, -15.2); await face(-10, -14); await shot('sit-prompt');
    await press(); await advance(5000); await shot('herd-a');
    await advance(5000); await shot('herd-b');
    await advance(12000); await shot('told');
    console.log(size.name, 'errors:', JSON.stringify(errors.slice(0, 5)));
  } finally {
    await chrome.stop();
  }
}
await server.close();
