import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readSource } from './helpers/readsrc.js';
import { WALK_KINDS } from '../src/answers/walkkinds.js';

// Every-press-answers scan (docs/superpowers/specs/2026-12-12-every-press-answers-design.md, section 3.2 (b)). It reads the doors a press
// goes through (the walk's own E prompts, the starred errands, the place stories) and finds each act by its shape: a prompt kind branch,
// or a prompt line (`text: 'E — …'`). An act answers when its block (up to the next act, at most 40 lines; a named `run:` one level into its
// function) calls answer() or a function marked /** @answers */.
//
// SLICE 4: FAIL MODE. An act with no answer fails unless test/answers.allow.json names it, with a written reason. The runtime net (src/answers,
// answerWalk) stays on in play as a safety net. docs/press-answers-list.md lists what the scan can and cannot see. A stale allowlist entry fails (the list only shrinks).
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const allow = JSON.parse(readFileSync(join(root, 'test/answers.allow.json'), 'utf8'));

const ANSWERS = /\banswer\w*\??\.?\(|\bsay\(|\bsharedAnswer\(|\banswered\(|@answers/;
const KIND = /s\.prompt\.kind === '([a-z-]+)'/;
const LINE = /^(?!\s*(\/\/|\*|\/\*\*)).*\btext: \S/; // a prompt line in code (not a comment or a type)
const RUN = /\brun: (?:\(\) => \{|\(\)=>\{)?\s*([A-Za-z_]\w*)\s*[,}]/;
const BLOCK = 40;

/** The doors: the walk's own prompts, the errands, and each place story's own file. */
export function doorFiles() {
  const files = ['src/game/interacthandle.js', 'src/game/starpress.js', 'src/errands/index.js'];
  const places = join(root, 'src/placestory');
  for (const place of readdirSync(places, { withFileTypes: true })) {
    if (place.isDirectory() && existsSync(join(places, place.name, 'index.js'))) files.push(`src/placestory/${place.name}/index.js`);
  }
  return files.sort();
}

/**
 * The acts in one file: { act, line, answered } per press. A block runs from its marker to the next marker (or BLOCK lines).
 * @param {string} rel @returns {{ file: string, act: string, line: number, answered: boolean }[]}
 */
export function scanFile(rel) {
  const text = readSource(rel);
  const lines = text.split('\n');
  const marks = [];
  lines.forEach((l, i) => {
    const k = KIND.exec(l);
    if (k) marks.push({ i, act: k[1] });
    else if (LINE.test(l)) marks.push({ i, act: (l.match(/text: ([^,}]*)/) ?? [])[1]?.trim() ?? 'E' });
  });
  return marks.map((m, n) => {
    const end = Math.min(lines.length, marks[n + 1]?.i ?? lines.length, m.i + BLOCK);
    let body = lines.slice(m.i, end).join('\n');
    const named = RUN.exec(body);
    if (named && !ANSWERS.test(body)) { // a named run: follow it one level, in the same file
      const at = lines.findIndex((l) => new RegExp(`function ${named[1]}\\(|const ${named[1]} = \\(`).test(l));
      if (at >= 0) body += '\n' + lines.slice(at, at + BLOCK).join('\n');
    }
    return { file: rel, act: m.act, line: m.i + 1, answered: ANSWERS.test(body) };
  });
}

describe('every-press-answers scan', () => {
  const acts = doorFiles().flatMap((f) => scanFile(f));
  const offenders = acts.filter((a) => !a.answered);

  it('finds the press acts in the doors', () => {
    expect(acts.length).toBeGreaterThan(0);
  });

  it('fails on an act with no answer that the allowlist does not excuse (slice 4: fail mode)', () => {
    const groups = Array.isArray(allow.groups) ? allow.groups : [];
    const excused = (/** @type {{ file: string, line: number }} */ o) => groups.some((g) => g.file === o.file && Object.keys(g.items ?? {}).some((loc) => String(o.line) === loc.split(':').pop()));
    const bad = offenders.filter((o) => !excused(o)).map((o) => `${o.file}:${o.line} ${o.act}`);
    expect(bad, 'every press answers, or is excused in test/answers.allow.json with a reason').toEqual([]);
  });

  it('every prompt kind the walk\'s own E reads is either a row in src/answers/walkkinds.js or answered where it is handled', () => {
    const handled = new Set(['tip', 'tip-gnome', 'quest-accept', 'quest-complete', 'clan-patrol', 'clan-bye', 'kitten', 'boop', 'star', 'story']); // answered in the branch by say(), or by the star press
    const kinds = scanFile('src/game/interacthandle.js').map((a) => a.act).filter((k) => !handled.has(k));
    const missing = kinds.filter((k) => !(k in WALK_KINDS));
    expect(missing, 'a new prompt kind needs a row in walkkinds.js').toEqual([]);
  });

  it('the errand starts and the job prompts answer: the touch start, the not-now, the job tags', () => {
    expect(readSource('src/errands/markerrand.js')).toMatch(/errandReact\(ctx, 'accept'/);
    expect(readSource('src/errands/race.js')).toMatch(/errandReact\(ctx, 'accept', \{ x: spot.x/);
    expect(readSource('src/errands/lendpaw.js')).toMatch(/errandReact\(ctx, 'accept'/);
    expect(readSource('src/errands/answer.js')).toMatch(/errandReact\(ctx, 'notyet'/);
    expect(readSource('src/jobs/lift.js')).toMatch(/ans: 'catch'/);
    expect(readSource('src/jobs/notice.js')).toMatch(/ans: 'help'/);
  });

  it('a stale allowlist entry fails (the list only shrinks)', () => {
    const groups = Array.isArray(allow.groups) ? allow.groups : [];
    const stale = [];
    for (const g of groups) {
      for (const [location, reason] of Object.entries(g.items ?? {})) {
        expect(reason, `${g.file} ${location}: a reason is written`).toBeTruthy();
        const hit = offenders.some((o) => o.file === g.file && String(o.line) === location.split(':').pop());
        if (!hit) stale.push(`${g.file}:${location}`);
      }
    }
    expect(stale).toEqual([]);
  });
}, 60000);
