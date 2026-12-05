// TRIAL ONLY (docs/trials/chick-hop.md): the prototype chick's rules, against the game's real jump rule and the real Farm.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createChickSim, answerPose, besideGround, gesturePose, seatBy, STEPS, PUDDLES, START, RULES } from '../src/dev/chicksim.js';
import { bestPerch } from '../src/climbing.js';

stubCanvasDocument();
const { build } = await import('../src/world/farm.js');
const area = build(new THREE.Scene());
const solids = area.colliders.slice();
const by = Object.fromEntries(STEPS.map((s) => [s.id, s]));
const on = (id) => ({ x: by[id].x, z: by[id].z, on: id });
const at = (x, z) => ({ x, z, on: null });
let shown = 0; // seconds from the last call to the first frame of its reason
const WHY = ['gap', 'water', 'wood', 'lost'];
const run = (sim, cat) => {
  const out = sim.call(cat);
  expect(sim.answer).toBeGreaterThan(0); // every call is answered at once
  let n = 0, t = -1;
  while (sim.busy && n++ < 2000) { sim.step(1 / 30); if (t < 0 && WHY.includes(sim.act?.kind)) t = n / 30; }
  expect(sim.busy).toBe(false);
  expect(sim.gaveUp).toBe(0);
  shown = t;
  return out;
};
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
  it('answers when called while busy, and when already beside her', () => {
    const sim = chickAt(-5.8, 1);
    expect(sim.call(on('A'))).toBe('hop');
    for (let i = 0; i < 5; i++) sim.step(1 / 30); // mid-hop
    expect(sim.call(on('A'))).toBe('busy');
    expect(sim.answer).toBeGreaterThan(0);
    while (sim.busy) sim.step(1 / 30);
    expect(run(sim, on('A'))).toBe('here');
    expect(run(chickAt(-5.8, 1), at(-5.3, 1))).toBe('here');
    expect(Math.max(...[0.1, 0.17, 0.3].map((u) => answerPose(RULES.ANSWER - u).lift))).toBeGreaterThan(0.15);
  });
  it('sits beside her on a step, to one side as the camera sees it, and on the top', () => {
    for (const eye of [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: by.B.x + 3 * Math.sin(i), z: by.B.z + 3 * Math.cos(i) }))) {
      for (const yaw of [0, 1.5, 3, 4.5]) {
        const cat = { ...on('B'), yaw, eye };
        const p = seatBy(by.B, cat, by.A);
        expect(Math.hypot(p.x - by.B.x, p.z - by.B.z)).toBeCloseTo(RULES.SIT);
        const ex = eye.x - by.B.x, ez = eye.z - by.B.z;
        expect(Math.abs((p.x - by.B.x) * ez - (p.z - by.B.z) * ex) / Math.hypot(ex, ez)).toBeGreaterThan(0.2);
        expect((p.x - by.B.x) * ex + (p.z - by.B.z) * ez).toBeGreaterThan(-0.05); // never behind her
      }
    }
  });
  it('on the ground it never comes to rest in line behind her', () => {
    for (let i = 0; i < 16; i++) {
      const cat = { ...at(-5, 5), eye: { x: -5 + 5 * Math.sin(i * 0.4), z: 5 + 5 * Math.cos(i * 0.4) } };
      const sim = chickAt(-6.9, 5);
      const hidden = (c) => {
        const a = Math.atan2(c.x - cat.x, c.z - cat.z) - Math.atan2(cat.x - cat.eye.x, cat.z - cat.eye.z);
        return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < RULES.ASIDE - 0.2;
      };
      run(sim, cat);
      expect(hidden(sim.chick)).toBe(false);
      expect(run(sim, cat)).toBe('here');
      expect(hidden(besideGround(cat, { x: cat.x * 2 - cat.eye.x, z: cat.z * 2 - cat.eye.z }))).toBe(false);
    }
  });
  it('gap and water move the whole bird by more than half its height', () => {
    const tall = 0.19 * 2.4;
    for (const kind of ['gap', 'water']) {
      const all = Array.from({ length: 72 }, (_, i) => gesturePose(kind, i / 30));
      for (const key of ['fwd', 'lift']) {
        const v = all.map((p) => p[key]);
        if (key === 'fwd') expect(Math.max(...v) - Math.min(...v)).toBeGreaterThan(tall / 2);
        else expect(Math.max(...v)).toBeGreaterThan(tall / 2);
      }
      expect(Math.abs(gesturePose(kind, 2.4).fwd)).toBeLessThan(0.01); // and it ends where the rules have it
    }
  });
  it('can be brought home from the start, round the puddle and the hurdle', () => {
    const sim = chickAt(START.x, START.z);
    expect(run(sim, at(-7.2, 5))).toBe('come');
    expect(run(sim, at(-6, 2.4))).toBe('come');
    expect(run(sim, at(-5.8, 1))).toBe('come');
  });
  it('never stuck: from every reachable state it gets to the top and down, and never into water or a solid', () => {
    let worst = 0, late = 0, reasons = 0;
    const cats = [...STEPS.map((s) => on(s.id))]; // with the camera 3 m to +z of her (seatBy's default), and given to the ground rule too
    for (let x = -13.5; x <= -4; x += 0.7) for (let z = -3.5; z <= 7; z += 0.7) if (!STEPS.some((s) => Math.hypot(x - s.x, z - s.z) < 0.55)) cats.push({ ...at(x, z), eye: { x, z: z + 3 } });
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
        const far = Math.hypot(sim.chick.x - cat.x, sim.chick.z - cat.z);
        const out = run(sim, cat);
        if (shown >= 0 && far <= 3.5) { reasons++; worst = Math.max(worst, shown); if (shown > 1.5) late++; }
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
    console.log(`reasons from calls up to 3.5 m: ${reasons}, slowest starts at ${worst.toFixed(2)} s, over 1.5 s: ${late}`);
    expect(late).toBe(0);
    expect(canReach((n) => n.on === 'D')).toBe(0);
    expect(canReach((n) => !n.on && Math.hypot(n.x + 5.8, n.z - 1) < 1.5)).toBe(0);
  }, 120000);
  it('steering: which step the real jump rule picks', () => {
    const perches = STEPS.map((s) => ({ x: s.x, z: s.z, y: s.h, kind: 'crate', id: s.id }));
    const all = [...area.perches, ...perches];
    const solid = [...solids, ...STEPS.map((s) => ({ x: s.x, z: s.z, r: RULES.HALF }))];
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
    for (const [from, to] of [['A', 'B'], ['B', 'C'], ['C', 'D'], ['E', 'F'], ['F', 'G']]) {
      expect(bestPerch(all, { x: by[from].x, z: by[from].z }, by[from].h, perches.find((p) => p.id === from))?.id).toBe(to);
    }
  });
});
