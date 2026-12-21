// Shared by test/editions.test.js and scripts/editions.mjs: load features/editions.json and find, in src/, every
// feature switch the list must name. Pure functions: the caller passes `read(relPath)` and the file list.
//
// A "switch" is one of:
//   ?name           a URL parameter the game reads. Found three ways (comments and strings are not parsed, but the
//                   patterns are the only ways src/ reads the address bar today):
//                   1. a regex literal `[?&]name=`            (coopseam.js, splitflag.js, devquiet.js, ...)
//                   2. `new URLSearchParams(...).get('name')` or `.has('name')` in one expression
//                   3. `x = new URLSearchParams(...)` and then `x.get('name')` / `x.has('name')` in the same file
//                   and a fourth: each world in the registry, src/world/registry/<id>.js, is `?<id>` (src/devworlds.js reads ?<id>=1 for each)
//   build:NAME      a build-time constant declared in src/types/buildflags.d.ts (`declare const __BOARD__: boolean`)
// Settings keys are the keys of DEFAULTS in src/settings.js.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { cardEditions } from './worldcards.mjs';

export const EDITIONS = ['web', 'ios', 'android', 'board', 'family', 'swift'];
export const STATUSES = ['on', 'off', 'flag', 'na', 'differs', 'missing'];

/** features/editions.json alone: the lines no single world owns (docs/editions.md is made from these). */
export function loadCoreList(root) {
  return JSON.parse(readFileSync(join(root, 'features/editions.json'), 'utf8'));
}
/** The whole list: features/editions.json and, after it, each world card's line (features/worlds/<id>.json, "edition"; a world in the registry keeps its line there). */
export function loadList(root) {
  const core = loadCoreList(root);
  return { ...core, entries: [...core.entries, ...cardEditions(root)] };
}

export function listSrc(root, dir = 'src') {
  const out = [];
  for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...listSrc(root, rel));
    else if (e.name.endsWith('.js')) out.push(rel);
  }
  return out.sort();
}

const BRACKET = /\[\?&\](\w+)=/g;
const CHAINED = /new URLSearchParams\((?:[^()]|\([^()]*\))*\)\s*\.(?:get|has)\(\s*['"](\w+)['"]/g;
const ASSIGNED = /\b(\w+)\s*=\s*new URLSearchParams\(/g;

/** URL switches read in one file's text, as a Set of names. */
export function urlSwitchesIn(text) {
  const found = new Set();
  for (const m of text.matchAll(BRACKET)) found.add(m[1]);
  for (const m of text.matchAll(CHAINED)) found.add(m[1]);
  for (const m of text.matchAll(ASSIGNED)) {
    const use = new RegExp(`\\b${m[1]}\\.(?:get|has)\\(\\s*['"](\\w+)['"]`, 'g');
    for (const u of text.matchAll(use)) found.add(u[1]);
  }
  return found;
}

/** Every switch in src/: Map of token ('?name' or 'build:__X__') -> first file that reads it. */
export function scanSwitches(read, files) {
  const out = new Map();
  for (const f of files) {
    for (const n of urlSwitchesIn(read(f))) if (!out.has('?' + n)) out.set('?' + n, f);
  }
  for (const f of files) {
    const world = /^src\/world\/registry\/([a-z]+)\.js$/.exec(f)?.[1];
    if (world && !out.has('?' + world)) out.set('?' + world, f);
  }
  for (const m of read('src/types/buildflags.d.ts').matchAll(/declare const (__[A-Z_]+__)\s*:/g)) {
    out.set('build:' + m[1], 'src/types/buildflags.d.ts');
  }
  return out;
}

/** Keys of the DEFAULTS object in src/settings.js. */
export function settingKeys(read) {
  const text = read('src/settings.js');
  const body = /const DEFAULTS = \{([\s\S]*?)\n\};/.exec(text)?.[1] ?? '';
  return [...body.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]);
}

/** Problems with the list itself (shape only): an array of strings. */
export function shapeProblems(list) {
  const bad = [];
  const ids = new Set();
  for (const e of list.entries) {
    if (ids.has(e.id)) bad.push(`${e.id}: duplicate id`);
    ids.add(e.id);
    if (!e.desc) bad.push(`${e.id}: no desc`);
    for (const ed of EDITIONS) {
      if (!STATUSES.includes(e.status?.[ed])) bad.push(`${e.id}: no valid status for ${ed}`);
      if (e.status?.[ed] === 'differs' && !(e.why?.[ed] || '').trim()) bad.push(`${e.id}: "differs" for ${ed} has no why`);
    }
  }
  return bad;
}

/** Gap report: per edition, the entries that are 'missing' and the ones that are 'flag'. */
export function gaps(list) {
  const out = {};
  for (const ed of EDITIONS) {
    out[ed] = { missing: [], flag: [], differs: [] };
    for (const e of list.entries) {
      const s = e.status[ed];
      if (s === 'missing') out[ed].missing.push(e);
      else if (s === 'flag') out[ed].flag.push(e);
      else if (s === 'differs') out[ed].differs.push(e);
    }
  }
  return out;
}

/** The text of docs/editions.md from loadCoreList (generated; test/editions.test.js compares the committed file with it). The cards' lines are left out, so a new world never edits the page. */
export function markdown(list) {
  const g = gaps(list);
  return ['<!-- Generated by `npm run editions -- --md` from features/editions.json. Do not edit by hand. -->', '',
    '# One feature list for every edition', '',
    'Editions: web (public site), ios and android (WebView shells of the same code), board (console build), family (private build), swift (separate native app, `../whisker-walk-native`).',
    'The android shell is planned (PR #376), not on main yet: until it lands there is no Android build, and anything built for it follows web.',
    'Status: on | off | flag (off by default, behind a switch; ios/android have no address bar) | na | differs (see why) | missing (not built there yet).',
    'The tables are features/editions.json. A world in the registry keeps its own line on its card (`features/worlds/<id>.json`, "edition"), so a new world edits neither that file nor this page; `npm run editions` lists every line, the cards\' too.', '',
    '## Gaps', '', '| Edition | missing | flag-only | differs |', '|---|---|---|---|',
    ...EDITIONS.map((ed) => `| ${ed} | ${g[ed].missing.length} | ${g[ed].flag.length} | ${g[ed].differs.length} |`), '',
    '## All entries', '', `| id | switch (default) | ${EDITIONS.join(' | ')} |`, `|---|---|${EDITIONS.map(() => '---').join('|')}|`,
    ...list.entries.map((e) => `| ${e.id} | ${(e.switches ?? []).join(' ')}${e.default ? ` (${e.default})` : ''} | ${EDITIONS.map((ed) => e.status[ed] + (e.status[ed] === 'differs' ? ` (${e.why[ed]})` : '')).join(' | ')} |`), ''].join('\n');
}
