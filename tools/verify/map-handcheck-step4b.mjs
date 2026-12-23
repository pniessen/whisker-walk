// Step 4b: World Tour from the map's balloon: open, pick a stop, fly, arrive/end.
import { open } from './map-handcheck-lib.mjs';
const cur = `(() => { try { return JSON.parse(localStorage.getItem('whisker-walk-save')).area; } catch (e) { return 'ERR'; } })()`;
const g = await open({ prefix: 's4b' });
await g.click('button', 'Change place');
await g.sleep(3000);
await g.click('[data-wwm-whole]'); await g.sleep(3500);
await g.click('[data-tour-balloon]');
await g.sleep(2500);
console.log('stops:', await g.run("[...document.querySelectorAll('[data-tour-stop]')].map(b=>b.getAttribute('data-tour-stop')+':'+b.textContent.trim().slice(0,24)).join(' | ')"));
console.log('click stop', !!(await g.click('[data-tour-stop]')));
for (let i = 0; i < 10; i++) {
  await g.sleep(4000);
  console.log('t+' + (i + 1) * 4 + 's', await g.run("[...document.querySelectorAll('[data-tour-skip],[data-tour-close],[data-tour-flyer]')].filter(e=>e.offsetWidth).map(e=>e.outerHTML.slice(0,40)).join(' ') || 'no tour ui'"), '| area', await g.run(cur), '| text', (await g.text()).slice(0, 80));
  if (i === 1) await g.shot('flying', 0.5);
}
await g.shot('after', 0.5);
console.log('errors', JSON.stringify(g.errors));
await g.close();
