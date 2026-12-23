// Step 6: fake game pad(s): open the map, move from Peopleville to Seaside, pick, close; count the pushes. Arg: 1 or 2 (players).
import { open } from './map-handcheck-lib.mjs';
const players = Number(process.argv[2] || 1);
const setup = `
window.__pads = [0, 1].map((i) => ({ id: 'Fake (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: i, connected: i < ${players}, mapping: 'standard', timestamp: 1,
  axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }));
navigator.getGamepads = () => window.__pads.map((p) => (p.connected ? p : null));
window.addEventListener('load', () => setTimeout(() => { for (const p of window.__pads) if (p.connected) window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: p })); }, 500));
`;
const g = await open({ query: process.argv[3] || '', setup, prefix: 's6p' + players });
let pushes = 0; const PRESS = Number(process.env.PRESS || 700), GAP = Number(process.env.GAP || 500);
const BTN = { A: 0, B: 1, up: 12, down: 13, left: 14, right: 15, start: 9 };
async function push(name, pad = players === 2 ? 1 : 0) {
  pushes++;
  await g.run(`(()=>{const b=window.__pads[${pad}].buttons[${BTN[name]}];b.pressed=true;b.value=1;window.__pads[${pad}].timestamp++})()`);
  await g.sleep(PRESS);
  await g.run(`(()=>{const b=window.__pads[${pad}].buttons[${BTN[name]}];b.pressed=false;b.value=0;window.__pads[${pad}].timestamp++})()`);
  await g.sleep(GAP);
}
const area = `(() => { try { return JSON.parse(localStorage.getItem('whisker-walk-save')).area; } catch (e) { return 'ERR'; } })()`;
const mapUp = "!!document.querySelector('.wwm-stop, [data-wwm-stop]')";
await g.sleep(1500);
console.log('pads seen', await g.run('navigator.getGamepads().filter(Boolean).length'), 'focus', await g.focus());
await g.shot('home', 0.5);
await g.sleep(3000);
for (let i = 0; i < 6 && /present|Close|OK|Thanks|Yay/i.test(await g.focus()); i++) { await push('A'); await g.sleep(2500); console.log('  gift step, focus', (await g.focus()).slice(0, 50), '| text', (await g.text()).slice(0, 60)); await g.shot('gift' + i, 0.4); }
pushes = 0;
// Open the map by pad: walk focus with the d-pad until it sits on "Change place", then A.
await g.click('button', 'Change place'); // the home screen is hard to cross by pad blind: open by click, drive the map by pad
console.log('map open (by click)', await g.run(mapUp), 'pushes so far', pushes);
await g.shot('map', 0.5);
const startPushes = pushes;
// Walk the focus to Seaside.
let got = false;
for (let i = 0; i < 40; i++) {
  const f = await g.focus();
  if (/Seaside/.test(f)) { got = true; break; }
  await push(i % 8 < 6 ? 'right' : 'down');
  if (i % 4 === 3) console.log('  focus', await g.focus());
}
console.log('focus reached Seaside', got, 'pushes to move', pushes - startPushes, 'focus', await g.focus());
await push('A'); await g.sleep(1500);
console.log('card for', await g.run("document.querySelector('.wwm-go')?.getAttribute('data-dr-place')"), 'pushes', pushes);
await g.shot('card', 0.5);
await push('B'); await g.sleep(1200);
console.log('B once: card up', await g.run("!!document.querySelector('.wwm-go')"), 'map up', await g.run(mapUp));
await push('B'); await g.sleep(2500);
console.log('B twice: map up', await g.run(mapUp), 'focus', (await g.focus()).slice(0, 40), 'area', await g.run(area));
await g.shot('closed', 0.5);
await g.click('button', 'Change place'); await g.sleep(3500);
await push('A'); await g.sleep(1500); await push('A'); await g.sleep(5000);
console.log('arrived area', await g.run(area), 'total pushes', pushes, 'errors', JSON.stringify(g.errors));
await g.shot('arrived', 0.5);
if (players === 2) {
  // second player's pad: open the map again and close it with B
  await g.click('button', 'Change place'); await g.sleep(3500);
  console.log('map up again', await g.run(mapUp));
  await push('B'); await g.sleep(1500);
  console.log('after B on pad 2: map up', await g.run(mapUp), 'area', await g.run(area));
}
await g.close();
