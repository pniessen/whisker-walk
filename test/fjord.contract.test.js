// The Fjord Harbour contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the plan's numbers (fjordharbourplan.js, written by the local Codex model and mended here), the walk (every free point reachable from the spawn,
// the shelf never drops her, nothing solid stands on a path or in the water), the built place and its budget, the seams.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/fjordharbourplan.js';
import * as N from '../src/world/fjordplan.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/fjord.js';
import { stackPerch, clusterColliders } from '../src/world/lively/plan.js';

stubCanvasDocument();
const { loadFjordStages } = await import('../src/world/fjordstages.js');
await loadFjordStages();
const { build } = await import('../src/world/fjord.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');

const B = P.FJORDHARBOUR_BOUNDS;
const inside = (x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;
const G = P.FJORDHARBOUR_GROUND;
const colliders = [...P.fjordHarbourColliders(), ...LIVELY.stacks.map((s) => stackPerch(s).collider), ...clusterColliders(LIVELY)]; // the place's, then the lively plan's stacks and its clusters' solid pieces
const walked = P.walkFlood({ colliders });
const open = P.openCells({ colliders });
const key = (x, z) => `${x},${z}`;

describe('Fjord Harbour: the plan', () => {
  it('names the place under the generator\'s names too (fjordplan.js is a face of the plan, nothing copied)', () => {
    expect(N.FJORD_NAME).toBe('Fjord Harbour');
    expect(N.FJORD_BOUNDS).toBe(P.FJORDHARBOUR_BOUNDS);
    expect(N.FJORD_SPAWN).toBe(P.FJORDHARBOUR_SPAWN);
    expect(N.FJORD_POIS).toBe(P.FJORDHARBOUR_POIS);
    expect(readSource('src/world/fjordplan.js')).not.toMatch(/\d{2,}/);
  });
  it('is 70 x 140 m with the spawn on the jetty\'s land side and every point of interest inside', () => {
    expect([B.maxX - B.minX, B.maxZ - B.minZ]).toEqual([70, 140]);
    expect(inside(P.FJORDHARBOUR_SPAWN.x, P.FJORDHARBOUR_SPAWN.z, 1)).toBe(true);
    for (const p of P.FJORDHARBOUR_POIS) expect(inside(p.x, p.z, 1), `${p.x},${p.z}`).toBe(true);
    expect(P.FJORDHARBOUR_POIS.length).toBeGreaterThanOrEqual(5); // five or more also gets the daily race
  });
  it('keeps every solid thing off the paths and out of the water, and everything inside the bounds', () => {
    for (const c of colliders) {
      expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
      expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x},${c.z} r ${c.r} stands on a path`).toBeGreaterThanOrEqual(0);
    }
    for (const t of P.grassTufts()) { expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.5); expect(P.inWater(t.x, t.z)).toBe(false); expect(inside(t.x, t.z)).toBe(true); }
    for (const s of P.shoreStones()) { expect(P.pathGap(s.x, s.z)).toBeGreaterThan(0.5); expect(P.inWater(s.x, s.z)).toBe(false); expect(inside(s.x, s.z)).toBe(true); }
  });
  it('keeps every path out of the water (the plan\'s shelf and east paths once ran through it) and no point of interest in it', () => {
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
      for (let t = 0; t <= 1.0001; t += 0.02) {
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        for (const side of [-g.w / 2, g.w / 2]) expect(P.inChannel(x + side, z) || P.inChannel(x, z), `${x.toFixed(1)},${z.toFixed(1)}`).toBe(false);
      }
    }
    for (const p of P.FJORDHARBOUR_POIS) expect(P.inWater(p.x, p.z), `${p.x},${p.z}`).toBe(false);
  });
  it('leaves the spawn, the lane\'s middle, the shelf\'s foot, the ledge and the lookout clear of every collider', () => {
    for (const [x, z, r] of [[0, 46, 1], [0, 53.5, 1.2], [-18, 40, 1.2], [-17, -26, 1], [15, 17, 1], [-6.5, -4, 1]]) {
      for (const c of colliders) expect(Math.hypot(c.x - x, c.z - z) - c.r, `collider ${c.x},${c.z} at ${x},${z}`).toBeGreaterThan(r);
    }
  });
  it('is the same every time (seeded streams) and plain data: no THREE, no clock, no Math.random', () => {
    for (const f of [P.grassTufts, P.shoreStones, P.shoreChain, P.wallRocks]) expect(JSON.stringify(f())).toBe(JSON.stringify(f()));
    expect(readSource('src/world/fjordharbourplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Fjord Harbour: the walk (never stuck)', () => {
  it('climbs the shelf path by one smooth ramp, no steeper than 1 in 3 (about 1 in 10), from the ground to Curtain Ledge at 5 m', () => {
    for (const [x0, z0, y0, x1, z1, y1] of P.SHELF_PIECES) expect(Math.abs(y1 - y0) / Math.hypot(x1 - x0, z1 - z0)).toBeLessThanOrEqual(1 / 3);
    P.SHELF_PIECES.slice(1).forEach((k, i) => expect([k[0], k[1], k[2]]).toEqual(P.SHELF_PIECES[i].slice(3)));
    expect(G.y(-18, 47)).toBe(0);
    expect(G.y(P.CURTAIN_LEDGE.x, P.CURTAIN_LEDGE.z)).toBe(P.CURTAIN_LEDGE.up);
    expect(walked.reduce((m, c) => Math.max(m, c.y), 0)).toBeCloseTo(5, 6);
  });
  it('from the spawn she walks to every free point: nothing open is stranded (a quarter-metre grid, the ground\'s own steps)', () => {
    const seen = new Set(walked.map((c) => key(c.x, c.z)));
    expect(open.filter((c) => !seen.has(key(c.x, c.z))).slice(0, 8)).toEqual([]);
    expect(walked.length).toBeGreaterThan(100000);
  });
  it('reaches every place of interest, the jetty, Curtain Ledge behind the sheet, Thread Fall\'s lookout and the beach', () => {
    const near = (x, z, r = 0.6) => walked.some((c) => Math.hypot(c.x - x, c.z - z) <= r);
    for (const [x, z] of [[0, 45.5], [-17, -26], [15, 17], [21, -38], [0, -68.5], ...P.FJORDHARBOUR_POIS.map((p) => [p.x, p.z])]) {
      const hit = colliders.find((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.35);
      expect(near(x, z, hit ? hit.r + 0.35 + 2 : 0.6), `${x},${z}`).toBe(true);
    }
    expect(walked.some((c) => c.y > 4.9 && c.x < -16)).toBe(true); // behind the sheet
  });
  it('never drops her: from every raised cell, a 0.3 m step off a side is a wall; the ramp up and the way back are one walk', () => {
    const high = walked.filter((c) => c.y > 0.5);
    expect(high.length).toBeGreaterThan(500);
    for (const c of high) for (const [dx, dz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
      const x = c.x + dx, z = c.z + dz;
      expect(G.y(x, z) < c.y - 0.3 && G.canStep(c.x, c.z, x, z), `${c.x},${c.z},${c.y} ${dx},${dz}`).toBe(false);
    }
    const back = P.walkFlood({ colliders, spawn: { x: -17, z: -26 } });
    expect(back.some((c) => Math.hypot(c.x - P.FJORDHARBOUR_SPAWN.x, c.z - P.FJORDHARBOUR_SPAWN.z) < 0.3 && c.y === 0)).toBe(true);
    expect(back.length).toBe(walked.length);
  });
  it('keeps her out of the fjord: no walked cell is in the water, and the shore chain leaves no gap wider than the cat\'s 0.7 m', () => {
    for (const c of walked) if (P.inWater(c.x, c.z)) expect(P.onPath(c.x, c.z), `${c.x},${c.z}`).toBe(true);
    const ring = P.shoreChain();
    expect(ring.length).toBeGreaterThan(300);
    for (const a of ring) expect(ring.some((b) => b !== a && Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r < 0.7), `${a.x},${a.z}`).toBe(true);
  });
});

describe('Fjord Harbour: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, the ground, the blue hour (no weather) and no strays', () => {
    expect(area.name).toBe('Fjord Harbour');
    expect(area.bounds).toEqual(P.FJORDHARBOUR_BOUNDS);
    expect(area.spawn).toEqual(P.FJORDHARBOUR_SPAWN);
    const ahead = { x: -Math.sin(area.spawnFace ?? 0), z: -Math.cos(area.spawnFace ?? 0) }, to = { x: LP.OTTER.spot.x - P.FJORDHARBOUR_SPAWN.x, z: LP.OTTER.spot.z - P.FJORDHARBOUR_SPAWN.z }; // (play-test 15: she starts looking at Tangle, not the sea)
    expect((ahead.x * to.x + ahead.z * to.z) / Math.hypot(to.x, to.z)).toBeGreaterThan(0.97);
    expect(area.colliders).toEqual(colliders);
    expect(area.ground).toBe(G);
    expect(area.waters).toEqual([]);
    expect(area.pois).toHaveLength(P.FJORDHARBOUR_POIS.length);
    expect(area.evening).toBe(true);
    expect(area.collectibles.map((c) => c.id)).toEqual(LIVELY.finds.map((f) => f.id)); // the lively plan's finds and animals (test/lively.contract.test.js)
    expect(area.critterSpawns).toHaveLength(LIVELY.animals.length);
    expect(area.sky).toBeUndefined();
  });
  it('draws the walls, the falls, the water, the village, the shelf and the cove in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['fjord:wall', 'fjord:falls', 'fjord:mist', 'fjord:water', 'fjord:far', 'fjordb:village', 'fjordb:glow', 'fjordb:jetty', 'fjordb:rocks', 'fjordb:shore', 'fjordb:beach']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(33874); // (the undergrowth, water and nature corners passes together: 27,311 built; the lively plan's one mesh adds 6,228: 33,539 + 1%)
    expect(scene.children.length).toBeLessThan(34); // (the landmark pass adds its one mesh, the lively plan one more)
  });
  it('draws the ridges without fog (their haze is painted in) and the falls and spray transparent; the windows are unlit', () => {
    const by = (n) => /** @type {THREE.Mesh} */ (scene.getObjectByName(n));
    expect(by('fjord:far').material.fog).toBe(false);
    expect(by('fjord:falls').material.transparent).toBe(true);
    expect(by('fjord:mist').material.transparent).toBe(true);
    expect(by('fjordb:glow').material.isMeshBasicMaterial).toBe(true);
  });
  it('builds its life with no arguments (no boat, no story yet) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
});

describe('Fjord Harbour: the seams', () => {
  it('is its own lazy download, with one stage, behind ?fjord=1 and nothing else', async () => {
    expect(typeof AREA_LOADERS.fjord).toBe('function');
    expect(AREA_ENTRY_MODULES.fjord).toEqual(['src/world/fjord.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?fjord=1')).toBe('fjord');
      expect(search('')).toBeNull();
      expect(search('?fjord=0')).toBeNull();
      expect(search('?granite=1')).toBe('granite');
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no catalog row, map place, job or catalogue row (its story, slice 3, is walk-scoped); its walk count is reserved (src/reservedplaces.js); and the save is untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/fjord.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: true, storyRecord: 'fjord', walksKey: 'fjord', map: null, jobs: null });
  });
  it('uses only its own names: no real fjord, village, flag or people in the place\'s files (the spec\'s section 2)', () => {
    const banned = /s[aá]mi|reindeer|lapland|norway|norwegian|sognefjord|geiranger|flam\b|bergen|flag\b/i;
    for (const f of ['fjordplan', 'fjord', 'fjordwall', 'fjordkit', 'fjordstageb', 'fjordstages', 'fjordlife', 'fjordlifeplan', 'fjordlifepose']) expect(readSource(`src/world/${f}.js`).replace(/"Norway-inspired"/g, ''), f).not.toMatch(banned);
  });
});

// ---- Slice 2: the life (ambient animals; behind ?fjord=1; src/world/fjordlife.js, fjordlifepose.js, fjordlifeplan.js) ----
import * as LP from '../src/world/fjordlifeplan.js';
import * as Q from '../src/world/fjordlifepose.js';

describe('Fjord Harbour: the life (slice 2)', () => {
  const run = (reducedMotion, cat, steps = 40) => {
    const s = new THREE.Scene(), life = build(s).life({ reducedMotion });
    const strip = (x) => JSON.stringify({ ...x, frames: 0 }), first = strip(life.state());
    for (let i = 0; i < steps; i++) life.update(0.1, i * 0.1, cat);
    const out = { first, last: strip(life.state()), state: life.state() };
    life.dispose();
    return out;
  };
  it('keeps every spot, route point and sound spot inside the bounds, dry, off every collider and reachable on foot', () => {
    for (const p of LP.LIFE_POINTS) {
      expect(inside(p.x, p.z, 1), `${p.x},${p.z} inside`).toBe(true);
      expect(P.inWater(p.x, p.z), `${p.x},${p.z} water`).toBe(false);
      for (const c of colliders) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${p.x},${p.z} on collider ${c.x},${c.z}`).toBeGreaterThan(0.35);
      expect(walked.some((w) => Math.hypot(w.x - p.x, w.z - p.z) <= 0.25), `${p.x},${p.z} reachable`).toBe(true);
    }
    expect(LP.SOUND_SPOTS).toHaveLength(5);
    expect(LP.SOUND_SPOTS.every((s) => ['water', 'gull', 'wind'].includes(s.kind))).toBe(true);
  });
  it('places three rack gulls, two shore gulls, the dipper and the otter in the world, on their plan, and disposes cleanly, twice', () => {
    const s = new THREE.Scene(), a = build(s), before = s.children.length;
    const life = a.life({});
    expect(s.children.length).toBe(before + 1);
    expect(life.group.children.map((c) => c.name)).toEqual([...LP.RACK_GULLS.map((_, i) => `fjord:gull:rack:${i}`), ...LP.SHORE_GULLS.map((_, i) => `fjord:gull:shore:${i}`), 'fjord:dipper', 'fjord:otter']);
    const st = life.state();
    expect([st.rackGulls.length, st.shoreGulls.length]).toEqual([LP.LIFE_COUNTS.rackGulls, LP.LIFE_COUNTS.shoreGulls]);
    st.rackGulls.forEach((g, i) => { expect(g.x).toBe(LP.RACK_GULLS[i].spot.x); expect(g.y).toBe(LP.RACK_BAR_Y); });
    expect(() => { life.update(0.016, 0, { x: 0, z: 46 }); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
  it('is a pure function of the one clock: the same clock and cat give the same poses, and every pose stays dry, on its route\'s box', () => {
    expect(Q.shoreGullPose(1, 31.7, undefined, {})).toEqual(Q.shoreGullPose(1, 31.7, undefined, {}));
    const inBox = (p, G) => { const pts = [G.spot, ...G.route]; return p.x >= Math.min(...pts.map((q) => q.x)) - 1e-9 && p.x <= Math.max(...pts.map((q) => q.x)) + 1e-9 && p.z >= Math.min(...pts.map((q) => q.z)) - 1e-9 && p.z <= Math.max(...pts.map((q) => q.z)) + 1e-9; };
    for (let T = 0; T < 200; T += 3.7) {
      LP.SHORE_GULLS.forEach((G, i) => expect(inBox(Q.shoreGullPose(i, T, undefined), G)).toBe(true));
      expect(inBox(Q.dipperPose(T, undefined), LP.DIPPER)).toBe(true);
      expect(inBox(Q.otterPose(T, undefined), LP.OTTER)).toBe(true);
      for (const p of [Q.otterPose(T, undefined), Q.dipperPose(T, undefined), Q.shoreGullPose(0, T, undefined)]) expect(P.inWater(p.x, p.z)).toBe(false);
    }
  });
  it('moves with the clock, and holds perfectly still under reduced motion', () => {
    const moving = run(false, undefined, 400), still = run(true, undefined, 400);
    expect(moving.last).not.toBe(moving.first);
    expect(still.last).toBe(still.first);
  });
  it('answers the cat gently, only within the radii: a gull looks and ruffles, the dipper bobs faster, the otter lifts a paw; far away they carry on', () => {
    const at = (p, d) => ({ x: p.x + d, z: p.z });
    const g = LP.RACK_GULLS[0].spot;
    expect(Q.rackGullPose(0, 5, at(g, 2)).near).toBe(true);
    expect(Q.rackGullPose(0, 5, at(g, 2)).ruffle).toBeGreaterThanOrEqual(0);
    expect(Q.rackGullPose(0, 5, at(g, 40)).near).toBe(false);
    expect(Q.rackGullPose(0, 5, at(g, 40)).ruffle).toBe(0);
    const o = Q.otterPose(5, undefined);
    const on = Q.otterPose(5, at(o, 2)), far = Q.otterPose(5, at(o, 40));
    expect([on.near, on.moving, far.near, far.paw]).toEqual([true, false, false, 0]);
    expect(on.paw).toBeGreaterThanOrEqual(0); expect(on.paw).toBeLessThanOrEqual(1);
    const d = Q.dipperPose(1.2, undefined);
    expect(Q.dipperPose(1.2, at(d, 2)).near).toBe(true);
    expect(Q.dipperPose(1.2, at(d, 40)).near).toBe(false);
    expect(run(false, at(g, 2), 5).state.rackGulls[0].y).toBe(LP.RACK_BAR_Y); // she keeps her perch: nothing flees
  });
  it('lights the sound spots by nearness (existing ambient layers only, no new sound files)', () => {
    const m = Q.soundMix(LP.SOUND_SPOTS[0]);
    expect(m).toHaveLength(LP.SOUND_SPOTS.length);
    expect(m[0]).toBe(1);
    expect(Q.soundMix({ x: 1000, z: 1000 }).every((v) => v === 0)).toBe(true);
    expect(Q.soundMix(undefined).every((v) => v === 0)).toBe(true);
    const amb = readSource('src/audioambient.js');
    expect(amb).toMatch(/areaKey === 'fjord'/);
    expect(amb.split("areaKey === 'fjord'")[1].split('areaKey ===')[0]).toMatch(/windLayer[\s\S]*waterLapLayer[\s\S]*gullLayer/);
  });
  it('keeps the life seeded, pure, lazy and wordless: no clock, no random, no words, no three in the pose or plan file, only in the stage chunk', () => {
    for (const f of ['fjordlife', 'fjordlifepose', 'fjordlifeplan']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    for (const f of ['fjordlifepose', 'fjordlifeplan']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/from 'three'/);
    expect(readSource('src/world/fjordlife.js')).not.toMatch(/innerHTML|fillText|speak|\bsay\(/);
    expect(readSource('src/world/fjord.js')).not.toMatch(/fjordlife\.js|fjordlifepose|fjordlifeplan/);
    expect(readSource('src/world/fjordstageb.js')).toMatch(/fjordlife\.js/);
  });
});

// ---- slice 3: the story (The Drying Day, src/placestory/fjord/) -------------------------------------------------------------------------------------------------------------------
describe('Fjord Harbour: the story (The Drying Day, slice 3)', () => {
  /** @type {any} */ let FB, lines, startStory, hook, saveMod, cardsMod, cueMod;
  beforeAll(async () => {
    FB = await import('../src/placestory/fjord/beats.js');
    ({ FJORD_LINES: lines } = await import('../src/placestory/fjord/words.js'));
    ({ start: startStory } = await import('../src/placestory/fjord/index.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
    cardsMod = await import('../src/placestory/cards.js');
    cueMod = await import('../src/placestory/fjord/cue.js');
  });

  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  function storyRig({ reducedMotion = true, otter = /** @type {{ x: number, z: number } | null} */ (null) } = {}) {
    const sc = new THREE.Scene();
    const cat = new THREE.Object3D();
    /** @type {any[]} */ const writes = [], said = [], heard = [];
    const items = new Map(), held = { id: /** @type {string | null} */ (null) };
    const never = (/** @type {string} */ name) => (/** @type {any[]} */ ...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'fjord', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} }, areaLife: otter ? { state: () => ({ otter }) } : undefined },
      walk: { audio: { chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); } } },
      ground: G,
      record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (/** @type {any} */ o) => { sc.add(o); return o; },
      say: (/** @type {string} */ t) => { said.push(t); },
      addCollider: () => {},
      addItem: (/** @type {any} */ it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
      removeItem: (/** @type {string} */ id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id, hold: (/** @type {string} */ id) => { held.id = id; return true; },
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(/** @type {any} */ (host));
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); t += dt; };
    const rig = {
      sc, cat, writes, said, items, held, heard, story, frame,
      frames: (/** @type {number} */ secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at: (/** @type {{ x: number, z: number }} */ p) => { cat.position.set(p.x, G.y(p.x, p.z), p.z); frame(); },
      pick(/** @type {string} */ id) { const it = items.get(id); cat.position.set(it.x, G.y(it.x, it.z), it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; }, // (a press is seen by the next frame)
      /** the whole story, by the player's own steps */
      play() {
        this.at({ x: FB.TANGLE.x + 1.5, z: FB.TANGLE.z - 1 }); this.press();
        FB.FISH_SPOTS.forEach((_, i) => { this.pick(`fish${i}`); this.at(FB.RACK_STAND[i]); this.press(); });
        FB.FLOAT_SPOTS.forEach((p) => { this.at(p); this.press(); });
        this.at(FB.LEDGE_AT); this.frames(3);
      },
    };
    return rig;
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(hook.storyRow('fjord')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('fjord');
    expect(Object.keys(saveMod.cleanPlaceStories({ fjord: { step: 2, flags: 1 } }))).toEqual(['fjord']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/fjord/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/fjord/beats.js')).not.toMatch(/from 'three'/);
    expect(cardsMod.STORY_CARDS.fjord.title).toBe('The Drying Day');
  });
  it('has every spot dry, reachable on foot and clear of every collider, the floats off the shelf path\'s lip, the ledge up and the splash on the water', () => {
    const spots = { tangle: FB.TANGLE, ...Object.fromEntries(FB.FISH_SPOTS.map((p, i) => [`fish${i}`, p])), ...Object.fromEntries(FB.RACK_STAND.map((p, i) => [`stand${i}`, p])), ...Object.fromEntries(FB.FLOAT_SPOTS.map((p, i) => [`float${i}`, p])), ledge: FB.LEDGE_AT };
    for (const [name, p] of Object.entries(spots)) {
      expect(P.inWater(p.x, p.z), `${name} dry`).toBe(false);
      expect(walked.some((w) => Math.hypot(w.x - p.x, w.z - p.z) <= 0.25), `${name} reached`).toBe(true);
      for (const c of colliders) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${name} clear of ${c.x},${c.z}`).toBeGreaterThan(0.3);
    }
    expect(G.y(FB.LEDGE_AT.x, FB.LEDGE_AT.z)).toBeGreaterThan(FB.LEDGE_UP);
    expect(G.y(FB.TANGLE.x, FB.TANGLE.z)).toBeLessThan(1);
    expect(P.inChannel(FB.ECHO_AT.x, FB.ECHO_AT.z)).toBe(true); // (the rings spread on water)
    for (const r of FB.RACK_AT) expect(Math.hypot(r.x - FB.RACK_STAND[FB.RACK_AT.indexOf(r)].x, r.z - FB.RACK_STAND[FB.RACK_AT.indexOf(r)].z)).toBeLessThan(FB.RACK_REACH);
  });
  it('plays whole, in the story\'s order, with no save write and an answer in the world for each press', async () => {
    const { getLedger } = await import('../src/answers/index.js');
    const rig = storyRig();
    const before = getLedger()?.count ?? 0;
    expect(rig.said[0]).toBe(lines['fjord.story.look']);
    expect(rig.story.beat).toBe(FB.BEAT.HELLO);
    rig.at(FB.LEDGE_AT);
    expect(rig.story.state.echoed).toBe(false); // (Tangle comes first)
    rig.play();
    expect(rig.story.beat).toBe(FB.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ met: true, hung: 3, floats: 3, echoed: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['look', 'floats', 'told'].map((k) => lines[`fjord.story.${k}`])));
    expect(getLedger().count - before).toBeGreaterThanOrEqual(8); // (hello, three fish, three floats, the echo)
    expect(rig.heard).toContain('findChime');
    expect(rig.items.size).toBe(0); // (every fish is on a rack)
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
    for (const n of ['fjord-story:hung', 'fjord-story:rail', 'fjord-story:rings', 'fjord-story:bubble']) expect(rig.sc.getObjectByName(n), n).toBeTruthy();
    expect(rig.sc.getObjectByName('fjord-story:rings').visible).toBe(true);
  });
  it('says what to press at each thing, and never before the thing is ready', () => {
    const rig = storyRig();
    rig.at(FB.FLOAT_SPOTS[0]);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at({ x: FB.TANGLE.x + 1.5, z: FB.TANGLE.z - 1 });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['fjord.prompt.greet']);
    rig.press();
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (said hello once)
    expect(rig.story.beat).toBe(FB.BEAT.FISH);
    expect(rig.items.size).toBe(3);
    rig.at(FB.RACK_STAND[0]);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (no fish in her mouth: nothing to hang)
    rig.at({ x: FB.FISH_SPOTS[0].x - 2.5, z: FB.FISH_SPOTS[0].z }); // (play-test 15: E picks a fish up from a step or two away, not only right beside it)
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['fjord.prompt.take']);
    rig.press(); expect(rig.story.cue().key).toBe('2.rack.0');    rig.pick('fish0'); rig.at(FB.RACK_STAND[0]);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['fjord.prompt.fish']);
    rig.press();
    expect(rig.story.state.hung).toBe(1);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.pick('fish1'); rig.at(FB.RACK_STAND[0]);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (that rack is full: a fish waits for an empty one)
    rig.at(FB.RACK_STAND[1]); rig.press(); rig.pick('fish2'); rig.at(FB.RACK_STAND[2]); rig.press();
    expect(rig.story.beat).toBe(FB.BEAT.FLOATS);
    rig.at(FB.FLOAT_SPOTS[1]);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['fjord.prompt.float']);
    for (const [id, line] of Object.entries(lines)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
  });
  it('counts the ledge only when she is up on it, not on the bank below, and asks the life where Tangle stands', () => {
    const rig = storyRig({ otter: { x: -11, z: 53.9 } });
    rig.at({ x: -11 + 1.5, z: 53.9 - 1 });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['fjord.prompt.greet']); // (the otter has strolled from its door)
    rig.at(FB.TANGLE);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    const walk = storyRig();
    walk.at({ x: FB.TANGLE.x + 1.5, z: FB.TANGLE.z - 1 }); walk.press();
    for (const p of FB.FISH_SPOTS.map((_, i) => i)) { walk.pick(`fish${p}`); walk.at(FB.RACK_STAND[p]); walk.press(); }
    for (const p of FB.FLOAT_SPOTS) { walk.at(p); walk.press(); }
    expect(walk.story.beat).toBe(FB.BEAT.LEDGE);
    walk.at({ x: -13, z: 10 }); // (the shelf path's foot, still low)
    expect(walk.story.state.echoed).toBe(false);
    walk.at(FB.LEDGE_AT);
    expect(walk.story.state.echoed).toBe(true);
  });
  it('reaches a rack from its far side, a float from three metres, the ledge from the ramp\'s top, and the bank\'s floats are big and bob (play-fix 17)', () => {
    const rig = storyRig({ reducedMotion: false });
    rig.at({ x: FB.TANGLE.x + 1.5, z: FB.TANGLE.z - 1 }); rig.press();
    rig.pick('fish0'); rig.at({ x: FB.RACK_AT[0].x, z: FB.RACK_AT[0].z - 2.8 }); // (the posts' far side, away from the meadow)
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['fjord.prompt.fish']);
    rig.press(); rig.pick('fish1'); rig.at(FB.RACK_STAND[1]); rig.press(); rig.pick('fish2'); rig.at(FB.RACK_STAND[2]); rig.press();
    expect(rig.story.beat).toBe(FB.BEAT.FLOATS);
    const f = rig.sc.getObjectByName('fjord-story:float');
    expect(f.scale.x).toBeGreaterThanOrEqual(2);
    const y0 = f.position.y; rig.frames(0.8);
    expect(f.position.y).not.toBeCloseTo(y0, 2);
    for (const p of FB.FLOAT_SPOTS) { rig.at({ x: p.x + 3, z: p.z }); expect(rig.story.prompt(rig.cat.position)).toBe(lines['fjord.prompt.float']); rig.press(); }
    expect(rig.story.beat).toBe(FB.BEAT.LEDGE);
    rig.at({ x: -13, z: -23 }); // (the ramp's top, before the niche)
    expect(rig.story.state.echoed).toBe(true);
    expect(FB.FLOAT_REACH).toBeGreaterThanOrEqual(3.2);
  });
  it('lays the floats on the village lane, the first a short walk from the racks, each a short walk from the last (story-findable 3)', async () => {
    const { onPath } = await import('../src/world/fjordharbourplan.js');
    expect(Math.min(...FB.RACK_STAND.map((r) => Math.hypot(r.x - FB.FLOAT_SPOTS[0].x, r.z - FB.FLOAT_SPOTS[0].z)))).toBeLessThan(12);
    for (const p of FB.FLOAT_SPOTS) expect(onPath(p.x, p.z)).toBe(true);
    FB.FLOAT_SPOTS.forEach((p, i) => { expect(p.z).toBeGreaterThan(40); if (i) expect(Math.hypot(p.x - FB.FLOAT_SPOTS[i - 1].x, p.z - FB.FLOAT_SPOTS[i - 1].z)).toBeLessThan(10); });
  });
  it('stands a tall light over the next place, seen from where the last step ended, gone when she is there (play-fix 17)', () => {
    const rig = storyRig();
    const col = rig.sc.getObjectByName('fjord-story:light-column');
    expect(col.visible).toBe(false); // (Tangle is met first, by the bubble)
    rig.at({ x: FB.TANGLE.x + 1.5, z: FB.TANGLE.z - 1 }); rig.press();
    expect(col.visible).toBe(true);
    expect(Math.hypot(col.position.x - FB.FISH_SPOTS[0].x, col.position.z - FB.FISH_SPOTS[0].z)).toBeLessThan(0.5);
    rig.at(FB.FISH_SPOTS[0]);
    expect(col.visible).toBe(false);
    rig.play();
    expect(col.visible).toBe(false);
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the day told', () => {
    const rig = storyRig();
    rig.at(FB.TANGLE);
    rig.frames(FB.NUDGE_S * 12, 0.25);
    expect(rig.story.beat).toBe(FB.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
    expect(rig.story.state).toMatchObject({ hung: 3, floats: 3, echoed: true });
    expect(rig.items.size).toBe(0);
  });
  it('gives the cue marks a goal at every beat, Tangle as the caller, a thing to take, and none once it is told', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual(FB.TANGLE);
    rig.at({ x: FB.TANGLE.x + 1.5, z: FB.TANGLE.z - 1 }); rig.press(); rig.frame();
    expect(rig.story.cue().take.map((t) => t.id)).toEqual(['fish0', 'fish1', 'fish2']);
    rig.pick('fish0');
    expect(rig.story.cue().goal).toEqual(FB.RACK_STAND[0]);
    rig.at(FB.RACK_STAND[0]); rig.press();
    expect(rig.story.cue().take.map((t) => t.id)).toEqual(['fish1', 'fish2']);
    rig.pick('fish1'); rig.at(FB.RACK_STAND[1]); rig.press(); rig.pick('fish2'); rig.at(FB.RACK_STAND[2]); rig.press();
    expect(rig.story.cue().goal).toEqual(FB.FLOAT_SPOTS[0]);
    for (const p of FB.FLOAT_SPOTS) { rig.at(p); rig.press(); }
    expect(rig.story.cue().goal).toEqual(FB.LEDGE_AT);
    rig.at(FB.LEDGE_AT); rig.frames(3);
    expect(rig.story.cue()).toBeNull();
    expect(cueMod.fjordCue({ beat: FB.BEAT.TOLD, tangle: FB.TANGLE, holding: null, hung: [], floats: [], fishOut: [] })).toBeNull();
  });
  it('says what to do at every open step (play-test 2026-12-22), and shows the end: state.told', () => {
    const base = { tangle: FB.TANGLE, holding: null, hung: [false, false, false], floats: [false, false, false], fishOut: [true, true, true] };
    for (const o of [{ beat: FB.BEAT.HELLO }, { beat: FB.BEAT.FISH }, { beat: FB.BEAT.FISH, holding: 'fish0' }, { beat: FB.BEAT.FLOATS }, { beat: FB.BEAT.LEDGE }]) {
      expect(cueMod.fjordCue({ ...base, ...o }).cueText, JSON.stringify(o)).toMatch(/^(Say|Pick|Hang|Climb)\b.{12,}/);
    }
    const rig = storyRig();
    expect(rig.story.state.told).toBe(false);
    rig.at(FB.TANGLE);
    rig.frames(FB.NUDGE_S * 12, 0.25);
    expect(rig.story.state.told).toBe(true);
  });
  it('shows the splash whole under reduced motion, and spreads it over time otherwise', () => {
    const still = storyRig({ reducedMotion: true });
    still.play();
    expect(still.sc.getObjectByName('fjord-story:rings').children[0].scale.x).toBeCloseTo(1.8, 5); // (whole at once)
    const move = storyRig({ reducedMotion: false });
    const rings = move.sc.getObjectByName('fjord-story:rings');
    move.at(FB.LEDGE_AT); // (nothing to hear before Tangle: the beat is hello)
    expect(rings.visible).toBe(false);
    move.play();
    expect(rings.visible).toBe(true);
    expect(rings.children[0].scale.x).toBeGreaterThan(0.4);
  });
  it('keeps its words plain: both word sets read the same, none names the series, and no foreign word or name stands in them', async () => {
    const { phrase } = await import('../src/clanphrases.js');
    for (const [id, line] of Object.entries(lines)) {
      expect(phrase(id), id).toBe(line);
      expect(line, id).not.toMatch(/\b(clan|warrior|apprentice|leader|medicine|kittypet)\b/i);
    }
    expect(readSource('src/placestory/fjord/words.js')).not.toMatch(/innerHTML/);
  });
});

// ---- beauty pass: the ground's texture (src/world/fjordground.js, fjordgroundtex.js) -------------------------------------------------------------------------------------------------
import * as GR from '../src/world/fjordground.js';
import * as GX from '../src/world/fjordgroundtex.js';

describe('Fjord Harbour: the ground texture (beauty pass)', () => {
  const tris = (/** @type {THREE.Scene} */ s, prefix = 'fjordg:') => { let n = 0; s.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && m.name.startsWith(prefix)) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  const built = (/** @type {object | undefined} */ opts) => { const s = new THREE.Scene(); build(s, opts); return s; };
  const plan = GR.groundPlan();
  const pieces = [...plan.tufts, ...plan.cushions, ...plan.stones, ...plan.pebbles];
  const sum = (/** @type {Uint8Array} */ d) => { let h = 0; for (let i = 0; i < d.length; i += 7) h = (Math.imul(h, 31) + d[i]) | 0; return h; };

  it('is the same ground every walk: the plan and the colour map are seeded and nothing reads a clock or a random number', () => {
    expect(JSON.stringify(GR.groundPlan())).toBe(JSON.stringify(plan));
    expect(sum(GX.groundMapBytes(0.25).data)).toBe(sum(GX.groundMapBytes(0.25).data));
    expect(sum(GX.detailBytes(32).data)).toBe(sum(GX.detailBytes(32).data));
    for (const f of ['fjordground', 'fjordgroundtex']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/fjordgroundtex.js')).not.toMatch(/from 'three'/);
  });
  it('keeps every small solid piece inside the bounds, off every path, collider, yard and the water, and clear of the story and life spots', () => {
    expect(pieces.length).toBeGreaterThan(150);
    for (const p of pieces) {
      expect(inside(p.x, p.z, 1), `${p.x},${p.z} inside`).toBe(true);
      expect(P.pathGap(p.x, p.z), `${p.x},${p.z} on a path`).toBeGreaterThan(0.3);
      expect(P.inChannel(p.x, p.z), `${p.x},${p.z} in the water`).toBe(false);
      expect(GR.standOk(p.x, p.z, 0), `${p.x},${p.z} not a free spot`).toBe(true);
      for (const c of colliders) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${p.x},${p.z} on collider ${c.x},${c.z}`).toBeGreaterThan(0);
      for (const q of LP.LIFE_POINTS) expect(Math.hypot(p.x - q.x, p.z - q.z), `${p.x},${p.z} on a life spot`).toBeGreaterThan(1);
    }
  });
  it('is under its caps: at most 2 new draw calls, 2,500 triangles, and each list within its own cap', () => {
    const s = built(undefined);
    const names = s.children.map((c) => c.name).filter((n) => n.startsWith('fjordg:'));
    expect(names.sort()).toEqual(['fjordg:floor', 'fjordg:ground']);
    expect(tris(s)).toBeLessThanOrEqual(GR.GROUND_CAPS.triangles);
    for (const k of ['tufts', 'cushions', 'stones', 'pebbles']) expect(plan[k].length, k).toBeLessThanOrEqual(GR.GROUND_CAPS[k]);
    expect(s.getObjectByName('fjordg:floor').material.map.image.width).toBe(GX.GT.w);
    expect(s.getObjectByName('fjordg:ground').userData.noCast).toBe(true);
  });
  it('draws about half on LOW and nothing on LITE (not even the colour map)', () => {
    const full = tris(built(undefined));
    const low = tris(built({ water: { quality: { name: 'low' } } }));
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full / 2 + 1);
    expect(built({ water: { quality: { name: 'low' } } }).getObjectByName('fjordg:floor').material.map.image.width).toBe(Math.round(GX.GT.w / 2));
    const lite = built({ water: { quality: { name: 'lite', rung: 5 } } });
    expect(tris(lite)).toBe(0);
    expect(lite.getObjectByName('fjordg:floor')).toBeUndefined();
    expect(GR.groundScale({ rung: 4, shadows: false })).toBe(0.5);
    expect(GR.groundScale(null)).toBe(1);
  });
  it('holds a still frame: nothing moves (no update, no animated material), so reduced motion and full motion draw the same ground', () => {
    const a = built(undefined).getObjectByName('fjordg:ground'), b = built({ water: {} }).getObjectByName('fjordg:ground');
    expect(Array.from(a.geometry.attributes.position.array)).toEqual(Array.from(b.geometry.attributes.position.array));
    for (const n of ['fjordg:floor', 'fjordg:ground']) expect(built(undefined).getObjectByName(n).onBeforeRender === THREE.Object3D.prototype.onBeforeRender).toBe(true);
    expect(readSource('src/world/fjordground.js')).not.toMatch(/requestAnimationFrame|\.update\s*=|uTime|clock/i);
  });
  it('keeps every piece narrow or low (a blade is thin, a stone under 0.3 m: the solid-props rule), and the map shows the shore, the walls and the worn paths in different colours', () => {
    const g = built(undefined).getObjectByName('fjordg:ground').geometry.attributes.position;
    let top = 0; for (let i = 0; i < g.count; i++) top = Math.max(top, g.getY(i));
    expect(top).toBeLessThan(0.9); // (the tallest thing is a tussock's blade, a thin sliver; stones are drawn under 0.3 m)
    const at = (x, z) => { const c = [0, 0, 0, 0]; GX.groundColour(x, z, 10, 10, c); return c.slice(0, 3); };
    const meadow = at(8, 30), shore = at(P.halfWidth(10) + 0.4, 10), wall = at(33.5, 0), path = at(0, 50);
    for (const [a, b] of [[meadow, shore], [meadow, wall], [meadow, path]]) expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeGreaterThan(12);
  });
});

describe('Fjord Harbour: rock and bark (beauty pass)', async () => {
  const R = await import('../src/world/fjordrock.js');
  const trisOf = (g) => (g.attributes.position ? g.attributes.position.count / 3 : 0);
  const pts = (g) => { const p = g.attributes.position, out = []; for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]); return out; };
  const withLife = (ctx) => { const s = new THREE.Scene(), area = build(s), life = area.life({ ...ctx }); return { s, life, mesh: s.getObjectByName('fjord:rockbark') }; };
  it('draws the same geometry every time (no random number): same seed, same triangles', () => {
    const a = R.rockBarkGeometry('high'), b = R.rockBarkGeometry('high');
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(JSON.stringify(R.driftwoodPlan())).toBe(JSON.stringify(R.driftwoodPlan()));
  });
  it('is one non-casting mesh under the triangle cap, and every vertex is finite and inside the place', () => {
    const { s, life, mesh } = withLife({});
    expect(mesh).toBeTruthy();
    expect(s.children.filter((c) => c.name === 'fjord:rockbark')).toHaveLength(1);
    expect(mesh.castShadow).toBe(false);
    expect(mesh.userData.noCast).toBe(true);
    expect(trisOf(mesh.geometry)).toBeGreaterThan(1500);
    expect(trisOf(mesh.geometry), JSON.stringify(R.counts)).toBeLessThanOrEqual(R.CAP);
    for (const [x, y, z] of pts(mesh.geometry)) {
      expect([x, y, z].every(Number.isFinite)).toBe(true);
      expect(Math.abs(x)).toBeLessThanOrEqual(36);
      expect(z).toBeGreaterThanOrEqual(B.minZ - 1);
      expect(z).toBeLessThanOrEqual(B.maxZ + 1);
      expect(y).toBeGreaterThanOrEqual(-0.01);
      expect(y).toBeLessThanOrEqual(18);
    }
    life.dispose();
    expect(s.getObjectByName('fjord:rockbark')).toBe(mesh); // (the place's own, like every kit mesh: the life does not take it away)
  });
  it('lays the driftwood off every path, out of the water and clear of every collider', () => {
    const logs = R.driftwoodPlan();
    expect(logs.length).toBeGreaterThanOrEqual(3);
    expect(logs.length).toBeLessThanOrEqual(6);
    for (const l of logs) {
      expect(P.pathGap(l.x, l.z)).toBeGreaterThan(l.len / 2);
      expect(P.inWater(l.x, l.z)).toBe(false);
      expect(inside(l.x, l.z, 2)).toBe(true);
      for (const c of colliders) expect(Math.hypot(l.x - c.x, l.z - c.z)).toBeGreaterThan(c.r + l.len / 2);
    }
  });
  it('keeps the walkable edge bare of anything big: nothing stands out of the walls below 2.3 m', () => {
    for (const [x, y] of pts(R.rockBarkGeometry('high'))) if (Math.abs(x) > 34.2 && Math.abs(x) < 34.9) expect(y).toBeGreaterThanOrEqual(2.3);
  });
  it('draws no moss crowns on the shore boulders (they floated above the stones): the shore group is the driftwood only', () => {
    expect(R.mossRocks).toBeUndefined();
    const logs = R.driftwoodPlan();
    R.rockBarkGeometry('high');
    expect(R.counts.shore).toBe(logs.length * 24);
  });
  it('draws about half on LOW and nothing on LITE; reduced motion holds the same still frame', () => {
    const high = trisOf(R.rockBarkGeometry('high')), low = trisOf(R.rockBarkGeometry('low'));
    expect(low).toBeLessThanOrEqual(high * 0.6);
    expect(low).toBeGreaterThan(high * 0.3);
    expect(trisOf(R.rockBarkGeometry('lite'))).toBe(0);
    expect(R.rockBarkLevel({ bare: true })).toBe('lite');
    expect(R.rockBarkLevel({ rung: 7 })).toBe('lite');
    expect(R.rockBarkLevel({ name: 'low' })).toBe('low');
    expect(withLife({ tier: { bare: true } }).mesh).toBeUndefined();
    expect(trisOf(withLife({ tier: { name: 'low' } }).mesh.geometry)).toBe(low);
    const still = withLife({ reducedMotion: true }), move = withLife({ reducedMotion: false });
    still.life.update(5, 0, undefined); move.life.update(5, 0, undefined);
    expect(Array.from(still.mesh.geometry.attributes.position.array)).toEqual(Array.from(move.mesh.geometry.attributes.position.array));
  });
  it('dresses the cliffs as layers that run along the face: the first half metre bare, nothing hung out more than 0.7 m, nothing over 18 m', () => {
    const g = R.rockBarkGeometry('high');
    R.rockBarkGeometry('high');
    expect(R.counts.faces).toBeGreaterThan(900);
    for (const [x, y] of pts(g)) if (Math.abs(x) > 34.2 && Math.abs(x) < 36) { expect(y).toBeGreaterThanOrEqual(0.45); expect(Math.abs(x)).toBeGreaterThan(34.3); }
  });
  it('adds no light and no collider', () => {
    const { s } = withLife({});
    let lights = 0;
    s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(P.fjordHarbourColliders()).toHaveLength(colliders.length - LIVELY.stacks.length - clusterColliders(LIVELY).length); // (the lively stacks and cluster pieces are the only colliders added)
  });
});

describe('Fjord Harbour: the landmark and the walls (beauty pass)', async () => {
  const L = await import('../src/world/fjordlandmark.js');
  const trisOf = (g) => (g.attributes.position ? g.attributes.position.count / 3 : 0);
  const withLife = (ctx) => { const s = new THREE.Scene(), area = build(s), life = area.life({ ...ctx }); return { s, life, mesh: s.getObjectByName('fjord:landmark') }; };
  it('draws the same geometry every time (no random number): same seed, same triangles', () => {
    expect(Array.from(L.landmarkGeometry('high').attributes.position.array)).toEqual(Array.from(L.landmarkGeometry('high').attributes.position.array));
  });
  it('is one non-casting mesh under the triangle cap, every vertex finite and inside the place', () => {
    const { s, mesh } = withLife({});
    expect(mesh).toBeTruthy();
    expect(s.children.filter((c) => c.name === 'fjord:landmark')).toHaveLength(1);
    expect(mesh.castShadow).toBe(false);
    expect(mesh.userData.noCast).toBe(true);
    expect(trisOf(mesh.geometry)).toBeGreaterThan(1000);
    expect(trisOf(mesh.geometry), JSON.stringify(L.counts)).toBeLessThanOrEqual(L.CAP);
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      expect([p.getX(i), p.getY(i), p.getZ(i)].every(Number.isFinite)).toBe(true);
      expect(Math.abs(p.getX(i))).toBeLessThanOrEqual(36);
      expect(p.getZ(i)).toBeGreaterThanOrEqual(B.minZ - 1);
      expect(p.getZ(i)).toBeLessThanOrEqual(B.maxZ + 1);
      expect(p.getY(i)).toBeGreaterThanOrEqual(-0.01);
      expect(p.getY(i)).toBeLessThanOrEqual(25);
    }
  });
  it('leaves the Great Fall and its pool as they are: nothing on the head wall\'s face, nothing over the plunge pool, no collider', () => {
    const p = L.landmarkGeometry('high').attributes.position, zf = B.minZ - 0.05;
    for (let i = 0; i < p.count; i++) {
      expect(Math.abs(p.getZ(i) - zf) > 0.5 || p.getY(i) < 3, `${p.getX(i)},${p.getY(i)}`).toBe(true);
      expect(p.getZ(i) > -69 && p.getZ(i) < -62 && p.getY(i) < 0.5 && Math.abs(p.getX(i)) < 11, `pool ${p.getX(i)},${p.getZ(i)}`).toBe(false);
    }
    expect(P.fjordHarbourColliders()).toHaveLength(colliders.length - LIVELY.stacks.length - clusterColliders(LIVELY).length); // (the lively stacks and cluster pieces are the only colliders added)
  });
  it('draws about half on LOW and nothing on LITE; reduced motion holds the same still frame', () => {
    const high = trisOf(L.landmarkGeometry('high')), low = trisOf(L.landmarkGeometry('low'));
    expect(low).toBeLessThanOrEqual(high * 0.55);
    expect(low).toBeGreaterThan(high * 0.3);
    expect(trisOf(L.landmarkGeometry('lite'))).toBe(0);
    expect(withLife({ tier: { bare: true } }).mesh).toBeUndefined();
    expect(trisOf(withLife({ tier: { name: 'low' } }).mesh.geometry)).toBe(low);
    const still = withLife({ reducedMotion: true }), move = withLife({ reducedMotion: false });
    still.life.update(5, 0, undefined); move.life.update(5, 0, undefined);
    expect(Array.from(still.mesh.geometry.attributes.position.array)).toEqual(Array.from(move.mesh.geometry.attributes.position.array));
  });
  it('adds no light', () => {
    let lights = 0;
    withLife({}).s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
  });
});

describe('Fjord Harbour: the big plants (beauty pass, spruce groves beside the paths)', () => {
  /** @type {any} */ let T;
  /** @type {any} */ let createFjordLife;
  beforeAll(async () => { T = await import('../src/world/fjordtrees.js'); ({ createFjordLife } = await import('../src/world/fjordlife.js')); });
  const lifeOf = (tier, reducedMotion = false) => {
    const scene = new THREE.Scene();
    const trees = T.drawFjordTrees(scene, { water: { quality: tier, reducedMotion } }), life = T.withFjordTrees(createFjordLife({ scene, tier, reducedMotion }), trees);
    return { scene, life, trees: trees.object.children.filter((c) => c.isInstancedMesh), standIn: trees.standIn.children.filter((c) => c.isInstancedMesh) };
  };
  const tri = (m) => ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * m.count;
  it('plans the same trees every time, 18 at most, in groups: each inside the box, off every path, the water and the colliders, each trunk a collider itself', () => {
    const a = P.fjordTreePlan();
    expect(JSON.stringify(P.fjordTreePlan())).toBe(JSON.stringify(a));
    expect(a.length).toBeGreaterThanOrEqual(16);
    expect(a.length).toBeLessThanOrEqual(18);
    expect(new Set(a.map((s) => s.scale)).size).toBeGreaterThan(10); // several sizes and ages, not copies
    expect(Math.max(...a.map((s) => s.scale))).toBeLessThanOrEqual(2.3);
    const trunks = P.treeColliders(), others = colliders.filter((c) => !trunks.some((t) => t.x === c.x && t.z === c.z && t.r === c.r)); // the walk's own proofs above already run with the trunks in
    expect(trunks).toHaveLength(a.length);
    for (const t of trunks) expect(colliders.some((c) => c.x === t.x && c.z === t.z && c.r === t.r), 'a trunk the cat can reach is a collider').toBe(true);
    for (const s of a) {
      expect(inside(s.x, s.z, 1.5), `${s.x},${s.z}`).toBe(true);
      expect(P.pathGap(s.x, s.z)).toBeGreaterThan(1.2);
      expect(P.inChannel(s.x, s.z)).toBe(false);
      for (const c of others) expect(Math.hypot(s.x - c.x, s.z - c.z), `${s.x},${s.z}`).toBeGreaterThan(c.r + 0.5);
      for (const p of P.FJORDHARBOUR_POIS) expect(Math.hypot(s.x - p.x, s.z - p.z)).toBeGreaterThan(3);
    }
    // the groves stand where the walk looks: a trio beside the landing (the signpost side stays clear), groves beside the shelf path and the east shore path
    expect(a.filter((s) => s.z > 44 && s.x < -4 && s.x > -10).length).toBeGreaterThanOrEqual(3);
    expect(a.filter((s) => s.x < -20 && s.z > 10 && s.z < 40).length).toBeGreaterThanOrEqual(7);
    expect(a.filter((s) => s.x > 20 && s.z > 28 && s.z < 45).length).toBeGreaterThanOrEqual(6);
  });
  it('is one kit draw under the triangle budget; LOW draws half the kit crowns and a stand-in for the rest, LITE only stand-ins; every trunk keeps a crown; reduced motion holds still', () => {
    const high = lifeOf('high'), low = lifeOf('low'), lite = lifeOf('lite'), n = P.fjordTreePlan().length;
    expect(high.trees).toHaveLength(1);
    expect(high.standIn).toHaveLength(0);
    expect(tri(high.trees[0])).toBeLessThanOrEqual(5000);
    expect(high.trees[0].count).toBe(n);
    expect(low.trees[0]?.count ?? 0).toBeLessThanOrEqual(Math.ceil(n * 0.6)); // the kit keeps about half, by a hash of each place
    expect(lite.trees.reduce((c, m) => c + m.count, 0)).toBe(0);
    for (const x of [high, low, lite]) expect(x.trees.reduce((c, m) => c + m.count, 0) + x.standIn.reduce((c, m) => c + m.count, 0), 'a crown on every trunk').toBe(n);
    expect(low.standIn[0].count).toBeGreaterThan(0);
    expect(tri(low.standIn[0]) + tri(low.trees[0])).toBeLessThanOrEqual(tri(high.trees[0]) * 0.75); // LOW draws well under the high triangles
    expect(tri(lite.standIn[0])).toBeLessThanOrEqual(n * 52);
    const still = lifeOf('high', true), cat = { x: 0, z: 46 };
    const before = Array.from(still.trees[0].instanceMatrix.array).join();
    still.life.update(1 / 30, 1, cat); still.life.update(1 / 30, 9, cat);
    expect(Array.from(still.trees[0].instanceMatrix.array).join()).toBe(before);
    for (const x of [high, low, lite, still]) x.life.dispose();
    expect(still.scene.children).toHaveLength(2); // the trees' two groups stay, as the place's own pieces do
  });
});

describe('Fjord Harbour: light and colour (beauty pass)', async () => {
  const L = await import('../src/world/fjordlight.js');
  const GT = await import('../src/world/fjordgroundtex.js');
  const spruce = P.fjordTreePlan();
  const lit = (x, z) => L.shadeGround(x, z, [120, 150, 90]);
  it('paints the same light every time (no random number, no clock)', () => {
    for (const s of spruce) expect(lit(s.x + 0.7, s.z + 0.4)).toEqual(lit(s.x + 0.7, s.z + 0.4));
    const a = GT.groundMapBytes(0.1), b = GT.groundMapBytes(0.1);
    expect(Buffer.from(a.data).equals(Buffer.from(b.data))).toBe(true);
  });
  it('shades under each spruce and leaves open ground and the paths away from trees and houses untouched', () => {
    for (const s of spruce) {
      const under = lit(s.x + 0.5, s.z + 0.3);
      expect(under[1], 'darker under the crown').toBeLessThan(150 * 0.95);
      expect(under[2] / under[1], 'cooler, not grey').toBeGreaterThan(90 / 150);
    }
    for (const [x, z] of [[0, 20], [0, -30], [-10, 10], [20, -10]]) expect(lit(x, z)).toEqual([120, 150, 90]);
    for (const g of P.PATHS) for (const [ax, az] of g.segs) if (az < 40 && !spruce.some((s) => Math.hypot(s.x - ax, s.z - az) < 10)) expect(lit(ax, az)).toEqual([120, 150, 90]);
  });
  it('keeps every spruce inside the place and off the paths, and every trunk a collider', () => {
    for (const s of spruce) { expect(inside(s.x, s.z, 1)).toBe(true); expect(P.pathGap(s.x, s.z)).toBeGreaterThan(0.5); }
    expect(P.treeColliders()).toHaveLength(spruce.length);
  });
  it('adds no triangle and no draw: the ground map is still one two-triangle plane, LOW has it too, LITE none (as before), no clock is read', () => {
    const plane = (tier) => { const s = new THREE.Scene(); build(s, tier ? { water: { quality: { name: tier } } } : {}); return s.getObjectByName('fjordg:floor'); };
    const p = plane();
    expect(p).toBeTruthy();
    expect(p.geometry.index ? p.geometry.index.count / 3 : p.geometry.attributes.position.count / 3).toBe(2);
    expect(plane('low')).toBeTruthy();
    expect(plane('lite')).toBeFalsy();
    expect(readSource('src/world/fjordlight.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
});

// ---- beauty pass: the first view, second round (src/world/fjordstageb.js, drawScatter) ------------------------------------------------------------------------------------
describe('Fjord Harbour: the first view (shore stones varied, no reeds or loose flower heads)', () => {
  it('draws the shore stones in different sizes and flatnesses, not one row of the same stone, and keeps no reed or flower drawing', () => {
    const src = readSource('src/world/fjordstageb.js');
    expect(src).toMatch(/hash01\(c\.z, c\.x, 303\)/); // the size follows the stone's own place
    expect(src).toMatch(/hash01\(c\.x, c\.z, 304\)/); // so does its flatness
    expect(src).not.toMatch(/fjordfirst|reed|plume|flower/i);
  });
});

describe('Fjord Harbour: the undergrowth (beauty pass, two meadow drifts on the banks)', () => {
  /** @type {any} */ let U;
  /** @type {any} */ let M;
  beforeAll(async () => { U = await import('../src/world/fjordundergrowth.js'); M = await import('../src/world/natureplantmeadow.js'); });
  const drawn = (tier, reducedMotion = false) => { const scene = new THREE.Scene(); const ug = U.drawFjordUndergrowth(scene, { water: { quality: tier, reducedMotion } }); return { scene, ug, meshes: ug.object.children.flatMap((c) => c.children.filter((m) => m.isInstancedMesh)) }; };
  const tri = (m) => ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * m.count;
  const spots = () => M.meadowPlacements(U.meadowOptions()).map((p) => ({ ...p, d: U.DRIFTS.find((d) => ((p.x - d.x) / d.rx) ** 2 + ((p.z - d.z) / d.rz) ** 2 <= 1) ?? U.DRIFTS[0] }));
  it('plants the same tufts every time (seeded: same seed, same places) and the code reads no clock or random number', () => {
    expect(JSON.stringify(spots())).toBe(JSON.stringify(spots()));
    expect(spots().length).toBeGreaterThan(40);
    expect(readSource('src/world/fjordundergrowth.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
  it('keeps every tuft inside its drift and the box, off every path, the water, every collider, the houses and the story and life spots', () => {
    for (const p of spots()) {
      expect(((p.x - p.d.x) / p.d.rx) ** 2 + ((p.z - p.d.z) / p.d.rz) ** 2, `${p.x},${p.z} inside its drift`).toBeLessThanOrEqual(1);
      expect(inside(p.x, p.z, 1)).toBe(true);
      expect(P.pathGap(p.x, p.z), `${p.x},${p.z} on a path`).toBeGreaterThan(0.5);
      expect(P.inChannel(p.x, p.z), `${p.x},${p.z} in the water`).toBe(false);
      for (const c of colliders) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${p.x},${p.z} on collider ${c.x},${c.z}`).toBeGreaterThan(0.4);
      for (const q of [...LP.LIFE_POINTS, ...P.FJORDHARBOUR_POIS]) expect(Math.hypot(p.x - q.x, p.z - q.z), `${p.x},${p.z} on a spot`).toBeGreaterThan(1);
      expect(Math.hypot(p.x - P.FJORDHARBOUR_SPAWN.x, p.z - P.FJORDHARBOUR_SPAWN.z)).toBeGreaterThan(3);
      expect(G.y(p.x, p.z), `${p.x},${p.z} on flat ground`).toBe(0);
    }
  });
  it('is under its caps: one draw call and at most 2,500 triangles', () => {
    const { ug, meshes } = drawn(undefined);
    expect(meshes.length).toBe(1);
    expect(meshes.reduce((n, m) => n + tri(m), 0)).toBeLessThanOrEqual(U.UNDERGROWTH_CAPS.triangles);
    expect(meshes.reduce((n, m) => n + m.count, 0)).toBeLessThanOrEqual(U.UNDERGROWTH_CAPS.tufts);
    expect(ug.object.name).toBe('fjord:undergrowth');
    ug.dispose();
  });
  it('draws about half on LOW and nothing on LITE', () => {
    const full = drawn(undefined).meshes.reduce((n, m) => n + m.count, 0);
    const low = drawn({ name: 'low' }).meshes.reduce((n, m) => n + m.count, 0);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(Math.ceil(full * 0.6));
    const lite = drawn({ name: 'lite', rung: 5 });
    expect(lite.meshes.length).toBe(0);
    expect(lite.ug.object.children.length).toBe(0);
    expect(() => { lite.ug.update(1, { x: 0, z: 0 }); lite.ug.dispose(); }).not.toThrow();
  });
  it('holds one still frame under reduced motion, hangs on the village mesh in the built place, and adds no light and no collider', () => {
    const still = drawn(undefined, true), a = still.meshes.map((m) => Array.from(m.instanceMatrix.array).join()).join('|');
    still.ug.update(0.5, { x: -24, z: 40 }); still.ug.update(3.1, { x: -24, z: 40 });
    expect(still.meshes.map((m) => Array.from(m.instanceMatrix.array).join()).join('|')).toBe(a);
    const s = new THREE.Scene(); build(s);
    expect(s.getObjectByName('fjordb:village').children.some((c) => c.name === 'fjord:undergrowth')).toBe(true);
    let lights = 0; s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    expect(readSource('src/world/fjordundergrowth.js')).not.toMatch(/Light\(|addCollider|colliders\.push/);
  });
});

describe('Fjord Harbour: water and weather (beauty pass)', async () => {
  const W = await import('../src/world/fjordwater.js');
  const lifeOf = (opts = {}) => { const s = new THREE.Scene(); const area = build(s, { water: { quality: opts.tier, reducedMotion: opts.reducedMotion } }); const life = area.life({ scene: s }); return { s, life }; };
  const tris = (s, prefix) => { let n = 0, draws = 0; s.traverse((o) => { if (o.isMesh && o.name.startsWith(prefix)) { n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; draws++; } }); return { n, draws }; };
  const mine = (s) => { let n = 0, draws = 0; for (const p of ['naturewater:shoreline', 'fjord:wind']) { const t = tris(s, p); n += t.n; draws += t.draws; } return { n, draws }; };
  const plan = W.windPlan();
  it('is the same water every walk: the wind plan is seeded and nothing reads a clock or a random number', () => {
    expect(JSON.stringify(W.windPlan())).toBe(JSON.stringify(plan));
    expect(plan.length).toBe(W.WIND.count);
    expect(readSource('src/world/fjordwater.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('keeps every wind ripple wholly inside the water, off the banks, the shore chain and every path', () => {
    for (const p of plan) {
      for (const dz of [-W.WIND.slide / 2, 0, W.WIND.slide / 2]) for (const e of [-1, 0, 1]) {
        const x = p.x + e * p.len / 2, z = p.z + dz;
        expect(P.inChannel(x, z), `${x},${z} in the water`).toBe(true);
        expect(Math.abs(x), `${x},${z} off the bank`).toBeLessThan(P.halfWidth(z) - 1);
        expect(P.pathGap(x, z), `${x},${z} off the paths`).toBeGreaterThan(0);
        for (const c of colliders) expect(Math.hypot(x - c.x, z - c.z) - c.r, `${x},${z} clear of collider ${c.x},${c.z}`).toBeGreaterThan(0);
      }
    }
  });
  it('is at most 2 new draw calls and 2,500 triangles, and the shoreline covers the channel from the village end', () => {
    const { s, life } = lifeOf();
    const m = mine(s);
    expect(m.draws).toBe(2);
    expect(m.n).toBeLessThanOrEqual(2500);
    expect(W.channelWaters().map((w) => w.id)).toEqual(['fjord', 'beyond']);
    life.dispose();
  });
  it('LOW draws about half, LITE none', () => {
    const hi = lifeOf(), lo = lifeOf({ tier: { name: 'low' } }), li = lifeOf({ tier: { name: 'lite' } });
    expect(mine(lo.s).n).toBeLessThanOrEqual(mine(hi.s).n * 0.55);
    expect(mine(lo.s).n).toBeGreaterThan(0);
    expect(mine(li.s)).toEqual({ n: 0, draws: 0 });
    for (const x of [hi, lo, li]) x.life.dispose();
  });
  it('holds one still frame under reduced motion and moves otherwise', () => {
    const snap = (reducedMotion, t) => { const { s, life } = lifeOf({ reducedMotion }); const m = s.getObjectByName('fjord:wind'); life.update(0.03, t, undefined, undefined); const a = Array.from(m.geometry.attributes.position.array.slice(0, 60)).concat(Array.from(m.geometry.attributes.color.array.slice(0, 80))); life.dispose(); return JSON.stringify(a); };
    expect(snap(true, 1)).toBe(snap(true, 50));
    expect(snap(false, 1)).not.toBe(snap(false, 6));
  });
  it('is drawn with the place (the scene keeps its children when the life goes) and the kit pieces dispose cleanly', () => {
    const { s, life } = lifeOf();
    const before = s.children.length - 1; // (the life's own group goes; the place's pieces stay)
    life.dispose();
    expect(s.children.length).toBe(before);
    expect(mine(s).draws).toBe(2);
    expect(() => { for (const p of W.createFjordWater({ scene: new THREE.Scene() }).pieces) p.dispose(); }).not.toThrow();
  });
});

describe('Fjord Harbour: nature corners (beauty pass)', async () => {
  const C = await import('../src/world/fjordcorners.js');
  const R = await import('../src/world/fjordrock.js');
  const trisOf = (g) => (g.attributes.position ? g.attributes.position.count / 3 : 0);
  const withTier = (tier, reducedMotion = false) => { const s = new THREE.Scene(); const a = build(s, { water: { quality: tier, reducedMotion } }); return { s, a }; };
  const drawn = (s) => {
    const mesh = s.getObjectByName('fjord:corners'), ferns = s.getObjectByName('fjord:cornerferns'), inst = ferns?.children.find((c) => c.isInstancedMesh);
    return { mesh, ferns, inst, n: inst ? inst.count * trisOf(inst.geometry) : 0 };
  };
  it('draws the same corners every time (seeded, no random number): same seed, same triangles', () => {
    expect(Array.from(C.cornersGeometry('high').attributes.position.array)).toEqual(Array.from(C.cornersGeometry('high').attributes.position.array));
    expect(JSON.stringify(C.fernPlan())).toBe(JSON.stringify(C.fernPlan()));
    expect(['fjordcorners', 'fjordcornerbody', 'fjordcornergeo'].map((f) => readSource(`src/world/${f}.js`)).join('\n')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
  it('keeps every corner inside the place, off every path, collider, the water, the spawn and the driftwood', () => {
    const logs = R.driftwoodPlan();
    for (const f of C.footprints()) {
      expect(inside(f.x, f.z, 2), `(${f.x}, ${f.z}) inside`).toBe(true);
      expect(P.pathGap(f.x, f.z), `(${f.x}, ${f.z}) off the paths`).toBeGreaterThan(f.r + 0.2);
      expect(P.inWater(f.x, f.z)).toBe(false);
      expect(Math.hypot(f.x - P.FJORDHARBOUR_SPAWN.x, f.z - P.FJORDHARBOUR_SPAWN.z)).toBeGreaterThan(3);
      for (const c of colliders) expect(Math.hypot(f.x - c.x, f.z - c.z), `(${f.x}, ${f.z}) clear of (${c.x}, ${c.z})`).toBeGreaterThan(c.r + f.r * 0.6);
      for (const l of logs) expect(Math.hypot(f.x - l.x, f.z - l.z)).toBeGreaterThan(l.len / 2 + f.r);
    }
  });
  it('is one mesh and one instanced fern draw, under the triangle cap, every vertex finite and low (every body under 0.3 m)', () => {
    const { mesh, ferns, inst, n } = drawn(withTier(null).s);
    expect(mesh).toBeTruthy();
    expect(mesh.castShadow).toBe(false);
    expect(inst).toBeTruthy();
    expect(ferns.children.filter((c) => c.isInstancedMesh)).toHaveLength(1);
    expect(trisOf(mesh.geometry) + n).toBeLessThanOrEqual(C.CAP);
    expect(trisOf(mesh.geometry)).toBeGreaterThan(1200);
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { expect([p.getX(i), p.getY(i), p.getZ(i)].every(Number.isFinite)).toBe(true); expect(p.getY(i)).toBeLessThan(0.45); expect(p.getY(i)).toBeGreaterThan(-0.02); }
  });
  it('adds no light and no collider', () => {
    const { s, a } = withTier(null); let lights = 0; s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(a.colliders).toEqual(colliders);
  });
  it('draws about half on LOW and nothing on LITE', () => {
    const hi = drawn(withTier(null).s), lo = drawn(withTier({ name: 'low' }).s), lite = drawn(withTier({ name: 'lite' }).s);
    expect(trisOf(lo.mesh.geometry)).toBeLessThanOrEqual(trisOf(hi.mesh.geometry) * 0.55);
    expect(trisOf(lo.mesh.geometry)).toBeGreaterThan(trisOf(hi.mesh.geometry) * 0.25);
    expect(lo.n).toBeLessThanOrEqual(hi.n * 0.5);
    expect(lite.mesh).toBeUndefined();
    expect(lite.ferns).toBeUndefined();
    expect(C.cornersLevel({ bare: true })).toBe('lite');
    expect(C.cornersLevel({ rung: 5 })).toBe('lite');
    expect(C.cornersLevel({ name: 'low' })).toBe('low');
    expect(trisOf(C.cornersGeometry('lite'))).toBe(0);
  });
  it('holds a still frame under reduced motion: the ferns do not move with the clock', () => {
    const { s, a } = withTier(null, true), life = a.life({ scene: s, reducedMotion: true });
    const mats = () => Array.from(drawn(s).inst.instanceMatrix.array);
    const before = mats();
    life.update(1, 5, { x: 0, z: 46 }); life.update(1, 9, { x: 0, z: 46 });
    expect(mats()).toEqual(before);
    expect(Array.from(drawn(s).mesh.geometry.attributes.position.array)).toEqual(Array.from(C.cornersGeometry('high').attributes.position.array));
  });
});

// ---- beauty pass: the wild animals (the nature kit's fox and otters; src/world/fjordwild.js, stage c) ---------------------------------------------------------------------
describe('Fjord Harbour: the wild animals (beauty pass, a fox and two otters from the nature kit)', async () => {
  const W = await import('../src/world/fjordwild.js');
  const { createFjordLife } = await import('../src/world/fjordlife.js');
  const lifeOf = (tier, reducedMotion = false) => { const scene = new THREE.Scene(); return { scene, life: W.withFjordWild(createFjordLife({ scene, reducedMotion, tier }), { scene, reducedMotion, tier }) }; };
  const drawn = (x) => x.life.wild.info;
  it('places two kinds that live on a fjord, the same every time, each 1 to 4 m off the paths, on dry ground, clear of every collider and in the box', () => {
    expect(JSON.stringify(W.WILD)).toBe(JSON.stringify(W.WILD));
    expect(new Set(W.WILD.map((a) => a.kind))).toEqual(new Set(['fox', 'otter']));
    expect(W.WILD.length).toBeLessThanOrEqual(3);
    for (const a of W.WILD) {
      expect(inside(a.x, a.z, 1.5)).toBe(true);
      expect(P.pathGap(a.x, a.z), a.kind).toBeGreaterThan(0.9);
      expect(P.pathGap(a.x, a.z), a.kind).toBeLessThan(4);
      expect(P.inChannel(a.x, a.z)).toBe(false);
      expect(W.wildFree(a.x, a.z), `${a.kind} at ${a.x},${a.z}`).toBe(true);
      for (const p of P.FJORDHARBOUR_POIS) expect(Math.hypot(a.x - p.x, a.z - p.z)).toBeGreaterThan(3);
    }
  });
  it('is one draw call under 2,500 triangles; LOW draws fewer animals and under half the triangles; LITE none; the same animals every build', () => {
    const high = lifeOf({ rung: 0 }), low = lifeOf({ rung: 4, name: 'low' }), lite = lifeOf({ rung: 7 }), again = lifeOf({ rung: 0 });
    expect(drawn(high).drawCalls).toBe(1);
    expect(drawn(high).count).toBe(W.WILD.length);
    expect(drawn(high).triangles).toBeLessThanOrEqual(2500);
    expect(drawn(low).count).toBeLessThan(drawn(high).count);
    expect(drawn(low).triangles).toBeLessThanOrEqual(drawn(high).triangles * 0.5);
    expect(drawn(lite).count).toBe(0);
    expect(JSON.stringify(high.life.wild.animals.map((a) => [a.x, a.z, a.yaw]))).toBe(JSON.stringify(again.life.wild.animals.map((a) => [a.x, a.z, a.yaw])));
    for (const x of [high, low, lite, again]) x.life.dispose();
  });
  it('keeps off paths and colliders as they walk, and holds one still frame under reduced motion; no random number or clock is read', () => {
    const run = lifeOf({ rung: 0 }), still = lifeOf({ rung: 0 }, true), cat = { x: 16.5, z: 39 };
    const at = (x) => JSON.stringify(x.life.wild.animals.map((a) => [a.x, a.z, a.yaw]));
    const first = at(still);
    for (let i = 0; i < 400; i++) { run.life.update(1 / 30, i / 30, i < 200 ? cat : undefined); still.life.update(1 / 30, i / 30, cat); }
    for (const a of run.life.wild.animals) { expect(W.wildFree(a.x, a.z), `${a.x},${a.z}`).toBe(true); expect(inside(a.x, a.z, 1)).toBe(true); }
    expect(at(still)).toBe(first);
    expect(readSource('src/world/fjordwild.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
    run.life.dispose(); still.life.dispose();
    expect(run.scene.getObjectByName('fjord:wild:mesh')).toBeFalsy();
  });
});
