// A contact sheet (3 across, 400 px each) of Tiny Town pictures, into the same gitignored folder.
//   node tools/verify/tinytown-look-sheet.mjs <dir> <spot,spot,...> <sheet-name>
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runBrowser } from '../../scripts/browserclose.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const [dirArg, spots, name] = process.argv.slice(2);
const DIR = resolve(dirArg);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const list = spots.split(',').map((s) => (s.endsWith('.png') ? s : `${s}-1280x800.png`));
const rows = Math.ceil(list.length / 3);
const cell = (/** @type {string} */ f) => `<div style="position:relative;height:250px"><img src="file://${DIR}/${f}" style="width:400px;height:250px;object-fit:cover"><span style="position:absolute;left:4px;top:4px;background:#fff;padding:1px 4px">${f.replace('-1280x800.png', '')}</span></div>`;
const html = `<body style="margin:0;display:grid;grid-template-columns:repeat(3,400px);font:12px sans-serif">${list.map(cell).join('')}</body>`;
const tmp = mkdtempSync(join(tmpdir(), 'ttsheet-'));
writeFileSync(join(tmp, 'sheet.html'), html);
await runBrowser(CHROME, ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', `--window-size=1200,${rows * 250}`, `--screenshot=${DIR}/${name}.png`, `file://${tmp}/sheet.html`]);
rmSync(tmp, { recursive: true, force: true });
console.log(`${DIR}/${name}.png`);
