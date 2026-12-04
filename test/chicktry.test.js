// TRIAL ONLY (docs/trials/chick-hop.md): the prototype chick's rules, against the game's real jump rule and the real Farm.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createChickSim, STEPS, PUDDLES, START, RULES } from '../src/dev/chicksim.js';
import { bestPerch } from '../src/climbing.js';

stubCanvasDocument();
const { build } = await import('../src/world/farm.js');
const area = build(new THREE.Scene());
const solids = area.colliders.slice();
const by = Object.fromEntries(STEPS.map((s) => [s.id, s]));
const on = (id) => ({ x: by[id].x, z: by[id].z, on: id });
const at = (x, z) => ({ x, z, on: null });
const run = (sim, cat) => { const out = sim.call(cat); let n = 0; while (sim.busy && n++ < 2000) sim.step(1 / 30); expect(sim.busy).toBe(false); return out; };
const chickAt = (x, z) => createChickSim({ solids, start: { x, z } });

describe('the trial chick', () => {
  it('hops the chain, and flaps down from too tall', () => {
    const sim = chickAt(-5.8, 1);
    for (const id of ['A', 'B', 'C', 'D']) { expect(run(sim, on(id))).toBe('hop'); expect(sim.chick.on).toBe(id); }
    expect(sim.chick.y).toBe(1);
    const dead = chickAt(-5.8, -1.3);
    run(dead, on('E')); run(dead, on('F'));
    expect(run(dead, on('G'))).toBe('flap');
    expect(dead.chick.on).toBe(null);
    expect(run(chickAt(-5.8, 1), on('B'))).toBe('flap');
  });
  it('shows why it will not come', () => {
    const sim = chickAt(START.x, START.z);
    expect(run(sim, at(-9.9, 2))).toBe('water');
    expect(run(chickAt(-12.5, 5), at(-12.5, 2.5))).toBe('wood');
    expect(run(chickAt(START.x, START.z), at(-3, 6))).toBe('lost');
    const gap = chickAt(-5.8, 1);
    run(gap, on('A'));
    expect(run(gap, on('C'))).toBe('gap');
    expect(gap.chick.on).toBe('A');
  });
  it('can be brought home from the start, round the puddle and the hurdle', () => {
    const sim = chickAt(START.x, START.z);
    expect(run(sim, at(-7.2, 5))).toBe('come');
    expect(run(sim, at(-6, 2.4))).toBe('come');
    expect(run(sim, at(-5.8, 1))).toBe('come');
  });
  it('never stuck: from every reachable state it gets to the top and down, and never into water or a solid', () => {
    const cats = [...STEPS.map((s) => on(s.id))];
    for (let x = -13.5; x <= -4; x += 0.7) for (let z = -3.5; z <= 7; z += 0.7) if (!STEPS.some((s) => Math.hypot(x - s.x, z - s.z) < 0.55)) cats.push(at(x, z));
    const key = (c) => `${c.on ?? ''}|${Math.round(c.x * 4)}|${Math.round(c.z * 4)}`;
    const nodes = new Map(), edges = new Map(), outs = {};
    const start = { x: START.x, z: START.z, on: null };
    nodes.set(key(start), start);
    const todo = [key(start)];
    while (todo.length) {
      const k = todo.pop(), c = nodes.get(k);
      edges.set(k, new Set());
      for (const cat of cats) {
        const sim = chickAt(c.x, c.z);
        Object.assign(sim.chick, { on: c.on, y: c.on ? by[c.on].h : 0 });
        const out = run(sim, cat);
        outs[out] = (outs[out] ?? 0) + 1;
        const n = { x: sim.chick.x, z: sim.chick.z, on: sim.chick.on };
        if (!n.on) {
          expect(PUDDLES.some((p) => Math.hypot(n.x - p.x, n.z - p.z) < p.r - 0.02)).toBe(false);
          expect(solids.some((s) => Math.hypot(n.x - s.x, n.z - s.z) < s.r - 0.02)).toBe(false);
        }
        const nk = key(n);
        edges.get(k).add(nk);
        if (!nodes.has(nk)) { nodes.set(nk, n); todo.push(nk); }
      }
      expect(nodes.size).toBeLessThan(6000);
    }
    const canReach = (goal) => {
      const good = new Set([...nodes].filter(([, n]) => goal(n)).map(([k]) => k));
      for (let grew = true; grew;) { grew = false; for (const [k, to] of edges) if (!good.has(k) && [...to].some((t) => good.has(t))) { good.add(k); grew = true; } }
      return nodes.size - good.size;
    };
    console.log('chick states', nodes.size, 'answers', JSON.stringify(outs));
    expect(canReach((n) => n.on === 'D')).toBe(0);
    expect(canReach((n) => !n.on && Math.hypot(n.x + 5.8, n.z - 1) < 1.5)).toBe(0);
  }, 120000);
  it('steering: which step the real jump rule picks', () => {
    const perches = STEPS.map((s) => ({ x: s.x, z: s.z, y: s.h, kind: 'crate', id: s.id }));
    const all = [...area.perches, ...perches];
    const solid = [...solids, ...STEPS.map((s) => ({ x: s.x, z: s.z, r: 0.2 }))];
    const rows = [];
    for (const id of ['A', 'E']) {
      const got = {};
      for (let x = -11; x <= -5; x += 0.05) for (let z = -3.5; z <= 3; z += 0.05) {
        if (Math.hypot(x - by[id].x, z - by[id].z) >= 1.2 || solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.35)) continue;
        const p = bestPerch(all, { x, z }, 0, null)?.id ?? 'other';
        got[p] = (got[p] ?? 0) + 1;
      }
      const n = Object.values(got).reduce((a, b) => a + b, 0);
      rows.push(`from the ground within reach of ${id}: ${Object.entries(got).map(([k, v]) => `${k} ${Math.round((100 * v) / n)}%`).join(', ')}`);
    }
    for (const [from, to] of [['A', 'B'], ['B', 'C'], ['C', 'D'], ['E', 'F'], ['F', 'G']]) {
      const next = bestPerch(all, { x: by[from].x, z: by[from].z }, by[from].h, perches.find((p) => p.id === from));
      rows.push(`one press on ${from}: ${next?.id} (wanted ${to})`);
    }
    console.log(rows.join('\n'));
    expect(RULES.RISE).toBeGreaterThan(0.25);
  });
});
