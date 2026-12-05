// TRIAL ONLY (docs/trials/chick-hop.md): the prototype chick's rules, against the game's real jump rule and the real Farm.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createChickSim, answerPose, besideGround, gesturePose, seatBy, STEPS, PUDDLES, START, RULES, GESTURES } from '../src/dev/chicksim.js';
import { createNudge, nudgeYaw, inZone, project, edgeArrow, FINE } from '../src/dev/chickview.js';
import { SOUNDS, playSound } from '../src/dev/chicksound.js';
import { cameraOffset } from '../src/catcam.js';
import { CAT_LOOK_Y } from '../src/cat/model.js';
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
// where she can stand: the steps, and a grid over the yard with the camera 3 m to +z of her
const CATS = [...STEPS.map((s) => on(s.id))];
for (let x = -13.5; x <= -4; x += 0.7) for (let z = -3.5; z <= 7; z += 0.7) if (!STEPS.some((s) => Math.hypot(x - s.x, z - s.z) < 0.55)) CATS.push({ ...at(x, z), eye: { x, z: z + 3 } });
const stateKey = (c) => `${c.on ?? ''}|${Math.round(c.x * 4)}|${Math.round(c.z * 4)}`;
// Is there any run of calls from this state to one that passes `goal`? Best first: up on a step, then close to `near`.
function canGet(from, goal, near) {
  const todo = [{ x: from.x, z: from.z, on: from.on }], seen = new Set([stateKey(from)]);
  const worth = (n) => (n.on ? 100 : 0) - Math.hypot(n.x - near.x, n.z - near.z);
  while (todo.length) {
    todo.sort((a, b) => worth(a) - worth(b));
    const c = todo.pop();
    if (goal(c)) return true;
    for (const cat of CATS) {
      if (Math.hypot(cat.x - c.x, cat.z - c.z) > 4.5) continue;
      const sim = chickAt(c.x, c.z);
      Object.assign(sim.chick, { on: c.on, y: c.on ? by[c.on].h : 0 });
      sim.call(cat);
      for (let n = 0; sim.busy && n < 2000; n++) sim.step(1 / 30);
      const next = { x: sim.chick.x, z: sim.chick.z, on: sim.chick.on };
      if (goal(next)) return true;
      if (!seen.has(stateKey(next))) { seen.add(stateKey(next)); todo.push(next); }
    }
  }
  return false;
}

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
    while (sim.act?.kind !== 'hop') sim.step(1 / 30);
    sim.step(1 / 30); // mid-hop
    expect(sim.call(on('B'))).toBe('wait'); // in the air: planned when it lands, not dropped
    expect(sim.answer).toBeGreaterThan(0);
    while (sim.busy) sim.step(1 / 30);
    expect(sim.chick.on).toBe('B');
    expect(run(sim, on('B'))).toBe('here');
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
  it('every gesture moves the bird by more than its height (1.2x for wood, lost and here), and ends where it began', () => {
    const tall = 0.19 * 2.4;
    for (const kind of Object.keys(GESTURES)) {
      const all = Array.from({ length: 90 }, (_, i) => gesturePose(kind, i / 30));
      const span = (key) => { const v = all.map((p) => p[key]); return Math.max(...v) - Math.min(...v); };
      const travel = Math.max(span('fwd'), span('side'), span('lift'));
      expect(travel).toBeGreaterThan(['wood', 'lost', 'here'].includes(kind) ? tall * 1.2 : tall);
      for (const key of ['fwd', 'side', 'lift']) expect(Math.abs(gesturePose(kind, 2.45)[key])).toBeLessThan(0.01);
    }
  });
  const stepFor = (sim, s) => { for (let i = 0; i < Math.round(s * 30); i++) sim.step(1 / 30); };
  it('a new call cuts a gesture or a walk short', () => {
    const sim = chickAt(START.x, START.z);
    expect(sim.call(at(-3, 6))).toBe('lost');
    stepFor(sim, 0.5);
    expect(sim.act.kind).toBe('lost');
    expect(sim.call(at(-9.9, 5.2))).not.toBe('busy');
    sim.step(1 / 30);
    expect(sim.act?.kind).not.toBe('lost');
    const walking = chickAt(-5.8, 5);
    walking.call(at(-8, 5));
    stepFor(walking, 0.2);
    expect(walking.act.kind).toBe('walk');
    walking.call(at(-12, 7));
    walking.step(1 / 30);
    expect(walking.next.kind).toBe('lost');
  });
  it('calling again and again does not restart a gesture before its big movement is over', () => {
    for (const [kind, from, cat] of [['lost', [START.x, START.z], at(-3, 6)], ['wood', [-12.5, 5], at(-12.5, 2.5)], ['here', [-5.8, 1], at(-5.3, 1)]]) {
      const sim = chickAt(from[0], from[1]);
      sim.call(cat);
      let most = 0;
      for (let i = 0; i < 150; i++) {
        if (i % 15 === 0) sim.call(cat);
        sim.step(1 / 30);
        if (sim.act?.kind === kind) most = Math.max(most, sim.act.t);
      }
      expect(most).toBeGreaterThan(GESTURES[kind]);
    }
  });
  it('interrupted at any moment it still never sticks, and can still get to the top and home', () => {
    let seed = 7;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const cats = [...STEPS.map((s) => on(s.id)), ...STEPS.map((s) => on(s.id)), at(-5.8, 1), at(-9.9, 2), at(-12.5, 2.5), at(-3, 6), at(-7.2, 5), at(-8, 0), at(-11, 1)];
    const sim = chickAt(-5.8, 1);
    for (let i = 0; i < 3000; i++) {
      sim.call(cats[Math.floor(rnd() * cats.length)]);
      stepFor(sim, rnd() * rnd() * 3);
      const c = sim.chick;
      if (!c.on && sim.act?.kind !== 'hop' && sim.act?.kind !== 'flap') {
        expect(PUDDLES.some((p) => Math.hypot(c.x - p.x, c.z - p.z) < p.r - 0.02)).toBe(false);
        expect(solids.some((s) => Math.hypot(c.x - s.x, c.z - s.z) < s.r - 0.02)).toBe(false);
      }
      if (i % 100 === 99) { // wherever the muddle left it, mid-everything: it can still be led to the top, and home
        while (sim.busy) sim.step(1 / 30);
        expect(canGet(sim.chick, (n) => n.on === 'D', by.D), `top after call ${i}`).toBe(true);
        expect(canGet(sim.chick, (n) => !n.on && Math.hypot(n.x + 5.8, n.z - 1) < 1.5, { x: -5.8, z: 1 }), `home after call ${i}`).toBe(true);
      }
    }
    expect(sim.gaveUp).toBe(0);
  }, 120000);
  it('can be brought home from the start, round the puddle and the hurdle', () => {
    const sim = chickAt(START.x, START.z);
    expect(run(sim, at(-7.2, 5))).toBe('come');
    expect(run(sim, at(-6, 2.4))).toBe('come');
    expect(run(sim, at(-5.8, 1))).toBe('come');
  });
  it('never stuck: from every reachable state it gets to the top and down, and never into water or a solid', () => {
    let worst = 0, late = 0, reasons = 0;
    const cats = CATS, key = stateKey;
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
  // the game's own camera at the default zoom and pitch, as a plain rig
  const off = cameraOffset(0, 0.18, 4.5, 2.2);
  const rigs = [1024 / 768, 375 / 812].map((aspect) => ({ back: off.z, up: off.y, lookY: CAT_LOOK_Y, fov: 70, aspect }));
  it('the view sums agree with three.js', () => {
    for (const rig of rigs) {
      const cat = { x: 2, y: 0.5, z: -1 };
      const camera = new THREE.PerspectiveCamera(rig.fov, rig.aspect, 0.1, 300);
      camera.position.copy(cameraOffset(1.1, 0.18, 4.5, 2.2)).add(cat);
      camera.lookAt(cat.x, cat.y + rig.lookY, cat.z);
      camera.updateMatrixWorld();
      const p = { x: -1, y: 0.2, z: 0.5 };
      const v = new THREE.Vector3(p.x, p.y, p.z).project(camera);
      const mine = project(p, cat, 1.1, rig);
      expect(mine.x).toBeCloseTo(v.x, 5);
      expect(mine.y).toBeCloseTo(v.y, 5);
    }
  });
  it('turns the view so the chick is in it, from any side, at both screen shapes', () => {
    const cat = { x: 0, y: 0, z: 0 };
    for (const rig of rigs) {
      for (const far of [0.4, 0.7, 1.5, 2.5, 4, 6]) {
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const chick = { x: Math.sin(a) * far, y: 0, z: Math.cos(a) * far };
          const yaw = nudgeYaw(0, chick, cat, rig);
          expect(inZone(chick, cat, yaw, rig, FINE), `${far} m, ${i * 15} deg, aspect ${rig.aspect.toFixed(2)}`).toBe(true);
        }
      }
    }
  });
  it('turns past scenery that would hide the chick or the cat', () => {
    const rig = rigs[0], cat = { x: 0, y: 0, z: 0 }, chick = { x: 1.5, y: 0, z: 0 };
    expect(nudgeYaw(0, chick, cat, rig)).toBe(0);
    // a wall along z = 2: nothing on this side can be seen from beyond it
    const walled = { ...rig, clear: (a, b) => (a.z - 2) * (b.z - 2) > 0 };
    const yaw = nudgeYaw(0, chick, cat, walled);
    expect(yaw).not.toBe(0);
    expect(Math.cos(yaw) * rig.back).toBeLessThan(2);
    expect(inZone(chick, cat, yaw, walled, FINE)).toBe(true);
  });
  it('never turns the view while she walks, and gives it up once she turns it herself', () => {
    const rig = rigs[1], cat = { x: 0, y: 0, z: 0 }, chick = { x: 0, y: 0, z: 4 };
    const state = { yaw: 0, walking: false, busy: true, chick, cat, rig };
    const nudge = createNudge();
    nudge.call(0);
    expect(nudge.step(1 / 60, { ...state, walking: true })).toBe(null);
    const turned = nudge.step(1 / 60, state);
    expect(turned).not.toBe(null);
    expect(Math.abs(turned)).toBeLessThan(0.1); // eased, not a snap
    expect(nudge.step(1 / 60, { ...state, yaw: turned + 0.2 })).toBe(null);
    expect(nudge.step(1 / 60, { ...state, yaw: turned + 0.2 })).toBe(null);
    expect(nudge.on).toBe(false);
  });
  it('points at the screen edge only when the chick is not in the picture', () => {
    const rig = rigs[1], cat = { x: 0, y: 0, z: 0 };
    const arrow = (x, z) => edgeArrow(project({ x, y: 0.23, z }, cat, 0, rig), rig.aspect);
    expect(arrow(0.3, -1)).toBe(null);
    const left = arrow(-3, 0), right = arrow(3, 0);
    expect(left.x).toBeLessThan(0.5);
    expect(right.x).toBeGreaterThan(0.5);
    const behind = arrow(0.1, 7);
    expect(Math.sin(behind.angle)).toBeGreaterThan(0.8); // down
  });
  it('each answer has its own sound, and a muted game plays none', () => {
    expect(Object.keys(SOUNDS).sort()).toEqual(Object.keys(GESTURES).sort());
    // the pitch heard in each tenth of a second (0: nothing)
    const shape = (notes) => Array.from({ length: 24 }, (_, i) => {
      const t = i / 10 + 0.05;
      const n = notes.find(([from, , , len]) => t >= from && t < from + len);
      return n ? Math.log2(n[1] + ((n[2] - n[1]) * (t - n[0])) / n[3]) : 0;
    });
    const kinds = Object.keys(SOUNDS);
    for (const a of kinds) for (const b of kinds) {
      if (a === b) continue;
      const x = shape(SOUNDS[a]), y = shape(SOUNDS[b]);
      expect(x.filter((v, i) => Math.abs(v - y[i]) > 0.3).length, `${a} / ${b}`).toBeGreaterThan(5);
    }
    expect(() => playSound({ isMuted: () => true }, 'wood')()).not.toThrow();
  });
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
