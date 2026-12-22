// Joins pictures into one contact sheet with headless Chrome (no ffmpeg needed): before on top, after below.
//   node tools/verify/jungle-birds-and-insects-sheet.mjs <out.png> <cellWidth> <name> [name...]   (names without the size and .png, e.g. cat-birds)
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { findChrome } from '../../scripts/soak/chrome.mjs';

const [out, cell, ...names] = process.argv.slice(2);
const W = Number(cell);
const pics = resolve('tools/verify/jungle-birds-and-insects-pics');
const phone = process.env.SHEET_PHONE === '1';
const file = (/** @type {string} */ ph, /** @type {string} */ n) => `file://${pics}/${ph}${phone ? '/phone' : ''}/${n}-${phone ? '390x844' : '1280x800'}.png`;
const row = (/** @type {string} */ ph) => names.map((n) => `<img src="${file(ph, n)}" style="width:${W}px">`).join('');
const html = `<body style="margin:0;background:#000"><div style="display:flex;gap:2px">${row('before')}</div><div style="display:flex;gap:2px;margin-top:2px">${row('after')}</div></body>`;
const dir = mkdtempSync(join(tmpdir(), 'sheet-'));
writeFileSync(join(dir, 's.html'), html);
const h = Math.round(W * (phone ? 844 / 390 : 0.625)) * 2 + 2;
const r = spawnSync(findChrome(process.env.WW_CHROME), ['--headless=new', '--no-sandbox', '--allow-file-access-from-files', `--window-size=${W * names.length + 2 * (names.length - 1)},${h}`, `--screenshot=${resolve(out)}`, `file://${join(dir, 's.html')}`], { stdio: 'ignore' });
console.log(r.status === 0 ? out : `failed ${r.status}`);
