#!/usr/bin/env node
// story-findable round 3: the goal light in six worlds, day and night, from 40 m and 20 m back along the way to the first story goal,
// facing it. Pictures and one contact sheet (sheet.jpg) go to tools/verify/story-findable-3-pics/ (gitignored). Needs `npm run build`.
// Arguments: worlds (canyon,fjord), how many at once (3), and `sheet` to only re-make the sheet.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGame } from '../../scripts/playtest/game.mjs';
import { itemById } from '../../scripts/playtest/items.mjs';
import { launchChrome, openTab, evalIn } from '../../scripts/soak/chrome.mjs';
import { pickChrome } from '../../scripts/chromepath.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = join(ROOT, 'tools/verify/story-findable-3-pics');
mkdirSync(OUT, { recursive: true });
const WORLDS = (process.argv[2] ?? 'canyon,redwoodfog,fjord,market,lighthouse,nightmarket').split(',');
const JOBS = Number(process.argv[3] ?? 3);
const SHEET_ONLY = process.argv[4] === 'sheet'; // (re-make the sheet from the pictures there)
// The walk's worlds (Canyon, Redwood Fog, Fjord ...) have no night by the clock; Market and Lighthouse do (src/world/marketnight.js,
// lighthousenight.js) and the Night Market is always night, so they make up the six. The clock is set to noon or 22:00.
const AT = (/** @type {number} */ h) => `{ const D = Date; const t = new D(); t.setHours(${h}, 0, 0, 0); const off = t - D.now();
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }`;
const wrap = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));

/** The point `d` metres back from the end of the polyline `pts`. @param {{x:number,z:number}[]} pts @param {number} d */
function back(pts, d) {
  let a = pts[pts.length - 1], b = a;
  for (let i = pts.length - 1; i > 0; i--) {
    a = pts[i]; b = pts[i - 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 0.01) continue;
    if (d <= len || i === 1) return { x: a.x + ((b.x - a.x) * d) / len, z: a.z + ((b.z - a.z) * d) / len }; // (past the start, along the first leg)
    d -= len;
  }
  return pts[0];
}

async function one(/** @type {string} */ spec, /** @type {boolean} */ night) {
  const [world, steps] = [spec.split(':')[0], Number(spec.split(':')[1] ?? 0)]; // (`fjord:1`: play the first step, to show one with a light)
  const item = itemById(`${world}-story`) ?? itemById(`story-${world}`);
  if (!item) throw new Error(`no story item for ${world}`);
  const g = await openGame({ item, init: AT(night ? 22 : 12) });
  const tag = `${world}-${night ? 'night' : 'day'}`;
  try {
    const run = (/** @type {string} */ js) => g.run(js);
    const shut = async () => { for (let i = 0; i < 4 && /Press E or Esc to close|Press a button to close/.test(String(await g.words())); i++) { if (!(await g.click('OK'))) await g.press('e'); } }; // (the story's card)
    await run('window.__ptClock.advance(4000, 20)');
    await shut();
    let s = await g.state();
    const ready = async () => { for (let i = 0; i < 20 && !s.story?.goal && !s.story?.take?.length; i++) { await run('window.__ptClock.advance(1000, 5)'); s = await g.state(); } };
    await ready();
    for (let n = 0; n < steps; n++) { // (go to the goal and do it, until the step changes)
      const key = s.story?.key;
      for (let k = 0; k < 8 && s.story?.key === key; k++) {
        const at = s.story?.goal ?? s.story?.take?.[0];
        if (at) await g.place(at.x + 0.6, at.z + 0.6);
        await g.press('e'); await run('window.__ptClock.advance(2500, 10)'); await shut(); s = await g.state();
      }
      await ready();
    }
    const goal = s.story?.goal ?? s.story?.take?.[0];
    if (!goal) { console.log(`${tag}: no goal`, JSON.stringify(s.story)); return; }
    const way = (await g.route(goal.x, goal.z)) ?? [s.cat, goal];
    const pts = [{ x: s.cat.x, z: s.cat.z },...(Array.isArray(way) ? way : []), goal];
    for (const d of [40, 20]) {
      const at = back(pts, d);
      await g.place(at.x, at.z);
      let sign = 1;
      for (let k = 0; k < 4; k++) {
        const st = await g.state();
        const want = Math.atan2(st.cat.x - goal.x, st.cat.z - goal.z);
        const delta = wrap(want - st.view);
        if (Math.abs(delta) < 0.03) break;
        await run(`window.__ptGame.turn(${sign * delta})`);
        await run('window.__ptClock.advance(700, 8)');
        const after = (await g.state()).view;
        if (Math.abs(wrap(want - after)) > Math.abs(delta)) sign = -sign;
      }
      await run('window.__ptClock.advance(1200, 10)');
      await shut();
      writeFileSync(join(OUT, `${tag}-${d}m.jpg`), await g.shot());
      const fin = await g.state();
      console.log(`${tag}-${d}m key=${s.story?.key} goal=${goal.x},${goal.z} at=${at.x.toFixed(1)},${at.z.toFixed(1)} cat=${fin.cat.x.toFixed(1)},${fin.cat.z.toFixed(1)} start=${s.cat.x.toFixed(1)},${s.cat.z.toFixed(1)} view=${fin.view?.toFixed?.(2)} want=${Math.atan2(fin.cat.x - goal.x, fin.cat.z - goal.z).toFixed(2)} gz=${goal.z} pts=${pts.length}`);
    }
  } finally { await g.close(); }
}

const jobs = WORLDS.flatMap((w) => [[w, false], [w, true]]);
let next = SHEET_ONLY ? jobs.length : 0;
await Promise.all(Array.from({ length: JOBS }, async () => {
  while (next < jobs.length) { const [w, n] = jobs[next++]; await one(/** @type {string} */ (w), /** @type {boolean} */ (n)).catch((e) => console.log(`${w} ${n ? 'night' : 'day'}: ${e.message}`)); }
}));

// The sheet: one row per world: day 40 m, day 20 m, night 40 m, night 20 m (each 300 x 188), with labels.
const files = WORLDS.flatMap((w) => ['day-40m', 'day-20m', 'night-40m', 'night-20m'].map((v) => `${w.split(':')[0]}-${v}`));
const pics = files.map((f) => { try { return 'data:image/jpeg;base64,' + readFileSync(join(OUT, `${f}.jpg`)).toString('base64'); } catch { return null; } });
const chrome = await launchChrome({ chrome: pickChrome(), headed: false, gpu: 'software', w: 1300, h: 900 });
try {
  const tab = await openTab(chrome.port, 'about:blank');
  const url = await evalIn(tab, `(async () => { const W = 300, H = 188, cols = 4, names = ${JSON.stringify(files)}, pics = ${JSON.stringify(pics)};
    const c = document.createElement('canvas'); c.width = W * cols; c.height = H * Math.ceil(names.length / cols); const x = c.getContext('2d');
    x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height); x.font = 'bold 13px sans-serif';
    for (let i = 0; i < names.length; i++) { const px = (i % cols) * W, py = Math.floor(i / cols) * H;
      if (pics[i]) { const im = new Image(); im.src = pics[i]; await im.decode(); x.drawImage(im, px, py, W, H); }
      x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(px, py, 150, 18); x.fillStyle = '#fff'; x.fillText(names[i], px + 4, py + 13); }
    return c.toDataURL('image/jpeg', 0.8); })()`);
  writeFileSync(join(OUT, 'sheet.jpg'), Buffer.from(String(url).split(',')[1], 'base64'));
  console.log(`sheet ${join(OUT, 'sheet.jpg')}`);
} finally { await chrome.stop(); }
