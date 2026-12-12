// Function-length ratchet for src/**/*.js.
//
//   npm run fnlength              fail if a function over the limit is new or has grown past the baseline
//   npm run fnlength -- --write   rewrite the baseline from the current tree
//
// Counted: all of src/ outside src/world/, plus the src/world/ files whose name contains live, life, living or sound
// (they hold frame-by-frame game logic; the rest of src/world/ builds scenery). A function over LIMIT lines there is hard to read, test and review (startWalk is one closure of about 2,800 lines).
// The baseline (scripts/fnlength-baseline.json) lists every function over the limit today with its length. A listed
// function may only shrink; a function not listed may not cross the limit. Lengths are physical lines, first to last.
// To shorten one: lift a block into a named helper or module (docs/file-splitting.md).
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as espree from 'espree';

export const LIMIT = 300;
const defaultRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = 'scripts/fnlength-baseline.json';
const FUNCS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

/** Whether a file under src/ is held to the limit. src/world/ scenery builders grow with every beauty pass by design,
 *  so they are not counted; the live world code (a file name with live, life, living or sound in it) is. */
export function isCounted(file) {
  if (!file.endsWith('.js')) return false;
  return !file.startsWith('src/world/') || /live|life|living|sound/.test(file.slice(file.lastIndexOf('/') + 1));
}

function srcFiles(root) {
  const r = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'src'], { cwd: root, encoding: 'utf8' });
  return r.stdout.split('\n').filter(isCounted);
}

/** A readable name for a function node from what it hangs off (declaration, variable, property, call argument). */
function nameOf(node, parent, enclosing) {
  if (node.id) return node.id.name;
  if (parent) {
    if (parent.type === 'VariableDeclarator' && parent.id.name) return parent.id.name;
    if ((parent.type === 'Property' || parent.type === 'MethodDefinition' || parent.type === 'PropertyDefinition') && parent.key) return parent.key.name ?? parent.key.value ?? '(computed)';
    if (parent.type === 'AssignmentExpression' && parent.left.type === 'MemberExpression' && parent.left.property) return parent.left.property.name ?? '(computed)';
    if (parent.type === 'ExportDefaultDeclaration') return 'default';
  }
  return `(anonymous in ${enclosing})`;
}

/** Every function in the source with its length in lines: [{ name, lines }], in source order. */
export function functionLengths(text) {
  const ast = espree.parse(text, { ecmaVersion: 'latest', sourceType: 'module', loc: true });
  const out = [];
  const walk = (node, parent, enclosing) => {
    if (!node || typeof node.type !== 'string') return;
    let here = enclosing;
    if (FUNCS.has(node.type)) {
      const name = nameOf(node, parent, enclosing);
      out.push({ name, lines: node.loc.end.line - node.loc.start.line + 1 });
      here = name;
    }
    for (const k of Object.keys(node)) {
      const v = node[k];
      if (Array.isArray(v)) for (const c of v) walk(c, node, here);
      else if (v && typeof v.type === 'string') walk(v, node, here);
    }
  };
  walk(ast, null, '(module)');
  return out;
}

/** Functions over the limit across the tree: { 'file::name': lines } (a repeated name gets #2, #3 in source order). */
export function longFunctions(root = defaultRoot, files = srcFiles(root), limit = LIMIT) {
  /** @type {Record<string, number>} */
  const res = {};
  for (const f of files) {
    const seen = {};
    for (const { name, lines } of functionLengths(readFileSync(join(root, f), 'utf8'))) {
      seen[name] = (seen[name] ?? 0) + 1;
      if (lines > limit) res[`${f}::${name}${seen[name] > 1 ? '#' + seen[name] : ''}`] = lines;
    }
  }
  return res;
}

/** What breaks the baseline: a function over the limit that is not listed, or a listed one that grew. */
export function overBaseline(now, baseline) {
  const bad = [];
  for (const [k, n] of Object.entries(now)) {
    if (!(k in baseline)) bad.push(`${k}: ${n} lines, over the ${LIMIT}-line limit and not in the baseline`);
    else if (n > baseline[k]) bad.push(`${k}: grew from ${baseline[k]} to ${n} lines`);
  }
  return bad;
}

export function check(root = defaultRoot) {
  const now = longFunctions(root);
  const path = join(root, BASELINE);
  const baseline = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  return { now, baseline, bad: overBaseline(now, baseline) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { now, baseline, bad } = check();
  const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  if (process.argv.includes('--write')) {
    const sorted = Object.fromEntries(Object.entries(now).sort(([a], [b]) => (a < b ? -1 : 1)));
    writeFileSync(join(defaultRoot, BASELINE), JSON.stringify(sorted, null, 2) + '\n');
    console.log(`function length baseline written: ${Object.keys(now).length} function(s) over ${LIMIT} lines`);
  } else if (bad.length) {
    console.error('function length: shorten these (lift a block into a helper; do not raise the baseline):');
    for (const b of bad) console.error('  ' + b);
    process.exit(1);
  } else {
    const less = total(now) < total(baseline) || Object.keys(now).length < Object.keys(baseline).length;
    console.log(`function length ok: ${Object.keys(now).length} function(s) over ${LIMIT} lines` + (less ? ' - shorter than the baseline, run with --write to lock in' : ''));
  }
}
