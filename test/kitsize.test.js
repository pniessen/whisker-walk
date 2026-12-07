// A player's kit is kitten-sized (owner playtest 2026-12-06): her world scale is about the job kittens'.
import { describe, it, expect } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { roleScale } from '../src/catrole.js';
import { SIZE } from '../src/customcats.js';
import { houseLedgeGuards } from '../src/world/houseplan.js';

const within = (a, b, f) => Math.abs(a - b) / b <= f;

describe('a player kit beside the game\'s kittens', () => {
  const jobKittens = [
    ['woods', /who: 'kitten'[^\n]*?scale: ([0-9.]+)|scale: ([0-9.]+)[^\n]*?who: 'kitten'/, 'src/jobs/places/woods.js'],
    ['woods act', /'kitten', \(\) => standIn\(ctx, \{[^}]*scale: ([0-9.]+)/, 'src/jobs/places/woodsacts.js'],
    ['dock', /name: 'dock-kitten'|scale: ([0-9.]+)[^\n]*dock-kitten/, 'src/jobs/places/docksacts.js'],
    ['farm', /const KITTEN_SCALE = ([0-9.]+)/, 'src/jobs/places/farmacts.js'],
  ];
  const found = jobKittens.map(([name, re, file]) => {
    const m = readSource(file).match(re);
    const n = m && Number([...m].slice(1).find(Boolean));
    return [name, n];
  });
  it('finds the job kittens\' scales in source', () => {
    for (const [name, n] of found) expect(Number.isFinite(n) && n > 0.4 && n < 0.8, name).toBe(true);
  });
  it('a player kit at the builder\'s default size is within 15% of every job kitten', () => {
    const kit = roleScale('kit') * 1;
    for (const [name, n] of found) expect(within(kit, n, 0.15), `${name} ${n} vs ${kit}`).toBe(true);
  });
  it('even at the builder\'s smallest and largest she is still a small cat, and under an apprentice', () => {
    expect(roleScale('kit') * SIZE.MIN).toBeGreaterThan(0.45);
    expect(roleScale('kit') * SIZE.MAX).toBeLessThan(0.75);
    expect(roleScale('kit') * SIZE.MAX).toBeLessThan(roleScale('apprentice') * SIZE.MIN);
    expect(roleScale('apprentice')).toBeLessThan(1);
  });
});

describe('the Old House guards for a small kit', () => {
  it('guards build for a kit-sized cat', () => {
    const g = houseLedgeGuards(roleScale('kit') * SIZE.MIN);
    expect(g.scale).toBeLessThanOrEqual(0.55);
    expect(g.feet.length).toBeGreaterThan(0);
  });
});
