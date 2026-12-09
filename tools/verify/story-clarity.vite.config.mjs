// The dev server for the story and errand clarity check (tools/verify/story-clarity.mjs): the game's own config, plus one
// serve-time change so the check can hear which sounds a step plays: window.__ww also hands out the walk's audio object.
// Nothing in src/ is changed on disk, and this config is never used for a build.
//   node node_modules/vite/bin/vite.js --config tools/verify/story-clarity.vite.config.mjs --port 5263 --strictPort
import { defineConfig, mergeConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import base from '../../vite.config.js';

const MARK = 'window.__ww = {';
const hearAudio = {
  name: 'story-clarity-audio',
  apply: 'serve',
  transform(code, id) {
    if (!id.split('?')[0].endsWith('/src/main.js')) return null;
    if (!code.includes(MARK)) throw new Error('story-clarity: window.__ww is not where it was in src/main.js');
    return { code: code.replace(MARK, `${MARK} audio,`), map: null };
  },
};

export default defineConfig((env) => mergeConfig(typeof base === 'function' ? base(env) : base, {
  root: fileURLToPath(new URL('../..', import.meta.url)),
  plugins: [hearAudio],
  server: { hmr: false },
}));
