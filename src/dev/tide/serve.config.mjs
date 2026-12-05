// TIDE TRIAL's own dev server: `npx vite --config src/dev/tide/serve.config.mjs`, then http://<this Mac>.local:5188/?tide=1&jobs=0 on the phone.
// A phone reaches this Mac over plain http, where browsers withhold crypto.randomUUID and the game stops at start-up; lanshim.js stands in for it.
// envDir is this folder, which has no .env file, so no cloud client is ever made. Nothing else uses this config; no build reads it.
import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import base from '../../../vite.config.js';

const here = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig((env) => mergeConfig(base(env), {
  root: fileURLToPath(new URL('../../..', import.meta.url)),
  envDir: here,
  server: { host: true, port: 5188, strictPort: true },
  plugins: [{
    name: 'tide-lan-shim',
    apply: 'serve',
    transformIndexHtml: () => [{ tag: 'script', attrs: { type: 'module', src: '/src/dev/tide/lanshim.js' }, injectTo: 'head-prepend' }],
  }],
}));
