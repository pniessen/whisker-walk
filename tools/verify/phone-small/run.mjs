// node run.mjs <area> <w> <h> <variant,variant,...>   e.g.  node run.mjs reef 360 640 now,proposal,rec
// One real game session per area and size; every moment is measured once per CSS variant (the variant's CSS is injected as a <style>, as in
// docs/phone-hud-proposal.md "Method"), with a picture each. Results: tools/verify/phone-small/results/<area>-<w>x<h>.json
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { openPage, ev, shot, sleep } from './lib.mjs';

const [area, w, h, variantArg] = [process.argv[2] || 'reef', Number(process.argv[3] || 360), Number(process.argv[4] || 640), process.argv[5] || 'now,proposal'];
const variants = variantArg.split(',');
const base = new URL('.', import.meta.url).pathname;
mkdirSync(base + 'results', { recursive: true });
mkdirSync(base + 'shots', { recursive: true });
const log = (...a) => console.error(new Date().toISOString().slice(14, 19), area, w + 'x' + h, ...a);
const HINTS = 'roofs market house lighthouse greenhouse reef look creep jump hop find photo frame yarn bat yarn-carry find-kept map call sniff box help hiss dog swim carry home chat rival stranger tkey'.split(' ');
const css = Object.fromEntries(variants.map((v) => [v, readFileSync(`${base}variants/${v}.css`, 'utf8')]));
const js = Object.fromEntries(variants.map((v) => [v, existsSync(`${base}variants/${v}.js`) ? readFileSync(`${base}variants/${v}.js`, 'utf8') : '']));

// In the page: the union of every visible, painted element of the HUD layer (position fixed or absolute), outside the touch controls.
const MEASURE = `(() => {
  const W = innerWidth, H = innerHeight;
  const out = [];
  const alpha = (c) => { const m = /rgba?\\(([^)]*)\\)/.exec(c); if (!m) return 0; const p = m[1].split(/[ ,\\/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
  for (const e of document.body.querySelectorAll('*')) {
    if ((e.tagName === 'CANVAS' && !e.closest('#hud-map')) || e.closest('.touch-ui') || e.closest('#hud-prompt') || e.closest('#overlay.hidden') || e.closest('.hidden')) continue;
    const c = getComputedStyle(e);
    let anc = e; let layered = false;
    while (anc && anc !== document.body) { const pp = getComputedStyle(anc).position; if (pp === 'fixed' || pp === 'absolute') { layered = true; break; } anc = anc.parentElement; }
    if (!layered) continue;
    if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < 0.05) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.width * r.height > 0.4 * W * H) continue;
    const isMap = e.tagName === 'CANVAS';
    const bg = isMap || alpha(c.backgroundColor) > 0.05 || (c.backgroundImage && c.backgroundImage !== 'none');
    const bd = parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none' && alpha(c.borderTopColor) > 0.05;
    const tx = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() && alpha(c.color) > 0.05);
    if (!(bg || bd || tx)) continue;
    out.push({ tag: e.tagName + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : ''), text: (e.textContent || '').trim().slice(0, 34), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const cover = (list) => { g.clearRect(0, 0, W, H); g.fillStyle = '#000'; for (const r of list) g.fillRect(r.x, r.y, r.w, r.h); const d = g.getImageData(0, 0, W, H).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n / (W * H) * 100; };
  const total = cover(out);
  for (const r of out) r.share = Math.round(cover([r]) * 10) / 10;
  out.sort((a, b) => b.w * b.h - a.w * a.h);
  const sc = document.querySelector('[data-story-card]');
  return JSON.stringify({ total: Math.round(total * 10) / 10, cls: document.documentElement.className, card: !!sc && getComputedStyle(sc).display !== 'none', els: out });
})()`;

const setCss = (name) => ev(p, `(() => { document.getElementById('variant-css')?.remove(); const s = document.createElement('style'); s.id = 'variant-css'; s.textContent = ${JSON.stringify(css[name])}; document.head.appendChild(s); return 1; })()`);
const results = {};
// All variants are measured inside ONE synchronous page call, so they see the very same game state (the game's voices come and go by themselves).
const ALL = (cssByName) => `(() => { const measure = ${MEASURE.replace(/^\(\(\) => /, '() => ').replace(/\)\(\)$/, '')}; const css = ${JSON.stringify(cssByName)}; const jsBy = ${JSON.stringify(js)}; const out = {}; for (const [n, text] of Object.entries(css)) { document.getElementById('variant-css')?.remove(); const s = document.createElement('style'); s.id = 'variant-css'; s.textContent = text; document.head.appendChild(s); if (jsBy[n]) (0, eval)(jsBy[n]); out[n] = JSON.parse(measure()); } document.getElementById('variant-css')?.remove(); return JSON.stringify(out); })()`;
async function measureAll(moment) {
  results[moment] = JSON.parse(await ev(p, ALL(css)));
  for (const v of variants) {
    const m = results[moment][v];
    log(moment, v, m.total + '%', m.els.length + ' els', m.card ? '(card up)' : '');
    await setCss(v);
    await sleep(400);
    await shot(p, `${base}shots/${moment}-${v}-${area}-${w}x${h}.png`);
  }
  writeFileSync(`${base}results/${area}-${w}x${h}${process.argv[6] === 'start-only' ? '-startB' : ''}.json`, JSON.stringify(results, null, 1));
}
const waitFor = async (expr, ms = 120000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(p, expr)) return true; await sleep(700); } return false; };

const p = await openPage('', w, h);
try {
  await p.cdp.send('Page.navigate', { url: 'http://localhost:5287/' });
  await waitFor(`!!document.getElementById('btn-start')`);
  await ev(p, `(() => { const s = JSON.parse(localStorage.getItem('whisker-walk-save')); for (const i of ${JSON.stringify(HINTS)}) s.tutorial.hints[i] = 3; s.tutorial.first = 'old'; s.unlocked.areas = Object.keys(s.walks); for (const k of Object.keys(s.walks)) s.walks[k] = 1; s.area = ${JSON.stringify(area)}; s.points = 500; s.lifetimePoints = 500; localStorage.setItem('whisker-walk-save', JSON.stringify(s)); return 1; })()`);
  await p.cdp.send('Page.navigate', { url: 'http://localhost:5287/' });
  await waitFor(`!!document.getElementById('btn-start')`);
  log('launch screen up');
  await ev(p, `document.getElementById('btn-start').click()`);
  const card = await waitFor(`(() => { const c = document.querySelector('[data-story-card]'); return !!c && getComputedStyle(c).display !== 'none'; })()`, area === 'neighborhood' ? 25000 : 60000);
  log('story card up:', card);
  await sleep(1500);
  await measureAll('start');
  // tap the card (a phone's short card closes on a tap) and wait for the walk's own voices to settle
  await setCss('now');
  await ev(p, `document.querySelector('[data-story-card]')?.click()`);
  await sleep(2500);
  if (area === 'reef' || area === 'moon') log('chip up:', await waitFor(`[...document.querySelectorAll('[data-reef-guide] > div, [data-moon-guide] > div')].some((d) => d.getAttribute('aria-hidden') === 'true' && d.style.display === 'block')`, 40000));
  if (process.argv[6] === 'start-only') { log('start only'); process.exit(0); }
  await measureAll('aftercard');
  if (area === 'farm') {
    await setCss('now');
    await ev(p, `(async () => { const m = await import('/src/jobs/jobbox.js'); window.__box = m.createJobBox(document.getElementById('hud')); window.__box.set({ heading: "The barn cat's kitten wandered into the wheat, and she is calling for it.", stamps: ['🐾', '', '', ''], current: 1 }); return 1; })()`);
    await sleep(1200);
    await measureAll('job');
  } else {
    await setCss('now');
    await ev(p, `(async () => { const m = await import('/src/events.js'); window.__bus = m.bus; for (const [k, l] of [['a', 'a dolphin family'], ['b', 'a sea star'], ['c', 'a hermit crab']]) m.bus.emit('discovery', { type: 'find', key: 'ps-' + k, label: l, points: 5, repeat: false }); return 1; })()`);
    await sleep(900);
    await measureAll('finds');
    await sleep(6000);
    await setCss('now');
    await ev(p, `window.__bus.emit('discovery', { type: 'greenhousenote', key: 'ps-skill', label: 'Quiet Paws: you can sneak up on things now', points: 0, repeat: false })`);
    await sleep(900);
    await measureAll('skilltoast');
    await sleep(6000);
    await setCss('now');
    await ev(p, `(async () => { const m = await import('/src/game/celebrate.js'); window.__cel = m.createUnlockCelebration(document.getElementById('hud')); window.__cel.show({ name: 'Quiet Paws', effect: 'You can sneak up on things now.', feat: 'Sneak up on 3 things.', kicker: 'NEW ABILITY UNLOCKED' }); return 1; })()`);
    await sleep(1500);
    await measureAll('skillcard');
  }
  log('done');
} finally {
  await p.close();
}
