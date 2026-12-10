#!/usr/bin/env node
// PNG renders of the logo options and of the comparison page, with the headless shell (scripts/chromepath.mjs picks
// ~/soak/chrome-headless-shell when it is there; the installed Chrome is never started by this script).
// Run after build.mjs:  node design/logo/src/render.mjs [--only icons|svg|page]
// Each picture: Chrome's --screenshot of a small wrapper page (in a throwaway folder) that shows one SVG at a set size.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SHELL_CHROME } from '../../../scripts/chromepath.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'renders');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const tmp = mkdtempSync(join(tmpdir(), 'ww-logo-'));
mkdirSync(OUT, { recursive: true });

let n = 0;
/** One screenshot in its own throwaway profile; resolves when Chrome exits. */
function shot(url, w, h, out) {
  const profile = join(tmp, `profile-${n++}`);
  return new Promise((resolve, reject) => {
    const c = spawn(SHELL_CHROME, ['--headless', '--hide-scrollbars', '--force-device-scale-factor=1', '--mute-audio',
      `--user-data-dir=${profile}`, `--window-size=${w},${h}`, `--screenshot=${out}`, '--default-background-color=00000000',
      '--allow-file-access-from-files', url], { stdio: 'ignore' });
    const timer = setTimeout(() => { c.kill('SIGKILL'); reject(new Error(`timed out: ${out}`)); }, 90e3);
    c.on('exit', (code) => { clearTimeout(timer); if (code === 0) resolve(out); else reject(new Error(`chrome exit ${code} for ${out}`)); });
  });
}

/** Run jobs (functions returning promises) a few at a time. */
async function pool(jobs, size = 6) {
  const queue = [...jobs];
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await queue.shift()(); }));
}

/** One SVG at width w (height from its aspect), or a fixed w x h box. */
function renderSvg(svgPath, out, w, h) {
  const src = readFileSync(svgPath, 'utf8');
  const m = /viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/.exec(src);
  if (!m) throw new Error(`no viewBox in ${svgPath}`);
  const W = w;
  const H = h ?? Math.round((w * Number(m[4])) / Number(m[3]));
  const page = join(tmp, `p-${n++}.html`);
  writeFileSync(page, `<!doctype html><html><body style="margin:0;background:transparent"><img src="${pathToFileURL(svgPath)}" style="display:block;width:${W}px;height:${H}px"></body></html>`);
  return () => shot(pathToFileURL(page).href, W, H, out);
}

const svgRoot = join(ROOT, 'svg');
try {
  const jobs = [];
  if (only !== 'page') {
    for (const slug of readdirSync(svgRoot).sort()) {
      const p = (name) => join(svgRoot, slug, name);
      const o = (name) => join(OUT, `${slug}-${name}.png`);
      if (only !== 'icons') {
        for (const k of ['lockup-navy', 'lockup-white', 'header-navy', 'header-white']) jobs.push(renderSvg(p(`${k}.svg`), o(k), 1200));
        jobs.push(renderSvg(p('splash.svg'), o('splash'), 1000));
      }
      jobs.push(renderSvg(p('icon-512.svg'), o('icon-512'), 512));
      jobs.push(renderSvg(p('icon-small.svg'), o('icon-32'), 32));
      jobs.push(renderSvg(p('icon-small.svg'), o('icon-16'), 16));
    }
    await pool(jobs);
    console.log(`rendered ${jobs.length} pictures`);
  }
  if (only === null || only === 'page') {
    // the comparison page, full length (its height is fixed in index.html's own styles, data-page-height)
    const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
    const hm = /data-page-height="(\d+)"/.exec(html);
    await shot(pathToFileURL(join(ROOT, 'index.html')).href, 1480, hm ? Number(hm[1]) : 4000, join(OUT, 'index.png'));
    console.log('rendered index.html');
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
