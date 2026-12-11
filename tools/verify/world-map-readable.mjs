#!/usr/bin/env node
// Takes world-map-readable.html's pictures at every size, with a dev server on port 5199:
//   node tools/verify/world-map-readable.mjs before|after
// Pictures land in tools/verify/map-readable/<tag>/ (gitignored).
import { execFileSync } from 'node:child_process';

const tag = process.argv[2] === 'before' ? 'before' : 'after';
const shoot = (size, query, name, shots) => execFileSync('node', ['scripts/record-page.mjs', '--url', `http://localhost:5199/tools/verify/world-map-readable.html?${query}`,
  '--size', size, '--out', `tools/verify/map-readable/${tag}/${name}`, '--shots', shots], { stdio: 'inherit' });

for (const size of ['390x844', '1024x768', '1440x900']) {
  for (const save of ['fresh', 'nine']) shoot(size, `save=${save}`, `${size}-${save}`, 'rest,whole,point');
}
shoot('390x844', 'save=nine&style=board', 'board', 'rest,whole');
