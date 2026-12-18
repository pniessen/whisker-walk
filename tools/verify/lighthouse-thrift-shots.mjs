// LGT-2 before/after pictures: node tools/verify/lighthouse-thrift-shots.mjs <port>
// Needs `npx vite --port <port>` running. Pictures land in tools/verify/lighthouse-thrift-pics/ (gitignored).
import { spawnSync } from 'node:child_process';

const port = process.argv[2] || '5417';
for (const size of ['1280x800', '390x844']) {
  for (const hour of ['12', '18.5']) {
    for (const mode of ['before', 'after']) {
      const url = `http://localhost:${port}/tools/verify/verify-lighthouse.html?place=1&bare&hour=${hour}&size=${size}${mode === 'before' ? '&nothrift=1' : ''}`;
      const out = `tools/verify/lighthouse-thrift-pics/${mode}-${size}-h${hour}`;
      const r = spawnSync('node', ['scripts/record-page.mjs', '--url', url, '--out', out, '--size', size, '--shots', 'thrift_path,thrift_edge'], { encoding: 'utf8' });
      console.log(mode, size, hour, r.status, (r.stdout || '').split('\n').filter((l) => l.startsWith('shot')).join(' '));
    }
  }
}
