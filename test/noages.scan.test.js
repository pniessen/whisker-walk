import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// The repository is public: the owner's children's ages and school grades stay out of it (CLAUDE.md).
// The pattern takes ANY child's age, so it gives none away, and it is built from pieces so this file
// does not trip itself. Write "a young reader" or "two children" instead of a number.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const words = ['four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
const age = `(?:1[0-6]|[4-9]|${words.join('|')})`;
const ordinal = ['(?:[1-9]|1[0-2])(?:st|nd|rd|th)', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'].join('|');
const yr = '(?:year|yr)s?';
const old = '(?:olds?\\b|of age)';
const one = `${age}(?![\\w.:-])`; // a whole number or word, not a coordinate, a time or part of a name
const bad = new RegExp(
  [
    `\\b${age}[- ]{0,2}${yr}[- ]{0,2}${old}`,
    `\\b${age}\\s*(?:yo|y/o)\\b`,
    `\\baged\\s+${one}`,
    `\\bages?\\s+(?:of\\s+)?${age}\\s*(?:and|&|,)\\s*${one}`,
    `\\b(?:girl|boy|daughter|son|play-?tester)s?\\s*(?:\\(|,|\\bis\\b|\\bof\\b|\\baged\\b)?\\s*${one}`,
    `\\b(?:kids|children|players|readers)\\s+(?:are|aged)\\s+${one}`,
    `\\b(?:players|kids|children|readers|girls|boys)\\s*\\(\\s*${age}\\s*(?:and|&|,)\\s*${one}`,
    `\\bchild of ${age} reads`,
    `\\b(?:${ordinal})[- ]grade`,
    `\\b(?:in|school) grade\\s+\\d`,
    `\\b(?:[4-9]|1[0-6])th birthday`,
  ].join('|'),
  'i',
);

/** A line without its comment or quote marker, so a statement wrapped over two lines reads as one. */
const bare = (/** @type {string} */ line) => line.replace(/^\s*(?:\/\/|\*|#|>|--)?\s*/, '').trimEnd();

/** The line numbers (from 1) of the statements in a text, wrapped ones included. */
function hits(/** @type {string} */ text) {
  const lines = text.split('\n');
  return lines.flatMap((line, i) => {
    if (bad.test(line)) return [i + 1];
    const next = lines[i + 1];
    if (next === undefined || bad.test(next)) return [];
    return bad.test(`${bare(line)} ${bare(next)}`) ? [i + 1] : [];
  });
}

describe('no children ages in the repo', () => {
  it('catches the wordings, whatever the number', () => {
    const [a, b] = ['7', 'thirteen']; // sample numbers only
    const y = ['year', 'old'];
    const caught = [
      `a ${a}-${y.join('-')}`, `an ${b} ${y.join(' ')}`, `for ${a} to ${b} ${y.join(' ')}s`, `${a} ${y[0]}s of age`,
      `aged ${a}`, `ages ${a} and ${b}`, `the girl (${a})`, `a boy of ${b}`, `the son ${a},`, `the daughter is ${b},`,
      `the kids are ${a} and ${b}`, `the playtester (${a}, who)`, `text a child of ${a} reads`,
      `${a}th grade`, `${'seventh'}-${'grade'}r`, `her ${a}th ${'birth'}day`,
      `// slow enough for a ${a}\n// ${y.join(' ')} to watch`,
      `// a game for ${b}-${y[0]}-\n// ${y[1]}s`,
      `the two players (${a} and\n${b}) as small surprises`, `the readers (${b} and ${a})`,
    ];
    expect(caught.filter((s) => hits(s).length === 0)).toEqual([]);
    const fine = ['Ages 6 and up', 'ages 6+', 'a ramp (grade 1 in 4)', 'steepest grade 0.34', `a child of ${a} is 1.2 m`, 'at age 0', 'const BOY = PT(-7.5, 12);', 'a 100-year-old oak', 'the two players (2 and 3)', 'the players (the two, and more)'];
    expect(fine.filter((s) => hits(s).length > 0)).toEqual([]);
  });

  it('finds no ages or grades in any tracked text file', () => {
    const out = execFileSync('git', ['ls-files', '-z'], { cwd: root, maxBuffer: 64 * 1024 * 1024 }).toString();
    const found = [];
    for (const f of out.split('\0').filter(Boolean)) {
      if (/\.(png|jpe?g|gif|webp|ico|glb|gltf|mp3|ogg|wav|woff2?|pdf|zip|bin|mp4)$/i.test(f)) continue;
      let text;
      try { text = readFileSync(join(root, f), 'utf8'); } catch { continue; }
      if (text.includes('\0')) continue;
      for (const n of hits(text)) found.push(`${f}:${n}`);
    }
    expect(found).toEqual([]);
  }, 120_000);
});

describe('no birthday dates in the repo', () => {
  // A gift event's id once ended in a child's birthday. Only the made-up year below may follow the prefix.
  const dated = new RegExp(['bday', '-(?!2000)\\d{4}'].join(''));

  it('catches a dated id and passes the made-up one', () => {
    expect(dated.test(['bday', '1999-01-01'].join('-'))).toBe(true);
    expect(['bday-2000-01-01', 'bday-party', 'bday-candles'].filter((s) => dated.test(s))).toEqual([]);
  });

  it('finds none in any tracked file', () => {
    let found = '';
    try {
      found = execFileSync('git', ['grep', '-nIP', dated.source], { cwd: root }).toString();
    } catch (e) {
      if (/** @type {{ status?: number }} */ (e).status !== 1) throw e; // 1: no match
    }
    expect(found).toBe('');
  });
});
