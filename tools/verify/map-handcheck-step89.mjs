// Steps 8 and 9: phone 390x844 map, and ?landscape=0.
import { open } from './map-handcheck-lib.mjs';
const cur = `(() => { try { return JSON.parse(localStorage.getItem('whisker-walk-save')).area; } catch (e) { return 'ERR'; } })()`;
{
  const g = await open({ w: 390, h: 844, touch: true, prefix: 's8' });
  await g.click('button', 'Change place');
  await g.sleep(3500);
  await g.shot('phone-open', 0.6);
  console.log('toggle text', await g.run("document.querySelector('[data-wwm-whole]')?.textContent.trim()"));
  console.log('stops visible/in-view', await g.run("(()=>{const s=[...document.querySelectorAll('.wwm-stop')];const v=s.filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight});return s.length+' / '+v.length+' min size '+Math.min(...v.map(b=>Math.round(Math.min(b.getBoundingClientRect().width,b.getBoundingClientRect().height))))})()"));
  console.log('region labels font', await g.run("[...document.querySelectorAll('.wwm-region')].slice(0,3).map(e=>getComputedStyle(e).fontSize).join(',')"));
  if ((await g.run("document.querySelector('[data-wwm-whole]')?.textContent.trim()")) === 'Close up') {
    // currently whole map: try to find and pick one
  } else {
    await g.click('[data-wwm-whole]'); await g.sleep(3500);
    await g.shot('phone-whole', 0.6);
    console.log('whole: stops in view', await g.run("(()=>{const s=[...document.querySelectorAll('.wwm-stop')];const v=s.filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight});return s.length+' / '+v.length+' min size '+Math.min(...v.map(b=>Math.round(Math.min(b.getBoundingClientRect().width,b.getBoundingClientRect().height))))})()"));
  }
  console.log('click seaside', !!(await g.click('[data-wwm-stop="seaside"]')));
  await g.sleep(1200);
  await g.shot('phone-card', 0.6);
  console.log('card place', await g.run("document.querySelector('[data-dr-place]')?.getAttribute('data-dr-place')"));
  console.log('go', !!(await g.click('.wwm-go'))); await g.sleep(4000);
  console.log('area', await g.run(cur), 'errors', JSON.stringify(g.errors));
  await g.close();
}
{
  const g = await open({ query: 'landscape=0', prefix: 's9' });
  await g.click('button', 'Change place'); await g.sleep(3000);
  await g.shot('old-map', 0.5);
  console.log('landscape=0: wwm', await g.run("!!document.querySelector('.wwm')"), 'region labels', await g.run("document.querySelectorAll('.wwm-region').length"), 'text', (await g.text()).slice(0, 100));
  console.log('errors', JSON.stringify(g.errors));
  await g.close();
}
