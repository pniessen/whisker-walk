// Packs dist-board/ (from `npm run build:board`) into whisker-walk.webapp.zip for the Board console; with --family,
// dist-board-family/ (from `npm run build:board-family`) into whisker-walk-family.webapp.zip, under the same app id
// (board.config.json), so the two replace each other on the console and share its Board saves.
// The console needs a touch model in every app; it comes from the developer portal (dev.board.fun) and is never
// committed: keep it at board-model.tflite in the repo root (gitignored) or point BOARD_MODEL at it.
// With --piecelab the bundle opens the read-only piece lab (src/board/piecelab.js): the console has no address bar, so
// its entry is a one-line page that goes to index.html?piecelab=1. It replaces the game until a normal pack is installed.
// Install with: board-connect install whisker-walk.webapp.zip --launch
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const FAMILY = process.argv.includes('--family');
const LAB = process.argv.includes('--piecelab');
const DIST = FAMILY ? 'dist-board-family' : 'dist-board';
const model = process.env.BOARD_MODEL || 'board-model.tflite';
if (!existsSync(`${DIST}/index.html`)) throw new Error(`no ${DIST}/index.html: run npm run build:board first`);
if (!FAMILY && !/connect-src [^;]*https:\/\/[^;]*wss:\/\//.test(readFileSync(`${DIST}/index.html`, 'utf8'))) throw new Error('the public Board build has no cloud origin in its connect-src: build it with .env.local in place (npm run build:board)');
if (!existsSync(model)) throw new Error(`no touch model at ${model}: download one from dev.board.fun (see this file)`);
copyFileSync(model, `${DIST}/model.tflite`);
const LAB_ENTRY = `${DIST}/piecelab.html`;
rmSync(LAB_ENTRY, { force: true }); // never left over in a normal pack
if (LAB) writeFileSync(LAB_ENTRY, '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=index.html?piecelab=1">\n');
execFileSync('npx', ['web-pack', DIST, '--package-id', 'io.github.pniessen.whiskerwalk', '--name', 'Whisker Walk', '--icon', 'icon-512.png', '-o', FAMILY ? 'whisker-walk-family.webapp.zip' : 'whisker-walk.webapp.zip', ...(LAB ? ['--entry', 'piecelab.html'] : [])], { stdio: 'inherit' });
