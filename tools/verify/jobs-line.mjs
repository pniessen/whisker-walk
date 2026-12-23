#!/usr/bin/env node
// The top of the screen while a light job is open (Pirate Cove, Night Market): the job card (left) and the story line (middle) must not overlap.
//   node tools/verify/jobs-line.mjs --dist /tmp/jl-after --tag after [--players 1|2]   (pictures go to tools/verify/jobs-line-pics, gitignored)
// Prints, per size, the boxes of the visible text at the top of the screen and whether any two overlap.
import { writeFileSync, mkdirSync } from 'node:fs';
import { openGame } from '../../scripts/playtest/game.mjs';
import { itemById } from '../../scripts/playtest/items.mjs';
import { RECIPES as PC } from '../../src/jobs/places/piratecove.js';
import { RECIPES as NM } from '../../src/jobs/places/nightmarket.js';

const arg = (n, f) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : f; };
const dist = arg('--dist', 'dist'), tag = arg('--tag', 'now'), players = Number(arg('--players', '1'));
const OUT = new URL('./jobs-line-pics/', import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
const SIZES = [[1366, 768], [1280, 720], [1180, 820], [960, 600], [852, 393]];
const PADS = `(() => { const pads = []; const mk = (index) => ({ id: 'Pad (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }); pads.push(mk(0)); pads.push(mk(1)); Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => { for (const p of pads) p.timestamp = performance.now(); return pads.slice(); } }); window.addEventListener('load', () => setTimeout(() => { for (const p of pads) { const ev = new Event('gamepadconnected'); ev.gamepad = p; window.dispatchEvent(ev); } }, 400)); window.__press = (i, b, ms = 250) => { pads[i].buttons[b].pressed = true; pads[i].buttons[b].value = 1; setTimeout(() => { pads[i].buttons[b].pressed = false; pads[i].buttons[b].value = 0; }, ms); }; })();`;
const BOXES = `(() => { const out = []; for (const el of document.querySelectorAll('#hud *')) { if (el.children.length) continue; const t = (el.textContent || '').trim(); if (!t) continue; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.1 || r.width < 2 || r.top > 260) continue; let p = el, hid = false; while (p && p !== document.body) { const c = getComputedStyle(p); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.1) hid = true; p = p.parentElement; } if (hid) continue; out.push({ t: t.slice(0, 50), l: Math.round(r.left), r: Math.round(r.right), tp: Math.round(r.top), b: Math.round(r.bottom) }); } return out; })()`;
let bad = 0;
for (const id of ['piratecove-kite', 'nightmarket-parcel']) {
  for (const [w, h] of SIZES) {
    const game = await openGame({ place: itemById(id).place, item: itemById(id), dist, size: { w, h }, init: players === 2 ? PADS : '' });
    try {
      if (players === 2) { await game.run('window.__press(1, 0, 400)'); await game.idle(2000); }
      await game.press('Escape'); await game.idle(500); // (the arrival card shut)
      const a = [...PC, ...NM].find((r) => r.id === id).cast[0].at, d = Math.hypot(a.x, a.z) || 1;
      await game.place(a.x - (a.x / d) * 2.5, a.z - (a.z / d) * 2.5); await game.idle(5000); // the story's line is up
      await game.press('e'); await game.skip(id, 0); await game.idle(2500); // the job opens
      const st = await game.state();
      const boxes = await game.run(BOXES);
      const hits = [];
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; if (a.l < b.r && b.l < a.r && a.tp < b.b && b.tp < a.b) hits.push(`${a.t} X ${b.t}`); }
      if (hits.length) bad++;
      writeFileSync(`${OUT}${tag}-${id.split('-')[0]}-${players}p-${w}x${h}.jpg`, await game.shot());
      console.log(`${tag} ${id} ${players}p ${w}x${h} job=${JSON.stringify(st.job)?.slice(0, 40)} ${hits.length ? 'OVERLAP: ' + hits.join(' ; ') : 'clear'} [${boxes.map((b) => b.t.slice(0, 22)).join(' | ')}]`);
    } finally { await game.close(); }
  }
}
process.exit(bad ? 1 : 0);
