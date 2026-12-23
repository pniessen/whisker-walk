// Item 1: controller only, 1280x800, ?tv=1. The whole journey twice (the second after gliding back to A), by the fake DualSense alone.
import { open, sleep, B, where, enter, measure, SPEED } from './drive.mjs';
import { check as chk } from './lib.mjs';
import { journey, backToA } from './journey.mjs';
const R = [];
const check = (n, ok, info) => chk(R, n, ok, info);
const q = process.argv[2] || '/?skyreach=1&skychute=1&tv=1';
const p = await open({ url: q, pads: 1, settings: { tv: true } });
const o = { i: 0, pos: () => where(p), press: (what) => p.tap(what === 'interact' ? B.square : B.cross, 0), shot: (n) => p.shot(n), check, tag: 'c1', swoopTest: true };
try {
  await enter(p);
  console.log('fps', await measure(p), 'slow', SPEED.slow);
  await sleep(3000);
  await p.shot('c1-0-start');
  await journey(p, o);
  await backToA(p, o);
  await journey(p, { ...o, tag: 'c1-again', swoopTest: false });
} catch (e) { console.log('ERR', e.stack); await p.shot('c1-err').catch(() => {}); console.log(JSON.stringify(await where(p).catch(() => null))); }
console.log(`${R.filter((r) => r.ok).length}/${R.length} passed`); console.log('errors', JSON.stringify(p.errors));
await p.close();
