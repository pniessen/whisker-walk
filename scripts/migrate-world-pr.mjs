// Moves a world from the old layout (a line in each shared list) onto the new one (its own files: scripts/worldcards.mjs, docs/new-world.md).
//
//   node scripts/migrate-world-pr.mjs --branch <pr-branch> [--into DIR] [--onto REF]
//        for an OPEN world pull request made before the split: checks the branch out into a new worktree (DIR, default ../migrate-<branch>),
//        finds the world(s) it adds (their ?<id>=1 lines in src/devworlds.js), moves each one's lines out of the shared files into its own,
//        commits, merges origin/main (the shared files are then as the branch found them, so they merge without a conflict), rewrites
//        docs/editions.md, and commits the merge. It pushes nothing: read the result, run the gates, then push it to the pull request's branch.
//   node scripts/migrate-world-pr.mjs --id <id>[,<id>...] [--root DIR] [--dry]
//        the same move, in place, on a checkout that still has the old layout (it moved the worlds already on main, 2026-12-20).
//
// What moves, for a world that is reached with ?<id>=1 (its line in src/devworlds.js):
//   src/world/areas.js         its loader and AREA_ENTRY_MODULES lines           -> src/world/registry/<id>.js
//   src/devworlds.js           its switch line                                   -> (the registry file is the switch)
//   src/world/holidayspots.js  its WINTER_STRINGS entry and TREE_LIGHTS_NONE line -> src/world/winter/<id>.js
//   features/worlds.json       its row                                           -> features/worlds/<id>.json, "row"
//   features/editions.json     its world-<id> or place-<id> line                 -> the card's "edition"
//   test/worldmanifest.test.js its KNOWN_GAPS entry                              -> the card's "gaps"
//   src/coop/table.js          its COOP_READY line (a `true` line stays)         -> the card's "coop"
//   test/gorgelife.test.js     its id in the two lists of worlds with a life     -> the card's "life"
//   scripts/buildjson.mjs      its STAGED_AREAS row                              -> the card's "staged"
//   test/fixtures/area-budgets.json its row                                    -> the card's "budget" (when it has test/budgetworlds/<id>.js)
//   test/budget.test.js        its builder lines (a branch made before #1883)    -> test/budgetworlds/<id>.js
//   test/<id>.contract.test.js its read of features/worlds.json                  -> a read of its card's "row"
// Any other world only moves its manifest row. Anything that is not in the shape the generator writes stops it, and nothing is written.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { cardText, registryText, winterText } from './worldcards.mjs';

const cap = (/** @type {string} */ id) => id[0].toUpperCase() + id.slice(1);
const DELETED = '\u0000deleted';

/** The old manifest file's layout (scripts/manifest-from-today.mjs wrote it). */
const manifestText = (/** @type {object[]} */ rows) => `{\n  "worlds": [\n${rows.map((r) => `    ${JSON.stringify(r)}`).join(',\n\n')}\n  ]\n}\n`;

/** The start of the comment lines (`<indent>// ...`) right above the line that starts at `at`. */
function commentsAbove(/** @type {string} */ text, /** @type {number} */ at, indent = '  ') {
  let start = at;
  while (start > 0) {
    const prev = text.lastIndexOf('\n', start - 2) + 1;
    if (!text.slice(prev, start - 1).startsWith(`${indent}//`)) break;
    start = prev;
  }
  return start;
}
/** The text between `open` and the first `close` after it, as [from, to]; stops with a message when either is missing. */
function block(/** @type {string} */ text, /** @type {string} */ open, /** @type {string} */ close, /** @type {string} */ file) {
  const from = text.indexOf(open);
  if (from < 0) throw new Error(`${file}: cannot find \`${open}\``);
  const to = text.indexOf(close, from);
  if (to < 0) throw new Error(`${file}: cannot find the end of \`${open}\``);
  return [from, to + 1]; // (the last row's new line is inside)
}
/** The first match of `re` inside [from, to) of `text`, or null. */
function within(/** @type {string} */ text, /** @type {[number, number]} */ [from, to], /** @type {RegExp} */ re) {
  const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
  r.lastIndex = from;
  const m = r.exec(text);
  return m && m.index + m[0].length <= to ? m : null;
}
const cutOut = (/** @type {string} */ text, /** @type {number} */ from, /** @type {number} */ to) => text.slice(0, from) + text.slice(to);
const uncomment = (/** @type {string} */ lines) => lines.split('\n').filter(Boolean).map((l) => l.replace(/^ {2}\/\/ ?/, '// ')).join('\n');

/**
 * One world's move, as { edits: { path: text or DELETED }, creates: { path: text }, notes: string[] }. `read(path)` gives a file's text, `exists(path)` whether it is there.
 * @param {string} id @param {(p: string) => string} read @param {(p: string) => boolean} exists
 */
export function extractWorld(id, read, exists) {
  if (!/^[a-z]{3,20}$/.test(id)) throw new Error(`'${id}' is not a world id`);
  const C = cap(id);
  /** @type {Record<string, string>} */ const edits = {};
  const get = (/** @type {string} */ p) => edits[p] ?? read(p);
  /** @type {string[]} */ const notes = [];
  /** @type {Record<string, unknown>} */ const card = {};
  const cardPath = `features/worlds/${id}.json`;
  if (exists(cardPath)) throw new Error(`${cardPath} is already there: '${id}' is on the new layout`);

  // the manifest row
  const mtext = get('features/worlds.json');
  const rows = JSON.parse(mtext).worlds;
  if (manifestText(rows) !== mtext) throw new Error('features/worlds.json is not in the one-row-per-line layout: move this world by hand');
  const row = rows.find((/** @type {{ id: string }} */ r) => r.id === id);
  if (!row) throw new Error(`features/worlds.json: no row for '${id}'`);
  card.row = row;
  const rest = rows.filter((/** @type {{ id: string }} */ r) => r.id !== id);
  edits['features/worlds.json'] = rest.length ? manifestText(rest) : DELETED;
  notes.push(`features/worlds.json: row -> ${cardPath}`);

  const dev = get('src/devworlds.js');
  const sw = new RegExp(`^  ${id}: \\(/\\*\\* @type \\{URLSearchParams\\} \\*/ q\\) => q\\.get\\('${id}'\\) === '1',\\n`, 'm').exec(dev);
  /** @type {Record<string, string>} */ const creates = {};
  if (!sw) {
    creates[cardPath] = cardText(card);
    return { edits, creates, notes };
  }
  edits['src/devworlds.js'] = cutOut(dev, sw.index, sw.index + sw[0].length);
  notes.push('src/devworlds.js: switch line -> src/world/registry/' + id + '.js');

  // the loader and the entry modules
  let areas = get('src/world/areas.js');
  const load = new RegExp(`^  ${id}: \\(\\) => Promise\\.all\\(\\[import\\('\\./${id}\\.js'\\), import\\('\\./${id}stages\\.js'\\)\\.then\\(\\(s\\) => s\\.load${C}Stages\\(\\)\\)\\]\\)\\.then\\(\\(\\[w\\]\\) => own\\('${id}', w\\)\\),[^\\n]*\\n`, 'm').exec(areas);
  if (!load) throw new Error(`src/world/areas.js: '${id}' has no loader in the generator's shape (its world and its stages, then own()): move it by hand`);
  const top = commentsAbove(areas, load.index);
  const said = uncomment(areas.slice(top, load.index));
  areas = cutOut(areas, top, load.index + load[0].length);
  const entry = new RegExp(`^  ${id}: Object\\.freeze\\(\\['src/world/${id}\\.js'\\]\\),[^\\n]*\\n`, 'm').exec(areas);
  if (!entry) throw new Error(`src/world/areas.js: '${id}' has no AREA_ENTRY_MODULES line of just its own module: move it by hand`);
  edits['src/world/areas.js'] = cutOut(areas, entry.index, entry.index + entry[0].length);
  creates[`src/world/registry/${id}.js`] = registryText(id, said);
  notes.push(`src/world/areas.js: loader and entry modules -> src/world/registry/${id}.js`);

  // couch play: a solo world needs no line (coopReady is false without one); a `true` line stays in the table the game reads
  const coop = get('src/coop/table.js');
  const cl = new RegExp(`^  ${id}: (true|false),[^\\n]*\\n`, 'm').exec(coop);
  if (!cl) throw new Error(`src/coop/table.js: no COOP_READY line for '${id}'`);
  card.coop = cl[1] === 'true';
  if (!card.coop) edits['src/coop/table.js'] = cutOut(coop, cl.index, cl.index + cl[0].length);
  notes.push(`src/coop/table.js: ${card.coop ? 'its `true` line stays; ' : 'line -> '}the card's coop (${card.coop})`);

  // Winter Lights
  let spots = get('src/world/holidayspots.js');
  const wb = block(spots, 'export const WINTER_STRINGS = Object.freeze({', '\n});', 'src/world/holidayspots.js');
  const ws = within(spots, wb, new RegExp(`^  ${id}: Object\\.freeze\\(\\[\\n((?:    [^\\n]*\\n)*)  \\]\\),\\n`, 'm'));
  /** @type {string[]} */ const winter = [];
  if (ws) {
    const wtop = commentsAbove(spots, ws.index);
    winter.push(...(spots.slice(wtop, ws.index) ? [uncomment(spots.slice(wtop, ws.index))] : []), 'export const STRINGS = [', ws[1].replace(/^ {2}/gm, '').trimEnd(), '];');
    spots = cutOut(spots, wtop, ws.index + ws[0].length);
  }
  const tb = block(spots, 'export const TREE_LIGHTS_NONE = Object.freeze({', '\n});', 'src/world/holidayspots.js');
  const tn = within(spots, tb, new RegExp(`^  ${id}: ('(?:[^'\\\\\\n]|\\\\.)*'),\\n`, 'm'));
  if (tn) {
    winter.push(`export const TREE_LIGHTS_NONE = ${tn[1]};`);
    spots = cutOut(spots, tn.index, tn.index + tn[0].length);
  }
  if (winter.length) {
    edits['src/world/holidayspots.js'] = spots;
    creates[`src/world/winter/${id}.js`] = winterText(id, winter);
    notes.push(`src/world/holidayspots.js: ${[ws && 'WINTER_STRINGS', tn && 'TREE_LIGHTS_NONE'].filter(Boolean).join(' and ')} -> src/world/winter/${id}.js`);
  }

  // the editions line
  const ed = get('features/editions.json');
  const el = new RegExp(`^    (\\{"id":"(?:world|place)-${id}",[^\\n]*\\})(,?)\\n`, 'm').exec(ed);
  if (el) {
    card.edition = JSON.parse(el[1]);
    let next = cutOut(ed, el.index, el.index + el[0].length);
    if (!el[2]) next = next.slice(0, el.index - 2) + next.slice(el.index - 1); // it was the last line: the one before it loses its comma
    JSON.parse(next);
    edits['features/editions.json'] = next;
    notes.push(`features/editions.json: ${card.edition.id} -> the card's edition`);
  }

  // the manifest test's known gaps
  let mt = get('test/worldmanifest.test.js');
  const gb = block(mt, 'const KNOWN_GAPS = {\n', '\n};', 'test/worldmanifest.test.js');
  const gm = within(mt, gb, new RegExp(`^  ${id}: \\{[^\\n]*\\n((?: {4}[^\\n]*\\n)*?)  \\},\\n`, 'm'));
  if (gm) {
    /** @type {Record<string, string>} */ const gaps = {};
    const left = gm[1].replace(new RegExp(`(\\w+): (?:(DEVSWITCH|MAPSTEP)\\('${id}'\\)|'((?:[^'\\\\]|\\\\.)*)'),?`, 'g'), (_m, key, word, why) => {
      gaps[key] = word ? word.toLowerCase() : why.replace(/\\'/g, '\'');
      return '';
    });
    if (left.trim()) throw new Error(`test/worldmanifest.test.js: KNOWN_GAPS.${id} has a reason that is not DEVSWITCH, MAPSTEP or plain text: ${left.trim()}`);
    if (Object.keys(gaps).length) card.gaps = gaps;
    edits['test/worldmanifest.test.js'] = mt = cutOut(mt, gm.index, gm.index + gm[0].length);
    notes.push('test/worldmanifest.test.js: KNOWN_GAPS entry -> the card\'s gaps');
  }

  // the worlds with a life
  const gl = get('test/gorgelife.test.js');
  const lists = [...gl.matchAll(/^ *expect\(withLife\((?:true|false)\)\)\.toEqual\(\[[^\]]*\]\)/gm)];
  if (lists.length !== 2) throw new Error('test/gorgelife.test.js: cannot find the two withLife lists');
  card.life = lists[0][0].includes(`'${id}'`);
  let lifeText = gl;
  for (const m of lists.reverse()) {
    const fixed = m[0].replace(`'${id}', `, '').replace(`, '${id}'`, '');
    lifeText = lifeText.slice(0, /** @type {number} */ (m.index)) + fixed + lifeText.slice(/** @type {number} */ (m.index) + m[0].length);
  }
  if (lifeText !== gl) edits['test/gorgelife.test.js'] = lifeText;
  notes.push(`test/gorgelife.test.js: ${card.life ? 'its id in the lists' : 'not in the lists'} -> the card's life (${card.life})`);

  // the staged ceilings
  const bj = get('scripts/buildjson.mjs');
  const sr = new RegExp(`^  \\{ id: '${id}', label: '([^']*)', stageCeiling: (\\d+), totalCeiling: (\\d+), stages: \\[\\n((?: {4}\\[[^\\n]*\\n)+)  \\] \\},\\n`, 'm').exec(bj);
  if (sr) {
    const stages = sr[4].trimEnd().split('\n').map((line) => {
      const m = /^ {4}(\[.*\]),(?: \/\/ (.*))?$/.exec(line);
      if (!m) throw new Error(`scripts/buildjson.mjs: cannot read the stage line \`${line.trim()}\` of '${id}'`);
      const t = JSON.parse(m[1].replace(/'/g, '"'));
      return m[2] ? [...t, m[2]] : t;
    });
    card.staged = { label: sr[1], stageCeiling: Number(sr[2]), totalCeiling: Number(sr[3]), stages };
    edits['scripts/buildjson.mjs'] = cutOut(bj, sr.index, sr.index + sr[0].length);
    notes.push('scripts/buildjson.mjs: STAGED_AREAS row -> the card\'s staged');
  } else if (new RegExp(`\\{ id: '${id}',`).test(bj)) throw new Error(`scripts/buildjson.mjs: the STAGED_AREAS row of '${id}' is not in the generator's shape: move it by hand`);

  // the build counts
  const btext = get('test/fixtures/area-budgets.json');
  const data = JSON.parse(btext);
  if (`${JSON.stringify(data, null, 2)}\n` !== btext) throw new Error('test/fixtures/area-budgets.json is not in the layout scripts/recordbudgets.mjs writes');
  const brow = data.areas.find((/** @type {{ name: string }} */ r) => r.name === id);
  // its builder: a file of its own, test/budgetworlds/<id>.js (main since #1883), or, on a branch made before that, three lines and a map line in test/budget.test.js,
  // which move into that file (the layout #1883's generator writes)
  const own = `test/budgetworlds/${id}.js`;
  const bt = get('test/budget.test.js');
  const imp = new RegExp(`^const \\{ load${C}Stages \\} = await import\\('\\.\\./src/world/${id}stages\\.js'\\);\\n(await load${C}Stages\\(\\);[^\\n]*)\\nconst \\{ build: build${C} \\} = await import\\('\\.\\./src/world/${id}\\.js'\\);[^\\n]*\\n`, 'm').exec(bt);
  const use = new RegExp(`^  ${id}: build${C},\\n`, 'm').exec(bt);
  if (imp && use && !exists(own)) {
    const a = imp.index < use.index ? [use, imp] : [imp, use]; // the later cut first
    edits['test/budget.test.js'] = cutOut(cutOut(bt, a[0].index, a[0].index + a[0][0].length), a[1].index, a[1].index + a[1][0].length);
    creates[own] = `// ${id}'s entry in test/budget.test.js (one file per world, so two world pull requests never edit the same lines; scripts/newworld.mjs writes it).
const { load${C}Stages } = await import('../../src/world/${id}stages.js');
${imp[1]}
export { build } from '../../src/world/${id}.js';
`;
    notes.push(`test/budget.test.js: builder -> ${own}`);
  }
  if (brow && (exists(own) || creates[own])) {
    const { name, ...counts } = brow;
    card.budget = counts;
    edits['test/fixtures/area-budgets.json'] = `${JSON.stringify({ ...data, areas: data.areas.filter((/** @type {{ name: string }} */ r) => r !== brow) }, null, 2)}\n`;
    notes.push('test/fixtures/area-budgets.json: row -> the card\'s budget');
  } else if (brow) notes.push(`test/fixtures/area-budgets.json: '${id}' stays (it has no ${own})`);

  // the world's own contract test reads its row from the card now
  const contract = `test/${id}.contract.test.js`;
  if (exists(contract)) {
    const ct = get(contract);
    const fixed = ct
      .replace(new RegExp(`JSON\\.parse\\(readFileSync\\(new URL\\('\\.\\./features/worlds\\.json', import\\.meta\\.url\\), 'utf8'\\)\\)\\.worlds\\.find\\(\\((?:/\\*\\* @type \\{\\{ id: string \\}\\} \\*/ )?r\\) => r\\.id === '${id}'\\)`, 'g'),
        `JSON.parse(readFileSync(new URL('../features/worlds/${id}.json', import.meta.url), 'utf8')).row`)
      .replace(new RegExp(`JSON\\.parse\\(readSource\\('features/worlds\\.json'\\)\\)\\.worlds\\.find\\(\\((?:/\\*\\* @type \\{\\{ id: string \\}\\} \\*/ )?r\\) => r\\.id === '${id}'\\)`, 'g'),
        `JSON.parse(readSource('features/worlds/${id}.json')).row`);
    if (fixed.includes('features/worlds.json')) throw new Error(`${contract} reads features/worlds.json in a way this script does not know: change it to read features/worlds/${id}.json ("row") by hand`);
    if (fixed !== ct) { edits[contract] = fixed; notes.push(`${contract}: reads its row from the card`); }
  }

  creates[cardPath] = cardText(card);
  return { edits, creates, notes };
}

/** Moves several worlds one after the other, as one { edits, creates, notes }. */
export function extractWorlds(/** @type {string[]} */ ids, /** @type {(p: string) => string} */ read, /** @type {(p: string) => boolean} */ exists) {
  /** @type {Record<string, string>} */ const files = {};
  /** @type {string[]} */ const notes = [];
  const r = (/** @type {string} */ p) => { if (files[p] === DELETED) throw new Error(`${p} is gone`); return files[p] ?? read(p); };
  const e = (/** @type {string} */ p) => (p in files ? files[p] !== DELETED : exists(p));
  for (const id of ids) {
    const out = extractWorld(id, r, e);
    Object.assign(files, out.edits, out.creates);
    notes.push(...out.notes.map((n) => `${id}: ${n}`));
  }
  return { files, notes };
}

/** Writes the files under `root` (a DELETED one is removed). */
export function apply(/** @type {Record<string, string>} */ files, /** @type {string} */ root) {
  for (const [p, text] of Object.entries(files)) {
    const at = resolve(root, p);
    if (text === DELETED) { rmSync(at, { force: true }); continue; }
    mkdirSync(dirname(at), { recursive: true });
    writeFileSync(at, text);
  }
}

/** The worlds a branch adds: the ids of the ?<id>=1 lines its own commits add to src/devworlds.js. */
export function addedWorlds(/** @type {string} */ diff) {
  return [...diff.matchAll(/^\+ {2}([a-z]+): \(\/\*\* @type \{URLSearchParams\} \*\/ q\) => q\.get\('\1'\) === '1',$/gm)].map((m) => m[1]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (/** @type {string} */ k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const here = fileURLToPath(new URL('..', import.meta.url));
  const git = (/** @type {string} */ cwd, /** @type {string[]} */ a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  try {
    if (arg('branch')) {
      const branch = /** @type {string} */ (arg('branch'));
      const into = resolve(arg('into') ?? resolve(here, '..', `migrate-${branch.replace(/[^\w-]/g, '-')}`));
      if (existsSync(into)) throw new Error(`${into} is already there: pass --into another folder`);
      const onto = arg('onto') ?? 'origin/main'; // what the refreshed branch merges (another ref only to try it out before the split is on main)
      git(here, ['fetch', '--quiet', 'origin', 'main', branch]);
      git(here, ['worktree', 'add', '--quiet', '-b', `${branch}-split`, into, `origin/${branch}`]);
      const base = git(into, ['merge-base', 'HEAD', onto]);
      const ids = addedWorlds(git(into, ['diff', base, 'HEAD', '--', 'src/devworlds.js']));
      if (!ids.length) throw new Error(`${branch} adds no ?<id>=1 line to src/devworlds.js: no world to move`);
      const { files, notes } = extractWorlds(ids, (p) => readFileSync(resolve(into, p), 'utf8'), (p) => existsSync(resolve(into, p)));
      apply(files, into);
      git(into, ['checkout', base, '--', 'docs/editions.md']); // generated: rewritten after the merge
      console.log(notes.map((n) => `  ${n}`).join('\n'));
      const still = git(into, ['diff', '--name-only', base, '--', 'src/world/areas.js', 'src/devworlds.js', 'src/coop/table.js', 'src/world/holidayspots.js', 'features', 'docs/editions.md', 'test/worldmanifest.test.js', 'test/gorgelife.test.js', 'scripts/buildjson.mjs', 'test/fixtures/area-budgets.json', 'test/budget.test.js'])
        .split('\n').filter((f) => f && !f.startsWith('features/worlds/'));
      if (still.length) console.log(`still different from the merge base (these can conflict; check them): ${still.join(', ')}`);
      git(into, ['add', '-A']);
      git(into, ['commit', '--quiet', '-m', `Move ${ids.join(', ')} onto the per-world files (scripts/migrate-world-pr.mjs)`]);
      try { git(into, ['merge', '--no-edit', onto]); } catch {
        throw new Error(`the merge of ${onto} conflicts in ${into}: ${git(into, ['diff', '--name-only', '--diff-filter=U']).split('\n').join(', ')}. Resolve it there by hand.`);
      }
      execFileSync('node', ['scripts/editions.mjs', '--md'], { cwd: into, stdio: 'ignore' });
      if (git(into, ['status', '--porcelain'])) git(into, ['commit', '--quiet', '-am', 'Regenerate docs/editions.md']);
      console.log(`${branch}: moved ${ids.join(', ')} and merged ${onto} in ${into} (branch ${branch}-split). Run the gates there, then: git -C ${into} push origin HEAD:${branch}`);
    } else if (arg('id')) {
      const root = resolve(arg('root') ?? here);
      const { files, notes } = extractWorlds(/** @type {string} */ (arg('id')).split(','), (p) => readFileSync(resolve(root, p), 'utf8'), (p) => existsSync(resolve(root, p)));
      console.log(notes.join('\n'));
      if (!process.argv.includes('--dry')) apply(files, root);
    } else {
      console.error('usage: node scripts/migrate-world-pr.mjs --branch <pr-branch> [--into DIR] [--onto REF]\n       node scripts/migrate-world-pr.mjs --id <id>[,<id>...] [--root DIR] [--dry]');
      process.exit(2);
    }
  } catch (e) {
    console.error(`migrate-world-pr: ${/** @type {Error} */ (e).message}`);
    process.exit(1);
  }
}
