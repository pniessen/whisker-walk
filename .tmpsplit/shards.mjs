import { spawnSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
const out = '.tmpsplit/shards.log';
writeFileSync(out, `start ${new Date().toISOString()}\n`);
for (let i = 3; i <= 8; i++) {
  const r = spawnSync('npx', ['vitest', 'run', '--maxWorkers=6', `--shard=${i}/8`, '--testTimeout=180000', '--reporter=dot', '--silent=true'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const lines = `${r.stdout}\n${r.stderr}`.split('\n').filter((l) => / FAIL |Test Files|Tests {2}|Duration|Error:/.test(l)).map((l) => l.replace(/\x1b\[[0-9;]*m/g, '').slice(0, 200));
  appendFileSync(out, `SHARD ${i} exit ${r.status}\n${lines.join('\n')}\n`);
}
appendFileSync(out, 'ALL DONE\n');
