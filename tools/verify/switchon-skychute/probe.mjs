// Probe for item 2's two open points: (a) when camera one jumps while cat two rides (logged with the split state and her height),
// (b) whether cat two's D-pad Down hop works after her landing on B (hold, then two quick taps), with her place logged each second.
import { open, sleep, B, enter, where } from './drive.mjs';
import { check as chk, catchCam } from './lib.mjs';
import { journey } from './journey.mjs';
const R = [];
const check = (n, ok, info) => chk(R, n, ok, info);
const p = await open({ url: '/?skyreach=1&skychute=1&tv=1&coop=1', pads: 2, settings: { tv: true, couch: true } });
const where2 = () => p.ev(`import('/src/coopseam.js').then((m) => { const c = m.coop.secondPos?.(); if (!c) return null; const life = window.__ww.session.areaLife; const two = life?.skychute ? life.skate.second() : null; const st = two?.cat.st;
  return { x: +c.x.toFixed(2), y: +(c.y ?? 0).toFixed(2), z: +c.z.toFixed(2), phase: st ? st.phase : null, kind: st ? st.kind : null, swoops: st ? st.swoops : 0, worn: two?.cat.worn ?? null, prompt: null }; })`);
const sample = () => p.ev(`import('/src/coopseam.js').then((m) => { const a = window.__cam1 ?? null; const c1 = window.__ww.session.cat.position; const c2 = m.coop.secondPos?.();
  const v = (o) => (o ? [o.x, o.y, o.z] : null); return { a: v(a?.position), c1: v(c1), c2: v(c2), split: document.documentElement.classList.contains('coop-split'), t: performance.now() }; })`);
const d = (u, v) => (u && v ? Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) : 0);
try {
  await enter(p);
  console.log('camera', await catchCam(p));
  for (let n = 0; n < 8 && !(await where2().catch(() => null)); n++) { await p.tap(B.cross, 1); await sleep(1500); }
  await sleep(3000);
  let go = true; const steps = [];
  const watcher = (async () => { let last = await sample(); while (go) { await sleep(150); const now = await sample();
    steps.push({ cam: +(d(now.a, last.a) - d(now.c1, last.c1)).toFixed(2), split: now.split, was: last.split, ms: Math.round(now.t - last.t), cam1: now.a?.map((n) => +n.toFixed(1)), c2: now.c2?.map((n) => +n.toFixed(1)) }); last = now; } })();
  const two = { i: 1, pos: where2, press: (w) => p.tap(w === 'interact' ? B.square : B.cross, 1), shot: (n) => p.shot(n), check };
  await journey(p, { ...two, tag: 'probe-two', swoopTest: false });
  go = false; await watcher;
  console.log('camera one largest steps', JSON.stringify([...steps].sort((u, v) => v.cam - u.cam).slice(0, 6)));
  const flips = steps.map((s, k) => ({ ...s, k })).filter((s) => s.split !== s.was);
  console.log('split flips', JSON.stringify(flips), 'samples', steps.length);
  console.log('cat one', JSON.stringify(await where(p)), 'cat two', JSON.stringify(await where2()));
  await p.ev(`window.__padTap(1, ${B.down}, 3000)`);
  for (let k = 0; k < 4; k++) { await sleep(1000); console.log('after hold', k, JSON.stringify(await where2())); }
  for (let k = 0; k < 2; k++) { await p.ev(`window.__padTap(1, ${B.down}, 120)`); await sleep(120); }
  for (let k = 0; k < 4; k++) { await sleep(1000); console.log('after taps', k, JSON.stringify(await where2())); }
  await p.shot('probe-after-hop');
} catch (e) { console.log('ERR', e.stack); }
console.log(`${R.filter((r) => r.ok).length}/${R.length} passed`);
await p.close();
