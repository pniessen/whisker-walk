#!/usr/bin/env node
// Writes every logo file the game ships from design/logo/svg (docs/logo.md):
//   public/icon.svg, favicon.svg, src/ui/logo-header.svg, ios/AppIcon.svg   (copies, adjusted)
//   public/icon-192.png, icon-512.png, icon-maskable-512.png, favicon-32.png and the iOS AppIcon-1024.png
// Uses the headless shell or Chrome (no packages). Usage: node scripts/make-icons.mjs [--chrome <path>]
import { mkdtempSync, readFileSync, rmSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pickChrome } from './chromepath.mjs';
import { runBrowser } from './browserclose.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const chromeAt = process.argv.indexOf('--chrome');
const CHROME = chromeAt > 0 ? process.argv[chromeAt + 1] : pickChrome();

const design = (p) => readFileSync(join(root, 'design/logo/svg', p), 'utf8');

/** The tile without its rounded corners: iOS and Android cut their own. @param {string} src */
export function squareSvg(src) {
  return src.replace(/ rx="112"/g, '');
}

// Android may cut a maskable icon to a circle of 80 percent: shrink the drawing into it, and let the ledge run on
// to the edges (unclipped, past the tile) so it does not end in mid-air.
/** @param {string} src */
export function maskableSvg(src) {
  const sq = squareSvg(src);
  const open = sq.indexOf('>', sq.indexOf('<svg')) + 1;
  const body = sq.slice(open, sq.lastIndexOf('</svg>'))
    .replace(' clip-path="url(#t)"', '')
    .replace(/M60,404 H452/g, 'M-120,404 H632');
  return `${sq.slice(0, open)}<rect width="512" height="512" fill="#1c2431"/><g transform="translate(51.2 51.2) scale(0.8)">${body}</g></svg>\n`;
}

/** The one-line header without its navy backing: it sits on the start screen's own colour. @param {string} src */
export function headerSvg(src) {
  return src.replace(/<rect x="[^"]*" y="[^"]*" width="[^"]*" height="[^"]*" fill="#1c2431"\/>\n/, '');
}

async function render(svgText, size, out, dir) {
  const html = join(dir, `${size}-${Math.random().toString(36).slice(2)}.html`);
  writeFileSync(html, `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svgText}`);
  const shot = join(dir, `shot-${size}-${out.length}.png`);
  const r = await runBrowser(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
    `--user-data-dir=${join(dir, 'profile')}`, `--window-size=${size},${size}`, `--screenshot=${shot}`, `file://${html}`], { stdio: ['ignore', 'ignore', 'pipe'] });
  if (!existsSync(shot)) throw new Error('Chrome failed: ' + r.stderr);
  copyFileSync(shot, out);
}

const icon = design('1-peekaboo/icon-512.svg');
const face = design('4-cat-in-the-a/icon-small.svg');
const appIcon = squareSvg(icon);
writeFileSync(join(root, 'public/icon.svg'), icon);
writeFileSync(join(root, 'public/favicon.svg'), face);
writeFileSync(join(root, 'src/ui/logo-header.svg'), headerSvg(design('1-peekaboo/header-navy.svg')));
writeFileSync(join(root, 'ios/AppIcon.svg'), appIcon);

const dir = mkdtempSync(join(tmpdir(), 'icons-'));
try {
  await render(icon, 192, join(root, 'public/icon-192.png'), dir);
  await render(icon, 512, join(root, 'public/icon-512.png'), dir);
  await render(maskableSvg(icon), 512, join(root, 'public/icon-maskable-512.png'), dir);
  await render(face, 32, join(root, 'public/favicon-32.png'), dir);
  await render(appIcon, 1024, join(root, 'ios/WhiskerWalk/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png'), dir);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
