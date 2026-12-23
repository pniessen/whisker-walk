import { open, sleep, B } from './lib.mjs';
const p = await open({ url: process.argv[2] || '?tv=1' });
try {
  await sleep(9000);
  await p.tap(B.down); await sleep(500);
  await p.shot('explore-home');
  console.log(await p.focus());
  console.log(await p.ev(`[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.id+'|'+b.textContent.trim().slice(0,30)).join('\\n')`));
} finally { await p.close(); }
