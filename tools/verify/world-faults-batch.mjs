#!/usr/bin/env node
// Runs world-faults-walk.mjs for many worlds at once (one Chrome each, N at a time) and prints their logs.
//   node tools/verify/world-faults-batch.mjs <out-dir> <world,world,...> [views] [--placed] [--jobs=6] [--suffix=-after]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (/** @type {string} */ k, /** @type {string} */ d) => args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const [out, worlds, views = 'v1,v2,v3,v4,phone'] = args.filter((a) => !a.startsWith('--'));
const jobs = Number(opt('jobs', '6'));
mkdirSync(out, { recursive: true });
const queue = worlds.split(',');
const one = (/** @type {string} */ w) => new Promise((ok) => {
  const p = spawn('node', ['tools/verify/world-faults-walk.mjs', out, w, views, opt('suffix', ''), ...(args.includes('--placed') ? ['--placed'] : [])]);
  let log = '';
  const limit = setTimeout(() => { log += `\n${w}: stopped after ${opt('limit', '300')} s\n`; p.kill(); }, Number(opt('limit', '300')) * 1000); // a stuck walk never holds the batch
  p.stdout.on('data', (d) => { log += d; });
  p.stderr.on('data', (d) => { log += d; });
  p.on('close', () => { clearTimeout(limit); writeFileSync(join(out, `${w}${opt('suffix', '')}.log`), log); console.log(log.trim()); ok(null); });
});
await Promise.all(Array.from({ length: jobs }, async () => { while (queue.length) await one(/** @type {string} */ (queue.shift())); }));
