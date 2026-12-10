// Pre-push check: refuses a push whose new lines or commit messages match the no-ages pattern.
// Reads git's pre-push lines ("<local ref> <local sha> <remote ref> <remote sha>") on stdin.
// Needs only node and git (no npm install). Run with --range A..B to check a range by hand.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { noAgesPattern } from './noages-patterns.mjs';

const ZERO = /^0+$/;
const git = (/** @type {string[]} */ args) => execFileSync('git', args, { maxBuffer: 256 * 1024 * 1024 }).toString();

/** @param {string} range @returns {string[]} */
export function findInRange(range) {
  /** @type {string[]} */
  const hits = [];
  const revs = range.split(' ');
  for (const msg of git(['log', '--format=%B%x00', ...revs]).split('\0')) {
    msg.split('\n').forEach((l) => { if (noAgesPattern.test(l)) hits.push(`commit message: ${l.trim().slice(0, 60)}`); });
  }
  let file = '';
  for (const l of git(['log', '-p', '-U0', '--format=', '--no-color', ...revs]).split('\n')) {
    if (l.startsWith('+++ ')) file = l.slice(6);
    else if (l.startsWith('+') && noAgesPattern.test(l)) hits.push(`${file}: ${l.slice(1, 61).trim()}`);
  }
  return hits;
}

/** @param {string} input pre-push stdin @returns {string[]} */
export function rangesFromPrePush(input) {
  /** @type {string[]} */
  const out = [];
  for (const line of input.split('\n').filter(Boolean)) {
    const [, local, , remote] = line.split(' ');
    if (!local || ZERO.test(local)) continue; // deleting a ref
    out.push(ZERO.test(remote || '0') ? `${local} --not --remotes` : `${remote}..${local}`);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const i = process.argv.indexOf('--range');
  const ranges = i > 0 ? [process.argv[i + 1]] : rangesFromPrePush(readFileSync(0, 'utf8'));
  const hits = ranges.flatMap((r) => {
    try { return findInRange(r); } catch { return []; } // unknown remote sha (not fetched): CI still checks
  });
  if (hits.length) {
    console.error('Push refused: a child\'s age or grade is in what you are pushing (the repo is public). Write "two children".');
    hits.slice(0, 20).forEach((h) => console.error('  ' + h));
    process.exit(1);
  }
}
