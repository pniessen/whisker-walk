// Photographs tools/verify/cat-trotskip.html (the happy trot-skip, today vs now) into tools/verify/cat-trotskip-pics/ (gitignored).
//   node tools/verify/cat-trotskip-shot.mjs      (it serves the page itself, and stops its server when done)
// Headless shell or $WW_CHROME only: never the installed Google Chrome.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { APP_CHROME, pickChrome } from '../../scripts/chromepath.mjs';

if (pickChrome() === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
const server = await createServer({ server: { port: 5437 } });
await server.listen();
try {
  const url = new URL('tools/verify/cat-trotskip.html', server.resolvedUrls.local[0]).href;
  const code = await new Promise((done) => spawn(process.execPath, [resolve('scripts/record-page.mjs'), '--url', url,
    '--out', resolve('tools/verify/cat-trotskip-pics'), '--shots', 'strip', '--size', '1730x914'], { stdio: 'inherit' }).on('exit', done));
  if (code) process.exitCode = code;
} finally {
  await server.close();
}
