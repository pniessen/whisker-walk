// Item 4: ?newshop=0 and ?tints=0 give the old behaviour; a piece bought (and coloured) in the new shop is kept when
// they are turned off, and is back, colour and all, when they are on again. Touch/click driven, 1280x800.
import { open, sleep, state, check } from './lib.mjs';
const R = [];
const p = await open({ url: '/', pads: 0 });
const click = (sel) => p.ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.getClientRects().length); if (!e) return false; e.click(); return true; })()`);
const vis = (sel) => p.ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].some((x) => x.getClientRects().length)`);
const tints = () => p.ev(`localStorage.getItem('whisker-walk-shop-tints')`);
const home = async () => {
  await p.waitFor(`!!document.querySelector('[data-dr-wardrobe]') && document.querySelector('[data-dr-wardrobe]').getClientRects().length`, 120000);
  await sleep(2000);
  for (let n = 0; n < 4 && (await vis('.visit-cel-gift')); n++) { await click('.visit-cel-gift'); await sleep(1500); }
};
const go = async (url) => { console.log('go', url); await p.cdp.send('Page.navigate', { url: new URL(url, 'http://127.0.0.1:5391/').href }); console.log('navigated'); await sleep(800); await home(); console.log('home'); };
const ID = 'harbourscarf';
try {
  await home();
  await click('[data-dr-wardrobe]'); await sleep(1000);
  check(R, 'ON: the Shop door shows', await vis('[data-dr-shop]'));
  await click('[data-dr-shop]'); await sleep(1500);
  check(R, 'ON: collections show', await vis('[data-dr-shop-col]'));
  await click(`[data-dr-acc="${ID}"][data-dr-act="buy"]`); await sleep(1200);
  await click('#confirm-card-yes'); await sleep(1000);
  let s = await state(p);
  check(R, 'ON: bought', s?.unlocked?.accessories?.includes(ID), s?.points);
  if (await vis(`[data-dr-acc="${ID}"][data-dr-act="wear"]`)) { await click(`[data-dr-acc="${ID}"][data-dr-act="wear"]`); await sleep(800); }
  await click(`[data-dr-shop-paint="${ID}"]`); await sleep(800);
  await click('[data-dr-tint="3"]'); await sleep(400);
  if (await vis('[data-dr-pattern="2"]')) { await click('[data-dr-pattern="2"]'); await sleep(400); }
  await click('[data-dr-paint-done]'); await sleep(800);
  s = await state(p);
  const worn = (x) => JSON.stringify(x?.equipped ?? null);
  const wornOn = worn(s);
  check(R, 'ON: worn', wornOn.includes(ID), wornOn);
  const t1 = await tints();
  check(R, 'ON: tint stored', /harbourscarf/.test(t1 || ''), t1);
  await p.shot('sw-1-on-bought');

  await go('/?newshop=0');
  await click('[data-dr-wardrobe]'); await sleep(1200);
  await p.shot('sw-2-newshop0-dressup');
  const door = await vis('[data-dr-shop]');
  if (door) { await click('[data-dr-shop]'); await sleep(1200); }
  check(R, 'newshop=0: no collections, nothing new sold', !(await vis('[data-dr-shop-col]')) && !(await vis(`[data-dr-acc="harbourrope"][data-dr-act="buy"]`)), { door });
  await p.shot('sw-3-newshop0-shop');
  s = await state(p);
  check(R, 'newshop=0: still owned', s?.unlocked?.accessories?.includes(ID));
  check(R, 'newshop=0: still worn', worn(s).includes(ID), worn(s));
  check(R, 'newshop=0: tint kept', (await tints()) === t1);

  await go('/?tints=0');
  await click('[data-dr-wardrobe]'); await sleep(1000);
  await click('[data-dr-shop]'); await sleep(1500);
  check(R, 'tints=0: shop still there', await vis('[data-dr-shop-col]'));
  check(R, 'tints=0: no Colour buttons', !(await vis('[data-dr-shop-paint]')));
  check(R, 'tints=0: tint kept in store', (await tints()) === t1, await tints());
  await p.shot('sw-4-tints0-shop');

  await go('/');
  await click('[data-dr-wardrobe]'); await sleep(1000);
  await click('[data-dr-shop]'); await sleep(1500);
  s = await state(p);
  check(R, 'back ON: owned, worn, tinted', s?.unlocked?.accessories?.includes(ID) && worn(s).includes(ID) && (await tints()) === t1);
  check(R, 'back ON: Colour button back', await vis(`[data-dr-shop-paint="${ID}"]`));
  await p.shot('sw-5-back-on');
} finally {
  console.log('errors', JSON.stringify(p.errors));
  await p.close();
}
console.log(`${R.filter((r) => r.ok).length}/${R.length} passed`);
