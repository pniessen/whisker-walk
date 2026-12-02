// `any` ratchet: counts `any` type annotations in src/**/*.js and src/**/*.d.ts and fails if the
// total, or any single file's count, rises above scripts/any-baseline.json.
//
//   npm run anycheck              compare against the baseline (exit 1 on a rise)
//   npm run anycheck -- --write   record today's counts as the new baseline
//
// Counting rule: every match of /\bany\b/ that sits inside a `{...}` JSDoc type or a `.d.ts` type
// position is too hard to parse exactly, so we keep it simple: count each occurrence of the word
// `any` that is (a) inside curly braces on a JSDoc line (a line containing `@type`, `@param`,
// `@returns`, `@return`, `@typedef`, `@property`, `@prop`, `@template`, `@callback`, `@satisfies`
// or `@this`), or (b) in a .d.ts file, in code (not in a // or block comment line). So `{any}`,
// `{any[]}`, `{Record<string, any>}` and `Promise<any>` each count once per `any`. The JSDoc "any" type
// `*` (`{*}`, `{Array<*>}`, `{*[]}`) is `any` by another name and counts the same.
// A file with zero hits is omitted from perFile.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = join(root, 'scripts', 'any-baseline.json');
const STAR_TYPE = /(?:^|[<,|&(\s])\*(?=$|[>,|&)[\s])/g; // a bare `*` used as a type, not a comment marker
const TAG_TYPE = /@(?:type|param|returns?|typedef|property|prop|template|callback|satisfies|this)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g;
const JSDOC_TAG = /@(?:type|param|returns?|typedef|property|prop|template|callback|satisfies|this)\b/;

export function countAnyInText(text, isDts = false) {
  let n = 0;
  for (const line of text.split('\n')) {
    if (isDts) {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) continue;
      n += (line.match(/\bany\b/g) || []).length + (/^\s*(?:import|export)\b/.test(line) ? 0 : (line.match(STAR_TYPE) || []).length); // `import type * as X` is not a type
    } else if (JSDOC_TAG.test(line)) {
      for (const m of line.matchAll(/\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g)) n += (m[1].match(/\bany\b/g) || []).length;
      for (const m of line.matchAll(TAG_TYPE)) n += (m[1].match(STAR_TYPE) || []).length; // `*` only counts as a type right after a tag, never in `{ x: a * b }` code
    }
  }
  return n;
}

/** Returns human-readable failure messages (empty array = pass). */
export function compare(baseline, current) {
  const errors = [];
  const base = baseline.perFile || {};
  if (current.total > baseline.total) errors.push(`total any count rose: ${baseline.total} -> ${current.total}`);
  for (const [file, n] of Object.entries(current.perFile)) {
    const was = base[file] || 0;
    if (n > was) errors.push(`${file}: ${was} -> ${n}`);
  }
  return errors;
}

export function summarize(perFile) {
  const sorted = Object.fromEntries(Object.entries(perFile).filter(([, n]) => n > 0).sort(([a], [b]) => (a < b ? -1 : 1)));
  return { total: Object.values(sorted).reduce((a, b) => a + b, 0), perFile: sorted };
}

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|d\.ts)$/.test(e.name)) out.push(p);
  }
  return out;
}

export function scan(srcDir = join(root, 'src')) {
  const perFile = {};
  for (const f of walk(srcDir)) {
    perFile[relative(root, f).split('\\').join('/')] = countAnyInText(readFileSync(f, 'utf8'), f.endsWith('.d.ts'));
  }
  return summarize(perFile);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const current = scan();
  if (process.argv.includes('--write')) {
    writeFileSync(BASELINE, JSON.stringify(current, null, 2) + '\n');
    console.log(`any baseline written: ${current.total} in ${Object.keys(current.perFile).length} files`);
  } else if (!existsSync(BASELINE)) {
    console.error('no scripts/any-baseline.json; run with --write');
    process.exit(1);
  } else {
    const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'));
    const errors = compare(baseline, current);
    if (errors.length) {
      console.error('any ratchet failed:\n  ' + errors.join('\n  '));
      process.exit(1);
    }
    console.log(`any ratchet ok: ${current.total} (baseline ${baseline.total})${current.total < baseline.total ? ' - lower, run with --write to lock in' : ''}`);
  }
}
