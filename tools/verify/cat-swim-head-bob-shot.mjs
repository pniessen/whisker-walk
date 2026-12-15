// Photographs tools/verify/cat-swim-head-bob.html (before/after strips of the swimmer's head bob) into
// tools/verify/cat-swim-head-bob-pics/ (gitignored). It starts its own dev server and closes it again.
//   node tools/verify/cat-swim-head-bob-shot.mjs [--chrome <path>]
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';
import { spawn } from 'node:child_process';

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const chrome = arg('--chrome', pickChrome());
if (chrome === APP_CHROME) throw new Error('no headless shell: set WW_CHROME');
const server = await createServer({ server: { port: 5457, strictPort: false } });
await server.listen();
const url = `${server.resolvedUrls.local[0].replace(/\/$/, '')}${server.config.base.replace(/\/$/, '')}/tools/verify/cat-swim-head-bob.html`;
try {
  const args = ['scripts/record-page.mjs', '--url', url, '--out', resolve('tools/verify/cat-swim-head-bob-pics'), '--shots', 'tabby,bandana,digit', '--size', '1280x800', '--chrome', chrome];
  const code = await new Promise((done) => spawn(process.execPath, args, { stdio: 'inherit' }).on('close', done));
  if (code) process.exitCode = code;
} finally {
  await server.close();
}
