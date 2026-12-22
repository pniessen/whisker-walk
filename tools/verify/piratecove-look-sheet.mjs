// One contact sheet (3 columns, 1200 px wide) of piratecove-layout-shot.mjs's pictures, into the same gitignored folder.
//   node tools/verify/piratecove-look-sheet.mjs <pic-dir> arrival,beach-east,deck-hatch <sheet-name>
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runBrowser } from '../../scripts/browserclose.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const [dirArg, spots, name] = process.argv.slice(2);
const OUT = resolve(dirArg);
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const list = spots.split(',');
const rows = Math.ceil(list.length / 3);
const html = `<body style="margin:0;display:grid;grid-template-columns:repeat(3,400px);font:12px sans-serif">${list.map((s) => `<div style="position:relative;height:250px"><img src="file://${OUT}/${s}-1280x800.png" width="400"><b style="position:absolute;left:4px;top:4px;background:#fff">${s}</b></div>`).join('')}</body>`;
const dir = mkdtempSync(join(tmpdir(), 'pcsheet-'));
writeFileSync(join(dir, 'sheet.html'), html);
await runBrowser(CHROME, ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', `--window-size=1200,${rows * 250}`, `--screenshot=${OUT}/${name}.png`, `file://${dir}/sheet.html`]);
rmSync(dir, { recursive: true, force: true });
