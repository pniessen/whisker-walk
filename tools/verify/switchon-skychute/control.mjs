// Control for item 2's camera figure: the parachute OFF (?skychute=0), cat two only walks away from cat one until the picture
// splits, and back. Camera one's largest step between samples (less cat one's own) is printed with the split state at that moment.
import { open, sleep, B, enter, steerTo } from './drive.mjs';
import { catchCam } from './lib.mjs';
const q = process.argv[2] || '/?skyreach=1&skychute=0&tv=1&coop=1';
const p = await open({ url: q, pads: 2, settings: { tv: true, couch: true } });
const where2 = () => p.ev(`import('/src/coopseam.js').then((m) => { const c = m.coop.secondPos?.(); return c ? { x: +c.x.toFixed(2), y: +(c.y ?? 0).toFixed(2), z: +c.z.toFixed(2) } : null; })`);
const sample = () => p.ev(`import('/src/coopseam.js').then((m) => { const a = window.__cam1 ?? null; const c1 = window.__ww.session.cat.position; const c2 = m.coop.secondPos?.();
  const v = (o) => (o ? [o.x, o.y, o.z] : null); return { a: v(a?.position), c1: v(c1), c2: v(c2), split: document.documentElement.classList.contains('coop-split'), t: performance.now() }; })`);
const d = (u, v) => (u && v ? Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) : 0);
try {
  await enter(p);
  console.log('camera', await catchCam(p));
  for (let n = 0; n < 8 && !(await where2().catch(() => null)); n++) { await p.tap(B.cross, 1); await sleep(1500); }
  await sleep(3000);
  console.log('cat two', await where2());
  let go = true; const steps = [];
  const watcher = (async () => { let last = await sample(); while (go) { await sleep(150); const now = await sample();
    steps.push({ cam: +(d(now.a, last.a) - d(now.c1, last.c1)).toFixed(2), split: now.split, was: last.split, ms: Math.round(now.t - last.t), c2: now.c2?.map((n) => +n.toFixed(1)) }); last = now; } })();
  for (const [x, z] of [[7.5, -7.7], [-20, -6], [-7, 0]]) { await steerTo(p, x, z, { i: 1, getPos: where2, tol: 1.2 }); console.log('cat two at', await where2()); }
  go = false; await watcher;
  const top = [...steps].sort((u, v) => v.cam - u.cam).slice(0, 5);
  console.log('control: camera one largest steps', JSON.stringify(top), 'samples', steps.length, 'splits', [...new Set(steps.map((s) => s.split))]);
} finally { await p.close?.(); }
