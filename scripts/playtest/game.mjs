// The play-test driver: one long-lived headless Chrome on the built game, with the game's clock standing still between calls.
// What it gives out is only what a player gets: a picture, the words on the screen, and a caption for each sound.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launchChrome, openTab, evalIn } from '../soak/chrome.mjs';
import { startServer } from '../soak/server.mjs';
import { buildSeedSave, seedSettings, SAVE_KEY, SETTINGS_KEY } from '../soak/save.mjs';
import { pickChrome } from '../chromepath.mjs';
import { PLACES } from './places.mjs';

export const SIZE = Object.freeze({ w: 960, h: 600 });
export const MAX_HOLD_MS = 4000;
// A player takes a moment between doing things, standing still: the game runs this long after every action (a job is noticed by a cat
// who stands still 0.6 s). Kept short: the game's own clocks (a story that takes a step itself after 90 idle seconds) must not run much
// faster than a child's real play, who holds the keys far longer than she stands. While the player thinks, the clock stands still.
export const SETTLE_MS = 800;
export const BURST_MS = 250; // the three pictures of a turn are this far apart
const ROOT = resolve(new URL('../..', import.meta.url).pathname);

const KEYS = {
  w: ['KeyW', 'w', 87], a: ['KeyA', 'a', 65], s: ['KeyS', 's', 83], d: ['KeyD', 'd', 68], e: ['KeyE', 'e', 69], v: ['KeyV', 'v', 86], c: ['KeyC', 'c', 67], q: ['KeyQ', 'q', 81],
  up: ['ArrowUp', 'ArrowUp', 38], down: ['ArrowDown', 'ArrowDown', 40], left: ['ArrowLeft', 'ArrowLeft', 37], right: ['ArrowRight', 'ArrowRight', 39],
  space: ['Space', ' ', 32], shift: ['ShiftLeft', 'Shift', 16], enter: ['Enter', 'Enter', 13], escape: ['Escape', 'Escape', 27],
  1: ['Digit1', '1', 49], 2: ['Digit2', '2', 50], 3: ['Digit3', '3', 51],
};
export const KEY_NAMES = Object.keys(KEYS);

/** "w+shift" -> ['w', 'shift']; throws on a key a player does not have. */
export function parseKeys(text) {
  const keys = String(text).toLowerCase().split(/[+, ]+/).filter(Boolean);
  const bad = keys.filter((k) => !Object.hasOwn(KEYS, k));
  if (!keys.length || bad.length) throw new Error(`keys are ${KEY_NAMES.join(', ')} (join with +), not "${text}"`);
  return keys;
}

/** ['a','a','b'] -> ['a (×2)', 'b'] */
export function tally(lines) {
  const n = new Map();
  for (const l of lines) n.set(l, (n.get(l) ?? 0) + 1);
  return [...n].map(([l, k]) => (k > 1 ? `${l} (×${k})` : l));
}

/** What the player is told with a picture: the words on screen, the pop-ups since the last look, the sounds. */
export function describeLook({ text, toasts, sounds }) {
  const list = (/** @type {string[]} */ l) => (l.length ? l.map((x) => `- ${x}`).join('\n') : '- (none)');
  const now = new Set(text);
  const gone = tally(toasts.filter((t) => !now.has(t)));
  return [`WORDS ON THE SCREEN:\n${list(text)}`, gone.length ? `POP-UP MESSAGES THAT CAME AND WENT:\n${list(gone)}` : null, `SOUNDS SINCE YOUR LAST TURN:\n${list(tally(sounds))}`].filter(Boolean).join('\n\n');
}

// The build must be one that cannot reach the live cloud (no .env.local at build time).
function checkDist(dist) {
  if (!existsSync(join(dist, 'index.html'))) throw new Error(`no build at ${dist}: run npm run build first`);
  const js = join(dist, 'assets');
  for (const f of readdirSync(js)) {
    if (f.endsWith('.js') && /https:\/\/[a-z0-9]{20}\.supabase\.co/.test(readFileSync(join(js, f), 'utf8'))) throw new Error(`${dist} was built with the live cloud address: rebuild without .env.local`);
  }
}

/** The save a walk is planted with: every place open, then what the item needs (and what the judge adds to move a story on). */
export function plantedSave(item, place, cat, extra) {
  const save = buildSeedSave({ place, cat });
  save.petName = 'Biff';
  if (item?.world) { // a new world: open, and her first walk there (what a new player gets on arrival)
    save.unlocked.areas = [...new Set([...save.unlocked.areas, item.world])];
    save.walks[item.world] = 0;
  }
  item?.seed?.(save);
  extra?.(save);
  return save;
}

export async function openGame({ place, item = undefined, extra = undefined, init = '', dist = join(ROOT, 'dist'), cat = 'tabby' }) {
  if (item) place = item.place;
  else if (!Object.hasOwn(PLACES, place)) throw new Error(`no such play-test place: ${place} (${Object.keys(PLACES).join(', ')})`);
  checkDist(dist);
  const server = await startServer(dist, { inject: false });
  const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: process.platform === 'darwin' ? 'mac' : 'software', w: SIZE.w, h: SIZE.h, extra: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [] });
  const close = async () => { try { await chrome.stop(); } finally { await server.close(); } };
  try {
    const tab = await openTab(chrome.port, 'about:blank');
    const errors = /** @type {string[]} */ ([]);
    tab.on('Runtime.exceptionThrown', (p) => errors.push(String(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text).slice(0, 300)));
    await tab.send('Runtime.enable');
    await tab.send('Page.enable');
    await tab.send('Network.enable');
    await tab.send('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
    await tab.send('Emulation.setDeviceMetricsOverride', { width: SIZE.w, height: SIZE.h, deviceScaleFactor: 1, mobile: false });
    const save = plantedSave(item, place, cat, extra);
    const settings = { ...seedSettings({}), showTips: true, perfReadout: false, quality: 'auto' };
    const seed = `if (!sessionStorage.getItem('pt')) { sessionStorage.setItem('pt', '1'); localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(JSON.stringify(settings))}); }`;
    const only = item?.only ? `window.__ptOnly = ${JSON.stringify(item.only)};` : '';
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `${seed}\n${only}\n${readFileSync(new URL('./clock.js', import.meta.url), 'utf8')}\n${init}` });
    await tab.send('Page.navigate', { url: `${server.localUrl}?${new URLSearchParams({ playtest: '1', sound: '1', rung: '3', ...(item?.query ?? {}), ...(existsSync(join(ROOT, 'playtest-out/extra-query.json')) ? JSON.parse(readFileSync(join(ROOT, 'playtest-out/extra-query.json'), 'utf8')) : {}) })}` });

    const run = (/** @type {string} */ js) => evalIn(tab, js);
    const advance = (/** @type {number} */ ms, breath = 0) => run(`window.__ptClock.advance(${Math.round(ms)}, ${breath})`);
    // Load time is real: the game clock creeps while files come in.
    async function until(js, what, seconds = 90) {
      const end = Date.now() + seconds * 1000;
      for (;;) {
        if (await run(js).catch(() => false)) return;
        if (Date.now() > end) throw new Error(`gave up waiting for ${what}${errors.length ? `: ${errors[0]}` : ''}`);
        await run('window.__ptClock && window.__ptClock.advance(100, 30)').catch(() => {});
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    const mouse = async (/** @type {{ x: number, y: number }} */ at) => {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 });
    };
    const button = (/** @type {string} */ label) => run(`window.__ptClock.buttonAt(${JSON.stringify(label)})`);
    const key = (/** @type {string} */ type, /** @type {string} */ k) => {
      const [code, name, vk] = KEYS[/** @type {keyof typeof KEYS} */ (k)];
      return tab.send('Input.dispatchKeyEvent', { type, code, key: name, windowsVirtualKeyCode: vk, ...(type === 'keyDown' && name.length === 1 ? { text: name } : {}) });
    };

    // Start the walk, as a player would from the home screen.
    await until('!!window.__ptGame && !!document.querySelector("#btn-start")', 'the home screen');
    await advance(500);
    await run('document.querySelector("#btn-start").click()');
    await until('window.__ptGame.state().walking && !!document.querySelector("#btn-resume")', 'the walk', 120);
    await advance(1000, 30);
    const card = await run('window.__ptClock.screenText()');
    await run('window.__ptGame.engage()');
    await advance(1500, 30);

    return {
      errors,
      card,
      state: () => run('window.__ptGame.state()'),
      skip: async (/** @type {string} */ job, /** @type {number | null} */ step) => { const ok = await run(`window.__ptGame.skip(${JSON.stringify(job)}, ${JSON.stringify(step)})`); await advance(3000, 5); return ok; },
      async look() {
        const text = await run('window.__ptClock.screenText()');
        const toasts = await run('window.__ptClock.toasts()');
        const sounds = await run('window.__ptGame.sounds()');
        // a short burst, so that what moves can be noticed: two small pictures a moment apart, then the picture as it is now
        const shoot = async (/** @type {number} */ scale, quality = 70) => Buffer.from((await tab.send('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: SIZE.w, height: SIZE.h, scale } })).data, 'base64');
        const before = [];
        for (let i = 0; i < 2; i++) { before.push(await shoot(0.5)); await advance(BURST_MS); }
        return { before, jpeg: await shoot(1, 80), text, toasts, sounds };
      },
      async hold(/** @type {string} */ keys, /** @type {number} */ ms) {
        const list = parseKeys(keys);
        const time = Math.max(50, Math.min(MAX_HOLD_MS, Number(ms) || 500));
        for (const k of list) await key('keyDown', k);
        await advance(time);
        for (const k of list.reverse()) await key('keyUp', k);
        await advance(SETTLE_MS);
      },
      async press(/** @type {string} */ keys) {
        const list = parseKeys(keys);
        for (const k of list) await key('keyDown', k);
        await advance(120);
        for (const k of list.reverse()) await key('keyUp', k);
        await advance(SETTLE_MS, 2);
      },
      async turn(/** @type {'left' | 'right'} */ way, /** @type {number} */ degrees) {
        const deg = Math.max(5, Math.min(180, Number(degrees) || 45));
        await run(`window.__ptGame.turn(${((way === 'left' ? -1 : 1) * deg * Math.PI) / 180})`);
        await advance(SETTLE_MS);
      },
      /** -> false when no button with those words can be clicked. */
      async click(/** @type {string} */ label) {
        const at = await button(label);
        if (!at) return false;
        await mouse(at);
        await advance(1200, 10);
        await run('window.__ptGame.engage()');
        return true;
      },
      /** A click on a spot in the picture (x, y in its 960x600 pixels), as a mouse would. */
      async clickAt(/** @type {number} */ x, /** @type {number} */ y) {
        await mouse({ x: Math.max(0, Math.min(SIZE.w - 1, Math.round(Number(x) || 0))), y: Math.max(0, Math.min(SIZE.h - 1, Math.round(Number(y) || 0))) });
        await advance(1200, 10);
        await run('window.__ptGame.engage()');
      },
      wait: (/** @type {number} */ ms) => advance(Math.max(100, Math.min(MAX_HOLD_MS, Number(ms) || 1000))),
      // the judge's own (never the player's): a long wait, and the cat put at a spot
      idle: (/** @type {number} */ ms) => advance(ms, 2),
      words: () => run('window.__ptClock.screenText()'),
      shot: async () => Buffer.from((await tab.send('Page.captureScreenshot', { format: 'jpeg', quality: 70, clip: { x: 0, y: 0, width: SIZE.w, height: SIZE.h, scale: 1 } })).data, 'base64'),
      route: (/** @type {number} */ x, /** @type {number} */ z) => run(`window.__ptGame.route(${Number(x)}, ${Number(z)})`),
      place: async (/** @type {number} */ x, /** @type {number} */ z) => { const ok = await run(`window.__ptGame.place(${Number(x)}, ${Number(z)})`); await advance(1500, 5); return ok; },
      run,
      close,
    };
  } catch (e) {
    await close();
    throw e;
  }
}
