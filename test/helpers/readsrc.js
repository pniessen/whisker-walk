// Source pins read a src file as text and assert on it. JSDoc type
// annotations (docs/typing-plan.md) must not change what those pins see, so
// readSource() returns the file with single-line annotation comments
// neutralised:
//   `/** @type {X} */ (expr)`  ->  `expr`   (cast wrapper parentheses dropped)
//   `/** @param {X} a */`, `/** @type {X} */` etc. are removed; a comment
//   alone on its line takes the whole line with it.
// Multi-line JSDoc blocks, plain comments and everything else are untouched,
// so a file with no annotation comments comes back byte-identical.
import { readFileSync, readdirSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
// One-line `/** @tag ... */` (the body may hold `*` but not `*/` or a newline).
const ANNOTATION = /\/\*\*[ \t]*@[A-Za-z]+(?:[^*\n]|\*(?!\/))*\*\/[ \t]?/g;
const MAX_CAST = 2000;

// Index of the `)` matching the `(` at `open`, or -1 (strings skipped).
function matchParen(text, open) {
  let depth = 0;
  const end = Math.min(text.length, open + MAX_CAST);
  for (let i = open; i < end; i++) {
    const c = text[i];
    if (c === '"' || c === "'" || c === '`') {
      for (i++; i < end && text[i] !== c; i++) if (text[i] === '\\') i++;
    } else if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return i;
  }
  return -1;
}

export function neutralise(text) {
  if (!text.includes('/**')) return text;
  let out = '';
  let last = 0;
  ANNOTATION.lastIndex = 0;
  let m;
  while ((m = ANNOTATION.exec(text))) {
    const start = m.index;
    if (start < last) continue; // inside a cast already consumed
    const after = start + m[0].length;
    const isType = /^\/\*\*[ \t]*@type\b/.test(m[0]);
    out += text.slice(last, start);
    last = after;
    if (isType && text[after] === '(') {
      const close = matchParen(text, after);
      if (close > 0) {
        // keep the cast's inner text, itself neutralised (casts can nest)
        out += neutralise(text.slice(after + 1, close));
        last = close + 1;
        ANNOTATION.lastIndex = last;
        continue;
      }
    }
    // A comment alone on its line takes the line with it.
    const lineStart = out.lastIndexOf('\n') + 1;
    const rest = /^[ \t]*\n/.exec(text.slice(after));
    if (rest && /^[ \t]*$/.test(out.slice(lineStart))) {
      out = out.slice(0, lineStart);
      last = after + rest[0].length;
    }
  }
  return out + text.slice(last);
}

// readSource('src/game/walk.js') -> the file's text, annotations neutralised.
// The path is relative to the repo root (a leading './' or '../src' is fine).
export function readSource(relPath) {
  const clean = relPath.replace(/^(\.\.\/|\.\/)+/, '');
  const text = neutralise(readFileSync(new URL(clean, ROOT), 'utf8'));
  if (clean === 'src/main.js') return withInitParts(text);
  return clean === 'src/game/walk.js' ? inlineWalkParts(text) : text;
}

// init() in main.js is wired in these modules too (src/boot/): each is a block lifted out unchanged, called from init() where it stood.
// A pin on main.js reads the wiring as it was, so the text of the lifted blocks follows main.js (same assertions, same strength).
export const INIT_PARTS = ['sound', 'controls', 'systems', 'lifecycle', 'guidance', 'device'].map((n) => `src/boot/${n}.js`);
function withInitParts(text) {
  return text + INIT_PARTS.map((f) => '\n' + neutralise(readFileSync(new URL(f, ROOT), 'utf8'))).join('');
}

// Engineering review F: startWalk's blocks live in these modules now (game/walk*.js), each a function lifted out
// unchanged and called from walk.js where the block used to stand. A pin on walk.js reads the walk as it was: every
// call is put back as the function's body (see inlineWalkParts), so the same assertion, with the same order of
// lines, runs against the same code. A new module split out of walk.js goes in this list.
export const WALK_PARTS = [
  'walkareas', 'walkbuild', 'walkcast', 'walkchat', 'walkcritters', 'walkdress', 'walkencounters', 'walklook',
  'walkprops', 'walkrival', 'walkself', 'walksession', 'walkstart',
];
const PART_FN = /^export function (\w+)\([^)]*\) \{\n([\s\S]*?)\n\}\n/gm;
export function inlineWalkParts(text) {
  // the constants and inert stand-ins (walkconsts.js) stood above the walk's exports
  const consts = neutralise(readFileSync(new URL('src/game/walkconsts.js', ROOT), 'utf8')).replace(/^import .*\n/gm, '').replace(/^export const /gm, 'const ');
  let out = text.replace(/^export \{ GETTING_READY_DELAY_MS/m, (m) => consts + '\n' + m) + WALK_FACTORIES.map(factoryText).join('');
  for (const part of WALK_PARTS) {
    const mod = neutralise(readFileSync(new URL(`src/game/${part}.js`, ROOT), 'utf8'));
    PART_FN.lastIndex = 0;
    let m;
    while ((m = PART_FN.exec(mod))) {
      const [, name, rawBody] = m;
      const body = rawBody
        .replace(/\n  return \[[^\]]*\];$/, '') // the helper's return line is the call's destructuring
        .replace(/session: getSession\(\)/g, 'session') // the shorthand `session`, read late: the session is built after the call
        .replace(/getSession\(\)/g, 'session');
      const call = new RegExp(`^[ \\t]*(?:(?:const|let) \\[[^\\]]*\\] = )?${name}\\([^;]*?\\);[ \\t]*\\n`, 'm');
      out = out.replace(call, () => body.replace(/^/gm, '  ') + '\n');
    }
  }
  return out;
}

// The lifecycle's own pieces were lifted out of createWalkLifecycle the same way (fnlength: createWalkLifecycle and startWalk were over 300 lines):
// each factory's body, unchanged but for the shared state (`counters.x` was the closure's `x`, `decor.mod` its `decorMod`), follows walk.js's text,
// with its imports and constants, and startWalk's two lifted blocks (walkstartextras.js) put back where they stood.
export const WALK_FACTORIES = ['walkskills', 'walkdecor', 'walkwait', 'walkstartfn', 'walkbank', 'walkon'];
function factoryText(name) {
  let mod = neutralise(readFileSync(new URL(`src/game/${name}.js`, ROOT), 'utf8'));
  if (name === 'walkstartfn') mod = withStartExtras(mod);
  const fn = /^export function \w+\(c\) \{\n(?:  const \{[^}]*\} = c;\n)?([\s\S]*?)\n  return [^\n]*;\n\}\n/m.exec(mod);
  if (!fn) throw new Error(`readsrc: no factory in src/game/${name}.js`);
  return ('\n' + mod.slice(0, fn.index) + fn[1] + '\n')
    .replace(/^export const /gm, 'const ')
    .replace(/\bcounters\.(walksStarted|failures)\b/g, '$1')
    .replace(/\bdecor\.mod\b/g, 'decorMod')
    .replace(/\bdecor\.load\(\)/g, 'loadHolidayDecor()');
}
function withStartExtras(startfn) {
  const ex = neutralise(readFileSync(new URL('src/game/walkstartextras.js', ROOT), 'utf8'));
  const shadows = /^export function setupDecalsAndShadows\(w\) \{\n  const \{[^}]*\} = w;\n([\s\S]*?)\n    return shadows;\n\}\n/m.exec(ex);
  const extras = /^export function attachSessionExtras\(c, w\) \{\n  const \{[^}]*\} = c;\n  const \{[^}]*\} = w;\n([\s\S]*?)\n\}\n/m.exec(ex);
  if (!shadows || !extras) throw new Error('readsrc: walkstartextras.js changed shape');
  return startfn
    .replace(/^    const shadows = setupDecalsAndShadows\(.*\);\n/m, () => shadows[1] + '\n')
    .replace(/^    attachSessionExtras\(c, .*\);\n/m, () => extras[1] + '\n');
}

// The home screen's source: createHomeBase is split across src/ui/homebase.js and the home*.js parts (state, flair, colony, cloud sheets, settings view,
// cards, nearby, moments, nav, menu, render) and the click handlers. Pins on its wiring read them together.
// The list is the folder's own home*.js files, so a new part is read by the pins without anyone remembering it (test/homefiles.test.js checks this).
export const HOME_FILES = readdirSync(new URL('src/ui/', ROOT)).filter((f) => /^home.*\.js$/.test(f)).map((f) => f.slice(0, -3)).sort();
export function readHome() {
  return HOME_FILES.map((f) => readSource(`src/ui/${f}.js`)).join('\n');
}
