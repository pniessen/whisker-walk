// Turns map-controller-fast-pics/sheet.png into sheet.jpg with headless Chrome: node tools/verify/sheet-jpg.mjs
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pickChrome } from '../../scripts/chromepath.mjs';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'map-controller-fast-pics');
const page = join(OUT, 'tojpg.html');
writeFileSync(page, '<!doctype html><body><script src="tojpg.js"></script>');
writeFileSync(join(OUT, 'tojpg.js'), 'const i=new Image();i.onload=()=>{const c=document.createElement("canvas");c.width=i.width;c.height=i.height;c.getContext("2d").drawImage(i,0,0);const p=document.createElement("pre");p.id="out";p.textContent=c.toDataURL("image/jpeg",0.85);document.body.appendChild(p)};i.src="sheet.png";');
const chrome = await pickChrome();
const r = spawnSync(chrome, ['--headless=new', '--allow-file-access-from-files', '--virtual-time-budget=5000', '--dump-dom', 'file://' + page], { encoding: 'utf8', maxBuffer: 1 << 28 });
const m = /data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/.exec(r.stdout);
if (!m) { console.log('no jpeg', r.stderr.slice(0, 400)); process.exit(1); }
writeFileSync(join(OUT, 'sheet.jpg'), Buffer.from(m[1], 'base64'));
console.log('sheet.jpg', Math.round(m[1].length * 0.75 / 1024), 'kB');
