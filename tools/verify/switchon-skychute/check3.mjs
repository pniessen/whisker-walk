// Item 3: keyboard once (1280x800, no pad), then touch once (iPad 1180x820). The same journey; the stick is replaced by held arrow keys
// (keyboard) or a finger on the left-hand joystick zone (touch). Interact is E (keyboard) or a tap on the prompt pill (touch); hop is Space or the paw.
import { open, sleep, where, enter, measure, SPEED } from './drive.mjs';
import { check as chk, catchCam } from './lib.mjs';
import { journey, backToA } from './journey.mjs';
const mode = process.argv[2] || 'keys';
const R = [];
const check = (n, ok, info) => chk(R, n, ok, info);
const touch = mode === 'touch';
const p = await open({ url: '/?skyreach=1&skychute=1', pads: 0, size: touch ? { w: 1180, h: 820 } : { w: 1280, h: 800 }, mobile: touch });
const KEYS = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, KeyE: 69, Space: 32 };
const keyName = (c) => (c === 'Space' ? ' ' : c.startsWith('Key') ? c.slice(3).toLowerCase() : c);
const key = (type, code) => p.cdp.send('Input.dispatchKeyEvent', { type, code, key: keyName(code), windowsVirtualKeyCode: KEYS[code], nativeVirtualKeyCode: KEYS[code], ...(type === 'keyDown' && code.startsWith('Key') ? { text: keyName(code) } : {}) });
const stick = { x: 0, y: 0 };
const held = new Set();
let finger = null;
const ORIGIN = { x: 200, y: 600 };
const touchPt = (x, y) => [{ x, y, id: 7, radiusX: 4, radiusY: 4, force: 1 }];
// The journey drives p.axis(i, 0|1, v); here it becomes held keys or a finger.
p.axis = async (_i, a, v) => {
  if (a === 0) stick.x = v; else stick.y = v;
  if (touch) {
    const on = Math.hypot(stick.x, stick.y) > 0.05;
    const at = { x: ORIGIN.x + stick.x * 55, y: ORIGIN.y + stick.y * 55 };
    if (on && !finger) { await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touchPt(ORIGIN.x, ORIGIN.y) }); finger = true; }
    if (on) await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touchPt(at.x, at.y) });
    else if (finger) { await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); finger = null; }
    return;
  }
  const want = new Set();
  if (stick.x > 0.38) want.add('ArrowRight'); if (stick.x < -0.38) want.add('ArrowLeft');
  if (stick.y > 0.38) want.add('ArrowDown'); if (stick.y < -0.38) want.add('ArrowUp');
  for (const k of [...held]) if (!want.has(k)) { await key('keyUp', k); held.delete(k); }
  for (const k of want) if (!held.has(k)) { await key('keyDown', k); held.add(k); }
};
const tapAt = async (sel) => {
  const at = await p.ev(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length && !e.classList.contains('hidden')); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  if (!at) return false;
  await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at[0], y: at[1], id: 9 }] });
  await sleep(120);
  await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(200);
  return true;
};
const press = async (what) => {
  if (touch) {
    // interact: the prompt pill, else the paw (in the drift the pill may be gone); hop: the paw.
    if (what === 'interact' && (await tapAt('#hud-prompt'))) return;
    await tapAt('.tui-btn[data-action="pounce"]');
    return;
  }
  const code = what === 'interact' ? 'KeyE' : 'Space';
  await key('keyDown', code); await p.ev('window.__frames ? window.__frames(3) : 0'); await sleep(140); await key('keyUp', code); await sleep(200);
};
const tag = touch ? 'c4-touch' : 'c3-keys';
const o = { i: 0, pos: () => where(p), press, shot: (n) => p.shot(n), check, tag, swoopTest: true };
try {
  if (touch) await enter(p, { touch });
  else {
    // a keyboard player clicks Start (and the Ready card) with the mouse, then plays by keys
    p.tap = async () => { const at = await p.ev(`(() => { const vis = (e) => e.getClientRects().length; const b = [...document.querySelectorAll('#btn-start, #btn-resume')].find(vis) ?? [...document.querySelectorAll('button')].find((e) => vis(e) && /start|ready|let.s go|play|walk|explore/i.test(e.textContent || '')); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
      if (at) for (const type of ['mousePressed', 'mouseReleased']) await p.cdp.send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: 'left', clickCount: 1 }); };
    await enter(p);
  }
  console.log('fps', await measure(p), 'slow', SPEED.slow, 'camera', await catchCam(p));
  await sleep(3000);
  await p.shot(`${tag}-0-start`);
  // Is the parachute seen from the start? The rack, the third cloud and the spiral's swirl are in view of the opening camera?
  const seen = await p.ev(`(() => { const s = window.__ww.session; const cam = window.__cam1; const life = s.areaLife; const st = life?.skychute; if (!cam || !st) return null;
    const pts = { padC: [8, 0.5, -8], cloud: [24, 30, -10] }; const out = {};
    for (const [k, v] of Object.entries(pts)) { const q = cam.position.clone().set(v[0], v[1], v[2]).project(cam); out[k] = { onScreen: Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1, x: +q.x.toFixed(2), y: +q.y.toFixed(2) }; }
    return out; })()`);
  console.log('seen from start', JSON.stringify(seen));
  await journey(p, o);
  await backToA(p, o);
} catch (e) { console.log('ERR', e.stack); await p.shot(`${tag}-err`).catch(() => {}); console.log(JSON.stringify(await where(p).catch(() => null))); }
console.log(`${R.filter((r) => r.ok).length}/${R.length} passed`); console.log('errors', JSON.stringify(p.errors));
await p.close();
