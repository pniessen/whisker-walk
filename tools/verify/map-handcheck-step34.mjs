// Steps 3 and 4: a locked place; List and back; World Tour start and end.
import { open } from './map-handcheck-lib.mjs';
const cur = `(() => { try { return JSON.parse(localStorage.getItem('whisker-walk-save')).area; } catch (e) { return 'ERR'; } })()`;
const g = await open({ prefix: 's34'});
const whole = async () => { if (/Whole map/.test(await g.run("document.querySelector('[data-wwm-whole]').textContent"))) await g.click('[data-wwm-whole]'); await g.sleep(3500); };
await g.click('button', 'Change place');
await g.sleep(2500);
await whole();
// step 3: locked
const locked = await g.run(`[...document.querySelectorAll('.wwm-stop')].filter(b=>/Locked/.test(b.textContent+b.getAttribute('aria-label')+b.className)).map(b=>b.dataset.wwmStop+':'+b.getAttribute('aria-label')).join(' || ')`);
console.log('locked stops:', locked);
const id = 'starobservatory';
console.log('click', id, !!(await g.click(`[data-wwm-stop="${id}"]`)));
await g.sleep(1500);
await g.shot('locked-card', 0.6);
console.log('card text:', (await g.text()).slice(-260));
console.log('go button:', await g.run("document.querySelector('.wwm-go') ? document.querySelector('.wwm-go').outerHTML.slice(0,160) : 'none'"));
await g.click('.wwm-go');
await g.sleep(2500);
console.log('after Go on locked: place', await g.run(cur), 'mapOpen', await g.run("!!document.querySelector('.wwm')"));
await g.key('enter');
await g.sleep(2000);
console.log('after Enter: place', await g.run(cur), 'mapOpen', await g.run("!!document.querySelector('.wwm')"));
await g.shot('locked-after', 0.6);
// step 4: list
await g.click('[data-wwm-list]');
await g.sleep(1500);
await g.shot('list', 0.6);
console.log('list rows:', await g.run("document.querySelectorAll('.wwm-row').length"), 'sections', await g.run("document.querySelectorAll('.wwm-reglist').length"), 'scrollH', await g.run("document.querySelector('.wwm-list').scrollHeight+'/'+document.querySelector('.wwm-list').clientHeight"));
await g.click('[data-wwm-list-close]');
await g.sleep(1200);
console.log('list gone:', await g.run("!document.querySelector('.wwm-list')"), 'stops visible:', await g.run("document.querySelectorAll('.wwm-stop').length"), 'focus:', await g.focus());
await g.shot('list-closed', 0.5);
console.log('tour click', !!(await g.click('[data-tour-balloon], [data-wwm-tour]')));
for (let i = 0; i < 8; i++) {
  await g.sleep(5000);
  console.log('tour t+' + (i + 1) * 5 + 's:', await g.run("[...document.querySelectorAll('[class*=tour],[data-tour]')].filter(e=>e.offsetWidth).map(e=>e.className+':'+e.textContent.trim().slice(0,60)).join(' | ')"), '| url/area', await g.run(cur));
  if (i === 1) await g.shot('tour-mid', 0.5);
}
await g.shot('tour-end', 0.5);
console.log('errors', JSON.stringify(g.errors));
await g.close();
