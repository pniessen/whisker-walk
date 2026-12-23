// Every story step has its words (play-test 2026-12-22: Lakefen's and the Savanna's steps had a goal and no line, and newcomers got lost).
// Each cue a story's cue() can return is an object literal with a `key`; this reads every place story's cue.js (and the area stories that go
// through areacues.js) and asks that each such object also carries `cueText`: what to do, to what, and where. A step built from a shared
// object (a spread) must carry `cueText` in the object itself too, so the words are seen where the step is written.
import { describe, it, expect } from 'vitest';
import { readdirSync, existsSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';

const ROOT = new URL('../', import.meta.url);
const STORIES = readdirSync(new URL('src/placestory/', ROOT), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(new URL(`src/placestory/${d.name}/cue.js`, ROOT)))
  .map((d) => `src/placestory/${d.name}/cue.js`);
const AREA_STORIES = ['src/world/snowvillecue.js', 'src/world/scentmeadowcue.js']; // (areacues.js: a story kept in a world area)

// The `{` that opens the object around `at`, and its `}` (strings skipped; cue files keep braces out of their strings).
function objectAround(text, at) {
  let depth = 0, open = -1;
  for (let i = at; i >= 0; i--) {
    const c = text[i];
    if (c === '}') depth++;
    else if (c === '{') { if (depth === 0) { open = i; break; } depth--; }
  }
  if (open < 0) return null;
  depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'" || c === '`') { for (i++; i < text.length && text[i] !== c; i++) if (text[i] === '\\') i++; }
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return text.slice(open, i + 1);
  }
  return null;
}

/** every object literal in the file with a `key` and a `goal` or `take` (a step), and whether it has cueText */
function steps(file) {
  const text = readSource(file).replace(/\/\*[\s\S]*?\*\//g, ' '); // (a step named in a comment is not a step)
  const out = [];
  for (const m of text.matchAll(/[{,]\s*key\s*[:,}]/g)) {
    const obj = objectAround(text, m.index);
    if (obj && /\b(goal|take)\b/.test(obj)) out.push({ obj, words: /\bcueText\b/.test(obj) }); // (a step marks a place; an event with a key is not one)
  }
  return out;
}

describe('every story step has its words (cueText)', () => {
  it('finds the stories', () => {
    expect(STORIES.length).toBeGreaterThan(40);
    for (const f of STORIES) expect(steps(f).length, `${f}: no step found`).toBeGreaterThan(0);
  });
  it.each([...STORIES, ...AREA_STORIES])('%s', (file) => {
    const missing = steps(file).filter((s) => !s.words).map((s) => s.obj.replace(/\s+/g, ' ').slice(0, 90));
    expect(missing, `${file}: steps with no cueText`).toEqual([]);
  });
});
