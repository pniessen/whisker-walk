// The parachute's switch-on check (2026-12-23): walk helpers over lib.mjs. The cat is steered by the fake pad's left stick only (real gamepad
// events through the game's own poll); window.__ww (the dev server's handle) is read to see where she is, never to move her.
import { open, sleep as rawSleep, B } from './lib.mjs';
export { open, B };
/** How many times slower than real time the game runs here (its frame step is capped at 0.05 s); waits and time limits scale by it. */
export const SPEED = { slow: 1 };
export const sleep = (ms) => rawSleep(ms * SPEED.slow);
/** Measure the frame rate in the page and set SPEED.slow. */
export async function measure(p) { const fps = await p.ev('new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); }; requestAnimationFrame(f); })'); SPEED.slow = Math.max(1, Math.min(12, 20 / fps)); return fps; }

export const S = 'window.__ww.session';
export const LIFE = `${S}.areaLife`;
/** Where cat one is, the ride state, the prompt line. */
export const where = (p) => p.ev(`(() => { const s = ${S}; if (!s || !s.cat) return null; const c = s.cat.position; const st = s.areaLife?.skychute?.me?.st; const pr = document.querySelector('#hud-prompt');
  return { area: s.areaId, started: !!s.started, x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), phase: st ? st.phase : null, kind: st ? st.kind : null, swoops: st ? st.swoops : 0,worn: s.areaLife?.skychute?.me?.worn ?? null, ready: !!s.areaLife?.skychuteReady?.(), stage: !!s.areaLife?.skychute, prompt: pr && !pr.classList.contains('hidden') ? pr.textContent.trim() : null }; })()`);

/** Into the walk at ?skyreach=1: the Start button by pad Cross, then the Ready card. */
export async function enter(p, { i = 0, touch = false } = {}) {
  await p.waitFor(`!!document.querySelector('#btn-start')`, 120000);
  await sleep(1500);
  for (let n = 0; n < 160; n++) {
    const w = await where(p).catch(() => null);
    if (w && w.area === 'skyreach' && w.started) return w;
    if (touch) {
      const at = await p.ev(`(() => { const b = [...document.querySelectorAll('#btn-start, #btn-resume')].find((e) => e.getClientRects().length); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
      if (at) for (const type of ['touchStart', 'touchEnd']) await p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x: at[0], y: at[1] }] : [] });
    } else await p.tap(B.cross, i);
    await sleep(700);
  }
  throw new Error('never got into the walk');
}

/** Steer cat one (pad i) to (x, z) with the left stick, learning how the stick maps to the world as she goes. getPos reads her place. */
export async function steerTo(p, x, z, { i = 0, tol = 0.6, ms = 40000, getPos = () => where(p) } = {}) {
  let off = 0; // world angle minus stick angle, learnt
  const end = Date.now() + ms * SPEED.slow;
  let last = await getPos();
  while (Date.now() < end) {
    const dx = x - last.x, dz = z - last.z, d = Math.hypot(dx, dz);
    if (d < tol) break;
    const want = Math.atan2(dz, dx);
    const a = want - off;
    const mag = d < 1.5 ? 0.5 : 1;
    await p.axis(i, 0, +(Math.cos(a) * mag).toFixed(3)); await p.axis(i, 1, +(Math.sin(a) * mag).toFixed(3));
    await p.ev('window.__frames ? window.__frames(2) : 0');
    const now = await getPos();
    const mx = now.x - last.x, mz = now.z - last.z;
    if (Math.hypot(mx, mz) > 0.15) { const got = Math.atan2(mz, mx); let e = got - want; e = Math.atan2(Math.sin(e), Math.cos(e)); off += e * 0.7; }
    last = now;
  }
  await p.axis(i, 0, 0); await p.axis(i, 1, 0);
  await sleep(300);
  return getPos();
}

/** Wait until the ride phase satisfies fn, sampling her place (the path she took). */
export async function track(p, fn, ms = 30000, getPos = () => where(p)) {
  const path = [];
  const end = Date.now() + ms * SPEED.slow;
  for (;;) { const w = await getPos(); path.push(w); if (fn(w)) return path; if (Date.now() > end) return path; await sleep(200); }
}
