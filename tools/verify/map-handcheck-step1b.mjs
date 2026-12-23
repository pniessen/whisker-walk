// Step 1 (2-D map, ?map=old): zoom out with the real buttons, pick six places by mouse/touch, arrive.
import { open } from './map-handcheck-lib.mjs';
const PLACES = ['seaside', 'savanna', 'granite', 'canyon', 'alpine', 'bamboo'];
const sizes = [
  { w: 1280, h: 800, touch: false, prefix: 's1b-desk' },
  { w: 1180, h: 820, touch: true, prefix: 's1b-ipad' },
];
const cur = `(() => { try { return JSON.parse(localStorage.getItem('whisker-walk-save')).area; } catch (e) { return 'ERR'; } })()`;
for (const sz of sizes) {
  const g = await open({ ...sz, query: 'map=old' });
  for (const p of PLACES) {
    await g.click('button', 'Change place');
    await g.sleep(2500);
    for (let i = 0; i < 3; i++) { await g.click('[data-wm-zoom="out"]'); await g.sleep(500); }
    await g.sleep(800);
    const hit = await g.click(`[data-dr-map-place="${p}"]`);
    await g.sleep(1200);
    await g.shot(p + '-picked', 0.5);
    const btn = await g.run(`[...document.querySelectorAll('button,[data-dr-place]')].filter(b=>b.offsetWidth&&!/zoom|hb-back/.test(b.className+b.id)).map(b=>b.className+':'+b.textContent.trim().slice(0,18)).join(' | ')`);
    const go = await g.click('[data-dr-place]');
    await g.sleep(4500);
    console.log(sz.prefix, p, 'hit:', !!hit, 'buttons:', btn, 'go:', !!go, 'place:', await g.run(cur));
    await g.shot(p, 0.4);
    if (!go) await g.click('#hb-back');
  }
  console.log(sz.prefix, 'errors', JSON.stringify(g.errors));
  await g.close();
}
