#!/usr/bin/env node
// The driver as a small command line, for people and scripts (docs/playtest.md).
//   node scripts/playtest/cli.mjs serve <place or item> [--port 8798]     (stays open: the one browser)
//   node scripts/playtest/cli.mjs look | hold w 800 | press e | turn left 45 | click "Keep exploring" | clickat 480 300 | state | stop
//   (the judge's own: idle 90000 | place x z)
// `state` is the judge's view, never the player's.
import { createServer } from 'node:http';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame, describeLook } from './game.mjs';
import { itemById } from './items.mjs';

async function serve(place, port, out) {
  mkdirSync(out, { recursive: true });
  const item = itemById(place);
  const game = await openGame(item ? { place: item.place, item } : { place });
  let n = 0;
  let queue = Promise.resolve();
  const answer = async ([cmd, ...args]) => {
    const t0 = Date.now();
    if (cmd === 'hold') await game.hold(args[0], Number(args[1]));
    else if (cmd === 'press') await game.press(args[0]);
    else if (cmd === 'turn') await game.turn(args[0], Number(args[1]));
    else if (cmd === 'click') { if (!(await game.click(args.join(' ')))) return `no button "${args.join(' ')}" to click`; }
    else if (cmd === 'clickat') await game.clickAt(Number(args[0]), Number(args[1]));
    else if (cmd === 'idle') await game.idle(Number(args[0]));
    else if (cmd === 'place') await game.place(Number(args[0]), Number(args[1]));
    else if (cmd === 'route') return JSON.stringify(await game.route(Number(args[0]), Number(args[1])));
    else if (cmd === 'state') return JSON.stringify(await game.state());
    else if (cmd === 'where') { const s = await game.state(); return JSON.stringify({ cat: s.cat, view: s.view, story: s.story, job: s.job, index: s.index, aim: s.aim, errands: s.errands, holding: s.holding }); }
    else if (cmd === 'stop') { setTimeout(() => game.close().then(() => process.exit(0)), 50); return 'stopped'; }
    else if (cmd !== 'look') return `unknown command ${cmd}`;
    const t1 = Date.now();
    const look = await game.look();
    const file = join(out, `look-${String(++n).padStart(3, '0')}.jpg`);
    writeFileSync(file, look.jpeg);
    look.before.forEach((b, i) => writeFileSync(file.replace('.jpg', `-${i}.jpg`), b));
    return `PICTURE: ${file} (action ${t1 - t0} ms, look ${Date.now() - t1} ms)\n\n${describeLook(look)}`;
  };
  createServer((req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8'); // plain text: an error that echoes the request is never read as a page
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const argv = JSON.parse(decodeURIComponent((req.url ?? '/').slice(1)) || '[]');
    queue = queue.then(() => answer(argv)).then((text) => res.end(text), (e) => res.end(`error: ${e.message}`));
  }).listen(port, '127.0.0.1', () => console.log(`ready: ${place} on port ${port}, pictures in ${out}`));
}

async function main(argv) {
  const i = argv.indexOf('--port');
  const port = i >= 0 ? Number(argv.splice(i, 2)[1]) : 8798;
  if (argv[0] === 'serve') return serve(argv[1], port, argv[2] ?? join('playtest-out', 'cli'));
  const res = await fetch(`http://127.0.0.1:${port}/${encodeURIComponent(JSON.stringify(argv))}`);
  console.log(await res.text());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
}
