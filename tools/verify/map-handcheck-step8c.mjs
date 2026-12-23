// Step 8c: phone close-up: tap the visible "Market Square" and "Peopleville" flags by touch; read the card.
import { open } from './map-handcheck-lib.mjs';
const g = await open({ w: 390, h: 844, touch: true, prefix: 's8d' });
await g.click('button', 'Change place'); await g.sleep(3500);
console.log('stop rects', JSON.stringify(await g.run("['neighborhood','market','rooftops','roofs'].map(i=>{const b=document.querySelector('[data-wwm-stop=\"'+i+'\"]');if(!b)return i+':none';const r=b.getBoundingClientRect();return i+':'+[r.x,r.y,r.width,r.height].map(Math.round).join(',')+' '+b.getAttribute('aria-label')})")));
for (const id of ['market', 'neighborhood']) {
  await g.click(`[data-wwm-stop="${id}"]`); await g.sleep(1800);
  console.log(id, 'card go:', await g.run("document.querySelector('.wwm-go')?.getAttribute('data-dr-place')"), '| text', (await g.run("document.querySelector('.wwm-card,.wwm-info,[class*=card]')?.textContent.trim().slice(0,70)")));
  await g.shot('card-' + id, 0.6);
}
console.log('errors', JSON.stringify(g.errors));
await g.close();
