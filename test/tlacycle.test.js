// A module with a top-level await (the "under vitest, load the stage here" lines) must not be imported back, directly or
// further down, by what it awaits: each side then waits for the other for ever. Native modules deadlock on it; vite 8.2.0
// happened to let it through, and later vite does not, so the whole suite stalled with idle workers (2026-12, snowvillelight.js).
// The cure is the one for any cycle: move what the stage borrows down into a module that awaits nothing.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importGraph } from '../scripts/importcycles.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const graph = importGraph(ROOT);
const text = Object.fromEntries(Object.keys(graph).map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]));
const dynamic = (f, code) => [...code.matchAll(/\bimport\(\s*'(\.[^']+)'\s*\)/g)].map((m) => normalize(join(dirname(f), m[1])));

// every `loadX` / `startX` that holds dynamic imports (or calls another loader): name -> the modules it loads
const loaders = new Map();
for (const [f, src] of Object.entries(text)) {
  for (const m of src.matchAll(/^(?:export )?(?:const|(?:async )?function) ((?:load|start)\w+)(.*(?:\n[ \t}].*)*)/gm)) {
    loaders.set(m[1], { direct: dynamic(f, m[2]), calls: [...m[2].matchAll(/\b((?:load|start)\w+)\(/g)].map((x) => x[1]) });
  }
}
const loads = (name, seen = new Set()) => {
  const l = loaders.get(name);
  if (!l || seen.has(name)) return [];
  seen.add(name);
  return [...l.direct, ...l.calls.flatMap((c) => loads(c, seen))];
};

// file -> what its top-level awaits wait for
const awaited = new Map();
for (const [f, src] of Object.entries(text)) {
  for (const [line] of src.matchAll(/^(?:if \(.*?\) |(?:export )?(?:const|let) [^=]+= .*?)?await .*$/gm)) {
    const targets = [...dynamic(f, line), ...[...line.matchAll(/\b((?:load|start)\w+)\(/g)].flatMap((m) => loads(m[1]))];
    awaited.set(f, [...(awaited.get(f) ?? []), ...targets]);
  }
}

/** The chain from `file` through what it awaits back to itself, or null. */
function waitsOnItself(file) {
  const queue = awaited.get(file).map((t) => [file, t]);
  const seen = new Set();
  while (queue.length) {
    const chain = queue.shift();
    const at = chain[chain.length - 1];
    if (at === file) return chain;
    if (seen.has(at)) continue;
    seen.add(at);
    for (const next of [...(graph[at] ?? []), ...(awaited.get(at) ?? [])]) queue.push([...chain, next]);
  }
  return null;
}

describe('top-level await and import cycles', () => {
  it('reads what every top-level await waits for', () => {
    expect(awaited.size).toBeGreaterThan(0);
    for (const [file, targets] of awaited) expect(targets.length, file).toBeGreaterThan(0);
  });

  it('no module waits, through what it awaits, for itself', () => {
    const bad = [...awaited.keys()].map(waitsOnItself).filter(Boolean).map((chain) => chain.join(' -> '));
    expect(bad).toEqual([]);
  });
});
