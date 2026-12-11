// node tools/verify/phone-job-title/shot.mjs <tag> [port] [wide|tall] [job-id] :the real walk's job box on a phone, three jobs in two places, at 640x360 and 390x844,
// then every job's premise put in the same box to count which are cut. Needs `npm run dev` on the port. Pictures in shots/ (gitignored).
import { mkdirSync } from 'node:fs';
import { openPage, ev, shot, sleep } from '../phone-small/lib.mjs';

const tag = process.argv[2] || 'main';
const url = `http://localhost:${process.argv[3] || 5287}/`;
const dir = new URL('./shots/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const HINTS = 'roofs market house lighthouse greenhouse reef look creep jump hop find photo frame yarn bat yarn-carry find-kept map call sniff box help hiss dog swim carry home chat rival stranger tkey'.split(' ');
const JOBS = [['farm', 'farm-kitten'], ['neighborhood', 'neighborhood-seed'], ['neighborhood', 'neighborhood-gate']].filter((j) => !process.argv[5] || j[1] === process.argv[5]);
// The heading as laid out: its lines, and whether the clamp hides any of the words.
const HEAD = `const h = document.querySelector('.hud-job .job-head'), b = document.querySelector('.hud-job'); const cs = getComputedStyle(h);
  const out = { box: Math.round(b.getBoundingClientRect().width), head: Math.round(h.clientWidth), lines: Math.round(h.clientHeight / parseFloat(cs.lineHeight)), cut: h.scrollHeight > h.clientHeight + 1, shown: getComputedStyle(b).visibility };`;

for (const [w, h] of process.argv[4] === 'tall' ? [[390, 844]] : [[640, 360]]) {
  for (const [area, job] of JOBS) {
    const p = await openPage('', w, h);
    const waitFor = async (expr, ms = 180000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(p, expr)) return true; await sleep(700); } return false; };
    try {
      const go = url + `?jobs=1&jobdev=${job}`;
      await p.cdp.send('Page.navigate', { url: go });
      await waitFor(`!!document.getElementById('btn-start')`);
      await ev(p, `(() => { const s = JSON.parse(localStorage.getItem('whisker-walk-save')); for (const i of ${JSON.stringify(HINTS)}) s.tutorial.hints[i] = 3; s.tutorial.first = 'old'; s.unlocked.areas = Object.keys(s.walks); for (const k of Object.keys(s.walks)) s.walks[k] = 1; s.area = '${area}'; s.points = 500; s.lifetimePoints = 500; localStorage.setItem('whisker-walk-save', JSON.stringify(s)); return 1; })()`);
      await p.cdp.send('Page.navigate', { url: go });
      await waitFor(`!!document.getElementById('btn-start')`);
      await ev(p, `document.getElementById('btn-start').click()`);
      await waitFor(`!!document.querySelector('.hud-job .job-head')`);
      await sleep(1500);
      await ev(p, `document.querySelector('[data-story-card]')?.click()`);
      const seen = await waitFor(`(() => { const b = document.querySelector('.hud-job'); return !!b && getComputedStyle(b).visibility !== 'hidden' && !document.querySelector('#hud-toasts > .toast'); })()`, 90000);
      const m = await ev(p, `(() => { ${HEAD} return JSON.stringify(out); })()`);
      await shot(p, `${dir}${tag}-${job}-${w}x${h}.png`);
      console.log(tag, `${w}x${h}`, job, 'visible', seen, m);
      if (job === JOBS[0][1]) {
        const all = await ev(p, `(async () => { const reg = await import('/src/jobs/places/registry.js'); const { jobText } = await import('/src/jobs/jobtext.js');
          const ids = Object.keys(JSON.parse(localStorage.getItem('whisker-walk-save')).walks); for (const id of ids) { try { await reg.loadPlace(id); } catch {} }
          const rows = []; for (const r of Object.values(reg.RECIPES_BY_PLACE).flat()) { const t = jobText(r, 'premise'); document.querySelector('.hud-job .job-head').textContent = t; ${HEAD} rows.push({ id: r.id, cut: out.cut, lines: out.lines, chars: t.length }); }
          return JSON.stringify(rows); })()`);
        const rows = JSON.parse(all);
        console.log(tag, `${w}x${h}`, 'ALL jobs', rows.length, 'cut', rows.filter((r) => r.cut).length, rows.filter((r) => r.cut).map((r) => r.id).join(' '));
      }
    } catch (e) { console.log(tag, `${w}x${h}`, job, 'FAILED', e.message); } finally { await p.close(); }
  }
}
process.exit(0); // the DevTools socket keeps node alive otherwise
