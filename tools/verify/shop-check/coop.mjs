// Item 2: ?coop=1 with two pads. Can pad two (cat two) reach Dress up, the shop and Colour, and does what it does stay off cat one?
import { open, sleep, state, check, B } from './lib.mjs';
const R = [];
const p = await open({ url: '/?tv=1&coop=1', pads: 2, settings: { tv: true, couch: true } });
const vis = (sel) => p.ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].some((x) => x.getClientRects().length)`);
const click = (sel) => p.ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.getClientRects().length); if (!e) return false; e.click(); return true; })()`);
try {
  await p.waitFor(`!!document.querySelector('[data-dr-wardrobe]') && document.querySelector('[data-dr-wardrobe]').getClientRects().length`, 120000);
  await sleep(2500);
  for (let n = 0; n < 4 && (await vis('.visit-cel-gift')); n++) { await click('.visit-cel-gift'); await sleep(1500); }
  await p.shot('coop-1-home');
  const f0 = await p.focus();
  await p.taps([B.down, B.right], 1); await sleep(300);
  const f1 = await p.focus();
  check(R, 'pad two moves the home screen ring', JSON.stringify(f0) !== JSON.stringify(f1), { f0: f0?.text, f1: f1?.text });
  // pad two: steer to Dress up and press Cross
  const reached = await p.seek('[data-dr-wardrobe]', 20, 1); await p.tap(B.cross, 1); await sleep(1200);
  check(R, 'pad two opens Dress up', await vis('[data-dr-shop]'), { reached });
  // pad one opens Dress up and the shop; pad two then tries a Try on
  if (!(await vis('[data-dr-shop]'))) { await p.seek('[data-dr-wardrobe]'); await p.tap(B.cross); await sleep(1200); }
  await p.seek('[data-dr-shop]'); await p.tap(B.cross); await sleep(1500);
  const before = JSON.stringify((await state(p))?.equipped);
  await p.seek('[data-dr-act="try"]', 30, 1); await p.tap(B.cross, 1); await sleep(800);
  await p.shot('coop-2-pad2-in-shop');
  const after = JSON.stringify((await state(p))?.equipped);
  const card = await vis('#confirm-card-yes');
  check(R, 'pad two acts in the shop (try on)', await p.ev(`!!document.querySelector('.dr-trying, [data-dr-trying]')`), { before, after, card });
  const hasCat2Dress = await p.ev(`!!document.querySelector('[data-dr-cat2], [data-dr-player], [data-dr-who]')`);
  check(R, 'the dressing room offers a cat-two choice', hasCat2Dress);
} catch (e) { console.log('ERR', e.message); }
console.log(`${R.filter((r) => r.ok).length}/${R.length} passed`); console.log('errors', JSON.stringify(p.errors));
await p.close();
