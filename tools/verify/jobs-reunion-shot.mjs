// Pictures of the finish scenes (jobs-reunion.html): starts a dev server, records each job, stops the server.
//   node tools/verify/jobs-reunion-shot.mjs woods-kitten:woods pines-egg:pines
import { spawnSync } from 'node:child_process';
import { createServer } from 'vite';

const jobs = process.argv.slice(2);
const server = await createServer({ server: { port: 5411, strictPort: false }, logLevel: 'warn' });
await server.listen();
const base = server.resolvedUrls.local[0];
const { spawn } = await import('node:child_process');
const run = (args) => new Promise((resolve) => spawn(process.execPath, args, { stdio: 'inherit' }).on('exit', resolve));
for (const arg of jobs) {
  const [job, area] = arg.split(':');
  await run(['scripts/record-page.mjs', '--url', `${base}tools/verify/jobs-reunion.html?job=${job}&area=${area}`, '--size', '960x540', '--out', `tools/verify/jobs-reunion-pics/${job}`, '--shots', 'a,b,c,later']);
}
await server.close();
