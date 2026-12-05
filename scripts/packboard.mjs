// Packs dist-board/ (from `npm run build:board`) into whisker-walk.webapp.zip for the Board console.
// The console needs a touch model in every app; it comes from the developer portal (dev.board.fun) and is never
// committed: keep it at board-model.tflite in the repo root (gitignored) or point BOARD_MODEL at it.
// Install with: board-connect install whisker-walk.webapp.zip --launch
import { copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const DIST = 'dist-board';
const model = process.env.BOARD_MODEL || 'board-model.tflite';
if (!existsSync(`${DIST}/index.html`)) throw new Error(`no ${DIST}/index.html: run npm run build:board first`);
if (!existsSync(model)) throw new Error(`no touch model at ${model}: download one from dev.board.fun (see this file)`);
copyFileSync(model, `${DIST}/model.tflite`);
execFileSync('npx', ['web-pack', DIST, '--package-id', 'io.github.pniessen.whiskerwalk', '--name', 'Whisker Walk', '--icon', 'icon.svg', '-o', 'whisker-walk.webapp.zip'], { stdio: 'inherit' });
