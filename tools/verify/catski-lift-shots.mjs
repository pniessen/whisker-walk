// Takes the chairlift pictures (tools/verify/catski-lift.html): starts its own vite on a free port, records the shots, stops only that vite. Pictures are gitignored.
//   node tools/verify/catski-lift-shots.mjs --out tools/verify/catski-lift-pics/after-phone --size 390x844 [--shots a,b] [--root <dir of the checkout to serve>] [--skihill 1] [--rm 1]
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { resolve } from 'node:path';

const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : def; };
const out = arg('out');
const size = arg('size', '390x844');
const root = resolve(arg('root', '.'));
const shots = arg('shots', 'base,mat,matclose,wait,seat,seatclose,seatfront,mid,midwide,toptop,top,topclose,towers,home,village');
const rm = arg('rm', '0');
const freePort = () => new Promise((ok) => { const s = createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
const port = await freePort();
const vite = spawn(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
try {
  for (let i = 0; i < 100; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/`); if (r.ok || r.status === 404) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 300)); }
  const url = `http://127.0.0.1:${port}/tools/verify/catski-lift.html?skihill=1&size=${size}&rm=${rm}&dbg=${arg('dbg', '0')}`;
  const r = spawnSync(process.execPath, [resolve(root, 'scripts/record-page.mjs'), '--url', url, '--out', resolve(out), '--shots', shots, '--size', size], { cwd: root, stdio: 'inherit', env: { ...process.env, RECORD_READY_MS: '240000' } });
  process.exitCode = r.status ?? 1;
} finally {
  vite.kill();
}
