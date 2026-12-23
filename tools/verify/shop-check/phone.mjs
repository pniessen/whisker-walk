// Item 5: phone 390x844. Open Dress up and the shop by touch; measure the cat preview against the banner above it.
import { open, sleep, check } from './lib.mjs';
const R = [];
const tag = process.argv[2] || 'before';
const p = await open({ url: '/', size: { w: 390, h: 844 }, pads: 0, mobile: true });
const click = (sel) => p.ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.getClientRects().length); if (!e) return false; e.click(); return true; })()`);
const measure = () => p.ev(`(() => {
  const vis = (e) => e && e.getClientRects().length;
  const all = [...document.querySelectorAll('canvas, [class*=preview], [class*=banner], [class*=Banner], header, .dr-head, .dr-title')].filter(vis);
  return all.map((e) => { const r = e.getBoundingClientRect(); return { tag: e.tagName, cls: String(e.className).slice(0, 50), top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height), z: getComputedStyle(e).zIndex }; });
})()`);
try {
  await p.waitFor(`!!document.querySelector('[data-dr-wardrobe]') && document.querySelector('[data-dr-wardrobe]').getClientRects().length`, 40000);
  await sleep(2500);
  for (let n = 0; n < 4 && (await p.ev(`!!document.querySelector('.visit-cel-gift')`)); n++) { await click('.visit-cel-gift'); await sleep(1500); }
  await p.shot(`phone-${tag}-00-home`);
  check(R, 'Dress up opens by touch', await click('[data-dr-wardrobe]'));
  await sleep(1500);
  await p.shot(`phone-${tag}-01-dressup`);
  console.log('dressup', JSON.stringify(await measure(), null, 0));
  check(R, 'Shop opens by touch', await click('[data-dr-shop]'));
  await sleep(1500);
  await p.shot(`phone-${tag}-02-shop`);
  console.log('shop', JSON.stringify(await measure(), null, 0));
} finally {
  console.log('errors', JSON.stringify(p.errors));
  await p.close();
}
console.log(`${R.filter((r) => r.ok).length}/${R.length} passed`);
