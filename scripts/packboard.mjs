// Packs dist-board/ (from `npm run build:board`) into whisker-walk.webapp.zip for the Board console; with --family,
// dist-board-family/ (from `npm run build:board-family`) into whisker-walk-family.webapp.zip, under the same app id
// (board.config.json), so the two replace each other on the console and share its Board saves.
// The console needs a touch model in every app; it comes from the developer portal (dev.board.fun) and is never
// committed: keep it at board-model.tflite in the repo root (gitignored) or point BOARD_MODEL at it.
// Install with: board-connect install whisker-walk.webapp.zip --launch
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const FAMILY = process.argv.includes('--family');
const DIST = FAMILY ? 'dist-board-family' : 'dist-board';
const model = process.env.BOARD_MODEL || 'board-model.tflite';
if (!existsSync(`${DIST}/index.html`)) throw new Error(`no ${DIST}/index.html: run npm run build:board first`);
if (!FAMILY && !/connect-src [^;]*https:\/\/[^;]*wss:\/\//.test(readFileSync(`${DIST}/index.html`, 'utf8'))) throw new Error('the public Board build has no cloud origin in its connect-src: build it with .env.local in place (npm run build:board)');
if (!existsSync(model)) throw new Error(`no touch model at ${model}: download one from dev.board.fun (see this file)`);
copyFileSync(model, `${DIST}/model.tflite`);
execFileSync('npx', ['web-pack', DIST, '--package-id', 'io.github.pniessen.whiskerwalk', '--name', 'Whisker Walk', '--icon', 'icon-512.png', '-o', FAMILY ? 'whisker-walk-family.webapp.zip' : 'whisker-walk.webapp.zip'], { stdio: 'inherit' });
