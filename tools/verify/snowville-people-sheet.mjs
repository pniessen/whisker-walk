// Contact sheets of snowville-people-shot.mjs's pictures (one row a person: front, side, behind), into the same gitignored folder.
//   node tools/verify/snowville-people-sheet.mjs after post,shov,kid sheet-after-1
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runBrowser } from '../../scripts/browserclose.mjs';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

const [label, rows, name] = process.argv.slice(2);
const OUT = resolve('tools/verify/snowville-people-pics');
const CHROME = pickChrome();
if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const list = rows.split(',');
const cells = list.flatMap((r) => (r.startsWith('play') ? ['before', 'after'].map((l) => [`${l}-${r}`, `${l} ${r}`]) : ['front', 'side', 'back'].map((v) => [`${label}-${r}-${v}`, `${label} ${r} ${v}`])));
const cols = list[0].startsWith('play') ? 2 : 3;
const html = `<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},480px);font:12px sans-serif">${cells.map(([f, t]) => `<div style="position:relative;height:270px"><img src="file://${OUT}/${f}.png" width="480"><b style="position:absolute;left:4px;top:4px;background:#fff">${t}</b></div>`).join('')}</body>`;
const dir = mkdtempSync(join(tmpdir(), 'svsheet-'));
writeFileSync(join(dir, 'sheet.html'), html);
await runBrowser(CHROME, ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', `--window-size=${cols * 480},${list.length * 270}`, `--screenshot=${OUT}/${name}.png`, `file://${dir}/sheet.html`]);
rmSync(dir, { recursive: true, force: true });
