// Item 3, play: a den with all twelve shop toys placed (seeded), walk in, stand beside each and play it.
// MODE=tv (default): E on the keyboard, the pad's Square (interact) and Cross (pounce), and cat two's Square (?coop=1, pad two).
// MODE=touch: a phone (390x844, touch) taps the prompt pill.
import { open, sleep, check, B } from './lib.mjs';
const MODE = process.env.MODE || 'tv', touch = MODE === 'touch';
const R = [];
const placed = { 'rug-spot': 'harbourlamp', 'corner-a': 'harbourwheel', 'corner-b': 'harbourseat', window: 'cometglobe', shelf: 'cometdome', center: 'tunedrum', nook: 'tunebox', alcove: 'tunepiano', 'west-wall': 'tunerecord', 'east-mid': 'playtop', 'corner-c': 'playhorse', 'corner-d': 'playtrain' };
const p = await open(touch ? { url: '/', size: { w: 390, h: 844 }, mobile: true, pads: 0, save: { den: { owned: Object.values(placed), placed } } }
  : { url: '/?coop=1', pads: 2, settings: { couch: true }, save: { den: { owned: Object.values(placed), placed } } });
const TOYQ = `(() => { const sc = window.__ww?.session?.scene; if (!sc) return null; const out = []; sc.traverse((o) => { const st = o.userData?.shopToy; if (st) out.push({ kind: st.kind, on: st.on, t: +st.t.toFixed(2), x: o.position.x, z: o.position.z }); }); return out; })()`;
const toyOf = async (kind) => (await p.ev(TOYQ))?.find((t) => t.kind === kind);
const fired = (a, b) => !!a && !!b && (a.on !== b.on || b.t > a.t + 0.01);
const holdKey = async (k, ms = 600) => { const code = `Key${k.toUpperCase()}`; await p.cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, text: k, windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0) }); await sleep(ms); await p.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0) }); };
const hold = (b, i = 0, ms = 700) => p.ev(`window.__padTap(${i}, ${b}, ${ms})`);
const put = (x, z, two = false) => p.ev(two ? `(() => { const m = globalThis.__coop?.mover; if (!m) return false; m.body.position.x = ${x}; m.body.position.z = ${z}; return true; })()`
  : `(() => { const c = window.__ww.session.cat; c.position.x = ${x}; c.position.z = ${z}; c.rotation.y = 0; return true; })()`);
const promptText = () => p.ev(`(document.getElementById('hud-prompt')?.textContent || '').trim()`);
// wait for the toy to stop (and the lamp / seat / dome to be off) so a press can be seen
const idle = async (kind) => { for (let n = 0; n < 60; n++) { const t = await toyOf(kind); if (!t || (t.t === 0)) return t; await sleep(250); } return toyOf(kind); };
const waitChange = async (kind, a, ms = 6000) => { const end = Date.now() + ms; for (;;) { const b = await toyOf(kind); if (fired(a, b) || Date.now() > end) return b; await sleep(200); } };
try {
  await p.waitFor(`!!document.getElementById('btn-my-den')`, 150000); await sleep(2500);
  await p.ev(`document.getElementById('btn-my-den').click()`); await sleep(2500);
  await p.ev(`document.querySelector('[data-den-walk-in]')?.click()`);
  await p.waitFor(`window.__ww?.session?.areaId === 'den' && (${TOYQ})?.length >= 12`, 150000); await sleep(3000);
  // the Ready card: start the walk with its own button (pad: Cross)
  if (touch) await p.ev(`[...document.querySelectorAll('button')].find((b) => /explore/i.test(b.textContent) && b.getClientRects().length)?.click()`);
  else { await hold(B.cross, 0, 300); await sleep(2500); await hold(B.cross, 1, 300); }
  await p.waitFor(`!!window.__ww.session.started`, 60000).catch(() => {});
  await sleep(4000);
  if (!touch) check(R, 'cat two joined', await p.ev(`!!globalThis.__coop?.state?.joined`));
  check(R, '12 toys stand in the den', (await p.ev(TOYQ))?.length === 12);
  const ONLY = process.env.TOYS ? process.env.TOYS.split(',') : null;
  for (const id of Object.values(placed).filter((i) => !ONLY || ONLY.some((o) => i.endsWith(o)))) {
    const kind = id.replace(/^(harbour|comet|tune|play)/, '');
    const t0 = await toyOf(kind);
    if (!t0) { check(R, `${kind}: in the room`, false); continue; }
    // a stand point where this toy (and no other) is offered: the game's own promptAt, asked in the page
    const plan = await p.ev(`(() => { const s = window.__ww.session, L = s.areaLife; const want = L.promptAt({ x: ${t0.x}, z: ${t0.z} }); for (const d of [0.9, 1.1, 1.3, 0.7, 1.5]) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + Math.PI / 2, x = ${t0.x} + Math.cos(a) * d, z = ${t0.z} + Math.sin(a) * d; if (Math.abs(x) > 7.6 || Math.abs(z) > 7.6) continue; if (L.promptAt({ x, z }) === want) return { want, x, z }; } return { want, x: null }; })()`);
    if (plan.x == null) { check(R, `${kind}: a place to stand`, false, plan); continue; }
    const at = [plan.x, plan.z];
    const bare = (w) => w.replace(/^\S+\s+—\s+/, '');
    const wantOf = (w) => bare(w).replace(/^(Light|Dim)/, '').replace(/^(Open|Close)/, '').trim().slice(0, 12);
    const ways = touch ? [['tap', null]] : kind === 'wheel' ? [['E', 0], ['Square', 1], ['Cross', 2], ['cat two Square', 3]] : [['E', 0], ['Square', 1], ['cat two Square', 3]];
    for (const [how, w] of ways) {
      await idle(kind);
      const two = w === 3;
      if (two) { await put(-3, 3); await put(at[0], at[1], true); } else await put(at[0], at[1]);
      let prompt = '';
      for (let n = 0; n < 40 && !two; n++) { await sleep(300); await put(at[0], at[1]); prompt = await promptText(); if (prompt.includes(wantOf(plan.want))) break; }
      if (two) await sleep(2000);
      const a = await toyOf(kind);
      if (how === 'E') await holdKey('e');
      else if (how === 'Square') await hold(B.square, 0);
      else if (how === 'Cross') await hold(B.cross, 0, 200);
      else if (two) { await put(at[0], at[1], true); await hold(B.square, 1); }
      else await p.ev(`document.querySelector('#hud-prompt .hud-prompt-btn')?.click()`);
      const b = await waitChange(kind, a, how === 'Cross' ? 3000 : 6000);
      check(R, `${kind} by ${how}${how === 'Cross' ? ' (pounce: expected to do nothing)' : ''}`, how === 'Cross' ? !fired(a, b) : fired(a, b), { prompt, did: fired(a, b), a: [a.on, a.t], b: [b?.on, b?.t] });
      if (fired(a, b) && b.on && (kind === 'lamp' || kind === 'seat')) { await put(at[0], at[1]); await sleep(1200); await holdKey('e'); await sleep(1500); }
      if (kind === 'lamp' && how === 'E') await p.shot(`den-${MODE}-lamp-on`);
    }
    if (kind === 'globe' || kind === 'train') await p.shot(`den-${MODE}-${kind}`);
  }
} catch (e) { console.log('ERR', e.message); }
console.log(`${R.filter((r) => r.ok).length}/${R.length} passed`); console.log('errors', JSON.stringify(p.errors));
await p.close();
