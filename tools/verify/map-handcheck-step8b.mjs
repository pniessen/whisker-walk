// Step 8b: phone, close-up (the default): tap a visible stop by touch, then Go, then arrive; and in the whole map.
import { open } from './map-handcheck-lib.mjs';
const cur = `(() => { try { return JSON.parse(localStorage.getItem('whisker-walk-save')).area; } catch (e) { return 'ERR'; } })()`;
const inView = `(()=>[...document.querySelectorAll('[data-wwm-stop]')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=60&&r.bottom<=innerHeight-120}).map(b=>b.getAttribute('data-wwm-stop')))()`;
for (const whole of [false, true]) {
  const g = await open({ w: 390, h: 844, touch: true, prefix: whole ? 's8w' : 's8c' });
  await g.click('button', 'Change place'); await g.sleep(3500);
  if (whole) { await g.click('[data-wwm-whole]'); await g.sleep(3500); }
  const ids = await g.run(inView);
  console.log(whole ? 'WHOLE' : 'CLOSE', 'in view:', ids.join(','));
  const pick = ids.find((i) => i !== 'neighborhood') || ids[0];
  for (let t = 0; t < 2; t++) {
    await g.click(`[data-wwm-stop="${pick}"]`); await g.sleep(1500);
    if (await g.run("!!document.querySelector('.wwm-go')")) break;
  }
  console.log('picked', pick, 'card', await g.run("document.querySelector('.wwm-go')?.getAttribute('data-dr-place')"));
  await g.shot('card', 0.6);
  await g.click('.wwm-go'); await g.sleep(4500);
  console.log('area', await g.run(cur), 'errors', JSON.stringify(g.errors));
  await g.close();
}
