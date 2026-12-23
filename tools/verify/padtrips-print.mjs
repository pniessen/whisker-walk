// Prints the model's trips (test/worldwalk.padtrips.test.js with PADTRIPS=1): node tools/verify/padtrips-print.mjs
import { spawnSync } from 'node:child_process';
const r = spawnSync('npx', ['vitest', 'run', 'test/worldwalk.padtrips.test.js', '--reporter=dot'], { env: { ...process.env, PADTRIPS: '1' }, encoding: 'utf8' });
console.log((r.stdout + r.stderr).split('\n').filter((l) => /map|pad |slowest|list|Tests/.test(l)).join('\n'));
