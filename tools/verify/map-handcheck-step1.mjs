// Step 1: change place on the 3-D map (default) with real clicks/touches, six places in different regions.
import { open } from './map-handcheck-lib.mjs';
const PLACES = ['seaside', 'savanna', 'granite', 'canyon', 'alpine', 'bamboo'];
const sizes = [
  { w: 1280, h: 800, touch: false, prefix: 's1-desk' },
  { w: 1180, h: 820, touch: true, prefix: 's1-ipad' },
];
const cur = `(() => { try { const s = JSON.parse(localStorage.getItem('whisker-walk-save')); return s.area; } catch (e) { return 'ERR ' + e.message; } })()`;
for (const sz of sizes) {
  const g = await open(sz);
  for (const p of PLACES) {
    await g.click('button', 'Change place');
    await g.sleep(2500);
    if (/Whole map/.test(await g.run("document.querySelector('[data-wwm-whole]').textContent"))) await g.click('[data-wwm-whole]');
    await g.sleep(3500);
    const hit = await g.click(`[data-wwm-stop="${p}"]`); let card = await g.run("(document.querySelector('.wwm-go')||{}).dataset?.drPlace"); if (!card) { console.log('  retry', p); await g.sleep(1500); await g.click(`[data-wwm-stop="${p}"]`); await g.sleep(1200); card = await g.run("(document.querySelector('.wwm-go')||{}).dataset?.drPlace"); }
    await g.sleep(1200);
    await g.until("!!document.querySelector('.wwm-go')", 'go', 8).catch(() => {}); const go = await g.click('.wwm-go');
    await g.sleep(4500);
    console.log(sz.prefix, p, 'stop:', !!hit, 'card:', card, 'go:', !!go, 'place:', await g.run(cur), 'mapOpen:', await g.run(`!!document.querySelector('.wwm')`));
    await g.shot(p, 0.5);
  }
  console.log(sz.prefix, 'errors', JSON.stringify(g.errors));
  await g.close();
}
