// The tide trial (docs/trials/tide.md), conditions 5 and 6 headless: seeded runs with a cat that wanders, dashes, paddles and doubles back.
// Every tick: a live follower is on dry ground, and the cat is on ground she may stand on and can still reach beach and rock.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { waterClearance } from '../src/world/builder.js';
import { isWadeableAt } from '../src/player.js';
import { mulberry32 } from '../src/rng.js';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createTideScene } from '../src/dev/tide/scene.js';
import { createRun, makeDeck, needsSideways, watersFor, LAYOUTS, BARS, LANE, Z0, BOUNDS_MAX_X, wayAt } from '../src/dev/tide/core.js';

stubCanvasDocument();
const { build: buildSeaside } = await import('../src/world/seaside.js');

const PIER = { minX: 22, maxX: 46, minZ: -11.5, maxZ: -8.5 };
const SEA = { id: 'sea', kind: 'rect', minX: 25, maxX: 105, minZ: -70, maxZ: 70, shallow: 1.5, decks: [PIER] };
const BOUNDS = { minX: -48, maxX: BOUNDS_MAX_X, minZ: -34, maxZ: 48 };
const DT = 1 / 30;
const CAT = 2.6;

// the way she walks down a given way, to the rock
const route = (i) => [[LANE.startX, 0], [LANE.forkX, 0], [LANE.bendX, LANE.ways[i]], [LANE.outX, LANE.ways[i]], [LANE.joinX, 0], [LANE.rockX + 0.4, 0]].map(([x, v]) => ({ x, z: Z0 + v }));

function toward(cat, t, speed) {
  const d = Math.hypot(t.x - cat.x, t.z - cat.z);
  const k = d <= speed * DT ? 1 : (speed * DT) / d;
  cat.x += (t.x - cat.x) * k; cat.z += (t.z - cat.z) * k;
  return d <= speed * DT;
}

// A leading cat: goes ahead along `pts` but never more than 2.5 m from him, so he keeps coming.
function lead(run, way, { think = 0, max = 400, each = () => {} } = {}) {
  const cat = { x: LANE.startX - 1, z: Z0, running: false };
  const pts = route(way);
  let i = 0;
  for (let t = 0; t < max && run.phase === 'lead'; t += DT) {
    if (t >= think && i < pts.length && Math.hypot(cat.x - run.turtle.x, cat.z - run.turtle.z) < 2.5 && toward(cat, pts[i], CAT)) i += 1;
    run.step(DT, cat);
    each(run, cat);
  }
  return cat;
}

describe('tide trial: the forks', () => {
  it('has six forks, safe by the bare post farthest from the foam, each way safe in two', () => {
    expect(LAYOUTS).toHaveLength(6);
    expect(new Set(LAYOUTS.map((l) => `${l.foamSide}/${l.weedy}`)).size).toBe(6);
    for (const l of LAYOUTS) {
      const away = (i) => Math.abs(LANE.ways[i] - l.foamSide * 10);
      const bare = [0, 1, 2].filter((i) => l.posts[i] === 'bare');
      expect(l.posts.filter((p) => p === 'weed')).toHaveLength(1);
      expect(l.safe).toBe(bare.sort((a, b) => away(b) - away(a))[0]);
      expect(l.foamWay).toBe(l.foamSide < 0 ? 0 : 2);
    }
    expect([0, 1, 2].map((i) => LAYOUTS.filter((l) => l.safe === i).length)).toEqual([2, 2, 2]);
  });
  it('deals two practice and five different scored forks, both weedy-farthest ones among them, never the same twice running', () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const d = makeDeck(seed);
      expect(d).toHaveLength(7);
      for (let i = 1; i < d.length; i++) expect(d[i]).not.toBe(d[i - 1]);
      expect(d.slice(0, 2).filter((l) => l.safe === 1)).toHaveLength(1);
      const scored = d.slice(2);
      expect(new Set(scored).size).toBe(5);
      expect(scored.filter((l) => l.safe === 1)).toHaveLength(2);
    }
  });
  it('cannot be passed on one clue: no fixed habit ever does, and coin tossing rarely', () => {
    const SEEDS = 2000;
    const decks = Array.from({ length: SEEDS }, (_, k) => makeDeck(k + 1).slice(2));
    const score = (deck, pick) => deck.filter((l) => pick(l) === l.safe).length;
    const W = [0, 1, 2];
    // every habit that reads only the posts (which post is weedy -> a way), and only the foam (which side -> a way)
    const posts = W.flatMap((a) => W.flatMap((b) => W.map((c) => (l) => [a, b, c][l.weedy])));
    const foam = W.flatMap((a) => W.map((b) => (l) => (l.foamSide < 0 ? a : b)));
    const best = (habits) => Math.max(...habits.map((h) => Math.max(...decks.map((d) => score(d, h)))));
    const r = mulberry32(99);
    const coin = (ways) => ways[Math.floor(r() * ways.length)];
    const rate = (pick) => decks.filter((d) => score(d, pick) >= 4).length / SEEDS;
    const seen = {
      bestPostsHabit: best(posts), bestFoamHabit: best(foam),
      postsCoin: rate((l) => coin(W.filter((i) => i !== l.weedy))),
      foamCoin: rate((l) => coin([2 - l.foamWay, 1])),
      // reads the foam and goes far two times in three, the middle one in three (probability matching)
      foamMatch: rate((l) => coin([2 - l.foamWay, 2 - l.foamWay, 1])),
      guess: rate(() => coin(W)),
      both: rate((l) => W.filter((i) => i !== l.weedy).sort((a, b) => Math.abs(b - l.foamWay) - Math.abs(a - l.foamWay))[0]),
    };
    console.log('[tide guessing]', JSON.stringify(seen));
    expect(seen.bestPostsHabit).toBeLessThan(4);
    expect(seen.bestFoamHabit).toBeLessThan(4);
    for (const k of ['postsCoin', 'foamCoin', 'foamMatch']) expect(seen[k]).toBeLessThan(0.25);
    expect(seen.guess).toBeLessThan(0.08);
    expect(seen.both).toBe(1);
  });
  it('asks a phone held upright to turn, and leaves a phone sideways and a tablet either way alone', () => {
    expect(needsSideways(375, 812)).toBe(true);
    expect(needsSideways(430, 932)).toBe(true);
    expect(needsSideways(375, 553)).toBe(true);
    for (const [w, h] of [[812, 375], [768, 1024], [1024, 768], [744, 1133]]) expect(needsSideways(w, h)).toBe(false);
  });
  it('gets him across by the safe way and stops him short of the water by either other way', () => {
    for (const layout of LAYOUTS) {
      for (let way = 0; way < 3; way++) {
        const run = createRun(layout, SEA);
        lead(run, way, { think: 5 });
        expect([layout.safe, way, run.pick]).toEqual([layout.safe, way, way]);
        if (way === layout.safe) expect(run.phase).toBe('home');
        else {
          expect(run.phase).toBe('splash');
          expect(run.why).toBe(way === layout.weedy ? 'weed' : 'foam');
          expect(waterClearance(run.waters, run.turtle.x, run.turtle.z)).toBeGreaterThanOrEqual(0); // no wave touches him
          expect(run.turtle.x).toBeLessThan(LANE.dipA);
        }
      }
    }
  });
  it('gives nothing away before he is on a way: no bar goes under while she looks', () => {
    const run = createRun(LAYOUTS[0], SEA);
    for (let t = 0; t < 120; t += DT) run.step(DT, { x: LANE.forkX, z: Z0 });
    expect(run.pick).toBe(-1);
    expect(run.sinkAt.size).toBe(0);
  });
  it('does not send him down a way she only went to look at', () => {
    const play = (prune) => {
      const layout = LAYOUTS[0];
      const bad = layout.weedy, good = layout.safe;
      const run = createRun(layout, SEA, { prune });
      const cat = { x: LANE.startX, z: Z0 };
      // up to the fork, a look 3 m down the wrong way, back, then the right way
      const looks = [{ x: LANE.forkX, z: Z0 }, { x: LANE.bendX, z: Z0 + LANE.ways[bad] }, { x: LANE.forkX, z: Z0 }, ...route(good).slice(2)];
      let i = 0;
      for (let t = 0; t < 400 && run.phase === 'lead'; t += DT) {
        const waiting = i >= 3 && Math.hypot(cat.x - run.turtle.x, cat.z - run.turtle.z) >= 2.5;
        if (!waiting && i < looks.length && toward(cat, looks[i], CAT)) i += 1;
        run.step(DT, cat);
      }
      return { pick: run.pick, phase: run.phase, bad, good };
    };
    const pruned = play(true);
    expect(pruned.pick).toBe(pruned.good);
    expect(pruned.phase).toBe('home');
    const raw = play(false); // the follower as it stands today
    expect(raw.pick).toBe(raw.bad);
  });
  it('closes on a cat that leads him half way and stops, rather than leaving him standing for ever', () => {
    const run = createRun(LAYOUTS[0], SEA);
    const way = LAYOUTS[0].safe;
    const pts = [...route(way).slice(0, 3), { x: LANE.bendX + 0.8, z: Z0 + LANE.ways[way] }];
    const cat = { x: LANE.startX - 1, z: Z0 };
    let i = 0;
    for (let t = 0; t < 400 && run.phase === 'lead'; t += DT) {
      if (i < pts.length && Math.hypot(cat.x - run.turtle.x, cat.z - run.turtle.z) < 2.5 && toward(cat, pts[i], CAT)) i += 1;
      run.step(DT, cat);
    }
    expect(run.pick).toBe(way);
    expect(run.phase).toBe('splash');
    expect(run.why).toBe('closed');
    expect(run.t - run.pickAt).toBeGreaterThan(80);
  });
});

// Every 0.5 m cell she may stand on, flooded out from the beach.
function reach(waters) {
  const area = { bounds: BOUNDS, colliders: [], waters };
  const key = (i, j) => `${i},${j}`;
  const start = [Math.round(23 / 0.5), Math.round(Z0 / 0.5)];
  const seen = new Set([key(...start)]), stack = [start];
  while (stack.length) {
    const [i, j] = stack.pop();
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (a < 44 || a > BOUNDS_MAX_X * 2 || b < -68 || b > -36 || seen.has(key(a, b)) || !isWadeableAt(area, a * 0.5, b * 0.5)) continue;
      seen.add(key(a, b)); stack.push([a, b]);
    }
  }
  return seen;
}

describe('tide trial: 20 and more runs of a restless cat (condition 5)', () => {
  it('never puts him in the water and never strands her, as the water rises', () => {
    const seen = { splash: 0, home: 0, open: 0, wet: 0, runs: 0 };
    for (let seed = 1; seed <= 60; seed++) {
      const r = mulberry32(seed);
      const layout = LAYOUTS[seed % LAYOUTS.length];
      const run = createRun(layout, SEA);
      const way = r() < 0.6 ? layout.safe : Math.floor(r() * 3);
      const pts = route(way);
      const cat = { x: LANE.startX - 1, z: Z0, running: false };
      let i = 0, target = pts[0], hold = 0, wander = false, speed = CAT, checked = -1;
      for (let t = 0; t < 240 && run.phase === 'lead'; t += DT) {
        hold -= DT;
        if (hold <= 0) {
          const dice = r();
          wander = dice < 0.25;
          // wander: anywhere on the lane or in the sea about it (paddling); else the next point of her route
          if (wander) { target = { x: 23 + r() * 18, z: Z0 - 5 + r() * 10 }; hold = 1 + r() * 3; }
          else { target = pts[Math.min(i, pts.length - 1)]; hold = 2 + r() * 4; }
          speed = r() < 0.15 ? CAT * 1.55 : CAT;
          cat.running = speed > CAT;
        }
        const far = Math.hypot(cat.x - run.turtle.x, cat.z - run.turtle.z) > 3.5;
        if (!wander) { target = pts[Math.min(i, pts.length - 1)]; if (!far && toward(cat, target, speed) && i < pts.length - 1) i += 1; else if (far) toward(cat, run.turtle, speed); }
        else toward(cat, target, speed);
        run.step(DT, cat);
        if (run.phase === 'lead' || run.phase === 'home') expect(waterClearance(run.waters, run.turtle.x, run.turtle.z)).toBeGreaterThanOrEqual(0);
        expect(isWadeableAt({ bounds: BOUNDS, colliders: [], waters: run.waters }, cat.x, cat.z)).toBe(true);
        if (waterClearance(run.waters, cat.x, cat.z) < 0) seen.wet += 1;
        if (run.gone.size !== checked) {
          checked = run.gone.size;
          const ok = reach(run.waters);
          expect(ok.has(`${Math.round(LANE.rockX / 0.5)},${Math.round(Z0 / 0.5)}`)).toBe(true);
          expect(ok.has(`${Math.round(run.turtle.x / 0.5)},${Math.round(run.turtle.z / 0.5)}`)).toBe(true);
        }
      }
      seen.runs += 1;
      seen[run.phase === 'lead' ? 'open' : run.phase] += 1;
    }
    console.log('[tide runs]', JSON.stringify(seen));
    expect(seen.runs).toBe(60);
    expect(seen.home).toBeGreaterThan(5);
    expect(seen.splash).toBeGreaterThan(5);
    expect(seen.wet).toBeGreaterThan(0);
  });
  it('lets her stand anywhere on the lane with every bar drowned', () => {
    const waters = watersFor(SEA, new Set(BARS.map((b) => b.id)));
    const ok = reach(waters);
    for (let x = 23; x <= 42; x += 1) for (let v = -5; v <= 5; v += 1) expect(ok.has(`${x * 2},${(Z0 + v) * 2}`)).toBe(true);
  });
  it('never calls him stuck: a cat that comes back and walks on gets him moving again', () => {
    const layout = LAYOUTS[1];
    for (let seed = 1; seed <= 20; seed++) {
      const r = mulberry32(seed);
      const run = createRun(layout, SEA);
      const cat = { x: LANE.startX - 1, z: Z0 };
      // paddle about anywhere for a while (short of committing him), then come back to him and lead him properly
      for (let k = 0; k < 4; k++) {
        const to = { x: 24 + r() * 6, z: Z0 - 5 + r() * 10 };
        for (let t = 0; t < 3; t += DT) { toward(cat, to, CAT); run.step(DT, cat); }
      }
      if (run.pick >= 0 || run.phase !== 'lead') continue;
      // then lead him properly: by the lane, and back to him whenever he calls (she has cut across a corner of water)
      const pts = route(layout.safe);
      let i = 0, back = true;
      for (let t = 0; t < 400 && run.phase === 'lead'; t += DT) {
        const d = Math.hypot(cat.x - run.turtle.x, cat.z - run.turtle.z);
        if (run.turtle.mode === 'call') back = true;
        if (back) {
          if (d > 0.5) toward(cat, run.turtle, CAT);
          else { back = false; i = run.turtle.x <= 25.05 ? 0 : Math.max(0, pts.findIndex((p) => p.x > run.turtle.x + 0.3)); } // off the sand he goes by the stem's mouth
        } else if (d < 2.5 && i < pts.length && toward(cat, pts[i], CAT)) i += 1;
        run.step(DT, cat);
      }
      expect([seed, run.phase]).toEqual([seed, 'home']);
    }
  });
});

describe('tide trial: a run of 60 to 90 seconds (condition 6)', () => {
  it('takes that long by the safe way with 5 s to choose', () => {
    for (const layout of LAYOUTS) {
      const run = createRun(layout, SEA);
      lead(run, layout.safe, { think: 5 });
      console.log('[tide time]', layout.safe, run.t.toFixed(1));
      expect(run.t).toBeGreaterThanOrEqual(60);
      expect(run.t).toBeLessThanOrEqual(90);
    }
  });
});

describe('tide trial: the extra shapes against the Seaside row (condition 6)', () => {
  it('adds ten meshes, none casting, and stays under the triangle ceiling', () => {
    const row = JSON.parse(readFileSync(new URL('./fixtures/area-budgets.json', import.meta.url), 'utf8')).areas.find((a) => a.name === 'seaside');
    const scene = createTideScene();
    scene.update(createRun(LAYOUTS[0], SEA), DT);
    let meshes = 0, triangles = 0, casters = 0;
    scene.group.traverse((o) => {
      if (!o.isMesh) return;
      meshes += 1;
      if (o.castShadow) casters += 1;
      triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    });
    console.log('[tide shapes]', JSON.stringify({ meshes, triangles, casters, row: { meshes: row.meshes, triangles: row.triangles } }));
    // on top of the bare Seaside as it builds today, counted as test/budget.test.js counts it (the row's note is older than the build)
    const bare = new THREE.Scene();
    buildSeaside(bare);
    const base = { meshes: 0, triangles: 0 };
    bare.traverse((o) => { if (o.isMesh) { base.meshes += 1; base.triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    console.log('[tide bare seaside]', JSON.stringify(base));
    expect(base.meshes + meshes).toBeLessThanOrEqual(row.meshes);
    expect(base.triangles + triangles).toBeLessThanOrEqual(row.triangles);
    expect(casters).toBe(0);
    scene.dispose();
  });
});

describe('tide trial: off by default', () => {
  it('is reached only from a dev-server line, behind ?tide=1', () => {
    const main = readSource('src/main.js');
    const lines = main.split('\n').filter((l) => l.includes('dev/tide'));
    expect(lines).toHaveLength(1);
    expect(lines[0].trim().startsWith('if (import.meta.env.DEV)')).toBe(true);
    expect(lines[0]).toContain('[?&]tide=1');
    expect(wayAt(LANE.forkX, Z0)).toBe(-1);
  });
});
