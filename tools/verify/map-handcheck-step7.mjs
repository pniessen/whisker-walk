// Step 7: an old save (made before the landscape) opens, the right places are open, the map works, the save keeps its form.
import { readFileSync } from 'node:fs';
import { open } from './map-handcheck-lib.mjs';
const file = process.argv[2] ?? 'test/fixtures/saves/save-legacy-2026-11-28.json';
const save = JSON.parse(readFileSync(file, 'utf8'));
const keysBefore = Object.keys(save).sort();
const raw = `(() => { try { return JSON.parse(localStorage.getItem('whisker-walk-save')); } catch (e) { return null; } })()`;
const g = await open({ prefix: 's7', save });
await g.sleep(3000);
for (let i = 0; i < 3 && /present/i.test(await g.focus()); i++) { await g.key('Enter'); await g.sleep(2000); }
console.log('start text', (await g.text()).slice(0, 160));
await g.shot('home', 0.5);
await g.click('button', 'Change place'); await g.sleep(4000);
console.log('map up', await g.run("!!document.querySelector('[data-wwm-stop]')"), 'stops', await g.run("document.querySelectorAll('[data-wwm-stop]').length"));
await g.shot('map', 0.5);
const open_ = await g.run("[...document.querySelectorAll('[data-wwm-stop]')].filter(b=>!/lock/i.test(b.getAttribute('aria-label')||'')).length");
console.log('stops not marked locked', open_);
await g.click('[data-wwm-stop=seaside]');
await g.sleep(1500);
console.log('card', (await g.text()).slice(-200));
await g.shot('card', 0.5);
await g.click('.wwm-go'); await g.sleep(5000);
const after = await g.run(raw);
const keysAfter = Object.keys(after ?? {}).sort();
console.log('area after', after?.area, 'version', save.version, '->', after?.version);
console.log('keys removed', keysBefore.filter((k) => !keysAfter.includes(k)), 'added', keysAfter.filter((k) => !keysBefore.includes(k)));
console.log('errors', JSON.stringify(g.errors));
await g.close();
