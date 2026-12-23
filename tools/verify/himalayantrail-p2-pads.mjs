#!/usr/bin/env node
// Himalayan Trail, couch play: player two joins with stand-in pad events (A on pad two) and plays the place's story with pad two's stick and
// X button alone; pad one is never touched after the ready card. The dev server and the headless shell are this script's own, stopped by handle.
// Usage: node tools/verify/himalayantrail-p2-pads.mjs [--port 5487] [--minutes 14] [--shots tools/verify/himalayantrail-r2-pics]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';
import { seedSettings, SAVE_KEY, SETTINGS_KEY } from '../../scripts/soak/save.mjs';
import { plantedSave } from '../../scripts/playtest/game.mjs';
import { ITEMS } from '../../scripts/playtest/items.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (name, d) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : d; };
const port = Number(arg('port', '5487'));
const minutes = Number(arg('minutes', '14'));
const shots = arg('shots', join(ROOT, 'tools/verify/himalayantrail-r2-pics'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PAGE_INIT = `(() => {
  window.__ptClock = { real: true }; // (the play-test seam loads with ?playtest=1 when this is here: it reads the story's open step; the clock stays real)
  const pads = [];
  const mk = (index) => ({ id: 'Pad (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) });
  pads.push(mk(0)); pads.push(mk(1));
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => { for (const p of pads) p.timestamp = performance.now(); return pads.slice(); } });
  window.addEventListener('load', () => setTimeout(() => { for (const p of pads) { const ev = new Event('gamepadconnected'); ev.gamepad = p; window.dispatchEvent(ev); } }, 400));
  window.__press = (i, b, ms = 250) => { pads[i].buttons[b].pressed = true; pads[i].buttons[b].value = 1; setTimeout(() => { pads[i].buttons[b].pressed = false; pads[i].buttons[b].value = 0; }, ms); };
  window.__stick = (i, x, y) => { pads[i].axes[0] = x; pads[i].axes[1] = y; };
})();`;

const fetchOk = async (url) => { try { return (await fetch(url)).ok; } catch { return false; } };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

async function main() {
  const item = ITEMS.find((i) => i.id === 'himalayantrail-story');
  const vite = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  let chrome = null;
  const log = [];
  const say = (line) => { log.push(line); console.log(line); };
  const t0 = Date.now(), tm = () => `${((Date.now() - t0) / 1000).toFixed(0)}s`;
  try {
    for (let i = 0; i < 100 && !(await fetchOk(`http://127.0.0.1:${port}/`)); i++) await sleep(300);
    chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: 'mac', w: 1280, h: 720, extra: ['--use-angle=metal', '--enable-gpu'] });
    const tab = await openTab(chrome.port, 'about:blank');
    const errors = [];
    tab.on('Runtime.exceptionThrown', (p) => errors.push(String(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text).slice(0, 300)));
    await tab.send('Runtime.enable'); await tab.send('Page.enable'); await tab.send('Network.enable');
    await tab.send('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
    await tab.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const save = plantedSave(item, item.place, 'tabby', undefined);
    const settings = { ...seedSettings({}), showTips: true, perfReadout: false, quality: 'auto' };
    const seed = `if (!sessionStorage.getItem('pt')) { sessionStorage.setItem('pt', '1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(settings))}); }`;
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `${seed}\n${PAGE_INIT}` });
    await tab.send('Page.navigate', { url: `http://127.0.0.1:${port}/?playtest=1&rung=0&tv=1&coop=1&sound=1` });
    const ev = (js) => evalIn(tab, js);
    const shot = async (name) => { mkdirSync(shots, { recursive: true }); const r = await tab.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); writeFileSync(join(shots, name), Buffer.from(r.data, 'base64')); };
    const until = async (js, what, s = 90) => { const end = Date.now() + s * 1000; while (Date.now() < end) { if (await ev(js).catch(() => false)) return; await sleep(300); } throw new Error(`timed out: ${what} ${errors[0] ?? ''}`); };
    const vis = "((s) => { const el = document.querySelector(s); return !!el && !el.classList.contains('hidden') && !!(el.offsetWidth || el.offsetHeight); })";
    await until(`!!window.__ptGame && ${vis}('#btn-start')`, 'home screen', 120);
    await ev("document.querySelector('#btn-start').click()");
    for (let i = 0; i < 120; i++) { // the ready card: START on pad one
      const hud = await ev(`${vis}('#hud')`), overlay = await ev(`${vis}('#overlay')`);
      if (hud && !overlay) break;
      if (overlay) { await ev('window.__press(0, 9)'); await ev("document.querySelector('#overlay .primary, #btn-resume')?.click()"); }
      await sleep(700);
    }
    await sleep(2500);
    const okCard = "[...document.querySelectorAll('button')].filter((b) => /^OK$/.test(b.textContent.trim()) && b.offsetWidth).forEach((b) => b.click())";
    await ev(okCard); await sleep(800);
    await ev('window.__press(1, 0)'); // A on pad two: cat two joins
    await sleep(3000);
    await ev(okCard);
    const joined = await ev("import('/src/coopseam.js').then((m) => !!m.coop.secondPos?.() && !!m.coop.story)");
    say(`joined: ${joined}`);
    if (!joined) throw new Error('pad two did not join');
    const p2 = () => ev("import('/src/coopseam.js').then((m) => { const p = m.coop.secondPos?.(); return p ? { x: p.x, z: p.z } : null; })");
    const st = () => ev('window.__ptGame.state()');
    // How pad two's stick turns into the world: push up, then right, and watch cat two.
    const probe = async (x, y) => { const a = await p2(); await ev(`window.__stick(1, ${x}, ${y})`); await sleep(700); await ev('window.__stick(1, 0, 0)'); await sleep(400); const b = await p2(); return Math.atan2(b.x - a.x, b.z - a.z); };
    const view0 = (await st()).view ?? 0;
    const up = await probe(0, -1), right = await probe(1, 0);
    const side = Math.sign(wrap(right - up)) || 1, offset = wrap(up - view0);
    say(`stick: up at ${up.toFixed(2)} rad, right ${side > 0 ? '+' : '-'}90°, view ${view0.toFixed(2)}`);
    const stickTo = async (theta) => {
      const view = (await st()).view ?? view0;
      const rel = wrap(theta - (view + offset));
      await ev(`window.__stick(1, ${(side * Math.sin(rel)).toFixed(3)}, ${(-Math.cos(rel)).toFixed(3)})`);
    };
    // cat two's own route: the trail's own turns (the cue marks' way, beats.js), from where cat two stands; cat one is never moved
    const routeFor = (gx, gz) => ev(`Promise.all([import('/src/coopseam.js'), import('/src/placestory/himalayantrail/beats.js')]).then(([m, B]) => { const p = m.coop.secondPos(), to = { x: ${gx}, z: ${gz} }; const t = p.x >= B.ACROSS_X && to.x >= B.ACROSS_X ? [] : [...B.trailVia(p, to)]; return [...t, ...B.roundHouse(t[t.length - 1] ?? p, to), to].map((q) => ({ x: q.x, z: q.z })); })`);

    const keys = [];
    let key = null, way = [], wayFor = '', lastPress = 0, stuck = 0, lastPos = await p2();
    const end = Date.now() + minutes * 60e3;
    while (Date.now() < end) {
      const s = await st(), story = s.story, pos = await p2();
      if (!story) { await sleep(500); continue; }
      if (story.key !== key) {
        key = story.key; keys.push({ key, at: pos, oneHolds: s.holding, words: story.words });
        say(`step ${key} [${tm()}]: "${story.words ?? ''}" (cat two at ${pos.x.toFixed(1)}, ${pos.z.toFixed(1)}; cat one holds ${s.holding ?? 'nothing'})`);
        if (/^2\.|^4\.stove/.test(key)) await shot(`p2-${key.replace(/\W/g, '-')}.jpg`);
      }
      if (story.told || (!story.key && keys.length > 3)) { say('the story is told'); break; }
      let goal = story.goal;
      // (state() reads the story from cat one's side: what cat two carries shows there as "lying" in its own mouth, so a goal on cat two's nose is its load)
      const carries = goal && /^4\.flask|^5\.wool/.test(key) && Math.hypot(goal.x - pos.x, goal.z - pos.z) < 0.9;
      if (carries) { goal = key.startsWith('4') ? { x: 18.4, z: -15.8 } : { x: 24, z: -19 }; if (!keys.some((k) => k.key === `${key}:carried`)) { keys.push({ key: `${key}:carried`, at: pos }); say(`  cat two carries it: to ${key.startsWith('4') ? 'the stove' : 'the wool line'} (${tm()})`); } }
      if (!goal) { await ev('window.__stick(1, 0, 0)'); await sleep(600); continue; }
      const d = Math.hypot(goal.x - pos.x, goal.z - pos.z);
      if (d < 1.8 || /\.wait$|\.air\.|^3\.cross\.1/.test(key)) {
        await ev('window.__stick(1, 0, 0)');
        if (Date.now() - lastPress > 1200) { await ev('window.__press(1, 2)'); lastPress = Date.now(); } // X on pad two: interact
        if (d > 0.9 && !/\.wait$|\.air\.|^3\.cross\.1/.test(key)) { await stickTo(Math.atan2(goal.x - pos.x, goal.z - pos.z)); await sleep(150); await ev('window.__stick(1, 0, 0)'); }
        await sleep(400);
        continue;
      }
      const tag = `${key}:${carries ? 'c' : ''}${goal.x.toFixed(0)},${goal.z.toFixed(0)}`;
      if (tag !== wayFor || !way.length || stuck > 6) { way = (await routeFor(goal.x, goal.z)) ?? [goal];
        if (stuck > 6) way = [{ x: pos.x + (Math.random() - 0.5) * 3, z: pos.z + (Math.random() - 0.5) * 3 }, ...way]; // (a wiggle off a snag)
        wayFor = tag; stuck = 0; }
      while (way.length > 1 && Math.hypot(way[0].x - pos.x, way[0].z - pos.z) < 1.2) way.shift();
      const next = way[0] ?? goal;
      await stickTo(Math.atan2(next.x - pos.x, next.z - pos.z));
      await sleep(250);
      stuck = Math.hypot(pos.x - lastPos.x, pos.z - lastPos.z) < 0.05 ? stuck + 1 : 0;
      lastPos = pos;
      const nearTake = !carries && (story.take ?? []).some((t) => t && Math.hypot(t.x - pos.x, t.z - pos.z) < 1.6);
      if (nearTake && Date.now() - lastPress > 1200) { await ev('window.__press(1, 2)'); lastPress = Date.now(); } // (a pick-up on the way; never a stray press, which would put down what cat two carries)
    }
    await ev('window.__stick(1, 0, 0)');
    await shot('p2-end.jpg');
    const fin = await st();
    const rec = fin.save?.placeStories?.himalayantrail ?? null;
    say(`end: record ${JSON.stringify(rec)}; errors ${errors.length}`);
    writeFileSync(join(shots, 'p2-run.json'), JSON.stringify({ joined, keys, record: rec, errors, log }, null, 1));
  } finally {
    try { await chrome?.stop(); } catch { /* gone */ }
    try { vite.kill('SIGTERM'); } catch { /* gone */ }
    await sleep(500);
  }
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
