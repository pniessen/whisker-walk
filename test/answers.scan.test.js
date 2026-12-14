import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readSource } from './helpers/readsrc.js';

// Every-press-answers scan (docs/superpowers/specs/2026-12-12-every-press-answers-design.md, section 3.2 (b)). It reads the doors a press
// goes through (the walk's own E prompts, the starred errands, the place stories) and finds each act by its shape: a prompt kind branch,
// or a prompt line (`text: 'E — …'`). An act answers when its block (up to the next act, at most 40 lines; a named `run:` one level into its
// function) calls answer() or a function marked /** @answers */.
//
// SLICE 3: still REPORT-ONLY (slice 4 flips it). The offender count is printed and written to docs/press-answers-list.md by hand; this test
// does not fail on an offender. Slice 3 did not change the scan itself; docs/press-answers-list.md lists what it cannot see. A stale allowlist entry (test/answers.allow.json) does fail: the list only shrinks.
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

  it('report: prints the offenders (slice 3, report-only: this does not fail on one)', () => {
    console.info(`press answers: ${acts.length} acts in ${doorFiles().length} doors, ${offenders.length} without an answer`);
    for (const o of offenders) console.info(`  ${o.file}:${o.line} ${o.act}`);
    expect(offenders).toBeDefined();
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
