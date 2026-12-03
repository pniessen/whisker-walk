// Import-cycle ratchet for src/**/*.js (static imports only; a dynamic import() is a lazy edge, not a cycle).
//
//   npm run cycles              fail if a file is in an import cycle that the baseline does not know
//   npm run cycles -- --write   rewrite the baseline from the current tree
//
// A cycle matters here because a module that reads an imported binding while it loads (a top-level const built
// from another module's export) breaks when the load order shifts. The baseline (scripts/importcycles-baseline.json)
// lists each strongly connected group of files that import each other today. A group may shrink or split; a file
// that is in no baselined group may not join a cycle, and a baselined group may not take in a new file.
// To break one: move the shared helper down into a module both sides import (docs/file-splitting.md, "Import cycles").
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const defaultRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = 'scripts/importcycles-baseline.json';
const STATIC = /(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm;

function srcFiles(root) {
  const r = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'src'], { cwd: root, encoding: 'utf8' });
  return r.stdout.split('\n').filter((f) => f.endsWith('.js'));
}

/** The static import graph: file -> Set of files it imports (repo-relative, only files that exist). */
export function importGraph(root = defaultRoot, files = srcFiles(root)) {
  const known = new Set(files);
  /** @type {Record<string, Set<string>>} */
  const g = {};
  for (const f of files) {
    g[f] = new Set();
    const text = readFileSync(join(root, f), 'utf8');
    for (const m of text.matchAll(STATIC)) {
      let to = normalize(join(dirname(f), m[1] ?? m[2]));
      if (!known.has(to) && known.has(to + '.js')) to += '.js';
      if (known.has(to) && to !== f) g[f].add(to);
    }
  }
  return g;
}

/** The groups of two or more files that import each other (Tarjan), each sorted; groups sorted by their first file. */
export function cycles(g) {
  let idx = 0;
  const stack = [];
  const on = new Set();
  const ix = {};
  const low = {};
  const out = [];
  function visit(v) {
    ix[v] = low[v] = idx++;
    stack.push(v);
    on.add(v);
    for (const w of g[v]) {
      if (!(w in ix)) { visit(w); low[v] = Math.min(low[v], low[w]); }
      else if (on.has(w)) low[v] = Math.min(low[v], ix[w]);
    }
    if (low[v] === ix[v]) {
      const group = [];
      let w;
      do { w = stack.pop(); on.delete(w); group.push(w); } while (w !== v);
      if (group.length > 1) out.push(group.sort());
    }
  }
  for (const f of Object.keys(g)) if (!(f in ix)) visit(f);
  return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

/** The files in a cycle now that the baseline does not allow: in no baselined group, or in a group that took in a file. */
export function newCycleFiles(current, baseline) {
  const bad = [];
  for (const group of current) {
    const home = baseline.find((b) => group.every((f) => b.includes(f)));
    if (!home) bad.push(...group);
  }
  return bad;
}

export function check(root = defaultRoot) {
  const now = cycles(importGraph(root));
  const path = join(root, BASELINE);
  const baseline = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : [];
  return { now, baseline, bad: newCycleFiles(now, baseline) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { now, baseline, bad } = check();
  if (process.argv.includes('--write')) {
    writeFileSync(join(defaultRoot, BASELINE), JSON.stringify(now, null, 2) + '\n');
    console.log(`import cycles baseline written: ${now.length} group(s), ${now.flat().length} file(s)`);
  } else if (bad.length) {
    console.error('import cycles: a new cycle among these files (break it, do not raise the baseline):');
    for (const f of bad) console.error('  ' + f);
    process.exit(1);
  } else {
    const same = now.flat().length === baseline.flat().length;
    console.log(`import cycles ok: ${now.length} group(s), ${now.flat().length} file(s)` + (same ? '' : ' - fewer than the baseline, run with --write to lock in'));
  }
}
