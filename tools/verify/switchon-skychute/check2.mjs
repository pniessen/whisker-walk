// Item 2: ?coop=1 with a second pad. Cat two does the whole journey alone, then both together, then one flies while the other walks
// (the cameras are sampled through the drift: no jump bigger than the cat's own move). Cat two is read, never moved.
import { open, sleep, B, where, enter, measure, SPEED, steerTo } from './drive.mjs';
import { check as chk, catchCam } from './lib.mjs';
import { journey, backToA, PAD_C } from './journey.mjs';
const R = [];
const check = (n, ok, info) => chk(R, n, ok, info);
const q = process.argv[2] || '/?skyreach=1&skychute=1&tv=1&coop=1';
const p = await open({ url: q, pads: 2, settings: { tv: true, couch: true } });
// cat two: her body (the coop seam), her ride (the stage's second rider, made by her seat already), her half's prompt line
const where2 = () => p.ev(`import('/src/coopseam.js').then((m) => { const c = m.coop.secondPos?.(); if (!c) return null; const life = window.__ww.session.areaLife; const two = life?.skychute ? life.skate.second() : null; const st = two?.cat.st;
  const hud = document.querySelector('#sp-hud-1'); const t = hud ? hud.textContent.replace(/\\s+/g, ' ').trim() : ''; const slot = document.querySelector('.coop-slot.right'); const line = slot && !slot.hidden && slot.textContent.trim() ? slot.textContent.replace(/\\s+/g, ' ').trim() : null;
  return { x: +c.x.toFixed(2), y: +(c.y ?? 0).toFixed(2), z: +c.z.toFixed(2), phase: st ? st.phase : null, kind: st ? st.kind : null, swoops: st ? st.swoops : 0, worn: two?.cat.worn ?? null, prompt: line, hud: t.slice(0, 120) }; })`);
const one = { i: 0, pos: () => where(p), press: (w) => p.tap(w === 'interact' ? B.square : B.cross, 0), shot: (n) => p.shot(n), check };
const two = { i: 1, pos: where2, press: (w) => p.tap(w === 'interact' ? B.square : B.cross, 1), shot: (n) => p.shot(n), check };
/** The cameras, sampled while fn runs: the largest step of each between samples, against its cat's own. */
async function calm(fn, tag) {
  let go = true; const big = { c1: 0, c2: 0, cat1: 0, cat2: 0, n: 0 };
  const sample = () => p.ev(`import('/src/coopseam.js').then((m) => { const a = window.__cam1 ?? null; const b = m.coop.second?.() ?? null; const c1 = window.__ww.session.cat.position; const c2 = m.coop.secondPos?.();
    const v = (o) => (o ? [o.x, o.y, o.z] : null); return { a: v(a?.position), b: v(b?.position), c1: v(c1), c2: v(c2), split: document.documentElement.classList.contains('coop-split') }; })`);
  const d = (u, v) => (u && v ? Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) : 0);
  const watcher = (async () => { let last = await sample(); const splits = new Set([last.split]); while (go) { await sleep(150); const now = await sample(); splits.add(now.split); big.n++;
    const s1 = d(now.c1, last.c1), s2 = d(now.c2, last.c2); big.c1 = Math.max(big.c1, d(now.a, last.a) - s1); big.c2 = Math.max(big.c2, d(now.b, last.b) - s2); big.cat1 = Math.max(big.cat1, s1); big.cat2 = Math.max(big.cat2, s2); last = now; } big.splits = [...splits]; })();
  try { return await fn(); } finally { go = false; await watcher; check(`${tag}: the cameras stay calm (no jump beyond the cat's own move)`, big.c1 < 2.5 && big.c2 < 2.5, Object.fromEntries(Object.entries(big).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(2) : v]))); }
}
try {
  await enter(p);
  console.log('fps', await measure(p), 'slow', SPEED.slow, 'camera', await catchCam(p));
  for (let n = 0; n < 8 && !(await where2().catch(() => null)); n++) { await p.tap(B.cross, 1); await sleep(1500); }
  await sleep(3000);
  const w0 = await where2();
  check('c2: cat two joins', !!w0, w0);
  await p.shot('c2-0-joined');
  // 1. cat two alone (cat one stands at the start)
  await calm(() => journey(p, { ...two, tag: 'c2-two', swoopTest: true }), 'c2-two');
  await backToA(p, { ...two, tag: 'c2-two', hop: true });
  // 2. both together, side by side
  await Promise.all([journey(p, { ...one, tag: 'c2-both-one' }), (async () => { await sleep(2500); return journey(p, { ...two, tag: 'c2-both-two' }); })()]);
  await Promise.all([backToA(p, { ...one, tag: 'c2-both-one' }), backToA(p, { ...two, tag: 'c2-both-two', hop: true })]);
  // 3. cat one flies while cat two walks to and fro on island A
  let walking = true;
  const stroll = (async () => { let k = 0; while (walking) { const t = k++ % 2 ? { x: PAD_C.x - 4, z: PAD_C.z + 5 } : { x: PAD_C.x - 1, z: PAD_C.z + 9 }; await steerTo(p, t.x, t.z, { i: 1, getPos: where2, tol: 0.8, ms: 9000 }); } })();
  await calm(() => journey(p, { ...one, tag: 'c2-fly-walk', swoopTest: false }), 'c2-fly-walk');
  walking = false; await stroll;
  const w2 = await where2();
  check('c2: cat two walked on the ground the while', w2 && w2.y < 3 && w2.phase !== 'drift' && w2.phase !== 'up', w2);
} catch (e) { console.log('ERR', e.stack); await p.shot('c2-err').catch(() => {}); console.log(JSON.stringify(await where2().catch(() => null))); }
console.log(`${R.filter((r) => r.ok).length}/${R.length} passed`); console.log('errors', JSON.stringify(p.errors));
await p.close();
