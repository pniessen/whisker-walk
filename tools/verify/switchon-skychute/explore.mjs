// A first look: into Skyreach with the switch on, where she starts, what the life holds.
import { open, sleep, where, enter } from './drive.mjs';
const q = process.argv[2] || '/?skyreach=1&skychute=1&tv=1';
const p = await open({ url: q, pads: 1, settings: { tv: true } });
try {
  await enter(p);
  await sleep(4000);
  console.log(JSON.stringify(await where(p)));
  await p.shot('explore-start');
  console.log(await p.ev(`Object.keys(window.__ww.session.areaLife || {}).join(',')`));
  console.log(await p.ev(`JSON.stringify({ yaw: window.__ww.player.yaw })`));
  console.log('fps', await p.ev(`new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); }; requestAnimationFrame(f); })`));
  console.log(await p.ev(`document.querySelector('#hud-prompt').outerHTML`));
  console.log(await p.ev(`JSON.stringify([...document.querySelectorAll('canvas')].map((c) => [c.width, c.height]))`));
} catch (e) { console.log('ERR', e.message); }
console.log('errors', JSON.stringify(p.errors));
await p.close();
