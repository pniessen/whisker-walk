// Lays the first-view pictures out as before/<view>-<size>.png and after/<view>-<size>.png (node tools/verify/polder-first-arrange.mjs).
import { mkdirSync, copyFileSync } from 'node:fs';

const root = 'tools/verify/polder-first-view-pics';
mkdirSync(`${root}/after`, { recursive: true });
for (const v of ['v1-arrival', 'v3-entry-mid', 'v4-bend', 'v6-close', 'v7-close-cat']) {
  copyFileSync(`${root}/before/1280x800/${v}.png`, `${root}/before/${v}-1280x800.png`);
  copyFileSync(`${root}/b390/390x844/${v}.png`, `${root}/before/${v}-390x844.png`);
  copyFileSync(`${root}/a1280/1280x800/${v}.png`, `${root}/after/${v}-1280x800.png`);
  copyFileSync(`${root}/a390/390x844/${v}.png`, `${root}/after/${v}-390x844.png`);
}
