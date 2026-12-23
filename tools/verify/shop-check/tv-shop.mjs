// Item 1: controller only, 1280x800, ?tv=1. Home -> Dress up -> Shop -> each collection -> sort -> try -> buy -> wear ->
// colour + pattern -> back out with Circle. Every step: the focused control is ringed and in view.
import { open, B, sleep, state, check } from './lib.mjs';

const R = [];
const p = await open({ url: process.argv[2] || '/?tv=1', pads: 1 });
const step = async (name, extra = {}) => {
  const f = await p.focus();
  check(R, `${name}: focus ringed and in view`, f && f.ring && f.inView && /solid|auto/.test(f.outline + f.shadow), f);
  await p.shot(`tv-${name}`);
  return f;
};
const press = async (sel, name) => {
  const ok = await p.seek(sel);
  check(R, `${name}: reached ${sel} by d-pad`, ok);
  await step(`${name}-at`);
  await p.tap(B.cross);
  await sleep(500);
};
try {
  await p.waitFor(`!!document.querySelector('[data-dr-wardrobe]') && document.querySelector('[data-dr-wardrobe]').getClientRects().length`, 40000);
  await sleep(2500);
  await p.tap(B.down);
  for (let n = 0; n < 4 && (await p.ev(`!!document.querySelector('.visit-cel-gift')`)); n++) { await p.tap(B.cross); await sleep(1500); await p.shot(`tv-00-gift-${n}`); console.log('gift', JSON.stringify(await p.focus())); }
  await p.tap(B.down);
  await press('[data-dr-wardrobe]', '01-dressup');
  await p.waitFor(`!!document.querySelector('[data-dr-shop]')`, 8000).catch(() => {});
  await step('02-dressup-open');
  await press('[data-dr-shop]', '03-shop');
  await p.waitFor(`!!document.querySelector('.shop-tabs')`, 8000).catch(() => {});
  await sleep(800);
  await step('04-shop-open');
  const cols = await p.ev(`[...document.querySelectorAll('[data-dr-shop-col]')].map((e) => e.dataset.drShopCol)`);
  for (const c of cols) {
    await press(`[data-dr-shop-col="${c}"]`, `05-col-${c}`);
    const tiles = await p.ev(`document.querySelectorAll('.shop-tile').length + ':' + document.querySelector('[data-dr-shop-col="${c}"]').getAttribute('aria-pressed')`);
    check(R, `collection ${c} shows tiles and is pressed`, /^\d+:true$/.test(tiles) && !tiles.startsWith('0:') || c === 'afford', tiles);
  }
  await press('[data-dr-shop-col="harbour"]', '06-back-harbour');
  await press('[data-dr-shop-sort]', '07-sort');
  check(R, 'sort flipped', await p.ev(`document.querySelector('[data-dr-shop-sort]').textContent.includes('Dearest')`));
  await press('[data-dr-shop-sort]', '07b-sort-again');
  // Try on the first piece.
  const id = await p.ev(`document.querySelector('.shop-tile [data-dr-act="try"]')?.dataset.drAcc`);
  await press(`[data-dr-acc="${id}"][data-dr-act="try"]`, '08-try');
  check(R, 'try on pressed', await p.ev(`document.querySelector('[data-dr-acc="${id}"][data-dr-act="try"]')?.getAttribute('aria-pressed') === 'true'`));
  await step('08b-trying');
  const before = (await state(p))?.points;
  await press(`[data-dr-acc="${id}"][data-dr-act="buy"]`, '09-buy');
  await sleep(500);
  await step('09b-confirm');
  const confirm = await p.ev(`(() => { const a = document.activeElement; return a ? a.outerHTML.slice(0, 200) : null; })()`);
  console.log('confirm focus', confirm);
  check(R, 'confirm card: Not now focused first (safe default)', /confirm-card-no/.test(confirm || ''), confirm);
  await p.tap(B.right); await sleep(1100);
  check(R, 'd-pad right reaches Yes', await p.ev(`document.activeElement?.id === 'confirm-card-yes'`));
  await step('09c-yes');
  await p.tap(B.cross);
  await sleep(900);
  const s = await state(p);
  check(R, 'bought (owned, paws spent)', s?.unlocked?.accessories?.includes(id) && s.points < before, { id, before, after: s?.points });
  check(R, 'worn after buy', s?.equipped && Object.values(s.equipped).includes(id), s?.equipped);
  await step('10-bought');
  if (!(await p.ev(`!!document.querySelector('[data-dr-shop-paint]')`))) await press(`[data-dr-acc="${id}"][data-dr-act="wear"]`, '10b-wear');
  await press(`[data-dr-shop-paint="${id}"]`, '11-paint');
  await step('11b-paintbox');
  await press('[data-dr-tint="6"]', '12-blue');
  if (await p.ev(`!!document.querySelector('[data-dr-pattern]')`)) await press('[data-dr-pattern="1"]', '13-stripes');
  const tints = await p.ev(`localStorage.getItem('whisker-walk-shop-tints') || Object.keys(localStorage).filter(k => /tint/.test(k)).map(k => k + '=' + localStorage.getItem(k)).join(';')`);
  check(R, 'tint stored', !!tints, tints);
  await press('[data-dr-paint-done]', '14-done');
  // Back out with Circle: paint closed already; Circle -> leaves the shop -> leaves Dress up.
  await press(`[data-dr-shop-paint="${id}"]`, '15-paint-again');
  await p.tap(B.circle); await sleep(600);
  check(R, 'Circle closes the paint box', !(await p.ev(`!!document.querySelector('.shop-paintbox')`)));
  await step('16-after-circle-paint');
  await p.tap(B.circle); await sleep(600);
  check(R, 'Circle leaves the Shop to Dress up', await p.ev(`!document.querySelector('.shop') && !!document.querySelector('[data-dr-shop]')`));
  await step('17-after-circle-shop');
  await p.tap(B.circle); await sleep(700);
  check(R, 'Circle leaves Dress up', !(await p.ev(`!!document.querySelector('[data-dr-shop]')`)));
  await step('18-after-circle-dressup');
  // Readability: smallest visible text font size in the shop is checked separately (re-open).
} catch (e) { console.log('ERROR', e.message); await p.shot('tv-error'); }
finally {
  console.log('page errors', p.errors.slice(0, 5));
  await p.close();
  console.log(`${R.filter((r) => r.ok).length}/${R.length} passed`);
}
