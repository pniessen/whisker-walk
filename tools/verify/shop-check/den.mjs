// Item 3: the twelve den toys. Buy each in the den sheet (Yes, Place it now, a spot), walk in, stand beside each and play it
// by E, by the pad's interact button (Square) and by a tap on the prompt pill; cat two (?coop=1, pad two's Square) too;
// then reload and see they are all still owned and placed.
import { open, sleep, state, check, B } from './lib.mjs';
const R = [];
const TOYS = ['harbourlamp', 'harbourwheel', 'harbourseat', 'cometglobe', 'cometdome', 'tunedrum', 'tunebox', 'tunepiano', 'tunerecord', 'playtop', 'playhorse', 'playtrain'];
const SPOTS = ['rug-spot', 'corner-a', 'corner-b', 'window', 'shelf', 'center', 'nook', 'alcove', 'west-wall', 'east-mid', 'corner-c', 'corner-d'];
const p = await open({ url: '/?coop=1', pads: 2, settings: { couch: true } });
const vis = (sel) => p.ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].some((x) => x.getClientRects().length)`);
const click = (sel) => p.ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.getClientRects().length); if (!e) return false; e.click(); return true; })()`);
const home = async () => {
  await p.waitFor(`!!document.querySelector('[data-dr-wardrobe]') && document.querySelector('[data-dr-wardrobe]').getClientRects().length`, 150000);
  await sleep(2000);
  for (let n = 0; n < 4 && (await vis('.visit-cel-gift')); n++) { await click('.visit-cel-gift'); await sleep(1500); }
};
// every shop toy in the room: { kind, on, t, x, z, spin } (spin: the summed turn of its pivots, to see it move)
const TOYQ = `(() => { const s = window.__ww?.session; const sc = s?.scene ?? s?.areaData?.scene ?? null; const root = sc ?? null; if (!root) return null; const out = []; root.traverse((o) => { const st = o.userData?.shopToy; if (st) { let spin = 0; for (const pv of Object.values(st.pivots)) spin += Math.abs(pv.rotation.x) + Math.abs(pv.rotation.y) + Math.abs(pv.rotation.z) + Math.abs(pv.position.y); const glow = st.glows.reduce((a, m) => a + m.emissiveIntensity, 0); out.push({ kind: st.kind, on: st.on, t: st.t, x: o.position.x, z: o.position.z, spin, glow }); } }); return out; })()`;
const toys = () => p.ev(TOYQ);
const toyOf = async (kind) => (await toys())?.find((t) => t.kind === kind);
const kindOf = (id) => id.replace(/^(harbour|comet|tune|play)/, '');
const answered = (a, b) => !!a && !!b && (a.on !== b.on || b.t > a.t + 0.01 || Math.abs(b.spin - a.spin) > 0.01 || Math.abs(b.glow - a.glow) > 0.01);
const key = async (k) => { await p.cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: `Key${k.toUpperCase()}`, text: k }); await sleep(90); await p.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: `Key${k.toUpperCase()}` }); };
// stand cat one (or cat two) just south of the toy, facing it
const standBy = async (t, two = false) => p.ev(`(() => { const s = window.__ww.session; const body = ${two ? `(s.coop?.mover?.body ?? window.__coopTwo ?? null)` : `s.cat`}; if (!body) return false; body.position.x = ${t.x}; body.position.z = ${t.z} + 1.15; return true; })()`);
const settle = async (kind, ms = 7000) => { const end = Date.now() + ms; for (;;) { const t = await toyOf(kind); if (!t || (!(t.t > 0) && (kind === 'lamp' || kind === 'seat' ? !t.on : true))) return; if (Date.now() > end) return; await sleep(300); } };
try {
  await home();
  await p.ev(`document.getElementById('btn-my-den').click()`); await sleep(2500);
  for (let i = 0; i < TOYS.length; i++) {
    const id = TOYS[i];
    await click(`[data-den-tab="shop"]`); await sleep(500);
    await click(`[data-den-buy="${id}"]`); await sleep(1200);
    if (await vis('#confirm-card-yes')) { await click('#confirm-card-yes'); await sleep(1200); }
    if (await vis('[data-den-place-now]')) { await click('[data-den-place-now]'); await sleep(900); }
    if (!(await click(`[data-den-hand-spot="${SPOTS[i]}"]`))) await click(`[data-den-plan-spot="${SPOTS[i]}"]`);
    await sleep(900);
  }
  let s = await state(p);
  check(R, 'all 12 bought', TOYS.every((id) => s?.den?.owned?.includes(id)), s?.den?.owned);
  check(R, 'all 12 placed', TOYS.every((id) => Object.values(s?.den?.placed ?? {}).includes(id)), s?.den?.placed);
  await p.shot('den-1-placed');
  await click('[data-den-walk-in]');
  await p.waitFor(`window.__ww?.session?.areaId === 'den' || window.__ww?.session?.area === 'den' || (${TOYQ})?.length >= 12`, 150000);
  await sleep(4000);
  const list = await toys();
  check(R, '12 toys stand in the den', list?.length === 12, list?.map((t) => t.kind));
  console.log('session keys', await p.ev(`Object.keys(window.__ww.session).join(' ')`));
  for (const id of TOYS) {
    const kind = kindOf(id);
    let t = await toyOf(kind);
    if (!t) { check(R, `${kind}: in the room`, false); continue; }
    const tries = [['E', () => key('e')], ['Square', () => p.tap(B.square)], ['touch', () => click('#hud-prompt')]];
    for (const [how, press] of tries) {
      await settle(kind);
      await standBy(t); await sleep(700);
      const prompt = await p.ev(`(document.getElementById('hud-prompt')?.textContent || '').trim()`);
      const a = await toyOf(kind);
      await press(); await sleep(900);
      const b = await toyOf(kind);
      check(R, `${kind} by ${how}`, answered(a, b), { prompt, a, b });
      if (kind === 'lamp' || kind === 'seat') { await standBy(t); await sleep(400); await key('e'); await sleep(500); } // switch it back off
    }
  }
  await p.shot('den-2-played');
  // cat two
  const two = await p.ev(`(() => { const s = window.__ww.session; return Object.keys(s.coop ?? {}).join(' '); })()`);
  console.log('coop keys', two);
  await p.tap(B.cross, 1); await sleep(1500);
  await p.shot('den-3-cat-two');
} catch (e) { console.log('ERR', e.message); }
try {
  await p.reload();
  await sleep(1000);
  await home();
  const s = await state(p);
  check(R, 'after reload: 12 still owned and placed', TOYS.every((id) => s?.den?.owned?.includes(id) && Object.values(s?.den?.placed ?? {}).includes(id)), s?.den);
} catch (e) { console.log('ERR reload', e.message); }
console.log(`${R.filter((r) => r.ok).length}/${R.length} passed`); console.log('errors', JSON.stringify(p.errors));
await p.close();
