// Photographs tools/verify/cat-look-up.html (the look up, before and after; hats and neck pieces) into
// tools/verify/cat-look-up-pics/ (gitignored). Starts its own Vite server and stops it.
//   node tools/verify/cat-look-up-shot.mjs
// Headless shell or $WW_CHROME only (scripts/record-page.mjs, scripts/chromepath.mjs).
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const OUT = resolve('tools/verify/cat-look-up-pics');
const server = await createServer({ server: { port: 5441 } });
await server.listen();
try {
  const url = `${server.resolvedUrls.local[0].replace(/\/$/, '')}/tools/verify/cat-look-up.html`;
  const code = await new Promise((done) => {
    spawn(process.execPath, [resolve('scripts/record-page.mjs'), '--url', url, '--out', OUT, '--shots', 'side,front,wear,wear2', '--size', '1280x800'], { stdio: 'inherit' }).on('exit', done);
  });
  if (code !== 0) process.exitCode = 1;
} finally {
  await server.close();
}
