// Step 5: keyboard only: open the map (Tab + Enter), move (Tab / arrows), pick (Enter), close (Escape); focus must never be lost.
import { open } from './map-handcheck-lib.mjs';
const area = `(() => { try { return JSON.parse(localStorage.getItem('whisker-walk-save')).area; } catch (e) { return 'ERR'; } })()`;
const mapUp = "!!document.querySelector('[data-wwm-stop]')";
const g = await open({ prefix: 's5' });
const lost = [];
const f = async (what) => { const s = await g.focus(); if (/^BODY/.test(s)) lost.push(what); console.log(' ', what, '=>', s.replace(/\s+/g, ' ').slice(0, 60)); return s; };
await g.sleep(4500);
for (let i = 0; i < 3 && /present/i.test(await g.focus()); i++) { await g.key('Enter'); await g.sleep(2000); }
let opened = false;
for (let i = 0; i < 30 && !opened; i++) {
  await g.key('Tab'); await g.sleep(150);
  const s = await g.focus();
  if (/Change place/.test(s)) { console.log('Tab x', i + 1, 'reached', s.slice(0, 50)); await g.key('Enter'); opened = true; }
}
await g.sleep(3500);
console.log('map open by keyboard', opened && await g.run(mapUp)); await f('after open');
await g.shot('open', 0.5);
for (let i = 0; i < 4; i++) { await g.key('Tab'); await g.sleep(150); await f('Tab ' + (i + 1)); }
for (const k of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { await g.key(k, 400); await g.sleep(300); await f(k); }
// Tab to the Seaside stop and press Enter.
let hit = false;
for (let i = 0; i < 80 && !hit; i++) { await g.key('Tab'); await g.sleep(100); if (/\[Seaside/.test(await g.focus())) hit = true; }
console.log('Tab reached Seaside', hit); await f('on Seaside');
await g.shot('seaside-focus', 0.5);
await g.key('Enter'); await g.sleep(1500);
console.log('card go', await g.run("document.querySelector('.wwm-go')?.getAttribute('data-dr-place')")); await f('after Enter');
await g.key('Escape'); await g.sleep(1500);
console.log('Escape once: card up', await g.run("!!document.querySelector('.wwm-go')"), 'map up', await g.run(mapUp)); await f('after Esc 1');
await g.key('Escape'); await g.sleep(2500);
console.log('Escape twice: map up', await g.run(mapUp), 'area', await g.run(area)); await f('after Esc 2');
await g.shot('closed', 0.5);
// Pick by keyboard and arrive.
await g.click('button', 'Change place'); await g.sleep(3500);
for (let i = 0; i < 80; i++) { await g.key('Tab'); await g.sleep(100); if (/\[Seaside/.test(await g.focus())) break; }
await g.key('Enter'); await g.sleep(1500);
await f('before go');
await g.key('Enter'); await g.sleep(5000);
console.log('area after keyboard pick', await g.run(area)); await f('arrived');
console.log('focus lost at:', JSON.stringify(lost), 'errors', JSON.stringify(g.errors));
await g.close();
