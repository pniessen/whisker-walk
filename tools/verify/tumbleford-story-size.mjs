// Prints what the Tumbleford story download is made of: every built file it needs beyond the start-up download, with its gzip size.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const man = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
const closure = (key, seen = new Set()) => {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const i of man[key]?.imports ?? []) closure(i, seen);
  return seen;
};
const start = new Set(Object.keys(man).filter((k) => man[k].isEntry).flatMap((k) => [...closure(k)]));
for (const key of closure('src/placestory/tumbleford/index.js')) {
  if (start.has(key)) continue;
  const file = man[key].file;
  console.log((gzipSync(readFileSync(`dist/${file}`)).length / 1000).toFixed(1).padStart(6), key, file);
}
