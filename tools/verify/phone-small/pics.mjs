// node pics.mjs <w> <h> : the new-skill pill moment in the Reef, one picture per CSS variant, the pill shown again right before each picture so all three show the same thing.
import { readFileSync } from 'node:fs';
import { openPage, ev, shot, sleep } from './lib.mjs';
const [w, h] = [Number(process.argv[2] || 360), Number(process.argv[3] || 640)];
const base = new URL('.', import.meta.url).pathname;
const HINTS = 'roofs market house lighthouse greenhouse reef look creep jump hop find photo frame yarn bat yarn-carry find-kept map call sniff box help hiss dog swim carry home chat rival stranger tkey'.split(' ');
const p = await openPage('', w, h);
const waitFor = async (expr, ms = 120000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(p, expr)) return true; await sleep(700); } return false; };
const setCss = (name) => ev(p, `(() => { document.getElementById('variant-css')?.remove(); const s = document.createElement('style'); s.id = 'variant-css'; s.textContent = ${JSON.stringify(readFileSync(`${base}variants/${name}.css`, 'utf8'))}; document.head.appendChild(s); return 1; })()`);
try {
  await p.cdp.send('Page.navigate', { url: 'http://localhost:5287/' });
  await waitFor(`!!document.getElementById('btn-start')`);
  await ev(p, `(() => { const s = JSON.parse(localStorage.getItem('whisker-walk-save')); for (const i of ${JSON.stringify(HINTS)}) s.tutorial.hints[i] = 3; s.tutorial.first = 'old'; s.unlocked.areas = Object.keys(s.walks); for (const k of Object.keys(s.walks)) s.walks[k] = 1; s.area = 'moon'; s.points = 500; s.lifetimePoints = 500; localStorage.setItem('whisker-walk-save', JSON.stringify(s)); return 1; })()`);
  await p.cdp.send('Page.navigate', { url: 'http://localhost:5287/' });
  await waitFor(`!!document.getElementById('btn-start')`);
  await ev(p, `document.getElementById('btn-start').click()`);
  await waitFor(`!!document.querySelector('[data-story-card]') && getComputedStyle(document.querySelector('[data-story-card]')).display !== 'none'`);
  await ev(p, `document.querySelector('[data-story-card]')?.click()`);
  await sleep(4000);
  await ev(p, `(async () => { const m = await import('/src/game/celebrate.js'); window.__cel = m.createUnlockCelebration(document.getElementById('hud')); return 1; })()`);
  for (const v of ['now', 'proposal', 'rec']) {
    await setCss(v);
    await ev(p, `window.__cel.show({ name: 'Quiet Paws', effect: 'You can sneak up on things now.', feat: 'Sneak up on 3 things.', kicker: 'NEW ABILITY UNLOCKED' })`);
    console.error('pill up:', await waitFor(`!!document.querySelector('.skill-unlock-inner') && getComputedStyle(document.querySelector('.skill-unlock-inner')).opacity > 0.9`, 30000));
    await sleep(100);
    await shot(p, `${base}shots/pill-${v}-moon-${w}x${h}.png`);
    console.error('pill', v, w, h);
    await sleep(7000);
  }
} finally { await p.close(); }
